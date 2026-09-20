/*
 * 核心职责：渲染器公共工具，封装 Canvas 高频绘制函数。
 * 提供圆角矩形、参考网格、最优解标记和闭合路径绘制；
 * 公共函数不修改传入的 points 数组，渲染器可放心复用。
 */
(function () {
  "use strict";

  window.Renderers = window.Renderers || {};

  // ===== 基础图形 =====
  const Common = {
    roundRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
    },
    // 绘制 8x8 参考网格，帮助观察坐标范围
    drawGrid(ctx, w, h, pad) {
      ctx.save();
      ctx.strokeStyle = "rgba(140, 170, 205, 0.12)";
      ctx.lineWidth = 1;
      for (let i = 0; i <= 8; i++) {
        const x = pad + (i * (w - pad * 2)) / 8;
        ctx.beginPath();
        ctx.moveTo(x, pad);
        ctx.lineTo(x, h - pad);
        ctx.stroke();
        const y = pad + (i * (h - pad * 2)) / 8;
        ctx.beginPath();
        ctx.moveTo(pad, y);
        ctx.lineTo(w - pad, y);
        ctx.stroke();
      }
      ctx.restore();
    },
    // 最优解标记：外圈加十字线，并用辉光突出
    drawBestMarker(ctx, x, y, color) {
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = 16;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 11, y);
      ctx.lineTo(x + 11, y);
      ctx.moveTo(x, y - 11);
      ctx.lineTo(x, y + 11);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
    // ===== 路径绘制 =====
    // 闭合路径，适合 TSP 环游，不适合开放折线
    drawPath(ctx, points, color, lineWidth, alpha) {
      if (!points || points.length < 2) return;
      ctx.save();
      ctx.globalAlpha = alpha == null ? 1 : alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
  };

  window.RendererCommon = Common;
})();
