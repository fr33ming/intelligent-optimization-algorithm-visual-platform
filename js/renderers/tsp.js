/*
 * 核心职责：TSP 路径渲染器。
 * 绘制城市、当前路径、历史最优路径，以及 ACO 的信息素浓度；
 * 路径是城市下标数组，绘制前必须映射成屏幕坐标。
 */
(function () {
  "use strict";

  Renderers.tsp = (ctx, w, h, problem, state, opts) => {
    const cities = problem.cities || [];
    const pad = 24;
    if (!cities.length) {
      ctx.clearRect(0, 0, w, h);
      return;
    }
    const b = TspInstances.bounds(cities);
    const spanX = Math.max(1, b.maxX - b.minX);
    const spanY = Math.max(1, b.maxY - b.minY);
    // 把虚拟画布坐标映射到屏幕坐标
    // ===== 坐标映射 =====
    const sx = (x) => pad + ((x - b.minX) / spanX) * (w - pad * 2);
    const sy = (y) => pad + (1 - (y - b.minY) / spanY) * (h - pad * 2);
    const cityPts = cities.map((c) => [sx(c.x), sy(c.y)]);

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#0a1220";
    ctx.fillRect(0, 0, w, h);
    RendererCommon.drawGrid(ctx, w, h, pad);

    // ACO：按信息素浓度绘制边，浓度越高越亮越粗
    // ===== 信息素浓度 =====
    if (opts.kind === "aco" && state.extra.pheromone) {
      const maxTau = state.extra.pheromoneMax || 1;
      for (let i = 0; i < cities.length; i++) {
        for (let j = i + 1; j < cities.length; j++) {
          const ratio = Math.min(1, state.extra.pheromone[i][j] / maxTau);
          if (ratio < 0.03) continue;
          ctx.strokeStyle = `rgba(54, 214, 231, ${0.08 + ratio * 0.65})`;
          ctx.lineWidth = 0.6 + ratio * 2.4;
          ctx.beginPath();
          ctx.moveTo(cityPts[i][0], cityPts[i][1]);
          ctx.lineTo(cityPts[j][0], cityPts[j][1]);
          ctx.stroke();
        }
      }
    }

    // 先画当前/普通路径，再画最优路径
    // ===== 路径绘制 =====
    for (const ind of state.individuals || []) {
      if (!ind.path || ind.type === "elite") continue;
      const pts = ind.path.map((idx) => cityPts[idx]);
      if (ind.type === "current") {
        ctx.save();
        ctx.shadowColor = "#36d6e7";
        ctx.shadowBlur = 8;
        RendererCommon.drawPath(ctx, pts, "#36d6e7", 2, 0.62);
        ctx.restore();
      } else {
        RendererCommon.drawPath(ctx, pts, "rgba(125, 175, 255, 0.16)", 1.2, 0.8);
      }
    }

    // 历史最优路径用金色高亮
    if (state.bestPosition && state.bestPosition.length) {
      const pts = state.bestPosition.map((idx) => cityPts[idx]);
      ctx.save();
      ctx.shadowColor = "#ffd166";
      ctx.shadowBlur = 12;
      RendererCommon.drawPath(ctx, pts, "#ffd166", 2.6, 0.95);
      ctx.restore();
    }

    // 城市用小圆点绘制，首城市用金色方块标识
    // ===== 城市绘制 =====
    cityPts.forEach((p, i) => {
      ctx.save();
      ctx.fillStyle = i === 0 ? "#ffd166" : "#f2f7ff";
      ctx.strokeStyle = i === 0 ? "#ffd166" : "#7fb2ff";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(p[0], p[1], i === 0 ? 5 : 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (i === 0) {
        ctx.strokeStyle = "#ffd166";
        ctx.beginPath();
        ctx.rect(p[0] - 8, p[1] - 8, 16, 16);
        ctx.stroke();
      }
      ctx.restore();
    });
  };
})();
