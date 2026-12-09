const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const PRODUCT_STATIC_DIR = path.join(__dirname, 'static', 'products');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB 上限
  },
});

function detectImageExtension(buffer) {
  if (!buffer || buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function escapeCsvCell(value) {
  let str = String(value === null || value === undefined ? '' : value);
  // 防御 Excel / 电子表格公式注入（以 = + - @ 制表符/回车开头的纯文本）
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsvContent(headers, rows) {
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','));
  }
  return `\uFEFF${lines.join('\r\n')}`;
}

function orderStatusLabel(status) {
  if (status === 'paid') return '待发货';
  if (status === 'shipped') return '已发货';
  if (status === 'completed') return '已完成';
  if (status === 'refund_pending') return '待处理售后';
  if (status === 'refunded') return '已退款';
  return '已取消';
}

function filterByDateRange(list, range) {
  if (!range || range === 'all') return list;
  const now = new Date();
  let minMs = 0;
  if (range === 'today') {
    minMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  } else if (range === '7d') {
    minMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  } else if (range === '30d') {
    minMs = now.getTime() - 30 * 24 * 60 * 60 * 1000;
  }
  if (!minMs) return list;
  return list.filter((item) => {
    const ts = new Date(item.createdAt || 0).getTime();
    return !Number.isNaN(ts) && ts >= minMs;
  });
}

function registerAdminRoutes(ctx) {
  const {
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
  } = ctx;

  function requireAdmin(req, res, next) {
    const user = getAuthUser(req);
    if (!user) {
      return res.json(fail(208, '请先登录管理员账号'));
    }
    if (user.role !== 'admin') {
      return res.json(fail(403, '无管理员访问权限'));
    }
    req.adminUser = user;
    next();
  }

  function recordAudit(req, { module, action, targetId = '', targetName = '', detail = '', before = null, after = null }) {
    try {
      sqliteStore.insertAuditLog({
        adminId: req.adminUser ? req.adminUser.id : 0,
        adminName: req.adminUser ? req.adminUser.name || req.adminUser.phone : '系统管理员',
        module,
        action,
        targetId: String(targetId),
        targetName: String(targetName),
        detail: String(detail),
        before,
        after,
      });
    } catch (err) {
      console.warn('[audit] failed to record audit log:', err.message);
    }
  }

  function listStaticProductImages() {
    try {
      return fs
        .readdirSync(PRODUCT_STATIC_DIR)
        .filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f))
        .sort((a, b) => {
          // 管理员新上传的图片优先排在前面
          const aUp = a.startsWith('upload_') ? 1 : 0;
          const bUp = b.startsWith('upload_') ? 1 : 0;
          if (aUp !== bUp) return bUp - aUp;
          return aUp ? b.localeCompare(a) : a.localeCompare(b);
        })
        .map((f) => `/api/static/products/${f}`);
    } catch {
      return [];
    }
  }

  function resolveBrandId(brandName) {
    const clean = String(brandName || '自营优选').trim();
    const lower = clean.toLowerCase();
    const matchedBase = trademarkList.find((t) => String(t.tmName || '').toLowerCase() === lower);
    if (matchedBase) return Number(matchedBase.tmId);

    const allExisting = getLiveProducts({ includeOffShelf: true });
    const matchedExisting = allExisting.find((p) => String(p.tmName || '').toLowerCase() === lower);
    if (matchedExisting && matchedExisting.tmId) return Number(matchedExisting.tmId);

    const maxBase = trademarkList.reduce((m, t) => Math.max(m, Number(t.tmId) || 0), 100);
    const maxLive = allExisting.reduce((m, p) => Math.max(m, Number(p.tmId) || 0), maxBase);
    return maxLive + 1;
  }

  function resolveCategoryNames(c1Id, c2Id, c3Id) {
    const c1 = categoryList.find((x) => Number(x.categoryId) === Number(c1Id)) || categoryList[0];
    const c2List = (c1 && c1.categoryChild) || [];
    const c2 = c2List.find((x) => Number(x.categoryId) === Number(c2Id)) || c2List[0];
    const c3List = (c2 && c2.categoryChild) || [];
    const c3 = c3List.find((x) => Number(x.categoryId) === Number(c3Id)) || c3List[0];
    return {
      category1Id: c1 ? c1.categoryId : 1,
      category1Name: c1 ? c1.categoryName : '手机数码',
      category2Id: c2 ? c2.categoryId : 101,
      category2Name: c2 ? c2.categoryName : '手机通讯',
      category3Id: c3 ? c3.categoryId : 1001,
      category3Name: c3 ? c3.categoryName : '智能手机',
    };
  }

  function getAllOrdersFlat() {
    const rows = [];
    Object.entries(db.orders || {}).forEach(([userIdStr, list]) => {
      if (!Array.isArray(list)) return;
      const u = db.users.find((x) => String(x.id) === String(userIdStr));
      list.forEach((order) => {
        rows.push({
          ...order,
          userId: Number(userIdStr),
          buyerName: u ? u.name || u.phone : `用户#${userIdStr}`,
          buyerPhone: u ? u.phone : '',
        });
      });
    });
    rows.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return rows;
  }

  function filterAdminProducts(query) {
    const keyword = String(query.keyword || '').trim().toLowerCase();
    const category1Id = Number(query.category1Id || 0);
    const status = String(query.status || 'all');
    const subsidy = String(query.subsidy || 'all');
    const lowStockOnly = query.lowStock === '1' || query.lowStock === 'true';

    let list = getLiveProducts({ includeOffShelf: true });

    if (category1Id) {
      list = list.filter((p) => Number(p.category1Id) === category1Id);
    }
    if (status === 'on') {
      list = list.filter((p) => p.status !== 'off');
    } else if (status === 'off') {
      list = list.filter((p) => p.status === 'off');
    }
    if (subsidy === '1') {
      list = list.filter((p) => evaluateNationalSubsidy(p).subsidyEligible);
    } else if (subsidy === '0') {
      list = list.filter((p) => !evaluateNationalSubsidy(p).subsidyEligible);
    }
    if (lowStockOnly) {
      list = list.filter((p) => Number(p.stock) <= 20);
    }
    if (keyword) {
      const normalizedId = keyword.replace(/^(#|编号\s*)/i, '').trim();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(keyword) ||
          p.tmName.toLowerCase().includes(keyword) ||
          p.category1Name.toLowerCase().includes(keyword) ||
          p.category3Name.toLowerCase().includes(keyword) ||
          String(p.id) === normalizedId
      );
    }

    list.sort((a, b) => Number(Boolean(b.isCustom)) - Number(Boolean(a.isCustom)) || b.id - a.id);
    return list;
  }

  function filterAdminOrders(query) {
    const status = String(query.status || 'all');
    const range = String(query.range || 'all');
    const keyword = String(query.keyword || '').trim().toLowerCase();
    let list = filterByDateRange(getAllOrdersFlat(), range);
    if (status !== 'all') {
      list = list.filter((o) => o.status === status);
    }
    if (keyword) {
      list = list.filter(
        (o) =>
          o.orderNo.toLowerCase().includes(keyword) ||
          (o.buyerName || '').toLowerCase().includes(keyword) ||
          (o.buyerPhone || '').toLowerCase().includes(keyword) ||
          (o.address && o.address.receiver.toLowerCase().includes(keyword)) ||
          (o.logistics && String(o.logistics.trackingNo || '').toLowerCase().includes(keyword))
      );
    }
    return list;
  }

  // 1. 后台数据概览（支持按时间区间筛选 KPI + 品类分布 + 订单状态 + 最新操作记录）
  app.get('/api/admin/overview', requireAdmin, (req, res) => {
    const range = String(req.query.range || 'all');
    const allProducts = getLiveProducts({ includeOffShelf: true });
    const onShelf = allProducts.filter((p) => p.status !== 'off');
    const offShelf = allProducts.filter((p) => p.status === 'off');
    const subsidyCount = onShelf.filter((p) => evaluateNationalSubsidy(p).subsidyEligible).length;
    const lowStockCount = allProducts.filter((p) => Number(p.stock) <= 20).length;

    const allOrders = getAllOrdersFlat();
    const globalPendingShip = allOrders.filter((o) => o.status === 'paid').length;
    const globalPendingRefund = allOrders.filter((o) => o.status === 'refund_pending').length;

    const scopedOrders = filterByDateRange(allOrders, range);
    const validOrders = scopedOrders.filter(
      (o) => o.status !== 'cancelled' && o.status !== 'refunded'
    );
    const totalRevenue = validOrders.reduce((s, o) => s + Number(o.totalPayable || 0), 0);
    const totalSubsidySaved = validOrders.reduce((s, o) => s + Number(o.totalSubsidy || 0), 0);

    const statusCounts = {
      paid: scopedOrders.filter((o) => o.status === 'paid').length,
      shipped: scopedOrders.filter((o) => o.status === 'shipped').length,
      completed: scopedOrders.filter((o) => o.status === 'completed').length,
      refund_pending: scopedOrders.filter((o) => o.status === 'refund_pending').length,
      refunded: scopedOrders.filter((o) => o.status === 'refunded').length,
      cancelled: scopedOrders.filter((o) => o.status === 'cancelled').length,
    };

    const categoryStats = categoryList
      .map((c1) => {
        const items = allProducts.filter((p) => Number(p.category1Id) === Number(c1.categoryId));
        const onCount = items.filter((p) => p.status !== 'off').length;
        const avgPrice = items.length
          ? Math.round(items.reduce((s, p) => s + Number(p.price), 0) / items.length)
          : 0;
        return {
          categoryId: c1.categoryId,
          categoryName: c1.categoryName,
          totalCount: items.length,
          onShelfCount: onCount,
          avgPrice,
        };
      })
      .sort((a, b) => b.totalCount - a.totalCount);

    const recentAudits = sqliteStore.queryAuditLogs({ pageNo: 1, pageSize: 5 }).records;
    const reviewSummary = sqliteStore.queryAdminReviews({ pageNo: 1, pageSize: 1 });

    res.json(
      ok({
        range,
        kpis: {
          totalRevenue,
          totalSubsidySaved,
          totalOrders: scopedOrders.length,
          pendingShipOrders: globalPendingShip,
          pendingRefundOrders: globalPendingRefund,
          totalProducts: allProducts.length,
          onShelfProducts: onShelf.length,
          offShelfProducts: offShelf.length,
          subsidyProducts: subsidyCount,
          lowStockProducts: lowStockCount,
          totalUsers: db.users.length,
          totalReviews: reviewSummary.total,
        },
        statusCounts,
        categoryStats,
        recentOrders: scopedOrders.slice(0, 6),
        recentAudits,
        storage: sqliteStore.getEngineStats(),
      })
    );
  });

  // 2. 商品图片上传（multer + 魔数校验 + 本地安全存储 + 审计日志）
  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.json(fail(201, '图片文件过大，最大支持 5MB'));
        }
        return res.json(fail(201, err.message || '图片上传失败'));
      }
      if (!req.file || !req.file.buffer) {
        return res.json(fail(201, '请选择要上传的图片文件'));
      }
      const ext = detectImageExtension(req.file.buffer);
      if (!ext) {
        return res.json(fail(201, '仅支持 JPG、PNG 或 WebP 格式的真实图片文件'));
      }

      fs.mkdirSync(PRODUCT_STATIC_DIR, { recursive: true });
      const filename = `upload_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
      const targetPath = path.join(PRODUCT_STATIC_DIR, filename);
      fs.writeFileSync(targetPath, req.file.buffer);

      const url = `/api/static/products/${filename}`;
      recordAudit(req, {
        module: 'product',
        action: 'upload_image',
        targetId: '',
        targetName: req.file.originalname || '商品图片',
        detail: `上传了商品图片（${Math.max(1, Math.round(req.file.size / 1024))} KB）`,
        after: { url, size: req.file.size },
      });

      res.json(
        ok({
          url,
          filename,
          size: req.file.size,
        })
      );
    });
  });

  // 3. 后台商品列表
  app.get('/api/admin/products', requireAdmin, (req, res) => {
    const pageNo = Math.max(1, Number(req.query.pageNo) || 1);
    const pageSize = Math.max(1, Math.min(50, Number(req.query.pageSize) || 12));

    const allOnShelf = getLiveProducts({ includeOffShelf: false });
    const flashSale = getHourlyFlashSale(allOnShelf, Date.now());
    const list = filterAdminProducts(req.query);

    const total = list.length;
    const start = (pageNo - 1) * pageSize;
    const records = list.slice(start, start + pageSize).map((p) => {
      const specCfg = typeof getSpecConfig === 'function' ? getSpecConfig(p) : null;
      const defaultIdx = specCfg ? specCfg.defaultVersionIndex : Number(p.defaultVersionIndex || 0);
      const resolvedVersionPrices = specCfg ? specCfg.versionPrices : p.versionPrices || null;
      const displayOriginalPrice =
        resolvedVersionPrices && typeof resolvedVersionPrices[defaultIdx] === 'number'
          ? resolvedVersionPrices[defaultIdx]
          : p.price;
      const promo = getProductPromo({ ...p, price: displayOriginalPrice }, flashSale);
      return {
        id: p.id,
        title: p.title,
        skuDesc: p.skuDesc,
        price: displayOriginalPrice,
        finalPrice: promo.finalPrice,
        stock: p.stock,
        status: p.status || 'on',
        defaultImg: p.defaultImg,
        tmId: p.tmId,
        tmName: p.tmName,
        category1Id: p.category1Id,
        category1Name: p.category1Name,
        category2Id: p.category2Id,
        category2Name: p.category2Name,
        category3Id: p.category3Id,
        category3Name: p.category3Name,
        colors: specCfg ? specCfg.colors : p.colors || ['默认'],
        versions: specCfg ? specCfg.versions : p.versions || ['标准版'],
        versionPrices: resolvedVersionPrices,
        defaultVersionIndex: defaultIdx,
        hotScore: p.hotScore,
        isCustom: Boolean(p.isCustom),
        subsidyEligible: promo.subsidyEligible,
        subsidyAmount: promo.subsidyAmount,
        isFlashSale: promo.isFlashSale,
        flashDiscountText: promo.flashDiscountText,
      };
    });

    res.json(
      ok({
        records,
        total,
        pageNo,
        pageSize,
        availableImages: listStaticProductImages(),
      })
    );
  });

  // 4. 新增商品
  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const {
      title,
      skuDesc = '',
      price,
      stock = 100,
      defaultImg,
      tmName = '自营优选',
      category1Id,
      category2Id,
      category3Id,
      colors,
      versions,
      versionPrices,
      defaultVersionIndex = 0,
      status = 'on',
    } = req.body || {};

    const cleanTitle = String(title || '').trim();
    const numPrice = Math.round(Number(price));
    if (!cleanTitle || Number.isNaN(numPrice) || numPrice <= 0) {
      return res.json(fail(201, '请填写有效的商品名称和售价'));
    }

    const catInfo = resolveCategoryNames(category1Id, category2Id, category3Id);
    const cleanBrand = String(tmName || '自营优选').trim();
    const tmId = resolveBrandId(cleanBrand);
    const nextId = sqliteStore.nextProductId(db);

    const parsedColors =
      Array.isArray(colors) && colors.length
        ? colors.map((s) => String(s).trim()).filter(Boolean)
        : ['标准款'];
    const parsedVersions =
      Array.isArray(versions) && versions.length
        ? versions.map((s) => String(s).trim()).filter(Boolean)
        : ['标准版'];
    const parsedVersionPrices =
      Array.isArray(versionPrices) && versionPrices.length === parsedVersions.length
        ? versionPrices.map((v) => Math.max(1, Math.round(Number(v) || numPrice)))
        : parsedVersions.map(() => numPrice);
    const safeDefaultIdx = Math.min(
      Math.max(0, Math.round(Number(defaultVersionIndex) || 0)),
      parsedVersions.length - 1
    );

    const img = String(defaultImg || '').trim() || '/api/static/products/phone_iphone.jpg';

    const newProduct = {
      id: nextId,
      title: cleanTitle,
      skuDesc: String(skuDesc || `${cleanBrand} 官方正品，精选热卖`).trim(),
      price: parsedVersionPrices[safeDefaultIdx] || parsedVersionPrices[0] || numPrice,
      hotScore: 95,
      stock: Math.max(0, Math.round(Number(stock) || 100)),
      status: status === 'off' ? 'off' : 'on',
      defaultImg: img,
      images: [img],
      tmId,
      tmName: cleanBrand,
      ...catInfo,
      attrs: ['31:自营优选', '32:正品直供'],
      colors: parsedColors,
      versions: parsedVersions,
      versionPrices: parsedVersionPrices,
      defaultVersionIndex: safeDefaultIdx,
      isCustom: true,
      createdAt: new Date().toISOString(),
    };

    if (!Array.isArray(db.customProducts)) db.customProducts = [];
    db.customProducts.unshift(newProduct);
    saveDb(db);

    recordAudit(req, {
      module: 'product',
      action: 'create',
      targetId: newProduct.id,
      targetName: newProduct.title,
      detail: `发布新商品 ¥${newProduct.price} · 库存 ${newProduct.stock} · ${newProduct.status === 'on' ? '立即上架' : '暂存下架'}`,
      after: {
        price: newProduct.price,
        stock: newProduct.stock,
        status: newProduct.status,
        tmName: newProduct.tmName,
      },
    });

    res.json(ok(newProduct));
  });

  // 5. 编辑商品
  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const beforeProd = getLiveProducts({ includeOffShelf: true }).find((p) => Number(p.id) === id);
    if (!beforeProd) {
      return res.json(fail(201, '商品不存在'));
    }

    const body = req.body || {};
    const customIdx = (db.customProducts || []).findIndex((p) => Number(p.id) === id);

    const patch = {};
    if (body.title !== undefined && String(body.title).trim()) {
      patch.title = String(body.title).trim();
    }
    if (body.skuDesc !== undefined) {
      patch.skuDesc = String(body.skuDesc).trim();
    }
    if (body.price !== undefined && Number(body.price) > 0) {
      patch.price = Math.round(Number(body.price));
    }
    if (body.stock !== undefined && Number(body.stock) >= 0) {
      patch.stock = Math.round(Number(body.stock));
    }
    if (body.defaultImg !== undefined && String(body.defaultImg).trim()) {
      patch.defaultImg = String(body.defaultImg).trim();
      patch.images = [patch.defaultImg];
    }
    if (body.status === 'on' || body.status === 'off') {
      patch.status = body.status;
    }
    if (body.tmName !== undefined && String(body.tmName).trim()) {
      const cleanBrand = String(body.tmName).trim();
      patch.tmName = cleanBrand;
      patch.tmId = resolveBrandId(cleanBrand);
    }
    if (Array.isArray(body.colors) && body.colors.length) {
      patch.colors = body.colors.map((s) => String(s).trim()).filter(Boolean);
    }
    if (Array.isArray(body.versions) && body.versions.length) {
      patch.versions = body.versions.map((s) => String(s).trim()).filter(Boolean);
    }
    if (Array.isArray(body.versionPrices) && body.versionPrices.length) {
      patch.versionPrices = body.versionPrices.map((v) => Math.max(1, Math.round(Number(v) || 1)));
    }
    const beforeSpecCfg = typeof getSpecConfig === 'function' ? getSpecConfig(beforeProd) : null;
    const effectiveVersions = patch.versions || (beforeSpecCfg ? beforeSpecCfg.versions : beforeProd.versions || ['标准版']);
    if (body.defaultVersionIndex !== undefined || patch.versionPrices || patch.versions) {
      const rawIdx =
        body.defaultVersionIndex !== undefined
          ? Number(body.defaultVersionIndex)
          : beforeSpecCfg
            ? beforeSpecCfg.defaultVersionIndex
            : Number(beforeProd.defaultVersionIndex || 0);
      const safeIdx = Math.min(
        Math.max(0, Math.round(Number.isNaN(rawIdx) ? 0 : rawIdx)),
        Math.max(0, effectiveVersions.length - 1)
      );
      patch.defaultVersionIndex = safeIdx;
      const effectivePrices =
        patch.versionPrices || (beforeSpecCfg ? beforeSpecCfg.versionPrices : null);
      if (effectivePrices && typeof effectivePrices[safeIdx] === 'number') {
        patch.price = effectivePrices[safeIdx];
      }
    }
    if (body.category1Id && body.category2Id && body.category3Id) {
      Object.assign(patch, resolveCategoryNames(body.category1Id, body.category2Id, body.category3Id));
    }

    if (customIdx >= 0) {
      db.customProducts[customIdx] = { ...db.customProducts[customIdx], ...patch };
    } else {
      if (!db.productOverrides) db.productOverrides = {};
      db.productOverrides[String(id)] = { ...(db.productOverrides[String(id)] || {}), ...patch };
    }

    saveDb(db);
    const updated = getLiveProducts({ includeOffShelf: true }).find((p) => Number(p.id) === id);

    recordAudit(req, {
      module: 'product',
      action: 'update',
      targetId: id,
      targetName: (updated && updated.title) || beforeProd.title,
      detail: `更新商品信息（售价 ¥${beforeProd.price}→¥${updated ? updated.price : beforeProd.price}，库存 ${beforeProd.stock}→${updated ? updated.stock : beforeProd.stock}）`,
      before: { price: beforeProd.price, stock: beforeProd.stock, status: beforeProd.status },
      after: updated ? { price: updated.price, stock: updated.stock, status: updated.status } : null,
    });

    res.json(ok(updated || null));
  });

  // 5.5 快捷补货 / 调整库存（SQLite 事务原子更新）
  app.patch('/api/admin/products/:id/stock', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const { delta, stock } = req.body || {};
    const target = getLiveProducts({ includeOffShelf: true }).find((p) => Number(p.id) === id);
    if (!target) {
      return res.json(fail(201, '商品不存在'));
    }

    const currentStock = Math.max(0, Number(target.stock ?? 0));
    const computedDelta =
      delta !== undefined
        ? Math.round(Number(delta))
        : stock !== undefined
          ? Math.round(Number(stock)) - currentStock
          : 0;

    if (Number.isNaN(computedDelta) || computedDelta === 0) {
      return res.json(fail(201, '请提供有效的库存变动值'));
    }

    try {
      const snap = sqliteStore.withTransaction(() =>
        sqliteStore.adjustProductStockInTx(db, id, computedDelta)
      );
      syncOnShelfProducts();

      recordAudit(req, {
        module: 'product',
        action: 'restock',
        targetId: id,
        targetName: snap.title,
        detail: `${computedDelta > 0 ? '快捷补货' : '调整库存'} ${computedDelta > 0 ? '+' : ''}${computedDelta} 件（${snap.beforeStock} → ${snap.afterStock}）`,
        before: { stock: snap.beforeStock },
        after: { stock: snap.afterStock },
      });

      res.json(ok({ id, stock: snap.afterStock }));
    } catch (err) {
      res.json(fail(201, err instanceof Error ? err.message : '调整库存失败'));
    }
  });

  // 6. 快速上架 / 下架商品
  app.patch('/api/admin/products/:id/status', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const beforeProd = getLiveProducts({ includeOffShelf: true }).find((p) => Number(p.id) === id);
    const nextStatus = req.body && req.body.status === 'off' ? 'off' : 'on';
    const customIdx = (db.customProducts || []).findIndex((p) => Number(p.id) === id);
    if (customIdx >= 0) {
      db.customProducts[customIdx].status = nextStatus;
    } else {
      if (!db.productOverrides) db.productOverrides = {};
      db.productOverrides[String(id)] = {
        ...(db.productOverrides[String(id)] || {}),
        status: nextStatus,
      };
    }
    saveDb(db);

    recordAudit(req, {
      module: 'product',
      action: nextStatus === 'on' ? 'on_shelf' : 'off_shelf',
      targetId: id,
      targetName: (beforeProd && beforeProd.title) || `商品#${id}`,
      detail: nextStatus === 'on' ? '重新上架商品' : '下架商品',
      before: { status: beforeProd ? beforeProd.status : 'on' },
      after: { status: nextStatus },
    });

    res.json(ok({ id, status: nextStatus }));
  });

  // 6.5 批量上架 / 批量下架
  app.post('/api/admin/products/batch-status', requireAdmin, (req, res) => {
    const ids = Array.isArray(req.body && req.body.ids)
      ? req.body.ids.map(Number).filter((n) => !Number.isNaN(n) && n > 0)
      : [];
    const nextStatus = req.body && req.body.status === 'off' ? 'off' : 'on';
    if (ids.length === 0) {
      return res.json(fail(201, '请先勾选需要操作的商品'));
    }

    ids.forEach((id) => {
      const customIdx = (db.customProducts || []).findIndex((p) => Number(p.id) === id);
      if (customIdx >= 0) {
        db.customProducts[customIdx].status = nextStatus;
      } else {
        if (!db.productOverrides) db.productOverrides = {};
        db.productOverrides[String(id)] = {
          ...(db.productOverrides[String(id)] || {}),
          status: nextStatus,
        };
      }
    });
    saveDb(db);

    recordAudit(req, {
      module: 'product',
      action: 'batch_status',
      targetId: ids.join(','),
      targetName: `${ids.length} 款商品`,
      detail: `批量${nextStatus === 'on' ? '上架' : '下架'} ${ids.length} 款商品（ID: ${ids.slice(0, 6).join(', ')}${ids.length > 6 ? '...' : ''}）`,
      after: { status: nextStatus, count: ids.length, ids },
    });

    res.json(ok({ updatedCount: ids.length, status: nextStatus }));
  });

  // 7. 删除商品
  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const beforeProd = getLiveProducts({ includeOffShelf: true }).find((p) => Number(p.id) === id);
    const customIdx = (db.customProducts || []).findIndex((p) => Number(p.id) === id);
    if (customIdx >= 0) {
      db.customProducts.splice(customIdx, 1);
    } else {
      if (!db.productOverrides) db.productOverrides = {};
      db.productOverrides[String(id)] = {
        ...(db.productOverrides[String(id)] || {}),
        deleted: true,
        status: 'off',
      };
    }
    saveDb(db);

    recordAudit(req, {
      module: 'product',
      action: 'delete',
      targetId: id,
      targetName: (beforeProd && beforeProd.title) || `商品#${id}`,
      detail: `删除了商品`,
      before: beforeProd ? { price: beforeProd.price, stock: beforeProd.stock, status: beforeProd.status } : null,
    });

    res.json(ok(null));
  });

  // 8. 后台订单管理（支持按状态/时间范围/关键字筛选 + 分页 + 发货 + 售后退款审核）
  app.get('/api/admin/orders', requireAdmin, (req, res) => {
    const pageNo = Math.max(1, Number(req.query.pageNo) || 1);
    const pageSize = Math.max(1, Math.min(50, Number(req.query.pageSize) || 10));
    const allOrders = getAllOrdersFlat();
    const list = filterAdminOrders(req.query);
    const total = list.length;
    const start = (pageNo - 1) * pageSize;
    res.json(
      ok({
        records: list.slice(start, start + pageSize),
        total,
        pageNo,
        pageSize,
        pendingShipCount: allOrders.filter((o) => o.status === 'paid').length,
        pendingRefundCount: allOrders.filter((o) => o.status === 'refund_pending').length,
      })
    );
  });

  app.post('/api/admin/orders/:orderNo/refund', requireAdmin, (req, res) => {
    const { decision, adminNote = '' } = req.body || {};
    if (decision !== 'approve' && decision !== 'reject') {
      return res.json(fail(201, '请选择同意退款或驳回申请'));
    }
    try {
      const result = sqliteStore.resolveOrderRefundAtomic({
        state: db,
        orderNo: req.params.orderNo,
        decision,
        adminNote,
      });
      syncOnShelfProducts();

      const { order, restoredItems } = result;
      const totalRestored = restoredItems.reduce((s, r) => s + r.qty, 0);
      const detail =
        decision === 'approve'
          ? `同意售后退款${totalRestored > 0 ? `并退回库存 +${totalRestored} 件` : ''}${adminNote ? `（备注：${adminNote}）` : ''}`
          : `驳回售后申请${adminNote ? `（原因：${adminNote}）` : ''}`;

      recordAudit(req, {
        module: 'order',
        action: decision === 'approve' ? 'refund_approve' : 'refund_reject',
        targetId: order.orderNo,
        targetName: order.orderNo,
        detail,
        before: { status: 'refund_pending' },
        after: {
          status: order.status,
          ...(restoredItems.length ? { restoredStock: restoredItems } : {}),
        },
      });

      res.json(ok(order));
    } catch (err) {
      res.json(fail(201, err instanceof Error ? err.message : '处理售后申请失败'));
    }
  });

  app.put('/api/admin/orders/:orderNo/status', requireAdmin, (req, res) => {
    const { status, carrier, trackingNo, shipRemark } = req.body || {};
    if (!['paid', 'shipped', 'completed', 'cancelled'].includes(status)) {
      return res.json(fail(201, '订单状态无效'));
    }

    try {
      const result = sqliteStore.updateOrderStatusAtomic({
        state: db,
        orderNo: req.params.orderNo,
        nextStatus: status,
        logistics: status === 'shipped' ? { carrier, trackingNo, shipRemark } : null,
      });
      syncOnShelfProducts();

      const { order, previousStatus, restoredItems } = result;
      let detail = `订单状态变更：${orderStatusLabel(previousStatus)} → ${orderStatusLabel(status)}`;
      if (status === 'shipped' && order.logistics) {
        detail = `订单发货：${order.logistics.carrier} · 单号 ${order.logistics.trackingNo}`;
      } else if (status === 'cancelled' && restoredItems.length > 0) {
        const totalRestored = restoredItems.reduce((s, r) => s + r.qty, 0);
        detail = `取消订单并退回库存 +${totalRestored} 件`;
      }

      recordAudit(req, {
        module: 'order',
        action: status === 'shipped' ? 'ship' : status === 'cancelled' ? 'cancel' : 'complete',
        targetId: order.orderNo,
        targetName: order.orderNo,
        detail,
        before: { status: previousStatus },
        after: {
          status: order.status,
          ...(order.logistics ? { logistics: order.logistics } : {}),
          ...(restoredItems.length ? { restoredStock: restoredItems } : {}),
        },
      });

      res.json(ok(order));
    } catch (err) {
      res.json(fail(201, err instanceof Error ? err.message : '更新订单状态失败'));
    }
  });

  // 9. CSV 导出接口（订单 CSV & 商品 CSV，UTF-8 BOM 防 Excel 乱码）
  app.get('/api/admin/export/orders', requireAdmin, (req, res) => {
    const list = filterAdminOrders(req.query);
    const headers = [
      '订单号',
      '订单状态',
      '买家昵称',
      '买家账号',
      '支付方式',
      '商品明细',
      '件数',
      '原价总额',
      '国补抵扣',
      '实付金额',
      '收货人',
      '联系电话',
      '收货地址',
      '快递公司',
      '物流单号',
      '下单时间',
      '发货时间',
    ];
    const rows = list.map((o) => [
      o.orderNo,
      orderStatusLabel(o.status),
      o.buyerName || '',
      o.buyerPhone || '',
      o.paymentMethod || '',
      (o.items || []).map((i) => `${i.skuName}(${i.specLabel || '标准'})×${i.skuNum}`).join(' ; '),
      o.totalCount,
      o.totalOriginal,
      o.totalSubsidy,
      o.totalPayable,
      (o.address && o.address.receiver) || '',
      (o.address && o.address.phone) || '',
      o.address ? `${o.address.region || ''} ${o.address.detail || ''}`.trim() : '',
      (o.logistics && o.logistics.carrier) || '',
      (o.logistics && o.logistics.trackingNo) || '',
      o.createdAt || '',
      (o.logistics && o.logistics.shippedAt) || o.shippedAt || '',
    ]);

    recordAudit(req, {
      module: 'order',
      action: 'export_csv',
      targetId: '',
      targetName: '订单表格',
      detail: `导出了 ${list.length} 条订单表格`,
      after: { count: list.length, status: req.query.status || 'all' },
    });

    const csv = buildCsvContent(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="xishuo-orders-${new Date().toISOString().slice(0, 10)}.csv"`
    );
    res.send(csv);
  });

  app.get('/api/admin/export/products', requireAdmin, (req, res) => {
    const allOnShelf = getLiveProducts({ includeOffShelf: false });
    const flashSale = getHourlyFlashSale(allOnShelf, Date.now());
    const list = filterAdminProducts(req.query);
    const headers = [
      '商品ID',
      '商品名称',
      '品牌',
      '一级分类',
      '三级分类',
      '基础售价',
      '当前到手价',
      '实时库存',
      '上下架状态',
      '国补资格',
      '国补抵扣',
      '来源',
    ];
    const rows = list.map((p) => {
      const promo = getProductPromo(p, flashSale);
      return [
        p.id,
        p.title,
        p.tmName,
        p.category1Name,
        p.category3Name,
        p.price,
        promo.finalPrice,
        p.stock,
        p.status === 'off' ? '已下架' : '已上架',
        promo.subsidyEligible ? '支持国补' : '否',
        promo.subsidyEligible ? promo.subsidyAmount : 0,
        p.isCustom ? '后台新增' : '内置商品',
      ];
    });

    recordAudit(req, {
      module: 'product',
      action: 'export_csv',
      targetId: '',
      targetName: '商品表格',
      detail: `导出了 ${list.length} 款商品表格`,
      after: { count: list.length, status: req.query.status || 'all' },
    });

    const csv = buildCsvContent(headers, rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="xishuo-products-${new Date().toISOString().slice(0, 10)}.csv"`
    );
    res.send(csv);
  });

  function revokeUserSessions(userId, excludeToken = null) {
    Object.entries(db.sessions || {}).forEach(([token, sess]) => {
      if (excludeToken && token === excludeToken) return;
      const sid = typeof sess === 'number' ? sess : sess && sess.userId;
      if (Number(sid) === Number(userId)) {
        delete db.sessions[token];
      }
    });
  }

  function formatAdminUser(u) {
    const userOrders = Array.isArray(db.orders && db.orders[String(u.id)])
      ? db.orders[String(u.id)]
      : [];
    const validOrders = userOrders.filter(
      (o) => o.status !== 'cancelled' && o.status !== 'refunded'
    );
    const totalSpent = validOrders.reduce((s, o) => s + Number(o.totalPayable || 0), 0);
    const prefs = (db.searchPrefs && db.searchPrefs[String(u.id)]) || { history: [], freq: {} };
    const top = getTopIntentFromPrefs(prefs);
    return {
      id: u.id,
      phone: u.phone,
      name: u.name || u.phone,
      nickName: u.nickName || u.name || u.phone,
      role: u.role || 'user',
      status: u.status === 'disabled' ? 'disabled' : 'active',
      createdAt: u.createdAt || '',
      orderCount: userOrders.length,
      totalSpent,
      topSearchKeyword: top.topKeyword || '',
    };
  }

  function countOtherActiveAdmins(excludeId) {
    return db.users.filter(
      (u) =>
        Number(u.id) !== Number(excludeId) &&
        u.role === 'admin' &&
        u.status !== 'disabled'
    ).length;
  }

  // 10. 后台用户管理 CRUD（含分页与操作记录）
  app.get('/api/admin/users', requireAdmin, (req, res) => {
    const keyword = String(req.query.keyword || '').trim().toLowerCase();
    const role = String(req.query.role || 'all');
    const status = String(req.query.status || 'all');
    const pageNo = Math.max(1, Number(req.query.pageNo) || 1);
    const pageSize = Math.max(1, Math.min(50, Number(req.query.pageSize) || 12));

    const allFormatted = db.users.map(formatAdminUser);
    const adminCount = allFormatted.filter((u) => u.role === 'admin').length;
    const disabledCount = allFormatted.filter((u) => u.status === 'disabled').length;

    let list = allFormatted.slice();

    if (role === 'admin' || role === 'user') {
      list = list.filter((u) => u.role === role);
    }
    if (status === 'active' || status === 'disabled') {
      list = list.filter((u) => u.status === status);
    }
    if (keyword) {
      const normalizedId = keyword.replace(/^(#|编号\s*)/i, '').trim();
      list = list.filter(
        (u) =>
          u.phone.toLowerCase().includes(keyword) ||
          u.name.toLowerCase().includes(keyword) ||
          u.nickName.toLowerCase().includes(keyword) ||
          String(u.id) === normalizedId
      );
    }

    list.sort((a, b) => b.id - a.id);
    const total = list.length;
    const start = (pageNo - 1) * pageSize;

    res.json(
      ok({
        records: list.slice(start, start + pageSize),
        total,
        pageNo,
        pageSize,
        summary: {
          totalAll: allFormatted.length,
          adminCount,
          disabledCount,
        },
      })
    );
  });

  app.post('/api/admin/users', requireAdmin, (req, res) => {
    const { phone, name, password, role = 'user', status = 'active' } = req.body || {};
    const cleanPhone = String(phone || '').trim();
    const cleanName = String(name || cleanPhone).trim();
    const rawPassword = String(password || '').trim();

    if (!cleanPhone) {
      return res.json(fail(201, '请输入登录账号或手机号'));
    }
    if (rawPassword.length < 6) {
      return res.json(fail(201, '初始密码长度不能少于 6 位'));
    }
    if (db.users.some((u) => String(u.phone).toLowerCase() === cleanPhone.toLowerCase())) {
      return res.json(fail(223, '该账号已存在，请更换其他账号'));
    }

    const nextId = getNextUserId();
    const created = {
      id: nextId,
      phone: cleanPhone,
      password: hashPassword(rawPassword),
      name: cleanName || cleanPhone,
      nickName: cleanName || cleanPhone,
      role: role === 'admin' ? 'admin' : 'user',
      status: status === 'disabled' ? 'disabled' : 'active',
      createdAt: new Date().toISOString(),
    };

    db.users.push(created);
    saveDb(db);

    recordAudit(req, {
      module: 'user',
      action: 'create',
      targetId: created.id,
      targetName: `${created.name} (${created.phone})`,
      detail: `新增${created.role === 'admin' ? '管理员' : '普通用户'}账号 ${created.phone}`,
      after: { phone: created.phone, name: created.name, role: created.role, status: created.status },
    });

    res.json(ok(formatAdminUser(created)));
  });

  app.put('/api/admin/users/:id', requireAdmin, (req, res) => {
    const targetId = Number(req.params.id);
    const target = db.users.find((u) => Number(u.id) === targetId);
    if (!target) {
      return res.json(fail(201, '用户不存在'));
    }

    const beforeSnap = {
      phone: target.phone,
      name: target.name,
      role: target.role || 'user',
      status: target.status || 'active',
    };

    const { phone, name, password, role, status } = req.body || {};
    const isSelf = Number(req.adminUser.id) === targetId;

    if (phone !== undefined) {
      const cleanPhone = String(phone).trim();
      if (!cleanPhone) {
        return res.json(fail(201, '登录账号不能为空'));
      }
      const conflict = db.users.some(
        (u) => Number(u.id) !== targetId && String(u.phone).toLowerCase() === cleanPhone.toLowerCase()
      );
      if (conflict) {
        return res.json(fail(223, '该账号已被其他用户占用'));
      }
      target.phone = cleanPhone;
    }

    if (name !== undefined && String(name).trim()) {
      const cleanName = String(name).trim();
      target.name = cleanName;
      target.nickName = cleanName;
      sqliteStore.syncReviewerName(targetId, cleanName);
    }

    const nextRole = role === 'admin' || role === 'user' ? role : target.role || 'user';
    const nextStatus = status === 'active' || status === 'disabled' ? status : target.status || 'active';

    if (isSelf && (nextRole !== 'admin' || nextStatus === 'disabled')) {
      return res.json(fail(201, '不能降级或禁用当前登录的管理员账号'));
    }
    if (
      target.role === 'admin' &&
      (nextRole !== 'admin' || nextStatus === 'disabled') &&
      countOtherActiveAdmins(targetId) === 0
    ) {
      return res.json(fail(201, '系统至少需要保留一个启用状态的管理员账号'));
    }

    target.role = nextRole;
    target.status = nextStatus;

    let passwordReset = false;
    if (password !== undefined && String(password).trim() !== '') {
      const rawPassword = String(password).trim();
      if (rawPassword.length < 6) {
        return res.json(fail(201, '新密码长度不能少于 6 位'));
      }
      target.password = hashPassword(rawPassword);
      passwordReset = true;
    }

    if (target.status === 'disabled') {
      revokeUserSessions(targetId);
    } else if (passwordReset || beforeSnap.role !== target.role) {
      revokeUserSessions(targetId, isSelf ? req.headers.token : null);
    }

    saveDb(db);

    const roleCn = (r) => (r === 'admin' ? '管理员' : '普通用户');
    const statusCn = (s) => (s === 'disabled' ? '已禁用' : '正常');

    recordAudit(req, {
      module: 'user',
      action: 'update',
      targetId,
      targetName: `${target.name} (${target.phone})`,
      detail: `修改用户信息（类型 ${roleCn(beforeSnap.role)}→${roleCn(target.role)}，状态 ${statusCn(beforeSnap.status)}→${statusCn(target.status)}${passwordReset ? '，已重置密码' : ''}）`,
      before: beforeSnap,
      after: { phone: target.phone, name: target.name, role: target.role, status: target.status },
    });

    res.json(ok(formatAdminUser(target)));
  });

  app.patch('/api/admin/users/:id/status', requireAdmin, (req, res) => {
    const targetId = Number(req.params.id);
    const target = db.users.find((u) => Number(u.id) === targetId);
    if (!target) {
      return res.json(fail(201, '用户不存在'));
    }

    const beforeStatus = target.status === 'disabled' ? 'disabled' : 'active';
    const nextStatus = req.body && req.body.status === 'disabled' ? 'disabled' : 'active';
    if (Number(req.adminUser.id) === targetId && nextStatus === 'disabled') {
      return res.json(fail(201, '不能禁用当前登录的管理员账号'));
    }
    if (target.role === 'admin' && nextStatus === 'disabled' && countOtherActiveAdmins(targetId) === 0) {
      return res.json(fail(201, '系统至少需要保留一个启用状态的管理员账号'));
    }

    target.status = nextStatus;
    if (nextStatus === 'disabled') {
      revokeUserSessions(targetId);
    }
    saveDb(db);

    recordAudit(req, {
      module: 'user',
      action: nextStatus === 'disabled' ? 'disable' : 'enable',
      targetId,
      targetName: `${target.name} (${target.phone})`,
      detail: nextStatus === 'disabled' ? '已禁用账号并强制下线' : '已重新启用账号',
      before: { status: beforeStatus },
      after: { status: nextStatus },
    });

    res.json(ok(formatAdminUser(target)));
  });

  app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
    const targetId = Number(req.params.id);
    const idx = db.users.findIndex((u) => Number(u.id) === targetId);
    if (idx < 0) {
      return res.json(fail(201, '用户不存在'));
    }
    const target = db.users[idx];
    if (Number(req.adminUser.id) === targetId) {
      return res.json(fail(201, '不能删除当前登录的管理员账号'));
    }
    if (target.role === 'admin' && countOtherActiveAdmins(targetId) === 0) {
      return res.json(fail(201, '系统至少需要保留一个管理员账号'));
    }

    db.users.splice(idx, 1);
    revokeUserSessions(targetId);
    sqliteStore.clearUserFavorites(targetId);
    if (db.searchPrefs) delete db.searchPrefs[String(targetId)];
    if (db.addresses) delete db.addresses[String(targetId)];
    if (db.carts) delete db.carts[`user:${targetId}`];
    saveDb(db);

    recordAudit(req, {
      module: 'user',
      action: 'delete',
      targetId,
      targetName: `${target.name} (${target.phone})`,
      detail: `删除了用户账号 ${target.phone}`,
      before: { phone: target.phone, name: target.name, role: target.role, status: target.status },
    });

    res.json(ok(null));
  });

  // 11. 商品评价管理（分页筛选 + 删除不当评价）
  app.get('/api/admin/reviews', requireAdmin, (req, res) => {
    const keyword = String(req.query.keyword || '').trim();
    const rating = String(req.query.rating || 'all');
    const pageNo = Math.max(1, Number(req.query.pageNo) || 1);
    const pageSize = Math.max(1, Math.min(50, Number(req.query.pageSize) || 12));

    const allProducts = getLiveProducts({ includeOffShelf: true });
    const prodMap = new Map(allProducts.map((p) => [Number(p.id), p]));

    let matchedSkuIds = [];
    if (keyword) {
      const kwLower = keyword.toLowerCase();
      matchedSkuIds = allProducts
        .filter((p) => String(p.title || '').toLowerCase().includes(kwLower))
        .map((p) => Number(p.id));
    }

    const result = sqliteStore.queryAdminReviews({
      keyword,
      rating,
      matchedSkuIds,
      pageNo,
      pageSize,
    });

    const records = result.records.map((r) => {
      const prod = prodMap.get(Number(r.skuId));
      return {
        ...r,
        productTitle: prod ? prod.title : `商品 #${r.skuId}`,
        productImg: prod ? prod.defaultImg : '/api/static/products/phone_iphone.jpg',
      };
    });

    res.json(
      ok({
        records,
        total: result.total,
        pageNo: result.pageNo,
        pageSize: result.pageSize,
      })
    );
  });

  app.delete('/api/admin/reviews/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const deleted = sqliteStore.deleteProductReview(id);
    if (!deleted) {
      return res.json(fail(201, '该评价不存在或已被删除'));
    }

    const allProducts = getLiveProducts({ includeOffShelf: true });
    const prod = allProducts.find((p) => Number(p.id) === Number(deleted.skuId));

    recordAudit(req, {
      module: 'review',
      action: 'delete',
      targetId: deleted.id,
      targetName: prod ? prod.title : `商品 #${deleted.skuId}`,
      detail: `删除了用户「${deleted.userName}」发表的 ${deleted.rating} 星评价`,
      before: {
        userName: deleted.userName,
        rating: `${deleted.rating} 星`,
        content: deleted.content,
      },
    });

    res.json(ok(null));
  });

  // 12. 操作审计日志查询（SQLite 索引分页查询）
  app.get('/api/admin/audit-logs', requireAdmin, (req, res) => {
    const data = sqliteStore.queryAuditLogs({
      module: String(req.query.module || 'all'),
      keyword: String(req.query.keyword || ''),
      pageNo: Number(req.query.pageNo) || 1,
      pageSize: Number(req.query.pageSize) || 15,
    });
    res.json(ok(data));
  });
}

module.exports = { registerAdminRoutes };
