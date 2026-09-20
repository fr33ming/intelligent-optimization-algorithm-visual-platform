/*
 * 核心职责：0-1 背包物品的随机生成器。
 * 只负责产出 weight/value 列表；容量与超重惩罚由背包场景的 buildProblem 决定。
 */
(function () {
  "use strict";


  // ===== 随机物品生成 =====
  function generate(count, wMin, wMax, vMin, vMax) {
    const items = [];
    for (let i = 0; i < count; i++) {

      items.push({
        // randInt 要求调用方保证 wMin<=wMax、vMin<=vMax
        weight: MathUtils.randInt(wMin, wMax),
        value: MathUtils.randInt(vMin, vMax)
      });
    }
    return items;
  }


  // ===== 对外暴露 =====
  window.KnapsackData = { generate };
})();
