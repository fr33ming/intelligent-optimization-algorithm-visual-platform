/*
 * 核心职责：连续函数三维曲面渲染器。
 * 把函数值网格投影到 2D Canvas，支持旋转视角与缩放；
 * 绘制顺序为先曲面网格（按深度排序）、再坐标轴、最后算法个体与最优解。
 */
(function () {
  "use strict";

  Renderers.contour = (ctx, w, h, problem, state, opts) => {
    const view = opts.view || { rotX: 0.35, rotY: -0.55, zoom: 1 };
    const N = 26;
    const [x0, x1] = problem.xRange;
    const [y0, y1] = problem.yRange;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const rx = Math.max(1e-9, (x1 - x0) / 2);
    const ry = Math.max(1e-9, (y1 - y0) / 2);
    // 采样函数值网格，非法值兜底为 0
    // ===== 采样与归一化 =====
    const grid = [];
    let zMin = Infinity;
    let zMax = -Infinity;

    for (let i = 0; i <= N; i++) {
      const row = [];
      const wx = x0 + (i / N) * (x1 - x0);
      for (let j = 0; j <= N; j++) {
        const wy = y0 + (j / N) * (y1 - y0);
        let z = problem.fn(wx, wy);
        if (!Number.isFinite(z)) z = 0;
        row.push(z);
        zMin = Math.min(zMin, z);
        zMax = Math.max(zMax, z);
      }
      grid.push(row);
    }
    if (zMin === zMax) {
      zMin -= 1;
      zMax += 1;
    }

    const normX = (x) => (x - cx) / rx;
    const normY = (y) => (y - cy) / ry;
    const normZ = (z) => ((z - zMin) / (zMax - zMin)) * 2 - 1;

    // 三维旋转投影：先绕 Y 轴再绕 X 轴，并加透视缩放
    // ===== 三维投影 =====
    const project = (x, y, z) => {
      const cosY = Math.cos(view.rotY);
      const sinY = Math.sin(view.rotY);
      const rX = x * cosY + z * sinY;
      const z1 = -x * sinY + z * cosY;
      const cosX = Math.cos(view.rotX);
      const sinX = Math.sin(view.rotX);
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;
      const persp = 1 / (1 + Math.max(-0.5, Math.min(0.8, z2 * 0.2)));
      const s = Math.min(w, h) * 0.34 * view.zoom;
      return [w / 2 + rX * s * persp, h * 0.52 - y2 * s * persp, z2];
    };

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#0a1220";
    ctx.fillRect(0, 0, w, h);

    // 生成曲面小四边形，按投影深度排序后绘制
    // ===== 曲面网格绘制 =====
    const cells = [];
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const pts = [
          project(normX(x0 + (i / N) * (x1 - x0)), normY(y0 + (j / N) * (y1 - y0)), normZ(grid[i][j])),
          project(normX(x0 + ((i + 1) / N) * (x1 - x0)), normY(y0 + (j / N) * (y1 - y0)), normZ(grid[i + 1][j])),
          project(normX(x0 + ((i + 1) / N) * (x1 - x0)), normY(y0 + ((j + 1) / N) * (y1 - y0)), normZ(grid[i + 1][j + 1])),
          project(normX(x0 + (i / N) * (x1 - x0)), normY(y0 + ((j + 1) / N) * (y1 - y0)), normZ(grid[i][j + 1]))
        ];
        const depth = (pts[0][2] + pts[1][2] + pts[2][2] + pts[3][2]) / 4;
        const avgNz = (normZ(grid[i][j]) + normZ(grid[i + 1][j]) + normZ(grid[i + 1][j + 1]) + normZ(grid[i][j + 1])) / 4;
        cells.push({ pts, depth, avgNz });
      }
    }
    // 从远到近绘制，避免 Canvas 无深度缓冲导致遮挡错误
    cells.sort((a, b) => b.depth - a.depth);

    for (const cell of cells) {
      const ratio = Math.max(0, Math.min(1, (cell.avgNz + 1) / 2));
      const hue = 205 - ratio * 145;
      const [r, g, b] = ColorUtils.hslToRgb(hue / 360, 0.68, 0.36 + 0.16 * Math.sin(ratio * Math.PI));
      ctx.beginPath();
      ctx.moveTo(cell.pts[0][0], cell.pts[0][1]);
      for (let k = 1; k < cell.pts.length; k++) ctx.lineTo(cell.pts[k][0], cell.pts[k][1]);
      ctx.closePath();
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.9)`;
      ctx.fill();
      ctx.strokeStyle = "rgba(205, 232, 255, 0.14)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // 绘制坐标轴与标签
    // ===== 坐标轴与算法个体绘制 =====
    const drawAxis = (a, b, label) => {
      ctx.strokeStyle = "rgba(160, 190, 220, 0.7)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
      ctx.fillStyle = "#a9c3dd";
      ctx.font = "12px 'Cascadia Mono', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, b[0], b[1]);
    };
    drawAxis(project(-1.45, 0, 0), project(1.45, 0, 0), "x");
    drawAxis(project(0, -1.45, 0), project(0, 1.45, 0), "y");
    drawAxis(project(0, 0, -1.45), project(0, 0, 1.45), "z");

    // 把算法个体坐标投影成三维点
    const draw3DPoint = (wx, wy, color, radius, glow) => {
      const z = problem.fn(wx, wy);
      const p = project(normX(wx), normY(wy), normZ(Number.isFinite(z) ? z : 0));
      ctx.save();
      if (glow) {
        ctx.shadowColor = color;
        ctx.shadowBlur = glow;
      }
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p[0], p[1], radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // 禁忌搜索：画出禁忌位置区域
    if (opts.kind === "ts" && state.extra.tabuList) {
      ctx.fillStyle = "rgba(110, 125, 150, 0.18)";
      for (const t of state.extra.tabuList) {
        const p = project(normX(t.x), normY(t.y), normZ(problem.fn(t.x, t.y)));
        ctx.beginPath();
        ctx.arc(p[0], p[1], 12, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 粒子群：画出所有个体历史最优
    if (opts.kind === "pso" && state.extra.pbest) {
      for (const p of state.extra.pbest) {
        draw3DPoint(p.x, p.y, "rgba(54, 214, 231, 0.28)", 2.2, 0);
      }
    }

    // 绘制算法个体，当前解/精英解用更大半径与辉光
    for (const ind of state.individuals || []) {
      const color =
        ind.type === "current" ? "#ffd166" :
        ind.type === "elite" ? "#ffc24b" :
        ind.type === "candidate" ? "rgba(165, 185, 215, 0.75)" : "#58d8ec";
      const radius = ind.type === "current" ? 5 : ind.type === "elite" ? 4 : 2.6;
      const glow = ind.type === "current" || ind.type === "elite" ? 10 : 0;
      if (ind.vx !== undefined && ind.vy !== undefined) {
        const from = project(normX(ind.x), normY(ind.y), normZ(problem.fn(ind.x, ind.y)));
        const to = project(
          normX(ind.x + ind.vx * 0.4),
          normY(ind.y + ind.vy * 0.4),
          normZ(problem.fn(ind.x + ind.vx * 0.4, ind.y + ind.vy * 0.4))
        );
        ctx.strokeStyle = "rgba(54, 214, 231, 0.5)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(from[0], from[1]);
        ctx.lineTo(to[0], to[1]);
        ctx.stroke();
      }
      draw3DPoint(ind.x, ind.y, color, radius, glow);
    }

    // 全局最优解用十字标记突出
    if (state.bestPosition && Number.isFinite(state.bestFitness)) {
      const p = project(
        normX(state.bestPosition[0]),
        normY(state.bestPosition[1]),
        normZ(problem.fn(state.bestPosition[0], state.bestPosition[1]))
      );
      RendererCommon.drawBestMarker(ctx, p[0], p[1], "#ffd166");
    }
  };
})();
