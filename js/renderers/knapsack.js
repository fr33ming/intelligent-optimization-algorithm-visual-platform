/*
 * 核心职责：背包场景渲染器。
 * 绘制容量条、物品块和最优/当前解的选择状态；
 * 物品多时自动缩小字号，避免文字互相重叠。
 */
(function () {
  "use strict";

  Renderers.knapsack = (ctx, w, h, problem, state) => {
    const items = problem.items || [];
    const n = items.length;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#0a1220";
    ctx.fillRect(0, 0, w, h);
    if (!n) return;

    // 汇总选中物品的重量与价值
    const sumOf = (bits, key) => items.reduce((s, it, i) => s + (bits && bits[i] ? it[key] : 0), 0);
    const bestBits = state.bestPosition || [];
    const currentBits = (state.individuals && state.individuals[0] && state.individuals[0].bits) || bestBits;
    const bestWeight = sumOf(bestBits, "weight");
    const bestValue = sumOf(bestBits, "value");
    const currentWeight = sumOf(currentBits, "weight");
    const currentValue = sumOf(currentBits, "value");
    const cap = problem.capacity;

    const padX = 18;
    // ===== 容量条 =====
    const barY = 20;
    const barH = 18;
    const barW = w - padX * 2;
    ctx.fillStyle = "#101b2e";
    RendererCommon.roundRect(ctx, padX, barY, barW, barH, 5);
    ctx.fill();
    // 容量比例钳制到 0~1，防止超重时填充溢出
    const ratio = Math.min(1, bestWeight / cap);
    const grad = ctx.createLinearGradient(padX, 0, padX + barW, 0);
    grad.addColorStop(0, "#3ddc97");
    grad.addColorStop(1, "#ffc24b");
    if (ratio > 0) {
      ctx.fillStyle = grad;
      RendererCommon.roundRect(ctx, padX, barY, barW * ratio, barH, 5);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(80, 110, 150, 0.65)";
    RendererCommon.roundRect(ctx, padX, barY, barW, barH, 5);
    ctx.stroke();
    ctx.fillStyle = "#dce8f7";
    ctx.font = "11px 'Cascadia Mono', Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillText(`已用重量 ${bestWeight} / ${cap}`, w / 2, barY + 13);

    // ===== 物品块 =====
    const topY = 56;
    const bottomY = h - 36;
    const areaH = Math.max(40, bottomY - topY);
    const gap = n > 20 ? 2 : 7;
    const blockW = (w - padX * 2 - gap * Math.max(0, n - 1)) / n;
    const maxW = Math.max(1, ...items.map((it) => it.weight));

    // 每个物品按重量映射高度，最优解选中时填充渐变
    for (let i = 0; i < n; i++) {
      const it = items[i];
      const bh = Math.max(26, (0.35 + 0.65 * (it.weight / maxW)) * areaH);
      const x = padX + i * (blockW + gap);
      const y = bottomY - bh;
      const selectedBest = !!bestBits[i];
      const selectedCurrent = !!currentBits[i];
      if (selectedBest) {
        const g = ctx.createLinearGradient(x, y, x, y + bh);
        g.addColorStop(0, "rgba(61, 220, 151, 0.9)");
        g.addColorStop(1, "rgba(255, 194, 75, 0.85)");
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = "#16233a";
      }
      RendererCommon.roundRect(ctx, x, y, blockW, bh, 4);
      ctx.fill();
      ctx.strokeStyle = selectedCurrent && !selectedBest ? "rgba(255, 209, 102, 0.95)" : "#24364f";
      ctx.lineWidth = selectedCurrent && !selectedBest ? 2 : 1;
      RendererCommon.roundRect(ctx, x, y, blockW, bh, 4);
      ctx.stroke();

      ctx.fillStyle = selectedBest ? "#08281f" : "#9db2cf";
      ctx.font = n > 22 ? "8px 'Cascadia Mono', monospace" : n > 14 ? "9px 'Cascadia Mono', monospace" : "11px 'Cascadia Mono', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const cx = x + blockW / 2;
      if (n <= 22) {
        ctx.fillText(`#${i + 1}`, cx, y + 11);
        ctx.fillText(`${it.weight}w`, cx, y + bh / 2 + 4);
        ctx.fillText(`${it.value}v`, cx, y + bh - 9);
      } else {
        ctx.fillText(`#${i + 1}`, cx, y + bh / 2);
      }
    }

    // ===== 底部汇总 =====
    ctx.font = "11px 'Cascadia Mono', monospace";
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(61, 220, 151, 0.95)";
    ctx.fillText(`最优价值 ${ColorUtils.formatNum(bestValue)}`, padX, h - 12);
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(54, 214, 231, 0.9)";
    ctx.fillText(`当前价值 ${ColorUtils.formatNum(currentValue)} · 重量 ${currentWeight}`, w - padX, h - 12);
  };
})();
