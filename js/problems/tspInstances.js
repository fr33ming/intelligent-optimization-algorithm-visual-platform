/*
 * 核心职责：TSP 算例生成器与边界计算。
 * 城市坐标约定在 1000x600 的虚拟画布内，渲染器按同一约定映射到屏幕；
 * bounds() 同时供渲染器和画布交互换算坐标使用。
 */
(function () {
  "use strict";


  // ===== 城市生成 =====
  function generate(count, kind) {
    const M = MathUtils;
    const cities = [];
    // 环形分布：角度均布 + 半径/位置抖动，形成近似圆环
    if (kind === "ring") {

      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const radius = 150 + M.randRange(-25, 25);
        cities.push({
          x: 500 + Math.cos(angle) * radius + M.randRange(-18, 18),
          y: 300 + Math.sin(angle) * radius + M.randRange(-18, 18)
        });
      }
    // 网格分布：按接近正方形的行列铺满，带轻微抖动
    } else if (kind === "grid") {

      const cols = Math.ceil(Math.sqrt(count * 1.55));
      const rows = Math.ceil(count / cols);
      let k = 0;
      for (let r = 0; r < rows && k < count; r++) {
        for (let c = 0; c < cols && k < count; c++) {
          cities.push({
            x: 110 + (c * 780) / Math.max(1, cols - 1) + M.randRange(-16, 16),
            y: 70 + (r * 460) / Math.max(1, rows - 1) + M.randRange(-16, 16)
          });
          k++;
        }
      }
    // 默认随机分布：在画布内均匀撒点
    } else {

      for (let i = 0; i < count; i++) {
        cities.push({ x: M.randRange(80, 920), y: M.randRange(60, 540) });
      }
    }
    return cities;
  }


  // ===== 边界计算 =====
  function bounds(cities) {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const c of cities) {
      minX = Math.min(minX, c.x);
      maxX = Math.max(maxX, c.x);
      minY = Math.min(minY, c.y);
      maxY = Math.max(maxY, c.y);
    }

    // 空数组时返回 0/1 兜底，避免渲染侧除零
    return {
      minX: minX === Infinity ? 0 : minX,
      maxX: maxX === -Infinity ? 1 : maxX,
      minY: minY === Infinity ? 0 : minY,
      maxY: maxY === -Infinity ? 1 : maxY
    };
  }


  // ===== 对外暴露 =====
  window.TspInstances = { generate, bounds };
})();
