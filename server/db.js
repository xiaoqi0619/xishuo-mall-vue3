const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.join(__dirname, 'data');
const SQLITE_PATH = path.join(DATA_DIR, 'mall.db');
const LEGACY_JSON_PATH = path.join(DATA_DIR, 'db.json');
const DEFAULT_PRODUCT_STOCK = 120;

function safeParseJson(str, fallback) {
  if (!str) return fallback;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

function createSqliteStore({ hashPassword, baseProducts }) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const sqlite = new DatabaseSync(SQLITE_PATH);

  sqlite.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      phone TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      nick_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS codes (
      phone TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS carts (
      cart_key TEXT PRIMARY KEY,
      items_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS addresses (
      user_id INTEGER PRIMARY KEY,
      items_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      order_no TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      status TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      address_json TEXT NOT NULL,
      items_json TEXT NOT NULL,
      total_count INTEGER NOT NULL,
      total_original REAL NOT NULL,
      total_subsidy REAL NOT NULL,
      total_discount REAL NOT NULL,
      total_payable REAL NOT NULL,
      logistics_json TEXT,
      refund_json TEXT,
      created_at TEXT NOT NULL,
      paid_at TEXT NOT NULL,
      shipped_at TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_orders_user_created ON orders(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

    CREATE TABLE IF NOT EXISTS favorites (
      user_id INTEGER NOT NULL,
      sku_id INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, sku_id)
    );
    CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS search_prefs (
      user_id INTEGER PRIMARY KEY,
      history_json TEXT NOT NULL,
      freq_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS custom_products (
      id INTEGER PRIMARY KEY,
      data_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS product_overrides (
      product_id INTEGER PRIMARY KEY,
      patch_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_id INTEGER NOT NULL,
      admin_name TEXT NOT NULL,
      module TEXT NOT NULL,
      action TEXT NOT NULL,
      target_id TEXT NOT NULL,
      target_name TEXT NOT NULL,
      detail TEXT NOT NULL,
      before_json TEXT,
      after_json TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_audit_module ON audit_logs(module);

    CREATE TABLE IF NOT EXISTS product_reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      user_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      spec TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_reviews_sku_id ON product_reviews(sku_id, id DESC);

    CREATE TABLE IF NOT EXISTS sequences (
      seq_key TEXT PRIMARY KEY,
      current_val INTEGER NOT NULL
    );
  `);

  // 兼容已有 mall.db 平滑补充 orders.refund_json 列
  const existingOrderCols = sqlite
    .prepare('PRAGMA table_info(orders)')
    .all()
    .map((c) => c.name);
  if (!existingOrderCols.includes('refund_json')) {
    sqlite.exec('ALTER TABLE orders ADD COLUMN refund_json TEXT');
  }

  let txDepth = 0;

  function withTransaction(fn) {
    const isOuter = txDepth === 0;
    const spName = `sp_${txDepth + 1}`;
    txDepth += 1;
    try {
      if (isOuter) {
        sqlite.exec('BEGIN IMMEDIATE');
      } else {
        sqlite.exec(`SAVEPOINT ${spName}`);
      }
      const result = fn();
      if (isOuter) {
        sqlite.exec('COMMIT');
      } else {
        sqlite.exec(`RELEASE SAVEPOINT ${spName}`);
      }
      return result;
    } catch (err) {
      try {
        if (isOuter) {
          sqlite.exec('ROLLBACK');
        } else {
          sqlite.exec(`ROLLBACK TO SAVEPOINT ${spName}`);
          sqlite.exec(`RELEASE SAVEPOINT ${spName}`);
        }
      } catch {
        // ignore rollback cleanup errors
      }
      throw err;
    } finally {
      txDepth -= 1;
    }
  }

  function createSeedState() {
    const nowIso = new Date().toISOString();
    return {
      users: [
        {
          id: 1,
          phone: '13800138000',
          password: hashPassword('123456'),
          name: '测试用户',
          nickName: '测试用户',
          role: 'user',
          status: 'active',
          createdAt: nowIso,
        },
        {
          id: 2,
          phone: 'admin',
          password: hashPassword('admin123'),
          name: '系统管理员',
          nickName: '系统管理员',
          role: 'admin',
          status: 'active',
          createdAt: nowIso,
        },
      ],
      sessions: {},
      codes: {},
      carts: {},
      addresses: {},
      orders: {},
      searchPrefs: {},
      customProducts: [],
      productOverrides: {},
    };
  }

  function writeAllTables(state) {
    const nowIso = new Date().toISOString();

    sqlite.exec('DELETE FROM users');
    const insUser = sqlite.prepare(
      'INSERT INTO users (id, phone, password, name, nick_name, role, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    for (const u of state.users || []) {
      insUser.run(
        Number(u.id),
        String(u.phone),
        String(u.password || ''),
        String(u.name || u.phone),
        String(u.nickName || u.name || u.phone),
        u.role === 'admin' ? 'admin' : 'user',
        u.status === 'disabled' ? 'disabled' : 'active',
        String(u.createdAt || nowIso)
      );
    }

    sqlite.exec('DELETE FROM sessions');
    const insSess = sqlite.prepare(
      'INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)'
    );
    for (const [token, sess] of Object.entries(state.sessions || {})) {
      const userId = typeof sess === 'number' ? sess : Number(sess && sess.userId);
      const expiresAt =
        typeof sess === 'number'
          ? Date.now() + 7 * 24 * 60 * 60 * 1000
          : Number((sess && sess.expiresAt) || Date.now() + 7 * 24 * 60 * 60 * 1000);
      if (userId) {
        insSess.run(String(token), userId, expiresAt);
      }
    }

    sqlite.exec('DELETE FROM codes');
    const insCode = sqlite.prepare(
      'INSERT INTO codes (phone, code, created_at) VALUES (?, ?, ?)'
    );
    for (const [phone, entry] of Object.entries(state.codes || {})) {
      const codeStr = typeof entry === 'object' && entry !== null ? entry.code : entry;
      const createdAt =
        typeof entry === 'object' && entry !== null && entry.createdAt ? entry.createdAt : nowIso;
      if (codeStr) {
        insCode.run(String(phone), String(codeStr), String(createdAt));
      }
    }

    sqlite.exec('DELETE FROM carts');
    const insCart = sqlite.prepare('INSERT INTO carts (cart_key, items_json) VALUES (?, ?)');
    for (const [cartKey, items] of Object.entries(state.carts || {})) {
      insCart.run(String(cartKey), JSON.stringify(Array.isArray(items) ? items : []));
    }

    sqlite.exec('DELETE FROM addresses');
    const insAddr = sqlite.prepare('INSERT INTO addresses (user_id, items_json) VALUES (?, ?)');
    for (const [uid, items] of Object.entries(state.addresses || {})) {
      insAddr.run(Number(uid), JSON.stringify(Array.isArray(items) ? items : []));
    }

    sqlite.exec('DELETE FROM orders');
    const insOrder = sqlite.prepare(`
      INSERT INTO orders (
        order_no, user_id, status, payment_method, address_json, items_json,
        total_count, total_original, total_subsidy, total_discount, total_payable,
        logistics_json, refund_json, created_at, paid_at, shipped_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const [uid, list] of Object.entries(state.orders || {})) {
      if (!Array.isArray(list)) continue;
      for (const o of list) {
        insOrder.run(
          String(o.orderNo),
          Number(uid),
          String(o.status || 'paid'),
          String(o.paymentMethod || '在线支付'),
          JSON.stringify(o.address || {}),
          JSON.stringify(Array.isArray(o.items) ? o.items : []),
          Number(o.totalCount || 0),
          Number(o.totalOriginal || 0),
          Number(o.totalSubsidy || 0),
          Number(o.totalDiscount || 0),
          Number(o.totalPayable || 0),
          o.logistics ? JSON.stringify(o.logistics) : null,
          o.refund ? JSON.stringify(o.refund) : null,
          String(o.createdAt || nowIso),
          String(o.paidAt || o.createdAt || nowIso),
          o.logistics && o.logistics.shippedAt ? String(o.logistics.shippedAt) : o.shippedAt || null
        );
      }
    }

    sqlite.exec('DELETE FROM search_prefs');
    const insPref = sqlite.prepare(
      'INSERT INTO search_prefs (user_id, history_json, freq_json) VALUES (?, ?, ?)'
    );
    for (const [uid, pref] of Object.entries(state.searchPrefs || {})) {
      insPref.run(
        Number(uid),
        JSON.stringify(Array.isArray(pref && pref.history) ? pref.history : []),
        JSON.stringify((pref && pref.freq) || {})
      );
    }

    sqlite.exec('DELETE FROM custom_products');
    const insCustom = sqlite.prepare(
      'INSERT INTO custom_products (id, data_json, created_at) VALUES (?, ?, ?)'
    );
    for (const p of state.customProducts || []) {
      insCustom.run(Number(p.id), JSON.stringify(p), String(p.createdAt || nowIso));
    }

    sqlite.exec('DELETE FROM product_overrides');
    const insOv = sqlite.prepare(
      'INSERT INTO product_overrides (product_id, patch_json) VALUES (?, ?)'
    );
    for (const [pid, patch] of Object.entries(state.productOverrides || {})) {
      insOv.run(Number(pid), JSON.stringify(patch || {}));
    }
  }

  function hydrateState() {
    const users = sqlite
      .prepare('SELECT id, phone, password, name, nick_name, role, status, created_at FROM users ORDER BY id ASC')
      .all()
      .map((r) => ({
        id: Number(r.id),
        phone: r.phone,
        password: r.password,
        name: r.name,
        nickName: r.nick_name,
        role: r.role || 'user',
        status: r.status || 'active',
        createdAt: r.created_at,
      }));

    const sessions = {};
    for (const r of sqlite.prepare('SELECT token, user_id, expires_at FROM sessions').all()) {
      sessions[r.token] = { userId: Number(r.user_id), expiresAt: Number(r.expires_at) };
    }

    const codes = {};
    for (const r of sqlite.prepare('SELECT phone, code, created_at FROM codes').all()) {
      codes[r.phone] = { code: r.code, createdAt: r.created_at };
    }

    const carts = {};
    for (const r of sqlite.prepare('SELECT cart_key, items_json FROM carts').all()) {
      carts[r.cart_key] = safeParseJson(r.items_json, []);
    }

    const addresses = {};
    for (const r of sqlite.prepare('SELECT user_id, items_json FROM addresses').all()) {
      addresses[String(r.user_id)] = safeParseJson(r.items_json, []);
    }

    const orders = {};
    for (const r of sqlite
      .prepare('SELECT * FROM orders ORDER BY created_at DESC')
      .all()) {
      const uid = String(r.user_id);
      if (!orders[uid]) orders[uid] = [];
      const logistics = safeParseJson(r.logistics_json, null);
      const refund = safeParseJson(r.refund_json, null);
      orders[uid].push({
        orderNo: r.order_no,
        status: r.status,
        paymentMethod: r.payment_method,
        address: safeParseJson(r.address_json, {}),
        items: safeParseJson(r.items_json, []),
        totalCount: Number(r.total_count),
        totalOriginal: Number(r.total_original),
        totalSubsidy: Number(r.total_subsidy),
        totalDiscount: Number(r.total_discount),
        totalPayable: Number(r.total_payable),
        logistics,
        refund,
        createdAt: r.created_at,
        paidAt: r.paid_at,
        shippedAt: r.shipped_at || (logistics && logistics.shippedAt) || null,
      });
    }

    const searchPrefs = {};
    for (const r of sqlite.prepare('SELECT user_id, history_json, freq_json FROM search_prefs').all()) {
      searchPrefs[String(r.user_id)] = {
        history: safeParseJson(r.history_json, []),
        freq: safeParseJson(r.freq_json, {}),
      };
    }

    const customProducts = sqlite
      .prepare('SELECT data_json FROM custom_products ORDER BY id DESC')
      .all()
      .map((r) => safeParseJson(r.data_json, null))
      .filter(Boolean);

    const productOverrides = {};
    for (const r of sqlite.prepare('SELECT product_id, patch_json FROM product_overrides').all()) {
      productOverrides[String(r.product_id)] = safeParseJson(r.patch_json, {});
    }

    return {
      users,
      sessions,
      codes,
      carts,
      addresses,
      orders,
      searchPrefs,
      customProducts,
      productOverrides,
    };
  }

  function ensureAdminAccount(state) {
    const nowIso = new Date().toISOString();
    const hasAdmin = state.users.some((u) => u.role === 'admin' || u.phone === 'admin');
    if (!hasAdmin) {
      const nextId = state.users.reduce((m, u) => Math.max(m, Number(u.id) || 0), 0) + 1;
      state.users.push({
        id: nextId,
        phone: 'admin',
        password: hashPassword('admin123'),
        name: '系统管理员',
        nickName: '系统管理员',
        role: 'admin',
        status: 'active',
        createdAt: nowIso,
      });
    } else {
      state.users.forEach((u) => {
        if (u.phone === 'admin') {
          u.role = 'admin';
          u.status = 'active';
        }
        if (!u.role) u.role = 'user';
        if (!u.status) u.status = 'active';
        if (!u.createdAt) u.createdAt = nowIso;
      });
    }
  }

  function upgradeLegacyPasswords(state) {
    let upgraded = 0;
    for (const u of state.users || []) {
      if (u.password && !String(u.password).startsWith('scrypt:')) {
        u.password = hashPassword(u.password);
        upgraded += 1;
      }
    }
    return upgraded;
  }

  function bootstrapState() {
    const row = sqlite.prepare('SELECT COUNT(*) AS cnt FROM users').get();
    const existingUsers = Number((row && row.cnt) || 0);

    if (existingUsers === 0) {
      let initial = null;
      if (fs.existsSync(LEGACY_JSON_PATH)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(LEGACY_JSON_PATH, 'utf-8'));
          initial = {
            ...createSeedState(),
            ...parsed,
            addresses: parsed.addresses || {},
            orders: parsed.orders || {},
            searchPrefs: parsed.searchPrefs || {},
            customProducts: Array.isArray(parsed.customProducts) ? parsed.customProducts : [],
            productOverrides: parsed.productOverrides || {},
          };
          console.log('[mall-db] Migrated legacy server/data/db.json into SQLite (mall.db)');
        } catch (err) {
          console.warn('[mall-db] Failed to parse legacy db.json, seeding defaults:', err.message);
        }
      }
      if (!initial) {
        initial = createSeedState();
      }
      ensureAdminAccount(initial);
      upgradeLegacyPasswords(initial);
      withTransaction(() => {
        writeAllTables(initial);
      });
      return hydrateState();
    }

    const loaded = hydrateState();
    const beforeCount = loaded.users.length;
    ensureAdminAccount(loaded);
    const upgradedCount = upgradeLegacyPasswords(loaded);
    if (loaded.users.length !== beforeCount || upgradedCount > 0) {
      if (upgradedCount > 0) {
        console.log(`[mall-db] Upgraded ${upgradedCount} legacy plaintext password(s) to scrypt`);
      }
      withTransaction(() => {
        writeAllTables(loaded);
      });
    }
    return loaded;
  }

  function nextSequenceValue(seqKey, minFloor = 0) {
    return withTransaction(() => {
      const row = sqlite
        .prepare('SELECT current_val FROM sequences WHERE seq_key = ?')
        .get(String(seqKey));
      const stored = row ? Number(row.current_val) || 0 : 0;
      const nextVal = Math.max(stored, Number(minFloor) || 0) + 1;
      sqlite
        .prepare(
          'INSERT INTO sequences (seq_key, current_val) VALUES (?, ?) ON CONFLICT(seq_key) DO UPDATE SET current_val = excluded.current_val'
        )
        .run(String(seqKey), nextVal);
      return nextVal;
    });
  }

  function generateDailyOrderNo(now = new Date()) {
    const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}`;
    const prefix = `XS${dateStr}`;
    const existingRows = sqlite
      .prepare('SELECT order_no FROM orders WHERE order_no LIKE ?')
      .all(`${prefix}%`);

    let maxSeqToday = 0;
    const existingSet = new Set();
    for (const r of existingRows) {
      const no = String(r.order_no || '');
      existingSet.add(no);
      const suffix = no.slice(prefix.length);
      // 仅将当日标准 4 位及以上顺序列号纳入基线，忽略历史旧版 6 位毫秒尾号
      if (/^\d{4,5}$/.test(suffix)) {
        const n = Number(suffix);
        if (n > maxSeqToday) maxSeqToday = n;
      }
    }

    let candidate = '';
    do {
      const seq = nextSequenceValue(`order:${dateStr}`, maxSeqToday);
      candidate = `${prefix}${String(seq).padStart(4, '0')}`;
      maxSeqToday = seq;
    } while (existingSet.has(candidate));

    return candidate;
  }

  function nextProductId(state) {
    let maxId = 1000;
    for (const p of baseProducts || []) {
      maxId = Math.max(maxId, Number(p.id) || 0);
    }
    for (const p of (state && state.customProducts) || []) {
      maxId = Math.max(maxId, Number(p.id) || 0);
    }
    for (const k of Object.keys((state && state.productOverrides) || {})) {
      maxId = Math.max(maxId, Number(k) || 0);
    }
    for (const r of sqlite.prepare('SELECT items_json FROM orders').all()) {
      const items = safeParseJson(r.items_json, []);
      for (const it of items) {
        maxId = Math.max(maxId, Number(it && it.skuId) || 0);
      }
    }
    const revRow = sqlite.prepare('SELECT MAX(sku_id) AS m FROM product_reviews').get();
    if (revRow && revRow.m) maxId = Math.max(maxId, Number(revRow.m) || 0);

    const auditRows = sqlite
      .prepare("SELECT target_id FROM audit_logs WHERE module = 'product'")
      .all();
    for (const r of auditRows) {
      const tid = String(r.target_id || '').trim();
      if (/^\d+$/.test(tid)) {
        maxId = Math.max(maxId, Number(tid));
      }
    }
    return nextSequenceValue('product_id', maxId);
  }

  function nextUserId(state) {
    let maxId = 0;
    for (const u of (state && state.users) || []) {
      maxId = Math.max(maxId, Number(u.id) || 0);
    }
    for (const k of Object.keys((state && state.orders) || {})) {
      maxId = Math.max(maxId, Number(k) || 0);
    }
    for (const k of Object.keys((state && state.addresses) || {})) {
      maxId = Math.max(maxId, Number(k) || 0);
    }
    const auditRows = sqlite
      .prepare("SELECT target_id FROM audit_logs WHERE module = 'user'")
      .all();
    for (const r of auditRows) {
      const tid = String(r.target_id || '').trim();
      if (/^\d+$/.test(tid)) {
        maxId = Math.max(maxId, Number(tid));
      }
    }
    return nextSequenceValue('user_id', maxId);
  }

  function persistState(state) {
    withTransaction(() => {
      writeAllTables(state);
    });
  }

  // 直接在 SQLite 事务内原子调整商品库存（delta < 0 扣减，delta > 0 回滚/补货）
  function adjustProductStockInTx(state, skuId, delta) {
    const id = Number(skuId);
    const customIdx = (state.customProducts || []).findIndex((p) => Number(p.id) === id);
    if (customIdx >= 0) {
      const target = state.customProducts[customIdx];
      const currentStock = Math.max(0, Number(target.stock ?? 0));
      const nextStock = currentStock + Number(delta);
      if (nextStock < 0) {
        const err = new Error(`库存不足：「${target.title}」当前仅剩 ${currentStock} 件`);
        err.code = 'INSUFFICIENT_STOCK';
        throw err;
      }
      target.stock = nextStock;
      sqlite
        .prepare('UPDATE custom_products SET data_json = ? WHERE id = ?')
        .run(JSON.stringify(target), id);
      return { title: target.title, beforeStock: currentStock, afterStock: nextStock };
    }

    const baseProd = baseProducts.find((p) => Number(p.id) === id);
    if (!baseProd) {
      const err = new Error(`商品 #${id} 不存在或已下架`);
      err.code = 'PRODUCT_NOT_FOUND';
      throw err;
    }
    if (!state.productOverrides) state.productOverrides = {};
    const ov = state.productOverrides[String(id)] || {};
    const currentStock = Math.max(0, Number(ov.stock !== undefined ? ov.stock : DEFAULT_PRODUCT_STOCK));
    const nextStock = currentStock + Number(delta);
    if (nextStock < 0) {
      const err = new Error(`库存不足：「${ov.title || baseProd.title}」当前仅剩 ${currentStock} 件`);
      err.code = 'INSUFFICIENT_STOCK';
      throw err;
    }
    const nextOv = { ...ov, stock: nextStock };
    state.productOverrides[String(id)] = nextOv;
    sqlite
      .prepare(
        'INSERT INTO product_overrides (product_id, patch_json) VALUES (?, ?) ON CONFLICT(product_id) DO UPDATE SET patch_json = excluded.patch_json'
      )
      .run(id, JSON.stringify(nextOv));
    return {
      title: ov.title || baseProd.title,
      beforeStock: currentStock,
      afterStock: nextStock,
    };
  }

  // ACID 事务下单：校验并扣减所有商品库存 + 写入订单 + 清理已勾选购物车
  function createOrderAtomic({ state, userId, order, clearCheckedCartKey }) {
    const stockSnapshots = [];
    // 保存快照以便回滚内存状态（若 SQLite 事务回滚）
    const prevCustom = JSON.stringify(state.customProducts || []);
    const prevOverrides = JSON.stringify(state.productOverrides || {});

    try {
      withTransaction(() => {
        // 合并同一商品多个规格的数量后统一扣减库存
        const qtyBySku = new Map();
        for (const item of order.items || []) {
          const skuId = Number(item.skuId);
          qtyBySku.set(skuId, (qtyBySku.get(skuId) || 0) + Math.max(1, Number(item.skuNum) || 1));
        }

        for (const [skuId, totalQty] of qtyBySku.entries()) {
          const snap = adjustProductStockInTx(state, skuId, -totalQty);
          stockSnapshots.push({ skuId, qty: totalQty, ...snap });
        }

        // 在 BEGIN IMMEDIATE 事务内原子分配当日严格递增订单号，杜绝撞号或倒挂
        if (!order.orderNo) {
          order.orderNo = generateDailyOrderNo(new Date(order.createdAt || Date.now()));
        }

        sqlite
          .prepare(
            `INSERT INTO orders (
              order_no, user_id, status, payment_method, address_json, items_json,
              total_count, total_original, total_subsidy, total_discount, total_payable,
              logistics_json, created_at, paid_at, shipped_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            String(order.orderNo),
            Number(userId),
            String(order.status),
            String(order.paymentMethod),
            JSON.stringify(order.address || {}),
            JSON.stringify(order.items || []),
            Number(order.totalCount),
            Number(order.totalOriginal),
            Number(order.totalSubsidy),
            Number(order.totalDiscount),
            Number(order.totalPayable),
            null,
            String(order.createdAt),
            String(order.paidAt),
            null
          );

        if (clearCheckedCartKey) {
          const prevCart = Array.isArray(state.carts[clearCheckedCartKey])
            ? state.carts[clearCheckedCartKey]
            : [];
          const remain = prevCart.filter((item) => Number(item.isChecked) !== 1);
          state.carts[clearCheckedCartKey] = remain;
          sqlite
            .prepare(
              'INSERT INTO carts (cart_key, items_json) VALUES (?, ?) ON CONFLICT(cart_key) DO UPDATE SET items_json = excluded.items_json'
            )
            .run(String(clearCheckedCartKey), JSON.stringify(remain));
        }
      });

      const uidKey = String(userId);
      if (!Array.isArray(state.orders[uidKey])) state.orders[uidKey] = [];
      state.orders[uidKey].unshift(order);
      return { order, stockSnapshots };
    } catch (err) {
      // 还原内存态与 SQLite 回滚保持严格一致
      state.customProducts = safeParseJson(prevCustom, []);
      state.productOverrides = safeParseJson(prevOverrides, {});
      throw err;
    }
  }

  // ACID 事务更新订单状态：取消时自动回滚库存，发货时保存物流单号
  function updateOrderStatusAtomic({ state, orderNo, nextStatus, ownerUserId = null, logistics = null }) {
    const prevCustom = JSON.stringify(state.customProducts || []);
    const prevOverrides = JSON.stringify(state.productOverrides || {});

    try {
      return withTransaction(() => {
        const row = sqlite
          .prepare('SELECT * FROM orders WHERE order_no = ?')
          .get(String(orderNo));
        if (!row) {
          const err = new Error('订单不存在');
          err.code = 'ORDER_NOT_FOUND';
          throw err;
        }
        if (ownerUserId !== null && Number(row.user_id) !== Number(ownerUserId)) {
          const err = new Error('无权操作该订单');
          err.code = 'FORBIDDEN';
          throw err;
        }

        const previousStatus = String(row.status);
        const items = safeParseJson(row.items_json, []);
        const restoredItems = [];

        // 严格订单状态机校验：防止已取消/已退款/已完成订单被非法复活，或未发货订单提前确认收货
        if (previousStatus === 'cancelled') {
          const err = new Error('已取消的订单无法更改状态');
          err.code = 'INVALID_TRANSITION';
          throw err;
        }
        if (previousStatus === 'refunded') {
          const err = new Error('已退款的订单无法更改状态');
          err.code = 'INVALID_TRANSITION';
          throw err;
        }
        if (previousStatus === 'refund_pending') {
          const err = new Error('订单正在售后处理中，请先完成或撤销售后申请');
          err.code = 'INVALID_TRANSITION';
          throw err;
        }
        if (previousStatus === 'completed') {
          const err = new Error('已完成的订单无法更改状态');
          err.code = 'INVALID_TRANSITION';
          throw err;
        }
        if (previousStatus === 'paid' && nextStatus === 'completed') {
          const err = new Error('订单尚未发货，暂不能确认收货');
          err.code = 'INVALID_TRANSITION';
          throw err;
        }
        if (previousStatus === 'shipped' && nextStatus === 'shipped') {
          const err = new Error('该订单已发货，请勿重复发货');
          err.code = 'INVALID_TRANSITION';
          throw err;
        }
        if (previousStatus === 'shipped' && nextStatus === 'paid') {
          const err = new Error('已发货订单无法退回待发货状态');
          err.code = 'INVALID_TRANSITION';
          throw err;
        }
        if (ownerUserId !== null && previousStatus === 'shipped' && nextStatus === 'cancelled') {
          const err = new Error('订单已发货，如需退货请在订单页发起申请售后');
          err.code = 'INVALID_TRANSITION';
          throw err;
        }

        if (nextStatus === 'cancelled') {
          for (const item of items) {
            const qty = Math.max(1, Number(item.skuNum) || 1);
            try {
              const snap = adjustProductStockInTx(state, item.skuId, qty);
              restoredItems.push({ skuId: item.skuId, qty, ...snap });
            } catch {
              // 商品若已被管理员永久删除则忽略库存回滚
            }
          }
        }

        let nextLogistics = safeParseJson(row.logistics_json, null);
        let nextShippedAt = row.shipped_at || null;
        if (nextStatus === 'shipped') {
          const cleanCarrier = String((logistics && logistics.carrier) || '').trim();
          const cleanTrackingNo = String((logistics && logistics.trackingNo) || '')
            .trim()
            .toUpperCase();
          if (!cleanCarrier) {
            const err = new Error('请选择快递公司');
            err.code = 'INVALID_LOGISTICS';
            throw err;
          }
          if (!/^[A-Z0-9-]{6,32}$/.test(cleanTrackingNo)) {
            const err = new Error('请输入有效的快递单号（6–32 位字母或数字）');
            err.code = 'INVALID_LOGISTICS';
            throw err;
          }
          // 校验快递单号不与其他有效订单重复
          const otherShipped = sqlite
            .prepare(
              "SELECT order_no, logistics_json FROM orders WHERE order_no != ? AND status NOT IN ('cancelled', 'refunded') AND logistics_json IS NOT NULL"
            )
            .all(String(orderNo));
          for (const other of otherShipped) {
            const otherLogi = safeParseJson(other.logistics_json, null);
            if (
              otherLogi &&
              String(otherLogi.trackingNo || '').trim().toUpperCase() === cleanTrackingNo
            ) {
              const err = new Error(`快递单号 ${cleanTrackingNo} 已被订单 ${other.order_no} 使用，请核对`);
              err.code = 'DUPLICATE_TRACKING';
              throw err;
            }
          }

          const shippedAt = new Date().toISOString();
          nextLogistics = {
            carrier: cleanCarrier,
            trackingNo: cleanTrackingNo,
            shipRemark: String((logistics && logistics.shipRemark) || '').trim(),
            shippedAt,
          };
          nextShippedAt = shippedAt;
        }

        sqlite
          .prepare(
            'UPDATE orders SET status = ?, logistics_json = ?, shipped_at = ? WHERE order_no = ?'
          )
          .run(
            String(nextStatus),
            nextLogistics ? JSON.stringify(nextLogistics) : null,
            nextShippedAt,
            String(orderNo)
          );

        const uidKey = String(row.user_id);
        const userOrders = state.orders[uidKey] || [];
        const memOrder = userOrders.find((o) => o.orderNo === String(orderNo));
        if (memOrder) {
          memOrder.status = nextStatus;
          memOrder.logistics = nextLogistics;
          memOrder.shippedAt = nextShippedAt;
        }

        return {
          order: memOrder || {
            orderNo: row.order_no,
            status: nextStatus,
            paymentMethod: row.payment_method,
            address: safeParseJson(row.address_json, {}),
            items,
            totalCount: Number(row.total_count),
            totalOriginal: Number(row.total_original),
            totalSubsidy: Number(row.total_subsidy),
            totalDiscount: Number(row.total_discount),
            totalPayable: Number(row.total_payable),
            logistics: nextLogistics,
            refund: safeParseJson(row.refund_json, null),
            createdAt: row.created_at,
            paidAt: row.paid_at,
            shippedAt: nextShippedAt,
          },
          previousStatus,
          restoredItems,
        };
      });
    } catch (err) {
      state.customProducts = safeParseJson(prevCustom, []);
      state.productOverrides = safeParseJson(prevOverrides, {});
      throw err;
    }
  }

  // 买家发起或撤销售后退货退款申请
  function requestOrderRefundAtomic({ state, orderNo, ownerUserId, action = 'request', reason = '', description = '' }) {
    return withTransaction(() => {
      const row = sqlite.prepare('SELECT * FROM orders WHERE order_no = ?').get(String(orderNo));
      if (!row) throw new Error('订单不存在');
      if (Number(row.user_id) !== Number(ownerUserId)) throw new Error('无权操作该订单');

      const currentStatus = String(row.status);
      const existingRefund = safeParseJson(row.refund_json, null);

      if (action === 'cancel') {
        if (currentStatus !== 'refund_pending') {
          throw new Error('当前订单不在待处理售后状态，无法撤销');
        }
        const restoredStatus =
          existingRefund && (existingRefund.previousStatus === 'shipped' || existingRefund.previousStatus === 'completed')
            ? existingRefund.previousStatus
            : row.shipped_at
              ? 'shipped'
              : 'completed';
        const nextRefund = {
          ...(existingRefund || {}),
          status: 'cancelled',
          resolvedAt: new Date().toISOString(),
        };
        sqlite
          .prepare('UPDATE orders SET status = ?, refund_json = ? WHERE order_no = ?')
          .run(restoredStatus, JSON.stringify(nextRefund), String(orderNo));

        const uidKey = String(row.user_id);
        const memOrder = (state.orders[uidKey] || []).find((o) => o.orderNo === String(orderNo));
        if (memOrder) {
          memOrder.status = restoredStatus;
          memOrder.refund = nextRefund;
        }
        return memOrder || { orderNo: row.order_no, status: restoredStatus, refund: nextRefund };
      }

      if (currentStatus !== 'shipped' && currentStatus !== 'completed') {
        if (currentStatus === 'paid') {
          throw new Error('订单尚未发货，可直接点击「取消订单」立即退回款项');
        }
        throw new Error('当前订单状态不支持发起售后申请');
      }

      const cleanReason = String(reason || '').trim();
      if (!cleanReason) {
        throw new Error('请选择售后退款原因');
      }

      const nextRefund = {
        status: 'pending',
        reason: cleanReason.slice(0, 60),
        description: String(description || '').trim().slice(0, 300),
        previousStatus: currentStatus,
        requestedAt: new Date().toISOString(),
        resolvedAt: null,
        adminNote: '',
      };

      sqlite
        .prepare('UPDATE orders SET status = ?, refund_json = ? WHERE order_no = ?')
        .run('refund_pending', JSON.stringify(nextRefund), String(orderNo));

      const uidKey = String(row.user_id);
      const memOrder = (state.orders[uidKey] || []).find((o) => o.orderNo === String(orderNo));
      if (memOrder) {
        memOrder.status = 'refund_pending';
        memOrder.refund = nextRefund;
      }
      return memOrder || { orderNo: row.order_no, status: 'refund_pending', refund: nextRefund };
    });
  }

  // 管理员审核售后申请：同意时原子回补库存并置为 refunded；驳回时恢复原订单状态
  function resolveOrderRefundAtomic({ state, orderNo, decision, adminNote = '' }) {
    const prevCustom = JSON.stringify(state.customProducts || []);
    const prevOverrides = JSON.stringify(state.productOverrides || {});

    try {
      return withTransaction(() => {
        const row = sqlite.prepare('SELECT * FROM orders WHERE order_no = ?').get(String(orderNo));
        if (!row) throw new Error('订单不存在');
        if (String(row.status) !== 'refund_pending') {
          throw new Error('该订单当前没有待审核的售后申请');
        }

        const existingRefund = safeParseJson(row.refund_json, {}) || {};
        const items = safeParseJson(row.items_json, []);
        const restoredItems = [];
        const resolvedAt = new Date().toISOString();
        const cleanNote = String(adminNote || '').trim().slice(0, 200);

        let nextStatus = 'refunded';
        let nextRefundStatus = 'approved';

        if (decision === 'approve') {
          for (const item of items) {
            const qty = Math.max(1, Number(item.skuNum) || 1);
            try {
              const snap = adjustProductStockInTx(state, item.skuId, qty);
              restoredItems.push({ skuId: item.skuId, qty, ...snap });
            } catch {
              // 商品已被永久删除时忽略库存回补
            }
          }
        } else if (decision === 'reject') {
          nextStatus =
            existingRefund.previousStatus === 'shipped' || existingRefund.previousStatus === 'completed'
              ? existingRefund.previousStatus
              : row.shipped_at
                ? 'shipped'
                : 'completed';
          nextRefundStatus = 'rejected';
        } else {
          throw new Error('无效的审核操作');
        }

        const nextRefund = {
          ...existingRefund,
          status: nextRefundStatus,
          resolvedAt,
          adminNote: cleanNote,
        };

        sqlite
          .prepare('UPDATE orders SET status = ?, refund_json = ? WHERE order_no = ?')
          .run(nextStatus, JSON.stringify(nextRefund), String(orderNo));

        const uidKey = String(row.user_id);
        const memOrder = (state.orders[uidKey] || []).find((o) => o.orderNo === String(orderNo));
        if (memOrder) {
          memOrder.status = nextStatus;
          memOrder.refund = nextRefund;
        }

        return {
          order: memOrder || {
            orderNo: row.order_no,
            status: nextStatus,
            refund: nextRefund,
          },
          previousStatus: 'refund_pending',
          restoredItems,
        };
      });
    } catch (err) {
      state.customProducts = safeParseJson(prevCustom, []);
      state.productOverrides = safeParseJson(prevOverrides, {});
      throw err;
    }
  }

  function insertAuditLog({
    adminId,
    adminName,
    module,
    action,
    targetId = '',
    targetName = '',
    detail = '',
    before = null,
    after = null,
  }) {
    const createdAt = new Date().toISOString();
    const res = sqlite
      .prepare(
        `INSERT INTO audit_logs (
          admin_id, admin_name, module, action, target_id, target_name, detail,
          before_json, after_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        Number(adminId || 0),
        String(adminName || '系统管理员'),
        String(module || 'system'),
        String(action || 'update'),
        String(targetId),
        String(targetName),
        String(detail),
        before !== null && before !== undefined ? JSON.stringify(before) : null,
        after !== null && after !== undefined ? JSON.stringify(after) : null,
        createdAt
      );

    return {
      id: Number(res.lastInsertRowid),
      adminId: Number(adminId || 0),
      adminName: String(adminName || '系统管理员'),
      module: String(module || 'system'),
      action: String(action || 'update'),
      targetId: String(targetId),
      targetName: String(targetName),
      detail: String(detail),
      before,
      after,
      createdAt,
    };
  }

  function queryAuditLogs({ module = 'all', keyword = '', pageNo = 1, pageSize = 15 } = {}) {
    const conditions = [];
    const params = [];

    if (module && module !== 'all') {
      conditions.push('module = ?');
      params.push(String(module));
    }
    const cleanKw = String(keyword || '').trim();
    if (cleanKw) {
      conditions.push('(admin_name LIKE ? OR target_name LIKE ? OR target_id LIKE ? OR detail LIKE ? OR action LIKE ?)');
      const like = `%${cleanKw}%`;
      params.push(like, like, like, like, like);
    }

    const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countRow = sqlite
      .prepare(`SELECT COUNT(*) AS total FROM audit_logs ${whereSql}`)
      .get(...params);
    const total = Number((countRow && countRow.total) || 0);

    const safePageSize = Math.max(1, Math.min(50, Number(pageSize) || 15));
    const safePageNo = Math.max(1, Number(pageNo) || 1);
    const offset = (safePageNo - 1) * safePageSize;

    const rows = sqlite
      .prepare(
        `SELECT * FROM audit_logs ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`
      )
      .all(...params, safePageSize, offset)
      .map((r) => ({
        id: Number(r.id),
        adminId: Number(r.admin_id),
        adminName: r.admin_name,
        module: r.module,
        action: r.action,
        targetId: r.target_id,
        targetName: r.target_name,
        detail: r.detail,
        before: safeParseJson(r.before_json, null),
        after: safeParseJson(r.after_json, null),
        createdAt: r.created_at,
      }));

    return {
      records: rows,
      total,
      pageNo: safePageNo,
      pageSize: safePageSize,
    };
  }

  function insertProductReview({ skuId, userId, userName, rating, spec = '', content = '' }) {
    const createdAt = new Date().toISOString();
    const safeRating = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));
    const res = sqlite
      .prepare(
        `INSERT INTO product_reviews (
          sku_id, user_id, user_name, rating, spec, content, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        Number(skuId),
        Number(userId || 0),
        String(userName || '匿名用户'),
        safeRating,
        String(spec || '标准版'),
        String(content || '').trim(),
        createdAt
      );

    return {
      id: Number(res.lastInsertRowid),
      skuId: Number(skuId),
      user: String(userName || '匿名用户'),
      rating: safeRating,
      spec: String(spec || '标准版'),
      date: createdAt.slice(0, 10),
      content: String(content || '').trim(),
      isUserReview: true,
    };
  }

  function getProductReviews(skuId) {
    return sqlite
      .prepare('SELECT * FROM product_reviews WHERE sku_id = ? ORDER BY id DESC LIMIT 50')
      .all(Number(skuId))
      .map((r) => ({
        id: 100000 + Number(r.id),
        rawId: Number(r.id),
        userId: Number(r.user_id || 0),
        user: r.user_name,
        rating: Number(r.rating),
        spec: r.spec,
        date: String(r.created_at || '').slice(0, 10),
        content: r.content,
        isUserReview: true,
      }));
  }

  function countUserProductReviews(userId, skuId) {
    const row = sqlite
      .prepare('SELECT COUNT(*) AS cnt FROM product_reviews WHERE user_id = ? AND sku_id = ?')
      .get(Number(userId), Number(skuId));
    return Number((row && row.cnt) || 0);
  }

  function syncReviewerName(userId, nextName) {
    const clean = String(nextName || '').trim();
    if (!clean) return;
    sqlite
      .prepare('UPDATE product_reviews SET user_name = ? WHERE user_id = ?')
      .run(clean, Number(userId));
  }

  function queryAdminReviews({
    keyword = '',
    rating = 'all',
    matchedSkuIds = [],
    pageNo = 1,
    pageSize = 12,
  } = {}) {
    const conditions = [];
    const params = [];

    if (rating === 'good') {
      conditions.push('rating >= 4');
    } else if (rating === 'mid') {
      conditions.push('rating = 3');
    } else if (rating === 'bad') {
      conditions.push('rating <= 2');
    }

    const cleanKw = String(keyword || '').trim();
    if (cleanKw) {
      const normalizedId = cleanKw.replace(/^(#|编号\s*)/i, '').trim();
      const subConds = ['user_name LIKE ?', 'content LIKE ?', 'spec LIKE ?'];
      const like = `%${cleanKw}%`;
      params.push(like, like, like);
      if (/^\d+$/.test(normalizedId)) {
        subConds.push('sku_id = ?', 'id = ?');
        params.push(Number(normalizedId), Number(normalizedId));
      }
      if (Array.isArray(matchedSkuIds) && matchedSkuIds.length > 0) {
        const safeIds = matchedSkuIds.slice(0, 100).map((n) => Number(n));
        subConds.push(`sku_id IN (${safeIds.map(() => '?').join(',')})`);
        params.push(...safeIds);
      }
      conditions.push(`(${subConds.join(' OR ')})`);
    }

    const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const countRow = sqlite
      .prepare(`SELECT COUNT(*) AS total FROM product_reviews ${whereSql}`)
      .get(...params);
    const total = Number((countRow && countRow.total) || 0);

    const safePageSize = Math.max(1, Math.min(50, Number(pageSize) || 12));
    const safePageNo = Math.max(1, Number(pageNo) || 1);
    const offset = (safePageNo - 1) * safePageSize;

    const rows = sqlite
      .prepare(`SELECT * FROM product_reviews ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`)
      .all(...params, safePageSize, offset)
      .map((r) => ({
        id: Number(r.id),
        skuId: Number(r.sku_id),
        userId: Number(r.user_id),
        userName: r.user_name,
        rating: Number(r.rating),
        spec: r.spec,
        content: r.content,
        createdAt: r.created_at,
      }));

    return {
      records: rows,
      total,
      pageNo: safePageNo,
      pageSize: safePageSize,
    };
  }

  function deleteProductReview(reviewId) {
    const target = sqlite
      .prepare('SELECT * FROM product_reviews WHERE id = ?')
      .get(Number(reviewId));
    if (!target) return null;
    sqlite.prepare('DELETE FROM product_reviews WHERE id = ?').run(Number(reviewId));
    return {
      id: Number(target.id),
      skuId: Number(target.sku_id),
      userId: Number(target.user_id),
      userName: target.user_name,
      rating: Number(target.rating),
      spec: target.spec,
      content: target.content,
      createdAt: target.created_at,
    };
  }

  function getUserFavoriteIds(userId) {
    return sqlite
      .prepare('SELECT sku_id, created_at FROM favorites WHERE user_id = ? ORDER BY created_at DESC')
      .all(Number(userId))
      .map((r) => ({ skuId: Number(r.sku_id), createdAt: r.created_at }));
  }

  function isProductFavorited(userId, skuId) {
    const row = sqlite
      .prepare('SELECT 1 AS ok FROM favorites WHERE user_id = ? AND sku_id = ?')
      .get(Number(userId), Number(skuId));
    return Boolean(row);
  }

  function addFavorite(userId, skuId) {
    const createdAt = new Date().toISOString();
    sqlite
      .prepare(
        'INSERT INTO favorites (user_id, sku_id, created_at) VALUES (?, ?, ?) ON CONFLICT(user_id, sku_id) DO UPDATE SET created_at = excluded.created_at'
      )
      .run(Number(userId), Number(skuId), createdAt);
    return { userId: Number(userId), skuId: Number(skuId), createdAt };
  }

  function removeFavorite(userId, skuId) {
    sqlite
      .prepare('DELETE FROM favorites WHERE user_id = ? AND sku_id = ?')
      .run(Number(userId), Number(skuId));
  }

  function clearUserFavorites(userId) {
    sqlite.prepare('DELETE FROM favorites WHERE user_id = ?').run(Number(userId));
  }

  function getEngineStats() {
    const jm = sqlite.prepare('PRAGMA journal_mode').get();
    const auditRow = sqlite.prepare('SELECT COUNT(*) AS total FROM audit_logs').get();
    return {
      engine: `SQLite (Node ${process.version} node:sqlite)`,
      journalMode: String((jm && jm.journal_mode) || 'wal').toUpperCase(),
      dbFile: 'server/data/mall.db',
      auditLogCount: Number((auditRow && auditRow.total) || 0),
    };
  }

  return {
    sqlite,
    withTransaction,
    bootstrapState,
    persistState,
    nextSequenceValue,
    generateDailyOrderNo,
    nextProductId,
    nextUserId,
    adjustProductStockInTx,
    createOrderAtomic,
    updateOrderStatusAtomic,
    requestOrderRefundAtomic,
    resolveOrderRefundAtomic,
    insertAuditLog,
    queryAuditLogs,
    insertProductReview,
    getProductReviews,
    countUserProductReviews,
    syncReviewerName,
    queryAdminReviews,
    deleteProductReview,
    getUserFavoriteIds,
    isProductFavorited,
    addFavorite,
    removeFavorite,
    clearUserFavorites,
    getEngineStats,
  };
}

module.exports = { createSqliteStore, DEFAULT_PRODUCT_STOCK };
