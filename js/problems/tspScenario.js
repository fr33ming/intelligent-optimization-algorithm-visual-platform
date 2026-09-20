/*
 * 核心职责：注册 TSP 场景，并管理城市数据与画布交互。
 * 关键边界：manual 标记表示用户手动改过城市，此后滑块数量变化不再自动重新生成；
 * 只有算例类型/城市数量变化或点击“重新生成”才重置城市。
 */
(function () {
  "use strict";


  // ===== 城市数据再生成 =====
  function ensureTspCities(fields, data) {
    const count = Math.max(3, Math.round(fields.cityCount || 16));
    const instance = fields.instance || "random";

    // 触发再生成：无数据、算例类型变化、强制再生成，或数量变化且用户未手动编辑
    if (
      !data.cities ||
      data.instance !== instance ||
      data.forceRegen ||
      (!data.manual && data.count !== count)
    ) {
      data.cities = TspInstances.generate(count, instance);
      data.count = count;
      data.instance = instance;
      data.forceRegen = false;
      data.manual = false;
    }
    return data.cities;
  }


  // ===== 场景注册 =====
  ScenarioRegistry.register("tsp", {
    name: "TSP 旅行商",
    desc: "TSP 旅行商 · 最短环游路径",
    renderer: "tsp",
    chartColor: "#36d6e7",
    algos: ["ga", "sa", "aco", "ts"],
    params: [
      { key: "cityCount", type: "range", label: "城市数量", min: 8, max: 40, step: 1, value: 16 },
      {
        key: "instance",
        type: "select",
        label: "算例",
        value: "random",
        options: [
          { value: "random", label: "随机分布" },
          { value: "ring", label: "环形分布" },
          { value: "grid", label: "网格分布" }
        ]
      },
      { key: "regenerate", type: "button", label: "重新生成城市" }
    ],
    createData() {
      return { cities: null, count: 0, instance: "", forceRegen: false, manual: false };
    },
    onFieldChange(key, fields, data) {
      // 城市数量变化：强制重新生成并解除手动锁定
      if (key === "cityCount") {

        data.forceRegen = true;
        data.manual = false;
      }
    },
    onRegenerate(fields, data) {
      data.forceRegen = true;
      data.manual = false;
    },
    buildProblem(fields, data) {
      const cities = ensureTspCities(fields, data);
      return { type: "tsp", cities, maximize: false };
    },

    // ===== 画布增删城市 =====
    handlePointer(event, problem, data, canvas) {
      const cities = problem.cities;
      if (!cities || !cities.length) return false;
      const rect = canvas.getBoundingClientRect();
      const pad = 24;
      const b = TspInstances.bounds(cities);

      const spanX = Math.max(1, b.maxX - b.minX);
      const spanY = Math.max(1, b.maxY - b.minY);
      // 屏幕坐标反算回虚拟画布坐标，与渲染器共用同一映射
      const wx = ((event.clientX - rect.left - pad) / Math.max(1, rect.width - pad * 2)) * spanX + b.minX;
      const wy = b.maxY - ((event.clientY - rect.top - pad) / Math.max(1, rect.height - pad * 2)) * spanY;

      // 左键：在点击位置新增城市；超过上限则忽略
      if (event.button === 0) {

        if (cities.length >= 60) return false;
        cities.push({ x: wx, y: wy });
        data.count = cities.length;
        data.manual = true;
        data.forceRegen = false;
        return true;
      }

      // 右键：删除 34px 内的最近城市；保留最少 3 个城市保证可构成环游
      if (event.button === 2 && cities.length > 3) {

        let nearest = -1;
        let bestD = 34;
        for (let i = 0; i < cities.length; i++) {
          const sx = rect.left + pad + ((cities[i].x - b.minX) / spanX) * (rect.width - pad * 2);
          const sy = rect.top + pad + (1 - (cities[i].y - b.minY) / spanY) * (rect.height - pad * 2);
          const d = Math.hypot(event.clientX - sx, event.clientY - sy);
          if (d < bestD) {
            bestD = d;
            nearest = i;
          }
        }
        if (nearest >= 0) {
          cities.splice(nearest, 1);
          data.count = cities.length;
          data.manual = true;
          return true;
        }
      // 返回 true 通知 main.js 重建问题与算法，让新城市进入后续迭代
      }

      return false;
    }
  });
})();
