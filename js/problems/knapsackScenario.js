/*
 * 核心职责：注册 0-1 背包场景，提供参数表单、问题构建与可编辑物品表格。
 * 物品可手工编辑（manual=true），此后只有 itemCount 变化或点击重新生成才重建数据；
 * 表格变更通过 onChange 回调触发 resetApp，让新物品进入算法。
 */
(function () {
  "use strict";


  // ===== 物品数据再生成 =====
  function ensureKnapsackItems(fields, data) {
    const count = Math.max(1, Math.round(fields.itemCount || 12));
    const wMin = Math.max(1, Math.round(fields.weightMin || 1));
    const wMax = Math.max(wMin, Math.round(fields.weightMax || 15));
    const vMin = Math.max(1, Math.round(fields.valueMin || 1));
    const vMax = Math.max(vMin, Math.round(fields.valueMax || 40));
    // 重量/价值范围也参与再生成判断，避免只改范围而物品不变
    const rangesKey = `${wMin}-${wMax}-${vMin}-${vMax}`;

    if (
      !data.items ||
      data.forceRegen ||
      (!data.manual && (data.count !== count || data.ranges !== rangesKey))
    ) {
      data.items = KnapsackData.generate(count, wMin, wMax, vMin, vMax);
      data.count = count;
      data.ranges = rangesKey;
      data.forceRegen = false;
      data.manual = false;
    }
    return data.items;
  }


  // ===== 场景注册 =====
  ScenarioRegistry.register("knapsack", {
    name: "0-1 背包",
    desc: "0-1 背包 · 容量约束下最大化价值",
    renderer: "knapsack",
    chartColor: "#3ddc97",
    algos: ["ga", "sa", "ts"],
    params: [
      { key: "itemCount", type: "range", label: "物品数量", min: 5, max: 30, step: 1, value: 12 },
      { key: "weightMin", type: "number", label: "重量下限", value: 1, min: 1, step: 1 },
      { key: "weightMax", type: "number", label: "重量上限", value: 15, min: 1, step: 1 },
      { key: "valueMin", type: "number", label: "价值下限", value: 1, min: 1, step: 1 },
      { key: "valueMax", type: "number", label: "价值上限", value: 40, min: 1, step: 1 },
      { key: "capacity", type: "number", label: "背包容量", value: 35, min: 1, step: 1 },
      { key: "regenerate", type: "button", label: "重新生成物品" }
    ],
    createData() {
      return { items: null, count: 0, ranges: "", forceRegen: false, manual: false };
    },
    onFieldChange(key, fields, data) {
      if (key === "itemCount") {
        data.forceRegen = true;
        data.manual = false;
      }
    },
    onRegenerate(fields, data) {
      data.forceRegen = true;
      data.manual = false;
    },
    buildProblem(fields, data) {
      const items = ensureKnapsackItems(fields, data);
      const totalValue = items.reduce((s, it) => s + it.value, 0);
      return {
        type: "knapsack",
        items,
        capacity: Math.max(1, fields.capacity || 30),
        maximize: true,

        // 惩罚系数 = 总价值 + 1：任何超重方案的价值都会低于任意可行方案
        penalty: totalValue + 1
      };
    },

    // ===== 可编辑物品表格 =====
    renderExtra(container, fields, data, onChange) {
      const items = ensureKnapsackItems(fields, data);
      container.innerHTML =
        `<table><thead><tr><th>#</th><th>重量</th><th>价值</th></tr></thead><tbody>` +
        items
          .map(
            (it, i) =>
              `<tr><td>${i + 1}</td><td><input data-w="${i}" type="number" value="${it.weight}" min="1"></td>` +
              `<td><input data-v="${i}" type="number" value="${it.value}" min="1"></td></tr>`
          )
          .join("") +
        `</tbody></table>`;
      container.querySelectorAll("input").forEach((input) => {
        input.addEventListener("change", () => {

          // 表格编辑后置 manual=true，并回调 onChange 触发 resetApp
          const rows = container.querySelectorAll("tbody tr");
          data.items = Array.from(rows).map((row) => ({
            weight: Math.max(1, parseInt(row.querySelector("[data-w]").value, 10) || 1),
            value: Math.max(1, parseInt(row.querySelector("[data-v]").value, 10) || 1)
          }));
          data.count = data.items.length;
          data.forceRegen = false;
          data.manual = true;
          onChange();
        });
      });
    }
  });
})();
