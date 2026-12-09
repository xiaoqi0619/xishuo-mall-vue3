// 2025–2026 国家消费品以旧换新官方国补规则 + 今日必抢（1小时一换温和随机折）引擎
// 官方标准（国家发改委/财政部/商务部）：
// 1. 一级能效家电与电脑（冰箱、洗衣机、电视、空调、热水器、笔记本/游戏本）：按售价补贴 15%，单件最高 ¥1500
// 2. 3C 数码购新（手机、平板）：单件售价 <= ¥6000，按售价补贴 15%，单件最高 ¥500（超 ¥6000 不享该项补贴）

const APPLIANCE_COMPUTER_SUBSIDY_C3 = new Set([
  2001, // 4K电视
  2002, // 滚筒洗衣机
  2003, // 变频空调
  2004, // 双开门冰箱
  2007, // 电热水器
  3001, // 轻薄笔记本
  3002, // 游戏本
]);

const DIGITAL_SUBSIDY_C3 = new Set([
  1001, // 智能手机
  1002, // 5G手机
  1003, // 拍照手机
  1004, // 游戏手机
  3003, // 平板电脑
]);

const SUBSIDY_RATE = 0.15;
const APPLIANCE_SUBSIDY_CAP = 1500;
const DIGITAL_PRICE_LIMIT = 6000;
const DIGITAL_SUBSIDY_CAP = 500;

const ONE_HOUR_MS = 60 * 60 * 1000;
const MILD_DISCOUNT_RATES = [0.88, 0.9, 0.91, 0.92, 0.93, 0.94, 0.95, 0.96];

function createSeededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatSlotLabel(startMs, endMs) {
  const s = new Date(startMs);
  const e = new Date(endMs);
  return `${pad2(s.getHours())}:00 - ${pad2(e.getHours())}:00 场`;
}

function formatDiscountText(rate) {
  const raw = (rate * 10).toFixed(1);
  return raw.endsWith('.0') ? `${raw.slice(0, -2)}折` : `${raw}折`;
}

/**
 * 判断单个商品是否符合国家补贴政策及具体补贴额
 */
function evaluateNationalSubsidy(product) {
  const originalPrice = Number(product.price);
  const c3 = Number(product.category3Id);

  // 1. 家电与电脑（一级能效家电 + 笔记本/游戏本）：补 15%，上限 ¥1500
  if (APPLIANCE_COMPUTER_SUBSIDY_C3.has(c3)) {
    const subsidyAmount = Math.min(APPLIANCE_SUBSIDY_CAP, Math.round(originalPrice * SUBSIDY_RATE));
    return {
      subsidyEligible: true,
      subsidyType: 'appliance',
      subsidyRateText: '15%',
      subsidyCap: APPLIANCE_SUBSIDY_CAP,
      subsidyAmount,
      subsidyRuleText: '一级能效家电/电脑国补 15%（最高 ¥1500）',
    };
  }

  // 2. 3C 数码购新（手机、平板）：单价 <= 6000 元，补 15%，上限 ¥500
  if (DIGITAL_SUBSIDY_C3.has(c3) && originalPrice <= DIGITAL_PRICE_LIMIT) {
    const subsidyAmount = Math.min(DIGITAL_SUBSIDY_CAP, Math.round(originalPrice * SUBSIDY_RATE));
    return {
      subsidyEligible: true,
      subsidyType: 'digital',
      subsidyRateText: '15%',
      subsidyCap: DIGITAL_SUBSIDY_CAP,
      subsidyAmount,
      subsidyRuleText: '≤¥6000 手机/平板国补 15%（最高 ¥500）',
    };
  }

  return {
    subsidyEligible: false,
    subsidyType: '',
    subsidyRateText: '',
    subsidyCap: 0,
    subsidyAmount: 0,
    subsidyRuleText: '',
  };
}

/**
 * 每整点小时自动轮换 8 款非国补商品，给予 8.8~9.6 折随机轻度优惠
 */
function getHourlyFlashSale(products, now = Date.now()) {
  const slotId = Math.floor(now / ONE_HOUR_MS);
  const slotStartTime = slotId * ONE_HOUR_MS;
  const slotEndTime = slotStartTime + ONE_HOUR_MS;
  const slotLabel = formatSlotLabel(slotStartTime, slotEndTime);

  const rand = createSeededRandom(slotId * 2654435761 + 1013904223);

  // 从不参与国补且单价 >= 25 元的商品池中随机抽取，避免与国补叠加冲突
  const pool = products
    .filter((p) => !evaluateNationalSubsidy(p).subsidyEligible && p.price >= 25)
    .slice();

  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const picked = [];
  const usedCats = new Set();
  for (const item of pool) {
    if (picked.length >= 8) break;
    if (!usedCats.has(item.category1Id)) {
      usedCats.add(item.category1Id);
      picked.push(item);
    }
  }
  for (const item of pool) {
    if (picked.length >= 8) break;
    if (!picked.includes(item)) picked.push(item);
  }

  const itemMap = new Map();
  const items = picked.map((product) => {
    const rate = MILD_DISCOUNT_RATES[Math.floor(rand() * MILD_DISCOUNT_RATES.length)];
    const flashPrice = Math.max(1, Math.round(product.price * rate));
    const entry = {
      product,
      discountRate: rate,
      discountText: formatDiscountText(rate),
      flashPrice,
      savedAmount: product.price - flashPrice,
    };
    itemMap.set(product.id, entry);
    return entry;
  });

  return {
    slotId,
    slotStartTime,
    slotEndTime,
    slotLabel,
    serverTime: now,
    items,
    itemMap,
  };
}

function getProductPromo(product, flashSale) {
  const originalPrice = Number(product.price);
  const sub = evaluateNationalSubsidy(product);
  const flashEntry = !sub.subsidyEligible && flashSale ? flashSale.itemMap.get(product.id) : null;

  let finalPrice = originalPrice;
  let flashSavedAmount = 0;
  if (sub.subsidyEligible) {
    finalPrice = originalPrice - sub.subsidyAmount;
  } else if (flashEntry) {
    finalPrice = Math.max(1, Math.round(originalPrice * flashEntry.discountRate));
    flashSavedAmount = originalPrice - finalPrice;
  }

  return {
    originalPrice,
    finalPrice,
    subsidyEligible: sub.subsidyEligible,
    subsidyType: sub.subsidyType,
    subsidyRateText: sub.subsidyRateText,
    subsidyCap: sub.subsidyCap,
    subsidyAmount: sub.subsidyAmount,
    subsidyRuleText: sub.subsidyRuleText,
    isFlashSale: Boolean(flashEntry),
    flashDiscountRate: flashEntry ? flashEntry.discountRate : 1,
    flashDiscountText: flashEntry ? flashEntry.discountText : '',
    flashSavedAmount,
    flashStartTime: flashEntry ? flashSale.slotStartTime : null,
    flashEndTime: flashEntry ? flashSale.slotEndTime : null,
    flashSlotLabel: flashEntry ? flashSale.slotLabel : '',
    serverTime: flashSale ? flashSale.serverTime : Date.now(),
  };
}

module.exports = {
  SUBSIDY_RATE,
  APPLIANCE_SUBSIDY_CAP,
  DIGITAL_PRICE_LIMIT,
  DIGITAL_SUBSIDY_CAP,
  evaluateNationalSubsidy,
  getHourlyFlashSale,
  getProductPromo,
};
