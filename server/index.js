const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {
  categoryList,
  trademarkList,
  getAttrsForCategory,
  products: baseProducts,
  buildSkuDetail,
} = require('./data/catalog');
const {
  evaluateNationalSubsidy,
  getHourlyFlashSale,
  getProductPromo,
} = require('./data/promo');
const {
  getSpecConfig,
  resolveProductSpec,
  buildDetailPricing,
} = require('./data/pricing');
const { registerAdminRoutes } = require('./adminRoutes');
const { createSqliteStore, DEFAULT_PRODUCT_STOCK } = require('./db');
const { CHINA_REGIONS, isValidProvinceCity } = require('./data/regions');

const app = express();
const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT) || 3000;
const DIST_DIR = path.join(__dirname, '..', 'dist');
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
  console.log(`[mall-server] ${req.method} ${req.originalUrl}`);
  next();
});

// 挂载本地商品主图静态资源
app.use('/api/static/products', express.static(path.join(__dirname, 'static', 'products')));

function hashPassword(rawPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(rawPassword), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(storedPassword, inputPassword) {
  const stored = String(storedPassword || '');
  const input = String(inputPassword || '');
  if (stored.startsWith('scrypt:')) {
    const [, salt, hexHash] = stored.split(':');
    if (!salt || !hexHash) return false;
    const derived = crypto.scryptSync(input, salt, 64);
    const expected = Buffer.from(hexHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }
  return stored === input;
}

const sqliteStore = createSqliteStore({ hashPassword, baseProducts });
const db = sqliteStore.bootstrapState();
const products = [];

function getLiveProducts({ includeOffShelf = false } = {}) {
  const overrides = db.productOverrides || {};
  const mergedBase = baseProducts
    .map((p) => {
      const ov = overrides[String(p.id)];
      if (ov && ov.deleted) return null;
      const mergedPrice = ov && typeof ov.price === 'number' ? ov.price : p.price;
      const mergedStock =
        ov && typeof ov.stock === 'number' && !Number.isNaN(ov.stock)
          ? ov.stock
          : DEFAULT_PRODUCT_STOCK;
      return {
        ...p,
        status: 'on',
        ...(ov || {}),
        stock: mergedStock,
        price: mergedPrice,
        basePriceShift: mergedPrice - p.price,
      };
    })
    .filter(Boolean);

  const custom = (db.customProducts || []).filter((p) => !p.deleted);
  const all = [...custom, ...mergedBase];
  return includeOffShelf ? all : all.filter((p) => p.status !== 'off');
}

function syncOnShelfProducts() {
  const live = getLiveProducts({ includeOffShelf: false });
  products.splice(0, products.length, ...live);
}

function saveDb(dbObj) {
  sqliteStore.persistState(dbObj);
  syncOnShelfProducts();
}

syncOnShelfProducts();

// 启动时清理历史残留的游客购物车数据（已移除游客购物车功能）
if (db.carts && typeof db.carts === 'object') {
  let removedGuestCart = false;
  Object.keys(db.carts).forEach((k) => {
    if (k.startsWith('guest:')) {
      delete db.carts[k];
      removedGuestCart = true;
    }
  });
  if (removedGuestCart) {
    saveDb(db);
  }
}

function getNextUserId() {
  return sqliteStore.nextUserId(db);
}

function nextCartItemId() {
  let maxId = 100000;
  Object.values(db.carts || {}).forEach((items) => {
    if (!Array.isArray(items)) return;
    items.forEach((it) => {
      const id = Number(it && it.id);
      if (!Number.isNaN(id) && id > maxId) maxId = id;
    });
  });
  return sqliteStore.nextSequenceValue('cart_item_id', maxId);
}

function nextAddressId() {
  let maxId = 0;
  Object.values(db.addresses || {}).forEach((items) => {
    if (!Array.isArray(items)) return;
    items.forEach((a) => {
      const id = Number(a && a.id);
      if (!Number.isNaN(id) && id > maxId) maxId = id;
    });
  });
  return sqliteStore.nextSequenceValue('address_id', maxId);
}

function ok(data = null, message = '成功') {
  return { code: 200, message, data, ok: true };
}

function fail(code = 201, message = '失败', data = null) {
  return { code, message, data, ok: false };
}

function getAuthUser(req) {
  const token = req.headers.token;
  if (!token || !db.sessions[token]) return null;
  const session = db.sessions[token];
  if (typeof session === 'number') {
    const u = db.users.find((x) => x.id === session) || null;
    return u && u.status !== 'disabled' ? u : null;
  }
  if (session.expiresAt && Date.now() > session.expiresAt) {
    delete db.sessions[token];
    saveDb(db);
    return null;
  }
  const user = db.users.find((u) => u.id === session.userId) || null;
  if (!user || user.status === 'disabled') return null;
  return user;
}

function getUserCartKey(user) {
  return `user:${user.id}`;
}

function ensureCart(key) {
  if (!Array.isArray(db.carts[key])) {
    db.carts[key] = [];
  }
  return db.carts[key];
}

function ensureAddresses(userId) {
  const k = String(userId);
  if (!Array.isArray(db.addresses[k]) || db.addresses[k].length === 0) {
    const user = db.users.find((u) => Number(u.id) === Number(userId));
    const receiverName = (user && (user.name || user.nickName || user.phone)) || '默认收货人';
    const receiverPhone =
      user && /^1\d{10}$/.test(String(user.phone || '')) ? String(user.phone) : '13800138000';
    db.addresses[k] = [
      {
        id: 1,
        receiver: receiverName,
        phone: receiverPhone,
        province: '北京市',
        city: '朝阳区',
        region: '北京市 朝阳区',
        detail: '建国路 88 号 SOHO 现代城 A 座 1208 室',
        tag: '默认',
        isDefault: true,
      },
      {
        id: 2,
        receiver: receiverName,
        phone: receiverPhone,
        province: '上海市',
        city: '浦东新区',
        region: '上海市 浦东新区',
        detail: '张江高科技园区科苑路 399 号 3 号楼 502',
        tag: '公司',
        isDefault: false,
      },
    ];
    saveDb(db);
  }
  return db.addresses[k];
}

function ensureOrders(userId) {
  const k = String(userId);
  if (!Array.isArray(db.orders[k])) {
    db.orders[k] = [];
  }
  return db.orders[k];
}

function ensureSearchPrefs(userId) {
  const k = String(userId);
  if (!db.searchPrefs[k] || typeof db.searchPrefs[k] !== 'object') {
    db.searchPrefs[k] = { history: [], freq: {} };
  }
  if (!Array.isArray(db.searchPrefs[k].history)) db.searchPrefs[k].history = [];
  if (!db.searchPrefs[k].freq || typeof db.searchPrefs[k].freq !== 'object') {
    db.searchPrefs[k].freq = {};
  }
  return db.searchPrefs[k];
}

function getTopIntentFromPrefs(prefs) {
  let bestKeyword = '';
  let bestCount = 0;
  let bestLastAt = 0;
  Object.entries(prefs.freq || {}).forEach(([kw, entry]) => {
    if (
      entry &&
      (entry.count > bestCount || (entry.count === bestCount && entry.lastAt > bestLastAt))
    ) {
      bestKeyword = kw;
      bestCount = entry.count;
      bestLastAt = entry.lastAt;
    }
  });
  return { topKeyword: bestKeyword, topCount: bestCount };
}

function formatGoodsCard(product, flashSale) {
  const promo = getProductPromo(product, flashSale);
  return {
    id: product.id,
    defaultImg: product.defaultImg,
    title: product.title,
    price: promo.finalPrice,
    originalPrice: promo.originalPrice,
    stock: Number(product.stock ?? 0),
    subsidyEligible: promo.subsidyEligible,
    subsidyAmount: promo.subsidyAmount,
    subsidyRateText: promo.subsidyRateText,
    subsidyRuleText: promo.subsidyRuleText,
    isFlashSale: promo.isFlashSale,
    flashDiscountText: promo.flashDiscountText,
    flashSavedAmount: promo.flashSavedAmount,
    hotScore: product.hotScore,
  };
}

// 1. 三级分类接口
app.get('/api/product/getBaseCategoryList', (req, res) => {
  res.json(ok(categoryList));
});

// 品牌视觉元信息映射（用于动态品牌墙配色，未命中时自动分配协调色板）
const BRAND_VISUAL_META = {
  1: { enName: 'Apple', accent: '#1d1d1f' },
  2: { enName: 'HUAWEI', accent: '#cf0a2c' },
  3: { enName: 'Xiaomi', accent: '#ff6700' },
  4: { enName: 'SAMSUNG', accent: '#1428a0' },
  5: { enName: 'OPPO', accent: '#046a38' },
  6: { enName: 'vivo', accent: '#415fff' },
  7: { enName: 'Midea', accent: '#0092d8' },
  8: { enName: 'Haier', accent: '#005aaa' },
  9: { enName: 'Lenovo', accent: '#e2231a' },
  10: { enName: 'YANXUAN', accent: '#b4282d' },
  11: { enName: 'ROYAL CANIN', accent: '#e2001a' },
  12: { enName: 'J.ZAO', accent: '#ff0f23' },
};
const FALLBACK_BRAND_ACCENTS = ['#2563eb', '#0f766e', '#7c3aed', '#b45309', '#be123c', '#334155'];

// 1.1 首屏主轮播数据（基于当前在售目录与实时优惠动态生成主图与统计）
app.get('/api/banners', (req, res) => {
  const flashSale = getHourlyFlashSale(products, Date.now());
  const byHotDesc = (a, b) => Number(b.hotScore || 0) - Number(a.hotScore || 0);

  const subsidyPool = products
    .filter((p) => evaluateNationalSubsidy(p).subsidyEligible)
    .sort(byHotDesc);
  const subsidyPc = subsidyPool.find((p) => Number(p.category1Id) === 3) || subsidyPool[0];
  const subsidyAppliance =
    subsidyPool.find((p) => Number(p.category1Id) === 2 && (!subsidyPc || p.id !== subsidyPc.id)) ||
    subsidyPool[1] ||
    subsidyPc;

  const phonePool = products.filter((p) => Number(p.category2Id) === 101).sort(byHotDesc);
  const phoneHighlights = Array.from(new Set(phonePool.map((p) => p.tmName))).slice(0, 4);

  const petPool = products.filter((p) => Number(p.category1Id) === 15).sort(byHotDesc);
  const petBrands = Array.from(new Set(petPool.map((p) => p.tmName))).slice(0, 4);

  const fallbackImg = (products[0] && products[0].defaultImg) || '/api/static/products/laptop_macbook.jpg';

  const banners = [
    {
      id: 'b-subsidy',
      eyebrow: '官方消费品以旧换新',
      title: '国家补贴 15% 至高立减 ¥1500',
      subtitle: `在售 ${subsidyPool.length} 款享国补 · 一级能效大家电/电脑补 15%，手机平板至高减 ¥500`,
      ctaText: '进入国补会场',
      theme: 'emerald',
      imgUrl: (subsidyPc && subsidyPc.defaultImg) || fallbackImg,
      secondaryImgUrl: (subsidyAppliance && subsidyAppliance.defaultImg) || fallbackImg,
      route: { name: 'search', query: { subsidy: '1', categoryName: '国家补贴' } },
    },
    {
      id: 'b-flash',
      eyebrow: `整点换新 · ${flashSale.slotLabel}`,
      title: '今日必抢 8.8–9.6 折限时直降',
      subtitle: `本场精选 ${flashSale.items.length} 款热卖好物，每小时自动切换并实时同步购物车结算价`,
      ctaText: '立即抢购',
      theme: 'crimson',
      imgUrl: (flashSale.items[0] && flashSale.items[0].product.defaultImg) || fallbackImg,
      secondaryImgUrl: (flashSale.items[1] && flashSale.items[1].product.defaultImg) || fallbackImg,
      route: { name: 'search', query: { flash: '1', categoryName: '今日必抢' } },
    },
    {
      id: 'b-phone',
      eyebrow: '旗舰数码通讯',
      title: '5G 影像旗舰 多版本直供',
      subtitle: `${phoneHighlights.join(' · ') || '全品牌旗舰'} 等 ${phonePool.length} 款现货速发`,
      ctaText: '逛手机通讯',
      theme: 'indigo',
      imgUrl: (phonePool[0] && phonePool[0].defaultImg) || fallbackImg,
      secondaryImgUrl: (phonePool[1] && phonePool[1].defaultImg) || (phonePool[0] && phonePool[0].defaultImg) || fallbackImg,
      route: { name: 'search', query: { category2Id: 101, categoryName: '手机通讯' } },
    },
    {
      id: 'b-pet',
      eyebrow: '品质萌宠生活',
      title: '高蛋白全价猫粮 · 幼犬主粮囤货季',
      subtitle: `${petBrands.join(' · ') || '精选萌宠品牌'} 共 ${petPool.length} 款多规格阶梯特惠`,
      ctaText: '进入宠物专场',
      theme: 'amber',
      imgUrl: (petPool[0] && petPool[0].defaultImg) || fallbackImg,
      secondaryImgUrl: (petPool[1] && petPool[1].defaultImg) || (petPool[0] && petPool[0].defaultImg) || fallbackImg,
      route: { name: 'search', query: { category1Id: 15, categoryName: '宠物生活' } },
    },
  ];
  res.json(ok(banners));
});

// 1.15 真实品牌精选墙数据（按当前在售商品实时聚合，自动过滤无在售商品的品牌）
app.get('/api/brands', (req, res) => {
  const brandStats = new Map();
  products.forEach((p) => {
    const tmId = Number(p.tmId || 0);
    if (!tmId) return;
    const prev = brandStats.get(tmId) || {
      tmId,
      tmName: p.tmName,
      count: 0,
      hotTotal: 0,
    };
    prev.count += 1;
    prev.hotTotal += Number(p.hotScore || 0);
    brandStats.set(tmId, prev);
  });

  const data = Array.from(brandStats.values())
    .sort((a, b) => b.count - a.count || b.hotTotal - a.hotTotal)
    .slice(0, 10)
    .map((b, idx) => {
      const meta = BRAND_VISUAL_META[b.tmId] || {
        enName: b.tmName.toUpperCase(),
        accent: FALLBACK_BRAND_ACCENTS[idx % FALLBACK_BRAND_ACCENTS.length],
      };
      return {
        tmId: b.tmId,
        tmName: b.tmName,
        enName: meta.enName,
        accent: meta.accent,
        count: b.count,
        trademarkValue: `${b.tmId}:${b.tmName}`,
      };
    });

  res.json(ok(data));
});

// 1.18 搜索实时联想建议接口
app.get('/api/suggest', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  if (!q) {
    return res.json(ok([]));
  }

  const results = [];

  // 匹配三级分类
  categoryList.forEach((c1) => {
    (c1.categoryChild || []).forEach((c2) => {
      (c2.categoryChild || []).forEach((c3) => {
        if (c3.categoryName.toLowerCase().includes(q) && results.length < 3) {
          results.push({
            type: 'category',
            label: c3.categoryName,
            sub: `${c1.categoryName} / ${c2.categoryName}`,
            query: { category3Id: c3.categoryId, categoryName: c3.categoryName },
          });
        }
      });
    });
  });

  // 匹配在售品牌（实时聚合，自动包含后台新增品牌并隐藏已全下架品牌）
  const liveBrandMap = new Map();
  products.forEach((p) => {
    const id = Number(p.tmId || 0);
    if (id && !liveBrandMap.has(id)) {
      liveBrandMap.set(id, { tmId: id, tmName: p.tmName });
    }
  });
  liveBrandMap.forEach((tm) => {
    if (tm.tmName.toLowerCase().includes(q) && results.length < 5) {
      results.push({
        type: 'brand',
        label: tm.tmName,
        sub: '品牌直达',
        query: { trademark: `${tm.tmId}:${tm.tmName}` },
      });
    }
  });

  // 匹配商品
  products.forEach((p) => {
    if (
      results.length < 8 &&
      (p.title.toLowerCase().includes(q) ||
        p.tmName.toLowerCase().includes(q) ||
        p.category3Name.toLowerCase().includes(q))
    ) {
      results.push({
        type: 'product',
        label: p.title,
        sub: `¥${p.price}`,
        skuId: p.id,
      });
    }
  });

  res.json(ok(results));
});

// 1.19 搜索框下方动态推荐词（随机大类 / 按搜索偏好与当前商品动态切换品牌）
function pickRandomCategories(limit = 7) {
  const pool = categoryList.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, limit).map((c) => ({
    label: c.categoryName,
    kind: 'category',
    query: { category1Id: String(c.categoryId), categoryName: c.categoryName },
  }));
}

function extractDistinctBrands(list, scopeQuery = {}, scopeKeyword = '', limit = 7) {
  const map = new Map();
  list
    .slice()
    .sort((a, b) => b.hotScore - a.hotScore)
    .forEach((p) => {
      if (!map.has(p.tmId)) {
        map.set(p.tmId, {
          label: p.tmName,
          kind: 'brand',
          keyword: scopeKeyword || undefined,
          query: { ...scopeQuery, trademark: `${p.tmId}:${p.tmName}` },
        });
      }
    });
  return Array.from(map.values()).slice(0, limit);
}

function matchProductsByKeyword(kwRaw) {
  const kw = String(kwRaw || '').trim().toLowerCase();
  if (!kw) return [];
  const primary = products.filter((item) => item.category3Name.toLowerCase().includes(kw));
  // 若关键词直接命中三级核心品类（如“手机”命中智能手机/5G手机/拍照手机/游戏手机），优先排除配件干扰，确保品牌精准
  if (primary.length >= 2) {
    return primary;
  }
  return products.filter(
    (item) =>
      item.title.toLowerCase().includes(kw) ||
      item.skuDesc.toLowerCase().includes(kw) ||
      item.tmName.toLowerCase().includes(kw) ||
      item.category1Name.toLowerCase().includes(kw) ||
      item.category2Name.toLowerCase().includes(kw) ||
      item.category3Name.toLowerCase().includes(kw)
  );
}

function getPeerGroupForProduct(product) {
  // 手机四类（智能/5G/拍照/游戏手机）同属「手机通讯」，合并提取竞品品牌（苹果/华为/小米/三星/OPPO/vivo）
  if (Number(product.category2Id) === 101) {
    return {
      list: products.filter((p) => Number(p.category2Id) === 101),
      scopeQuery: { category2Id: '101', categoryName: '手机通讯' },
    };
  }
  return {
    list: products.filter((p) => Number(p.category3Id) === Number(product.category3Id)),
    scopeQuery: {
      category3Id: String(product.category3Id),
      categoryName: product.category3Name,
    },
  };
}

function getTopStoreBrands(limit = 7) {
  const scoreByBrand = new Map();
  products.forEach((p) => {
    const tmId = Number(p.tmId || 0);
    if (!tmId) return;
    const prev = scoreByBrand.get(tmId) || { tmId, tmName: p.tmName, hot: 0 };
    prev.hot += Number(p.hotScore || 0);
    scoreByBrand.set(tmId, prev);
  });
  return Array.from(scoreByBrand.values())
    .sort((a, b) => b.hot - a.hot)
    .slice(0, limit)
    .map((t) => ({
      label: t.tmName,
      kind: 'brand',
      query: { trademark: `${t.tmId}:${t.tmName}` },
    }));
}

// 1.185 账号维度搜索历史与高频搜索意图接口（不同账号完全隔离）
app.get('/api/user/search-prefs', (req, res) => {
  const user = getAuthUser(req);
  if (!user) {
    return res.json(ok({ history: [], topKeyword: '', topCount: 0 }));
  }
  const prefs = ensureSearchPrefs(user.id);
  const { topKeyword, topCount } = getTopIntentFromPrefs(prefs);
  res.json(ok({ history: prefs.history, topKeyword, topCount }));
});

app.post('/api/user/search-prefs', (req, res) => {
  const user = getAuthUser(req);
  const kw = String((req.body && req.body.keyword) || '').trim();
  if (!user || !kw) {
    return res.json(ok({ history: [], topKeyword: '', topCount: 0 }));
  }
  const prefs = ensureSearchPrefs(user.id);
  prefs.history = [kw, ...prefs.history.filter((x) => x !== kw)].slice(0, 8);
  const prev = prefs.freq[kw] || { count: 0, lastAt: 0 };
  prefs.freq[kw] = { count: prev.count + 1, lastAt: Date.now() };
  saveDb(db);
  const { topKeyword, topCount } = getTopIntentFromPrefs(prefs);
  res.json(ok({ history: prefs.history, topKeyword, topCount }));
});

app.delete('/api/user/search-prefs', (req, res) => {
  const user = getAuthUser(req);
  if (user) {
    db.searchPrefs[String(user.id)] = { history: [], freq: {} };
    saveDb(db);
  }
  res.json(ok({ history: [], topKeyword: '', topCount: 0 }));
});

app.get('/api/hot-words', (req, res) => {
  const mode = String(req.query.mode || 'default');
  const skuId = Number(req.query.skuId || 0);
  const keyword = String(req.query.keyword || '').trim();
  const c1 = Number(req.query.category1Id || 0);
  const c2 = Number(req.query.category2Id || 0);
  const c3 = Number(req.query.category3Id || 0);

  // 登录态严格读取当前账号自己的后端高频偏好，绝不混用游客或其他账号的本地缓存
  const authUser = getAuthUser(req);
  let topKeyword = '';
  let topCount = 0;
  if (authUser) {
    const prefs = ensureSearchPrefs(authUser.id);
    const top = getTopIntentFromPrefs(prefs);
    topKeyword = top.topKeyword;
    topCount = top.topCount;
  } else {
    topKeyword = String(req.query.topKeyword || '').trim();
    topCount = Number(req.query.topCount || 0);
  }

  // 1. 商品详情场景：查同品类品牌数；>=2 推荐品牌，仅 1 个品牌则回落随机商品大类
  if (mode === 'product' && skuId) {
    const product = products.find((p) => p.id === skuId);
    if (product) {
      const { list, scopeQuery } = getPeerGroupForProduct(product);
      const brands = extractDistinctBrands(list, scopeQuery);
      if (brands.length >= 2) {
        return res.json(ok({ mode: 'brand', items: brands }));
      }
    }
    return res.json(ok({ mode: 'category', items: pickRandomCategories(7) }));
  }

  // 2. 分类浏览场景：同分类 >=2 品牌则推荐品牌，仅 1 个品牌则回落随机大类
  if (mode === 'category' && (c1 || c2 || c3)) {
    let list = products.slice();
    let scopeQuery = {};
    if (c3) {
      if ([1001, 1002, 1003, 1004].includes(c3)) {
        list = products.filter((p) => Number(p.category2Id) === 101);
        scopeQuery = { category2Id: '101', categoryName: '手机通讯' };
      } else {
        list = products.filter((p) => Number(p.category3Id) === c3);
        const sample = list[0];
        scopeQuery = sample
          ? { category3Id: String(c3), categoryName: sample.category3Name }
          : { category3Id: String(c3) };
      }
    } else if (c2) {
      list = products.filter((p) => Number(p.category2Id) === c2);
      const sample = list[0];
      scopeQuery = sample
        ? { category2Id: String(c2), categoryName: sample.category2Name }
        : { category2Id: String(c2) };
    } else if (c1) {
      list = products.filter((p) => Number(p.category1Id) === c1);
      const sample = list[0];
      scopeQuery = sample
        ? { category1Id: String(c1), categoryName: sample.category1Name }
        : { category1Id: String(c1) };
    }
    const brands = extractDistinctBrands(list, scopeQuery);
    if (brands.length >= 2) {
      return res.json(ok({ mode: 'brand', items: brands }));
    }
    return res.json(ok({ mode: 'category', items: pickRandomCategories(7) }));
  }

  // 3. 搜索提交场景：根据搜索词匹配到的商品品牌推荐，仅 1 个品牌则回落随机大类
  if (mode === 'search' && keyword) {
    const matched = matchProductsByKeyword(keyword);
    const brands = extractDistinctBrands(matched, {}, keyword);
    if (brands.length >= 2) {
      return res.json(ok({ mode: 'brand', items: brands }));
    }
    return res.json(ok({ mode: 'category', items: pickRandomCategories(7) }));
  }

  // 4. 点进搜索框场景：优先推荐高频搜索词对应的品牌，其次当前商品/分类品牌，否则推荐全站热门品牌
  if (mode === 'focus') {
    if (topKeyword) {
      const matched = matchProductsByKeyword(topKeyword);
      const brands = extractDistinctBrands(matched, {}, topKeyword);
      if (brands.length >= 2) {
        return res.json(ok({ mode: 'brand', items: brands }));
      }
    }
    if (skuId) {
      const product = products.find((p) => p.id === skuId);
      if (product) {
        const { list, scopeQuery } = getPeerGroupForProduct(product);
        const brands = extractDistinctBrands(list, scopeQuery);
        if (brands.length >= 2) {
          return res.json(ok({ mode: 'brand', items: brands }));
        }
      }
    }
    return res.json(ok({ mode: 'brand', items: getTopStoreBrands(7) }));
  }

  // 5. 默认场景：若客户高频多次搜索某品类（>=2 次且有多个品牌）则直接推荐该品类品牌，否则随机商品大类
  if (topKeyword && topCount >= 2) {
    const matched = matchProductsByKeyword(topKeyword);
    const brands = extractDistinctBrands(matched, {}, topKeyword);
    if (brands.length >= 2) {
      return res.json(ok({ mode: 'brand', items: brands }));
    }
  }
  return res.json(ok({ mode: 'category', items: pickRandomCategories(7) }));
});

// 1.2 首页楼层（家用电器 / 手机通讯）真实商品与分类导航数据（下架/改名自动联动补位）
function toFloorShortTitle(title) {
  const clean = String(title || '').trim();
  return clean.length > 26 ? `${clean.slice(0, 26)}…` : clean;
}

function createFloorPicker(pool, flashSale) {
  const usedIds = new Set();
  const sortedPool = pool
    .slice()
    .sort((a, b) => Number(b.hotScore || 0) - Number(a.hotScore || 0));

  return function pick(preferredSkuId) {
    let product = products.find(
      (p) => Number(p.id) === Number(preferredSkuId) && !usedIds.has(p.id)
    );
    if (!product) {
      product = sortedPool.find((p) => !usedIds.has(p.id));
    }
    if (!product) {
      product = products.find((p) => !usedIds.has(p.id));
    }
    if (!product) return null;
    usedIds.add(product.id);
    const promo = getProductPromo(product, flashSale);
    return {
      skuId: product.id,
      title: product.title,
      shortTitle: toFloorShortTitle(product.title),
      imgUrl: product.defaultImg,
      price: promo.finalPrice,
      originalPrice: promo.originalPrice,
      stock: Number(product.stock ?? 0),
      subsidyEligible: promo.subsidyEligible,
      subsidyAmount: promo.subsidyAmount,
      isFlashSale: promo.isFlashSale,
      flashDiscountText: promo.flashDiscountText,
    };
  };
}

app.get('/api/floor', (req, res) => {
  const flashSale = getHourlyFlashSale(products, Date.now());
  const pickAppliance = createFloorPicker(
    products.filter((p) => Number(p.category1Id) === 2),
    flashSale
  );
  const pickPhone = createFloorPicker(
    products.filter((p) => Number(p.category1Id) === 1),
    flashSale
  );

  const floors = [
    {
      id: '001',
      name: '家用电器',
      titleQuery: { category1Id: 2, categoryName: '家用电器' },
      navList: [
        { text: '全部家电', query: { category1Id: 2, categoryName: '家用电器' } },
        { text: '家电国补', subsidy: true, query: { category1Id: 2, subsidy: '1', categoryName: '家电国补' } },
        { text: '大家电', query: { category2Id: 201, categoryName: '大家电' } },
        { text: '生活电器', query: { category2Id: 202, categoryName: '生活电器' } },
        { text: '4K电视', query: { category3Id: 2001, categoryName: '4K电视' } },
        { text: '滚筒洗衣机', query: { category3Id: 2002, categoryName: '滚筒洗衣机' } },
        { text: '变频空调', query: { category3Id: 2003, categoryName: '变频空调' } },
        { text: '双开门冰箱', query: { category3Id: 2004, categoryName: '双开门冰箱' } },
      ],
      keywords: [
        { text: '家电国补', subsidy: true, query: { category1Id: 2, subsidy: '1', categoryName: '家电国补' } },
        { text: '4K电视', query: { category3Id: 2001, categoryName: '4K电视' } },
        { text: '滚筒洗衣机', query: { category3Id: 2002, categoryName: '滚筒洗衣机' } },
        { text: '双开门冰箱', query: { category3Id: 2004, categoryName: '双开门冰箱' } },
        { text: '空气净化器', query: { category3Id: 2005, categoryName: '空气净化器' } },
        { text: '电热水器', query: { category3Id: 2007, categoryName: '电热水器' } },
      ],
      leftProduct: pickAppliance(12),
      carouselList: [pickAppliance(9), pickAppliance(64), pickAppliance(66)].filter(Boolean),
      gridLeft: [pickAppliance(10), pickAppliance(13)].filter(Boolean),
      bigProduct: pickAppliance(63),
      gridRight: [pickAppliance(11), pickAppliance(65)].filter(Boolean),
    },
    {
      id: '002',
      name: '手机通讯',
      titleQuery: { category2Id: 101, categoryName: '手机通讯' },
      navList: [
        { text: '全部手机', query: { category2Id: 101, categoryName: '手机通讯' } },
        { text: '手机国补', subsidy: true, query: { category2Id: 101, subsidy: '1', categoryName: '手机国补' } },
        { text: '智能手机', query: { category3Id: 1001, categoryName: '智能手机' } },
        { text: '5G手机', query: { category3Id: 1002, categoryName: '5G手机' } },
        { text: '拍照手机', query: { category3Id: 1003, categoryName: '拍照手机' } },
        { text: '游戏手机', query: { category3Id: 1004, categoryName: '游戏手机' } },
        { text: '手机配件', query: { category2Id: 102, categoryName: '手机配件' } },
      ],
      keywords: [
        { text: '手机国补', subsidy: true, query: { category2Id: 101, subsidy: '1', categoryName: '手机国补' } },
        { text: '智能手机', query: { category3Id: 1001, categoryName: '智能手机' } },
        { text: '拍照手机', query: { category3Id: 1003, categoryName: '拍照手机' } },
        { text: '蓝牙耳机', query: { category3Id: 1005, categoryName: '蓝牙耳机' } },
        { text: '充电宝', query: { category3Id: 1006, categoryName: '充电宝' } },
        { text: '数据线', query: { category3Id: 1007, categoryName: '数据线' } },
      ],
      leftProduct: pickPhone(8),
      carouselList: [pickPhone(1), pickPhone(5), pickPhone(6)].filter(Boolean),
      gridLeft: [pickPhone(3), pickPhone(4)].filter(Boolean),
      bigProduct: pickPhone(2),
      gridRight: [pickPhone(7), pickPhone(59)].filter(Boolean),
    },
  ];

  res.json(ok(floors));
});

// 1.5 今日必抢（1小时一换随机轻度折扣商品接口）
app.get('/api/flash-sale', (req, res) => {
  const flashSale = getHourlyFlashSale(products, Date.now());
  const goodsList = flashSale.items.map(({ product }) => formatGoodsCard(product, flashSale));
  res.json(
    ok({
      slotId: flashSale.slotId,
      slotStartTime: flashSale.slotStartTime,
      slotEndTime: flashSale.slotEndTime,
      slotLabel: flashSale.slotLabel,
      serverTime: flashSale.serverTime,
      goodsList,
    })
  );
});

// 2. 商品搜索列表接口
app.post('/api/list', (req, res) => {
  const {
    category1Id,
    category2Id,
    category3Id,
    categoryName,
    keyword,
    subsidy,
    flash,
    order = '1:desc',
    pageNo = 1,
    pageSize = 10,
    props = [],
    trademark = '',
  } = req.body || {};

  const flashSale = getHourlyFlashSale(products, Date.now());
  const isSubsidyOnly = subsidy === true || subsidy === '1' || subsidy === 1 || categoryName === '国家补贴';
  const isFlashOnly = flash === true || flash === '1' || flash === 1 || categoryName === '今日必抢';

  let list = products.slice();

  if (isSubsidyOnly) {
    list = list.filter((item) => evaluateNationalSubsidy(item).subsidyEligible);
  }
  if (isFlashOnly) {
    list = list.filter((item) => flashSale.itemMap.has(item.id));
  }
  if (category1Id || category2Id || category3Id) {
    list = list.filter((item) => {
      if (category3Id && Number(item.category3Id) !== Number(category3Id)) return false;
      if (category2Id && Number(item.category2Id) !== Number(category2Id)) return false;
      if (category1Id && Number(item.category1Id) !== Number(category1Id)) return false;
      return true;
    });
  }
  if (keyword && String(keyword).trim()) {
    const kw = String(keyword).trim().toLowerCase();
    list = list.filter(
      (item) =>
        item.title.toLowerCase().includes(kw) ||
        item.skuDesc.toLowerCase().includes(kw) ||
        item.tmName.toLowerCase().includes(kw) ||
        item.category1Name.toLowerCase().includes(kw) ||
        item.category2Name.toLowerCase().includes(kw) ||
        item.category3Name.toLowerCase().includes(kw)
    );
  }

  const brandMap = new Map();
  list.forEach((item) => {
    if (!brandMap.has(item.tmId)) {
      brandMap.set(item.tmId, { tmId: item.tmId, tmName: item.tmName });
    }
  });
  // 始终基于当前在售结果动态聚合品牌，确保后台新增品牌立即出现、全下架品牌自动隐藏
  const dynamicTrademarks = Array.from(brandMap.values());
  const dynamicAttrs = getAttrsForCategory(category1Id, list);

  if (trademark && String(trademark).trim()) {
    const [tmIdStr, tmName] = String(trademark).split(':');
    list = list.filter(
      (item) =>
        (tmIdStr && Number(item.tmId) === Number(tmIdStr)) ||
        (tmName && item.tmName === tmName)
    );
  }

  if (Array.isArray(props) && props.length > 0) {
    props.forEach((propStr) => {
      const [attrId, attrValue] = String(propStr).split(':');
      if (attrId && attrValue) {
        const key = `${attrId}:${attrValue}`;
        list = list.filter(
          (item) =>
            item.attrs.includes(key) ||
            item.title.includes(attrValue) ||
            item.skuDesc.includes(attrValue)
        );
      }
    });
  }

  const enriched = list.map((item) => ({
    item,
    promo: getProductPromo(item, flashSale),
  }));

  const [sortField, sortDir] = String(order || '1:desc').split(':');
  const asc = sortDir === 'asc';
  enriched.sort((a, b) => {
    const av = sortField === '2' ? a.promo.finalPrice : a.item.hotScore;
    const bv = sortField === '2' ? b.promo.finalPrice : b.item.hotScore;
    return asc ? av - bv : bv - av;
  });

  const safePageSize = Math.max(1, Number(pageSize) || 10);
  const total = enriched.length;
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const safePageNo = Math.min(Math.max(1, Number(pageNo) || 1), totalPages);
  const start = (safePageNo - 1) * safePageSize;
  const goodsList = enriched.slice(start, start + safePageSize).map(({ item }) => formatGoodsCard(item, flashSale));

  res.json(
    ok({
      trademarkList: dynamicTrademarks,
      attrsList: dynamicAttrs,
      goodsList,
      total,
      pageSize: safePageSize,
      pageNo: safePageNo,
      totalPages,
      flashMeta: {
        slotId: flashSale.slotId,
        slotStartTime: flashSale.slotStartTime,
        slotEndTime: flashSale.slotEndTime,
        slotLabel: flashSale.slotLabel,
        serverTime: flashSale.serverTime,
      },
    })
  );
});

function formatDaysAgo(days) {
  const d = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// 3. 商品详情接口（分版本阶梯定价 + 规格参数 + 真实持久化评价 + 同类推荐）
function buildProductSpecsAndReviews(product) {
  const specs = [
    { label: '品牌', value: product.tmName },
    { label: '所属类目', value: `${product.category1Name} / ${product.category2Name} / ${product.category3Name}` },
    { label: product.saleAttr1Name || '可选外观', value: (product.colors || []).join('、') },
    { label: product.saleAttr2Name || '可选版本', value: (product.versions || []).join('、') },
    { label: '核心卖点', value: product.skuDesc },
    { label: '发货与质保', value: '自营仓直发 · 7 天无理由退换 · 正品全国联保' },
  ];

  const defaultSpec = resolveProductSpec(product);
  const buyers = ['林**晨', '周**宇', '陈**宁', '王**然'];
  const templates = [
    `物流次日达，${product.tmName}正品包装完好，做工质感很扎实，实际体验超出预期。`,
    `对比了几家最终在戏说商城入手，叠加优惠后性价比非常高，${product.category3Name}里体验很稳。`,
    `已经用了一周，细节处理和参数表现都与页面描述一致，家人朋友看了也准备回购。`,
  ];

  const seedList = templates.map((content, idx) => ({
    id: product.id * 10 + idx + 1,
    user: buyers[(product.id + idx) % buyers.length],
    rating: idx === 2 && product.id % 3 === 0 ? 4 : 5,
    spec: defaultSpec.specLabel,
    date: formatDaysAgo(2 + idx * 4 + (product.id % 3)),
    content,
    isUserReview: false,
  }));

  const userReviews = sqliteStore.getProductReviews(product.id);
  const seedBaseCount = 120 + product.id * 17;
  const seedBaseRate = (96 + (product.id % 4)) / 100;
  const seedGoodCount = Math.round(seedBaseCount * seedBaseRate);
  const userGoodCount = userReviews.filter((r) => Number(r.rating) >= 4).length;
  const totalCount = seedBaseCount + userReviews.length;
  const goodRatePct = Math.round(((seedGoodCount + userGoodCount) / Math.max(1, totalCount)) * 100);

  const reviews = {
    goodRate: `${Math.min(100, Math.max(0, goodRatePct))}%`,
    totalCount,
    list: [...userReviews, ...seedList],
  };

  return { specs, reviews };
}

function evaluateReviewEligibility(user, skuId) {
  if (!user) {
    return {
      canReview: false,
      reason: 'guest',
      message: '登录后购买并确认收货即可发表评价',
    };
  }
  const userOrders = Array.isArray(db.orders && db.orders[String(user.id)])
    ? db.orders[String(user.id)]
    : [];
  const completedCount = userOrders.filter(
    (o) =>
      o.status === 'completed' &&
      Array.isArray(o.items) &&
      o.items.some((it) => Number(it.skuId) === Number(skuId))
  ).length;

  if (completedCount <= 0) {
    return {
      canReview: false,
      reason: 'not_purchased',
      message: '购买该商品并确认收货后即可发表真实评价',
    };
  }

  const reviewedCount = sqliteStore.countUserProductReviews(user.id, skuId);
  if (reviewedCount >= completedCount) {
    return {
      canReview: false,
      reason: 'already_reviewed',
      message: '您已评价过已收货的该商品，再次购买确认收货后可继续追评',
    };
  }

  return {
    canReview: true,
    reason: 'eligible',
    message: '',
  };
}

app.get('/api/item/:skuId', (req, res) => {
  const skuId = Number(req.params.skuId);
  const product = products.find((p) => p.id === skuId);
  if (!product) {
    return res.json(fail(201, '商品不存在'));
  }
  const user = getAuthUser(req);
  const flashSale = getHourlyFlashSale(products, Date.now());
  const detail = buildSkuDetail(product);
  const { defaultSpecKey, defaultEntry, priceMatrix } = buildDetailPricing(
    product,
    detail,
    flashSale,
    getProductPromo
  );

  detail.skuInfo = {
    ...detail.skuInfo,
    ...defaultEntry,
    stock: Number(product.stock ?? 0),
    defaultSpecKey,
    priceMatrix,
  };

  const { specs, reviews } = buildProductSpecsAndReviews(product);
  const sameCat = products.filter((p) => p.id !== product.id && p.category1Id === product.category1Id);
  const relatedGoods = sameCat
    .sort((a, b) => Number(b.category2Id === product.category2Id) - Number(a.category2Id === product.category2Id) || b.hotScore - a.hotScore)
    .slice(0, 4)
    .map((p) => formatGoodsCard(p, flashSale));

  res.json(
    ok({
      ...detail,
      specs,
      reviews,
      relatedGoods,
      isFavorited: user ? sqliteStore.isProductFavorited(user.id, skuId) : false,
      reviewEligibility: evaluateReviewEligibility(user, skuId),
    })
  );
});

// 3.5 提交商品评价（需已完成收货订单 + 防重复刷评 + 写入 SQLite 持久化）
app.post('/api/item/:skuId/reviews', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.json(fail(208, '请先登录后发表评价'));
  const skuId = Number(req.params.skuId);
  const product = products.find((p) => p.id === skuId);
  if (!product) return res.json(fail(201, '商品不存在或已下架'));

  const eligibility = evaluateReviewEligibility(user, skuId);
  if (!eligibility.canReview) {
    return res.json(fail(201, eligibility.message || '暂不满足评价条件'));
  }

  const rating = Number((req.body && req.body.rating) || 5);
  const content = String((req.body && req.body.content) || '').trim();
  const spec = String((req.body && req.body.spec) || '').trim() || resolveProductSpec(product).specLabel;

  if (Number.isNaN(rating) || rating < 1 || rating > 5) {
    return res.json(fail(201, '请选择 1–5 星评分'));
  }
  if (content.length < 2 || content.length > 500) {
    return res.json(fail(201, '评价内容需在 2–500 字之间'));
  }

  sqliteStore.insertProductReview({
    skuId: product.id,
    userId: user.id,
    userName: user.nickName || user.name || user.phone,
    rating: Math.round(rating),
    spec,
    content,
  });

  const { reviews } = buildProductSpecsAndReviews(product);
  res.json(
    ok({
      reviews,
      reviewEligibility: evaluateReviewEligibility(user, skuId),
    })
  );
});

// 3.8 商品收藏夹接口（需登录，按账号独立持久化至 SQLite）
app.get('/api/favorites', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.json(fail(208, '请先登录账号'));
  const favRows = sqliteStore.getUserFavoriteIds(user.id);
  const allLive = getLiveProducts({ includeOffShelf: true });
  const prodMap = new Map(allLive.map((p) => [Number(p.id), p]));
  const flashSale = getHourlyFlashSale(products, Date.now());

  const list = favRows
    .map(({ skuId, createdAt }) => {
      const prod = prodMap.get(Number(skuId));
      if (!prod) return null;
      const isOnShelf = prod.status !== 'off';
      const promo = getProductPromo(prod, isOnShelf ? flashSale : null);
      return {
        skuId: prod.id,
        title: prod.title,
        skuDesc: prod.skuDesc,
        defaultImg: prod.defaultImg,
        price: promo.finalPrice,
        originalPrice: promo.originalPrice,
        stock: Math.max(0, Number(prod.stock ?? 0)),
        isAvailable: isOnShelf,
        subsidyEligible: isOnShelf && promo.subsidyEligible,
        subsidyAmount: isOnShelf ? promo.subsidyAmount : 0,
        isFlashSale: isOnShelf && promo.isFlashSale,
        flashDiscountText: isOnShelf ? promo.flashDiscountText : '',
        createdAt,
      };
    })
    .filter(Boolean);

  res.json(ok(list));
});

app.post('/api/favorites/:skuId', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.json(fail(208, '请先登录后收藏商品'));
  const skuId = Number(req.params.skuId);
  const prod = getLiveProducts({ includeOffShelf: true }).find((p) => Number(p.id) === skuId);
  if (!prod) return res.json(fail(201, '商品不存在'));
  sqliteStore.addFavorite(user.id, skuId);
  res.json(ok({ skuId, isFavorited: true }));
});

app.delete('/api/favorites/:skuId', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.json(fail(208, '请先登录账号'));
  const skuId = Number(req.params.skuId);
  sqliteStore.removeFavorite(user.id, skuId);
  res.json(ok({ skuId, isFavorited: false }));
});

// 4. 加入购物车 / 修改购物车商品数量（需登录，支持同商品多规格独立共存）
app.post('/api/cart/addToCart/:skuId/:skuNum', (req, res) => {
  const user = getAuthUser(req);
  if (!user) {
    return res.json(fail(208, '请先登录账号后再加入购物车'));
  }
  const skuId = Number(req.params.skuId);
  const skuNum = Number(req.params.skuNum);
  const product = products.find((p) => p.id === skuId);
  if (!product || Number.isNaN(skuNum)) {
    return res.json(fail(201, '参数无效'));
  }

  const { colorName, versionName, cartItemId } = req.body || {};
  const flashSale = getHourlyFlashSale(products, Date.now());
  const key = getUserCartKey(user);
  const cart = ensureCart(key);

  let existing = null;
  if (cartItemId) {
    existing = cart.find((item) => Number(item.id) === Number(cartItemId));
  }

  const spec = existing && !colorName && !versionName
    ? resolveProductSpec(product, existing.colorName, existing.versionName)
    : resolveProductSpec(product, colorName, versionName);

  if (!existing) {
    existing = cart.find(
      (item) => Number(item.skuId) === skuId && (item.specKey || '') === spec.specKey
    );
  }

  const promo = getProductPromo({ ...product, price: spec.originalPrice }, flashSale);
  const availableStock = Math.max(0, Number(product.stock ?? 0));
  const otherSpecsQty = cart.reduce((sum, item) => {
    if (Number(item.skuId) !== skuId) return sum;
    if (existing && Number(item.id) === Number(existing.id)) return sum;
    return sum + Math.max(0, Number(item.skuNum || 0));
  }, 0);

  if (skuNum > 0 && availableStock <= 0) {
    return res.json(fail(201, `「${product.title}」当前暂时缺货`));
  }

  if (existing) {
    const nextNum = Math.max(1, Number(existing.skuNum) + skuNum);
    if (skuNum > 0 && nextNum + otherSpecsQty > availableStock) {
      const remainForSpec = Math.max(0, availableStock - otherSpecsQty);
      const msg =
        otherSpecsQty > 0
          ? `库存不足，该商品库存共 ${availableStock} 件（购物车中其他规格已选 ${otherSpecsQty} 件，本规格最多可选 ${remainForSpec} 件）`
          : `库存不足，当前最多可购买 ${availableStock} 件`;
      return res.json(fail(201, msg));
    }
    existing.skuNum = nextNum;
    existing.colorName = spec.colorName;
    existing.versionName = spec.versionName;
    existing.specKey = spec.specKey;
    existing.specLabel = spec.specLabel;
    existing.skuPrice = promo.finalPrice;
  } else if (skuNum > 0) {
    if (skuNum + otherSpecsQty > availableStock) {
      const remainForSpec = Math.max(0, availableStock - otherSpecsQty);
      const msg =
        otherSpecsQty > 0
          ? `库存不足，该商品库存共 ${availableStock} 件（购物车中其他规格已选 ${otherSpecsQty} 件，本规格最多可加 ${remainForSpec} 件）`
          : `库存不足，当前仅剩 ${availableStock} 件`;
      return res.json(fail(201, msg));
    }
    cart.push({
      id: nextCartItemId(),
      skuId: product.id,
      skuName: product.title,
      imgUrl: product.defaultImg,
      colorName: spec.colorName,
      versionName: spec.versionName,
      specKey: spec.specKey,
      specLabel: spec.specLabel,
      skuPrice: promo.finalPrice,
      skuNum,
      isChecked: 1,
    });
  }

  saveDb(db);
  res.json(ok(null));
});

// 5. 获取购物车列表（需登录；按所选版本实时同步阶梯价、国补、必抢折后价、实时库存与在售态）
app.get('/api/cart/cartList', (req, res) => {
  const user = getAuthUser(req);
  if (!user) {
    return res.json(fail(208, '请先登录账号后查看购物车'));
  }
  const flashSale = getHourlyFlashSale(products, Date.now());
  const key = getUserCartKey(user);
  const cart = ensureCart(key).map((item) => {
    const product = products.find((p) => p.id === Number(item.skuId));
    if (!product) {
      return {
        ...item,
        stock: 0,
        isAvailable: false,
        unavailableReason: '商品已下架',
        isChecked: 0,
      };
    }
    const spec = resolveProductSpec(product, item.colorName, item.versionName);
    const promo = getProductPromo({ ...product, price: spec.originalPrice }, flashSale);
    const stock = Math.max(0, Number(product.stock ?? 0));
    const isAvailable = stock > 0;
    return {
      ...item,
      skuName: product.title,
      imgUrl: product.defaultImg,
      colorName: spec.colorName,
      versionName: spec.versionName,
      specKey: spec.specKey,
      specLabel: item.specLabel || spec.specLabel,
      skuPrice: promo.finalPrice,
      originalPrice: promo.originalPrice,
      stock,
      isAvailable,
      unavailableReason: isAvailable ? '' : '暂时缺货',
      isChecked: isAvailable ? item.isChecked : 0,
      subsidyEligible: promo.subsidyEligible,
      subsidyAmount: promo.subsidyAmount,
      isFlashSale: promo.isFlashSale,
      flashDiscountText: promo.flashDiscountText,
    };
  });
  res.json(ok([{ cartInfoList: cart }]));
});

// 6. 删除单个购物车商品（需登录；按 cart.id 优先，兼容 skuId）
app.delete('/api/cart/deleteCart/:targetId', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.json(fail(208, '请先登录账号'));
  const targetId = Number(req.params.targetId);
  const key = getUserCartKey(user);
  const cart = ensureCart(key);
  const hasByItemId = cart.some((item) => Number(item.id) === targetId);
  db.carts[key] = hasByItemId
    ? cart.filter((item) => Number(item.id) !== targetId)
    : cart.filter((item) => Number(item.skuId) !== targetId);
  saveDb(db);
  res.json(ok(null));
});

// 6.5 批量删除购物车商品（需登录）
app.post('/api/cart/batchDelete', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.json(fail(208, '请先登录账号'));
  const ids = Array.isArray(req.body && req.body.itemIds) ? req.body.itemIds.map(Number) : [];
  const idSet = new Set(ids);
  const key = getUserCartKey(user);
  const cart = ensureCart(key);
  db.carts[key] = cart.filter((item) => !idSet.has(Number(item.id)));
  saveDb(db);
  res.json(ok(null));
});

// 7. 修改购物车单个商品勾选状态（需登录）
app.get('/api/cart/checkCart/:targetId/:isChecked', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.json(fail(208, '请先登录账号'));
  const targetId = Number(req.params.targetId);
  const isChecked = Number(req.params.isChecked) === 1 ? 1 : 0;
  const key = getUserCartKey(user);
  const cart = ensureCart(key);
  const target =
    cart.find((item) => Number(item.id) === targetId) ||
    cart.find((item) => Number(item.skuId) === targetId);
  if (target) {
    if (isChecked === 1) {
      const product = products.find((p) => p.id === Number(target.skuId));
      if (!product || Number(product.stock ?? 0) <= 0) {
        return res.json(fail(201, '该商品已下架或暂时缺货，无法勾选结算'));
      }
    }
    target.isChecked = isChecked;
    saveDb(db);
  }
  res.json(ok(null));
});

// 7.5 批量全选 / 取消全选（需登录，自动跳过下架或缺货商品）
app.post('/api/cart/checkAll', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.json(fail(208, '请先登录账号'));
  const isChecked = Number(req.body && req.body.isChecked) === 1 ? 1 : 0;
  const key = getUserCartKey(user);
  const cart = ensureCart(key);
  cart.forEach((item) => {
    if (isChecked === 1) {
      const product = products.find((p) => p.id === Number(item.skuId));
      item.isChecked = product && Number(product.stock ?? 0) > 0 ? 1 : 0;
    } else {
      item.isChecked = 0;
    }
  });
  saveDb(db);
  res.json(ok(null));
});

// 8. 全国省市级联数据 & 收货地址管理接口
app.get('/api/regions', (req, res) => {
  res.json(ok(CHINA_REGIONS));
});

app.get('/api/addresses', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.json(fail(208, '请先登录'));
  res.json(ok(ensureAddresses(user.id)));
});

app.post('/api/addresses', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.json(fail(208, '请先登录'));
  const {
    receiver,
    phone,
    province,
    city,
    region,
    detail,
    tag = '家',
    isDefault = false,
  } = req.body || {};

  const cleanReceiver = String(receiver || '').trim();
  const cleanPhone = String(phone || '').trim();
  const cleanDetail = String(detail || '').trim();

  // 支持显式传入 province + city，也兼容按空格拆分的 region
  let cleanProvince = String(province || '').trim();
  let cleanCity = String(city || '').trim();
  if ((!cleanProvince || !cleanCity) && typeof region === 'string') {
    const parts = region.trim().split(/\s+/);
    if (parts.length >= 2) {
      cleanProvince = cleanProvince || parts[0];
      cleanCity = cleanCity || parts[1];
    }
  }

  if (!cleanReceiver) {
    return res.json(fail(201, '收货人姓名不能为空'));
  }
  if (cleanReceiver.length > 30) {
    return res.json(fail(201, '收货人姓名长度不能超过 30 个字符'));
  }
  if (!/^1[3-9]\d{9}$/.test(cleanPhone)) {
    return res.json(fail(201, '请输入正确的 11 位手机号码'));
  }
  if (!cleanProvince || !cleanCity || !isValidProvinceCity(cleanProvince, cleanCity)) {
    return res.json(fail(201, '请选择有效的收货省份和城市'));
  }
  if (cleanDetail.length < 4) {
    return res.json(fail(201, '请填写详细地址（街道门牌号至少 4 个字）'));
  }

  const list = ensureAddresses(user.id);
  const nextId = nextAddressId();
  if (isDefault) {
    list.forEach((a) => {
      a.isDefault = false;
    });
  }
  const created = {
    id: nextId,
    receiver: cleanReceiver,
    phone: cleanPhone,
    province: cleanProvince,
    city: cleanCity,
    region: `${cleanProvince} ${cleanCity}`,
    detail: cleanDetail,
    tag: String(tag || '家').trim().slice(0, 12) || '家',
    isDefault: Boolean(isDefault) || list.length === 0,
  };
  list.unshift(created);
  saveDb(db);
  res.json(ok(created));
});

app.put('/api/addresses/:id', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.json(fail(208, '请先登录'));
  const addrId = Number(req.params.id);
  const list = ensureAddresses(user.id);
  const target = list.find((a) => Number(a.id) === addrId);
  if (!target) {
    return res.json(fail(201, '收货地址不存在'));
  }

  const {
    receiver,
    phone,
    province,
    city,
    region,
    detail,
    tag = '家',
    isDefault,
  } = req.body || {};

  const cleanReceiver = String(receiver || '').trim();
  const cleanPhone = String(phone || '').trim();
  const cleanDetail = String(detail || '').trim();

  let cleanProvince = String(province || '').trim();
  let cleanCity = String(city || '').trim();
  if ((!cleanProvince || !cleanCity) && typeof region === 'string') {
    const parts = region.trim().split(/\s+/);
    if (parts.length >= 2) {
      cleanProvince = cleanProvince || parts[0];
      cleanCity = cleanCity || parts[1];
    }
  }

  if (!cleanReceiver) return res.json(fail(201, '收货人姓名不能为空'));
  if (cleanReceiver.length > 30) return res.json(fail(201, '收货人姓名长度不能超过 30 个字符'));
  if (!/^1[3-9]\d{9}$/.test(cleanPhone)) return res.json(fail(201, '请输入正确的 11 位手机号码'));
  if (!cleanProvince || !cleanCity || !isValidProvinceCity(cleanProvince, cleanCity)) {
    return res.json(fail(201, '请选择有效的收货省份和城市'));
  }
  if (cleanDetail.length < 4) return res.json(fail(201, '请填写详细地址（街道门牌号至少 4 个字）'));

  if (isDefault === true) {
    list.forEach((a) => {
      a.isDefault = false;
    });
    target.isDefault = true;
  } else if (isDefault === false && list.length > 1 && target.isDefault) {
    target.isDefault = false;
    const fallback = list.find((a) => Number(a.id) !== addrId);
    if (fallback) fallback.isDefault = true;
  }

  target.receiver = cleanReceiver;
  target.phone = cleanPhone;
  target.province = cleanProvince;
  target.city = cleanCity;
  target.region = `${cleanProvince} ${cleanCity}`;
  target.detail = cleanDetail;
  target.tag = String(tag || '家').trim().slice(0, 12) || '家';

  saveDb(db);
  res.json(ok(list));
});

app.put('/api/addresses/:id/default', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.json(fail(208, '请先登录'));
  const addrId = Number(req.params.id);
  const list = ensureAddresses(user.id);
  list.forEach((a) => {
    a.isDefault = Number(a.id) === addrId;
  });
  saveDb(db);
  res.json(ok(list));
});

app.delete('/api/addresses/:id', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.json(fail(208, '请先登录'));
  const addrId = Number(req.params.id);
  const k = String(user.id);
  const list = ensureAddresses(user.id).filter((a) => Number(a.id) !== addrId);
  if (list.length > 0 && !list.some((a) => a.isDefault)) {
    list[0].isDefault = true;
  }
  db.addresses[k] = list;
  saveDb(db);
  res.json(ok(list));
});

// 9. 订单创建、列表与状态更新接口（需登录）
app.get('/api/orders', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.json(fail(208, '请先登录'));
  const list = ensureOrders(user.id);
  res.json(ok(list));
});

app.post('/api/orders', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.json(fail(208, '请先登录'));

  const { addressId, paymentMethod = '在线支付', buyNowItem = null } = req.body || {};
  const addresses = ensureAddresses(user.id);
  const address =
    addresses.find((a) => Number(a.id) === Number(addressId)) ||
    addresses.find((a) => a.isDefault) ||
    addresses[0];

  if (!address) {
    return res.json(fail(201, '请先选择收货地址'));
  }
  if (
    !String(address.receiver || '').trim() ||
    !/^1[3-9]\d{9}$/.test(String(address.phone || '').trim())
  ) {
    return res.json(fail(201, '收货人姓名或 11 位手机号不完整，请新增有效收货地址'));
  }

  const flashSale = getHourlyFlashSale(products, Date.now());
  const userCartKey = `user:${user.id}`;
  const userCart = ensureCart(userCartKey);

  let rawLines = [];
  let isBuyNow = false;

  if (buyNowItem && buyNowItem.skuId) {
    isBuyNow = true;
    rawLines = [
      {
        skuId: Number(buyNowItem.skuId),
        skuNum: Math.max(1, Number(buyNowItem.skuNum) || 1),
        colorName: buyNowItem.colorName || '',
        versionName: buyNowItem.versionName || '',
      },
    ];
  } else {
    rawLines = userCart.filter((item) => Number(item.isChecked) === 1);
  }

  if (rawLines.length === 0) {
    return res.json(fail(201, '请先选择需要结算的商品'));
  }

  const orderItems = [];
  const offShelfNames = [];
  let totalOriginal = 0;
  let totalPayable = 0;
  let totalSubsidy = 0;

  rawLines.forEach((line) => {
    const product = products.find((p) => p.id === Number(line.skuId));
    if (!product) {
      offShelfNames.push(line.skuName || `商品#${line.skuId}`);
      return;
    }
    const spec = resolveProductSpec(product, line.colorName, line.versionName);
    const promo = getProductPromo({ ...product, price: spec.originalPrice }, flashSale);
    const qty = Math.max(1, Number(line.skuNum) || 1);

    totalOriginal += promo.originalPrice * qty;
    totalPayable += promo.finalPrice * qty;
    if (promo.subsidyEligible) {
      totalSubsidy += promo.subsidyAmount * qty;
    }

    orderItems.push({
      skuId: product.id,
      skuName: product.title,
      imgUrl: product.defaultImg,
      specLabel: spec.specLabel,
      skuPrice: promo.finalPrice,
      originalPrice: promo.originalPrice,
      skuNum: qty,
      subsidyEligible: promo.subsidyEligible,
      subsidyAmount: promo.subsidyAmount,
      isFlashSale: promo.isFlashSale,
      flashDiscountText: promo.flashDiscountText,
    });
  });

  if (offShelfNames.length > 0) {
    return res.json(fail(201, `「${offShelfNames[0]}」已下架或失效，请返回购物车确认后再结算`));
  }
  if (orderItems.length === 0) {
    return res.json(fail(201, '商品已失效'));
  }

  const now = new Date();
  const order = {
    orderNo: '',
    status: 'paid',
    paymentMethod,
    address: { ...address },
    items: orderItems,
    totalCount: orderItems.reduce((sum, i) => sum + i.skuNum, 0),
    totalOriginal,
    totalSubsidy,
    totalDiscount: totalOriginal - totalPayable,
    totalPayable,
    logistics: null,
    refund: null,
    createdAt: now.toISOString(),
    paidAt: now.toISOString(),
    shippedAt: null,
  };

  try {
    sqliteStore.createOrderAtomic({
      state: db,
      userId: user.id,
      order,
      clearCheckedCartKey: isBuyNow ? null : userCartKey,
    });
    syncOnShelfProducts();
    res.json(ok(order));
  } catch (err) {
    res.json(fail(201, err instanceof Error ? err.message : '下单失败，请稍后重试'));
  }
});

app.put('/api/orders/:orderNo/status', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.json(fail(208, '请先登录'));
  const { status } = req.body || {};
  if (!['completed', 'cancelled'].includes(status)) {
    return res.json(fail(201, '状态参数无效'));
  }
  try {
    const result = sqliteStore.updateOrderStatusAtomic({
      state: db,
      orderNo: req.params.orderNo,
      nextStatus: status,
      ownerUserId: user.id,
    });
    syncOnShelfProducts();
    res.json(ok(result.order));
  } catch (err) {
    res.json(fail(201, err instanceof Error ? err.message : '更新订单状态失败'));
  }
});

// 9.5 买家发起或撤销售后退款申请
app.post('/api/orders/:orderNo/refund', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.json(fail(208, '请先登录'));
  const { action = 'request', reason = '', description = '' } = req.body || {};
  try {
    const order = sqliteStore.requestOrderRefundAtomic({
      state: db,
      orderNo: req.params.orderNo,
      ownerUserId: user.id,
      action: action === 'cancel' ? 'cancel' : 'request',
      reason,
      description,
    });
    res.json(ok(order));
  } catch (err) {
    res.json(fail(201, err instanceof Error ? err.message : '提交售后申请失败'));
  }
});

const CODE_TTL_MS = 5 * 60 * 1000;

// 10. 获取注册验证码（检查是否已注册 + 5 分钟有效期）
app.get('/api/user/passport/sendCode/:phone', (req, res) => {
  const phone = String(req.params.phone || '').trim();
  if (!phone || phone.length < 2 || phone.length > 30) {
    return res.json(fail(201, '请输入 2–30 位手机号或用户名'));
  }
  if (db.users.some((u) => String(u.phone).toLowerCase() === phone.toLowerCase())) {
    return res.json(fail(223, '该账号已被注册，请直接登录'));
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  db.codes[phone.toLowerCase()] = { code, createdAt: new Date().toISOString() };
  saveDb(db);
  res.json(ok(code));
});

// 11. 用户注册（强制校验有效验证码 + 5 分钟过期 + 密码长度 ≥ 6 + scrypt 加盐存储）
app.post('/api/user/passport/register', (req, res) => {
  const { phone, code, password } = req.body || {};
  const cleanPhone = String(phone || '').trim();
  const cleanCode = String(code || '').trim();
  const rawPassword = String(password || '');

  if (!cleanPhone || cleanPhone.length < 2 || cleanPhone.length > 30) {
    return res.json(fail(201, '请输入 2–30 位手机号或用户名'));
  }
  if (!rawPassword || rawPassword.length < 6) {
    return res.json(fail(201, '登录密码长度不能少于 6 位'));
  }
  if (db.users.some((u) => String(u.phone).toLowerCase() === cleanPhone.toLowerCase())) {
    return res.json(fail(223, '该账号已被注册，请直接登录'));
  }

  const codeKey = cleanPhone.toLowerCase();
  const storedEntry = db.codes[codeKey] || db.codes[cleanPhone];
  const storedCode =
    typeof storedEntry === 'object' && storedEntry !== null ? storedEntry.code : storedEntry;
  const storedCreatedAt =
    typeof storedEntry === 'object' && storedEntry !== null ? storedEntry.createdAt : null;

  if (!cleanCode || !storedCode) {
    return res.json(fail(206, '请先获取并填写有效的 6 位验证码'));
  }
  if (storedCreatedAt && Date.now() - new Date(storedCreatedAt).getTime() > CODE_TTL_MS) {
    delete db.codes[codeKey];
    delete db.codes[cleanPhone];
    saveDb(db);
    return res.json(fail(206, '验证码已过期，请重新获取'));
  }
  if (String(storedCode) !== cleanCode) {
    return res.json(fail(206, '验证码错误，请核对后重试'));
  }

  const nextId = getNextUserId();
  db.users.push({
    id: nextId,
    phone: cleanPhone,
    password: hashPassword(rawPassword),
    name: cleanPhone,
    nickName: cleanPhone,
    role: 'user',
    status: 'active',
    createdAt: new Date().toISOString(),
  });
  delete db.codes[codeKey];
  delete db.codes[cleanPhone];
  saveDb(db);
  res.json(ok(null));
});

// 12. 用户登录（唯一账号精准匹配 + 兼容升级旧明文密码 + 7天会话有效期 + 管理员入口校验）
app.post('/api/user/passport/login', (req, res) => {
  const { phone, password, requireAdmin } = req.body || {};
  const cleanPhone = String(phone || '').trim();
  const rawPassword = typeof password === 'string' ? password : String(password || '');
  if (!cleanPhone || !rawPassword) {
    return res.json(fail(201, '请输入账号和密码'));
  }
  const cleanLower = cleanPhone.toLowerCase();
  const user = db.users.find(
    (u) => String(u.phone).toLowerCase() === cleanLower && verifyPassword(u.password, rawPassword)
  );
  if (!user) {
    return res.json(fail(207, '账号或密码错误'));
  }
  if (user.status === 'disabled') {
    return res.json(fail(403, '该账号已被管理员禁用，请联系系统管理员'));
  }
  if (requireAdmin && user.role !== 'admin') {
    return res.json(fail(403, '该账号无管理员权限，请使用管理员账号或切换至用户登录'));
  }
  // 将历史明文密码无缝升级为 scrypt 哈希
  if (!String(user.password).startsWith('scrypt:')) {
    user.password = hashPassword(rawPassword);
  }
  const token = crypto.randomBytes(24).toString('hex');
  db.sessions[token] = {
    userId: user.id,
    expiresAt: Date.now() + SESSION_TTL_MS,
  };
  saveDb(db);
  res.json(
    ok({
      nickName: user.nickName,
      name: user.name,
      userId: user.id,
      role: user.role || 'user',
      token,
    })
  );
});

// 13. 获取当前登录用户信息
app.get('/api/user/passport/auth/getUserInfo', (req, res) => {
  const user = getAuthUser(req);
  if (!user) {
    return res.json(fail(208, '未登录'));
  }
  res.json(
    ok({
      id: user.id,
      loginName: user.phone,
      nickName: user.nickName,
      name: user.name,
      phoneNum: user.phone,
      role: user.role || 'user',
    })
  );
});

// 13.5 登录用户自助修改昵称与登录密码
app.put('/api/user/profile', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.json(fail(208, '请先登录'));
  const cleanName = String((req.body && (req.body.nickName ?? req.body.name)) || '').trim();
  if (!cleanName || cleanName.length < 2 || cleanName.length > 20) {
    return res.json(fail(201, '昵称长度需在 2–20 个字符之间'));
  }
  user.name = cleanName;
  user.nickName = cleanName;
  sqliteStore.syncReviewerName(user.id, cleanName);
  saveDb(db);
  res.json(
    ok({
      id: user.id,
      loginName: user.phone,
      nickName: user.nickName,
      name: user.name,
      phoneNum: user.phone,
      role: user.role || 'user',
    })
  );
});

app.put('/api/user/password', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.json(fail(208, '请先登录'));
  const oldPassword = String((req.body && req.body.oldPassword) || '');
  const newPassword = String((req.body && req.body.newPassword) || '');
  if (!oldPassword) {
    return res.json(fail(201, '请输入当前原密码'));
  }
  if (!verifyPassword(user.password, oldPassword)) {
    return res.json(fail(201, '当前原密码输入不正确'));
  }
  if (!newPassword || newPassword.length < 6) {
    return res.json(fail(201, '新密码长度不能少于 6 位'));
  }
  if (oldPassword === newPassword) {
    return res.json(fail(201, '新密码不能与原密码相同'));
  }

  user.password = hashPassword(newPassword);
  const currentToken = req.headers.token;
  Object.entries(db.sessions || {}).forEach(([tk, sess]) => {
    if (tk === currentToken) return;
    const sid = typeof sess === 'number' ? sess : sess && sess.userId;
    if (Number(sid) === Number(user.id)) {
      delete db.sessions[tk];
    }
  });
  saveDb(db);
  res.json(ok(null, '登录密码已修改'));
});

// 14. 退出登录
app.get('/api/user/passport/logout', (req, res) => {
  const token = req.headers.token;
  if (token && db.sessions[token]) {
    delete db.sessions[token];
    saveDb(db);
  }
  res.json(ok(null));
});

// 15. 注册管理员后台接口（RBAC 权限校验 + SQLite 事务 + 审计日志 + 图片上传 + CSV 导出）
registerAdminRoutes({
  app,
  db,
  saveDb,
  sqliteStore,
  syncOnShelfProducts,
  ok,
  fail,
  getAuthUser,
  getNextUserId,
  hashPassword,
  categoryList,
  trademarkList,
  getLiveProducts,
  getSpecConfig,
  evaluateNationalSubsidy,
  getHourlyFlashSale,
  getProductPromo,
  getTopIntentFromPrefs,
});

// 16. 生产构建静态资源托管（若已运行 npm run build 生成 dist/，可直接通过后端单进程访问）
if (fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

// 17. API 404 与全局异常处理（统一返回 JSON 响应契约，避免暴露 Express 默认 HTML 堆栈）
app.use('/api', (req, res) => {
  res.status(404).json(fail(404, `接口不存在：${req.method} ${req.originalUrl}`));
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json(fail(400, '请求体 JSON 格式无效'));
  }
  console.error('[mall-server] Unhandled error:', err);
  return res.status(500).json(fail(500, '服务器内部错误，请稍后重试'));
});

app.listen(PORT, HOST, () => {
  const eng = sqliteStore.getEngineStats();
  console.log(
    `[mall-server] Local Express API running at http://${HOST}:${PORT} | Storage: ${eng.engine} (${eng.journalMode})`
  );
});
