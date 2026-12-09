// 全站 70 款商品分版本/规格阶梯定价表（参考 2025-2026 京东自营与官方渠道行情）
// defaultVersionIndex / defaultColorIndex 对应商品主标题与列表默认展示价格 product.price

const VERSION_PRICING = {
  // 1. 手机数码
  1: { defaultVersionIndex: 0, versionPrices: [6999, 8599, 10299] }, // iPhone 15 Pro: 256G / 512G / 1TB
  2: { defaultVersionIndex: 1, versionPrices: [5099, 5499, 6499] }, // 华为 Mate 60 Pro: 12+256 / 12+512 / 12+1TB
  3: { defaultVersionIndex: 1, versionPrices: [4099, 4599, 5099] }, // 小米 14 Pro: 12+256 / 16+512 / 16+1TB
  4: { defaultVersionIndex: 0, versionPrices: [6499, 7499] }, // 三星 S24 Ultra: 12+256 / 12+512
  5: { defaultVersionIndex: 1, versionPrices: [4699, 5299] }, // OPPO Find X7 Ultra: 12+256 / 16+512
  6: { defaultVersionIndex: 0, versionPrices: [4299, 4799] }, // vivo X100 Pro: 12+256 / 16+512
  7: { defaultVersionIndex: 0, versionPrices: [4599, 5399, 6899] }, // iPhone 15: 128G / 256G / 512G
  8: { defaultVersionIndex: 0, versionPrices: [1099, 1299] }, // 华为 FreeBuds Pro 3: 标准版 / 无线充套装版

  // 2. 家用电器
  9: { defaultVersionIndex: 0, versionPrices: [3699, 4799] }, // 小米电视 Mini LED: 65英寸 / 75英寸
  10: { defaultVersionIndex: 0, versionPrices: [1699, 2499] }, // 海尔10kg滚筒: 单洗 / 洗烘一体
  11: { defaultVersionIndex: 0, versionPrices: [1899, 2899] }, // 美的酷省电空调: 1.5匹 / 2匹
  12: { defaultVersionIndex: 1, versionPrices: [339, 399] }, // 美的IH电饭煲: 3L / 4L
  13: { defaultVersionIndex: 0, versionPrices: [1099, 1349] }, // 小米空气净化器4 Pro: 标准版 / +备用滤芯

  // 3. 电脑办公
  14: { defaultVersionIndex: 0, versionPrices: [5299, 6299] }, // 联想小新 Pro 14: 16+512 / 32+1TB
  15: { defaultVersionIndex: 1, versionPrices: [7699, 8999] }, // MacBook Air M3: 16+256 / 16+512
  16: { defaultVersionIndex: 0, versionPrices: [4699, 5199] }, // 华为 MatePad Pro 13.2: 12+256 / 12+512
  17: { defaultVersionIndex: 0, versionPrices: [8499, 9999] }, // 联想拯救者 Y7000P: 16+1T 4060 / 32+1T 4070
  18: { defaultVersionIndex: 0, versionPrices: [1399, 2599] }, // 三星 Odyssey 显示器: 27寸2K / 32寸4K

  // 15. 宠物生活
  19: { defaultVersionIndex: 0, versionPrices: [79, 219, 369] }, // 网易严选猫粮: 1.8kg / 5.4kg / 10kg
  20: { defaultVersionIndex: 0, versionPrices: [95, 265, 419] }, // 诚实一口P40猫粮: 1.5kg / 4.5kg / 7.5kg
  21: { defaultVersionIndex: 0, versionPrices: [239, 559] }, // 渴望六种鱼猫粮: 1.8kg / 5.4kg
  22: { defaultVersionIndex: 0, versionPrices: [135, 255, 469] }, // 皇家幼犬狗粮: 2kg / 4kg / 8kg
  23: { defaultVersionIndex: 1, versionPrices: [85, 149] }, // 京东京造狗粮: 5kg / 10kg
  24: { defaultVersionIndex: 1, versionPrices: [109, 139, 379] }, // 鲜朗烘焙幼犬粮: 1.5kg / 2kg / 6kg

  // 4. 家居家装
  25: { defaultVersionIndex: 1, versionPrices: [269, 299] }, // 罗莱四件套: 1.5m床 / 1.8m床
  26: { defaultVersionIndex: 0, versionPrices: [109, 199] }, // 京东京造记忆枕: 单只装 / 一对装
  27: { defaultVersionIndex: 0, versionPrices: [119, 159] }, // 网易严选收纳箱: 56L*3 / 75L*3
  28: { defaultVersionIndex: 1, versionPrices: [129, 149] }, // 膳魔师保温杯: 350ml / 500ml
  29: { defaultVersionIndex: 0, versionPrices: [179, 209] }, // 象印保温杯: 480ml / 600ml

  // 6. 美妆个护
  34: { defaultVersionIndex: 0, versionPrices: [229, 369] }, // 珀莱雅红宝石3.0: 30ml / 50ml
  35: { defaultVersionIndex: 0, versionPrices: [599, 989] }, // 雅诗兰黛小棕瓶: 50ml / 100ml
  36: { defaultVersionIndex: 1, versionPrices: [65, 118] }, // 敷尔佳面膜: 5片 / 10片

  // 8. 食品生鲜
  41: { defaultVersionIndex: 0, versionPrices: [109, 199] }, // 沃隆每日坚果: 750g / 1500g
  42: { defaultVersionIndex: 0, versionPrices: [95, 139] }, // 三只松鼠礼盒: 1480g / 2100g
  43: { defaultVersionIndex: 0, versionPrices: [119, 218] }, // 丹麦蓝罐曲奇: 454g / 908g

  // 9-10. 图书玩具
  44: { defaultVersionIndex: 0, versionPrices: [79, 168] }, // Vue.js设计与实现: 单本 / 双册套
  46: { defaultVersionIndex: 0, versionPrices: [89, 169] }, // 大模型实战: 单册 / 2册套
  47: { defaultVersionIndex: 0, versionPrices: [219, 359], defaultColorIndex: 0, colorDeltas: [0, 40] }, // 乐高积木盒

  // 11-14. 箱包汽车医药厨具
  49: { defaultVersionIndex: 0, versionPrices: [239, 279] }, // 地平线8号背包: 15.6寸 / 17寸
  50: { defaultVersionIndex: 0, versionPrices: [469, 589] }, // 地平线8号拉杆箱: 20寸 / 24寸
  52: { defaultVersionIndex: 0, versionPrices: [349, 429], defaultColorIndex: 0, colorDeltas: [0, 50] }, // 70迈 M500: 64G/128G + 监控线
  53: { defaultVersionIndex: 0, versionPrices: [189, 219] }, // 小米充气宝2: 标准版 / 套装版
  54: { defaultVersionIndex: 1, versionPrices: [85, 149] }, // 善存多维片: 100粒 / 200粒
  55: { defaultVersionIndex: 0, versionPrices: [199, 349], defaultColorIndex: 0, colorDeltas: [0, 60] }, // Swisse 鱼油: 200/400粒 + 高浓缩
  56: { defaultVersionIndex: 0, versionPrices: [219, 239], defaultColorIndex: 1, colorDeltas: [-20, 0] }, // 苏泊尔炒锅: 30/32cm + 硅胶铲
  57: { defaultVersionIndex: 1, versionPrices: [119, 139] }, // 卡罗特炒锅: 28cm / 30cm
  58: { defaultVersionIndex: 1, versionPrices: [168, 258] }, // 红叶陶瓷: 16件套 / 28件套

  // 补齐 6 大三级子类
  59: { defaultVersionIndex: 1, versionPrices: [129, 159] }, // 小米自带线充电宝: 10000mAh / 20000mAh
  60: { defaultVersionIndex: 0, versionPrices: [199, 279] }, // 酷态科10号电能棒: 单机 / 氮化镓套装
  61: { defaultVersionIndex: 1, versionPrices: [19, 25, 32], defaultColorIndex: 0, colorDeltas: [0, -4] }, // 绿联100W数据线
  62: { defaultVersionIndex: 1, versionPrices: [29, 39], defaultColorIndex: 0, colorDeltas: [0, -6] }, // 倍思240W数据线
  63: { defaultVersionIndex: 0, versionPrices: [2499, 2899] }, // 海尔对开门冰箱: 545L / 620L
  64: { defaultVersionIndex: 1, versionPrices: [1849, 1999] }, // 米家对开门冰箱: 610L / 636L
  65: { defaultVersionIndex: 0, versionPrices: [1199, 1399] }, // 海尔电热水器: 60L / 80L
  66: { defaultVersionIndex: 1, versionPrices: [1399, 1699] }, // 美的扁桶电热水器: 60L / 80L
  67: { defaultVersionIndex: 0, versionPrices: [199, 229], defaultColorIndex: 0, colorDeltas: [0, -10] }, // 狼蛛F75键盘
  68: { defaultVersionIndex: 0, versionPrices: [799, 899] }, // 罗技 MX Mechanical: Mini / 全尺寸
};

function getSpecConfig(product) {
  const cfg = VERSION_PRICING[product.id] || {};
  const colors = Array.isArray(product.colors) && product.colors.length ? product.colors : ['默认'];
  const versions = Array.isArray(product.versions) && product.versions.length ? product.versions : ['标准版'];

  const defaultColorIndex = Math.min(
    Math.max(0, Number(product.defaultColorIndex ?? cfg.defaultColorIndex) || 0),
    colors.length - 1
  );
  const defaultVersionIndex = Math.min(
    Math.max(0, Number(product.defaultVersionIndex ?? cfg.defaultVersionIndex) || 0),
    versions.length - 1
  );

  const customPrices =
    Array.isArray(product.versionPrices) && product.versionPrices.length === versions.length
      ? product.versionPrices
      : null;

  const priceShift =
    !customPrices && typeof product.basePriceShift === 'number' ? product.basePriceShift : 0;

  const versionPrices = versions.map((_, idx) => {
    if (customPrices && typeof customPrices[idx] === 'number') {
      return Math.max(1, customPrices[idx]);
    }
    if (Array.isArray(cfg.versionPrices) && typeof cfg.versionPrices[idx] === 'number') {
      return Math.max(1, cfg.versionPrices[idx] + priceShift);
    }
    return Math.max(1, Number(product.price));
  });

  const colorDeltas = colors.map((_, idx) => {
    if (Array.isArray(cfg.colorDeltas) && typeof cfg.colorDeltas[idx] === 'number') {
      return cfg.colorDeltas[idx];
    }
    return 0;
  });

  return {
    colors,
    versions,
    defaultColorIndex,
    defaultVersionIndex,
    versionPrices,
    colorDeltas,
  };
}

function makeSpecKey(colorName, versionName) {
  return `${colorName || ''}__${versionName || ''}`;
}

function resolveProductSpec(product, colorName, versionName) {
  const cfg = getSpecConfig(product);
  const cIdx = colorName ? cfg.colors.indexOf(colorName) : -1;
  const vIdx = versionName ? cfg.versions.indexOf(versionName) : -1;
  const finalCIdx = cIdx >= 0 ? cIdx : cfg.defaultColorIndex;
  const finalVIdx = vIdx >= 0 ? vIdx : cfg.defaultVersionIndex;

  const resolvedColor = cfg.colors[finalCIdx];
  const resolvedVersion = cfg.versions[finalVIdx];
  const originalPrice = Math.max(1, cfg.versionPrices[finalVIdx] + cfg.colorDeltas[finalCIdx]);

  return {
    colorIndex: finalCIdx,
    versionIndex: finalVIdx,
    colorName: resolvedColor,
    versionName: resolvedVersion,
    specKey: makeSpecKey(resolvedColor, resolvedVersion),
    specLabel: `${resolvedColor} · ${resolvedVersion}`,
    originalPrice,
  };
}

function buildDetailPricing(product, detail, flashSale, getProductPromo) {
  const cfg = getSpecConfig(product);

  // 1. 修正 spuSaleAttrList 的默认勾选状态，使其与商品主标题及列表默认价完全对齐
  if (Array.isArray(detail.spuSaleAttrList)) {
    if (detail.spuSaleAttrList[0] && Array.isArray(detail.spuSaleAttrList[0].spuSaleAttrValueList)) {
      detail.spuSaleAttrList[0].spuSaleAttrValueList.forEach((val, idx) => {
        val.isChecked = idx === cfg.defaultColorIndex ? '1' : '0';
        val.priceDelta = cfg.colorDeltas[idx] || 0;
      });
    }
    if (detail.spuSaleAttrList[1] && Array.isArray(detail.spuSaleAttrList[1].spuSaleAttrValueList)) {
      detail.spuSaleAttrList[1].spuSaleAttrValueList.forEach((val, idx) => {
        val.isChecked = idx === cfg.defaultVersionIndex ? '1' : '0';
        val.versionPrice = cfg.versionPrices[idx];
      });
    }
  }

  // 2. 为所有（属性1 × 属性2）组合计算后端权威实时价（含国家补贴门槛判定 & 必抢折扣）
  const priceMatrix = {};
  cfg.colors.forEach((colorName, cIdx) => {
    cfg.versions.forEach((versionName, vIdx) => {
      const specOriginalPrice = Math.max(1, cfg.versionPrices[vIdx] + cfg.colorDeltas[cIdx]);
      const variantPromo = getProductPromo({ ...product, price: specOriginalPrice }, flashSale);
      const key = makeSpecKey(colorName, versionName);
      priceMatrix[key] = {
        colorName,
        versionName,
        specLabel: `${colorName} · ${versionName}`,
        price: variantPromo.finalPrice,
        originalPrice: variantPromo.originalPrice,
        subsidyEligible: variantPromo.subsidyEligible,
        subsidyAmount: variantPromo.subsidyAmount,
        subsidyRateText: variantPromo.subsidyRateText,
        subsidyCap: variantPromo.subsidyCap,
        subsidyRuleText: variantPromo.subsidyRuleText,
        isFlashSale: variantPromo.isFlashSale,
        flashDiscountText: variantPromo.flashDiscountText,
        flashSavedAmount: variantPromo.flashSavedAmount,
        flashStartTime: variantPromo.flashStartTime,
        flashEndTime: variantPromo.flashEndTime,
        flashSlotLabel: variantPromo.flashSlotLabel,
        serverTime: variantPromo.serverTime,
      };
    });
  });

  const defaultSpec = resolveProductSpec(product);
  const defaultEntry = priceMatrix[defaultSpec.specKey];

  return {
    defaultSpecKey: defaultSpec.specKey,
    defaultEntry,
    priceMatrix,
  };
}

module.exports = {
  VERSION_PRICING,
  getSpecConfig,
  makeSpecKey,
  resolveProductSpec,
  buildDetailPricing,
};
