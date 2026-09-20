/*
 * 核心职责：收敛曲线渲染器。
 * 把 fitnessHistory 画成带渐变面积和末端高亮的折线图；
 * 空历史、相等范围、高分屏缩放等边界都在这里处理。
 */
(function () {
  "use strict";

  // ===== 渲染入口与画布初始化 =====
  Renderers.chart = (canvas, history, opts) => {
    const dpr = window.devicePixelRatio || 1;
    const parent = canvas.parentElement;
    const w = Math.max(180, parent.clientWidth);
    const h = Math.max(130, parent.clientHeight);
    // 尺寸乘 devicePixelRatio 并 setTransform，防止高分屏模糊
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const color = opts.color || "#36d6e7";
    // history 为空时必须显示“等待运行”，不能除零
    if (!history || !history.length) {
      ctx.fillStyle = "rgba(139, 160, 189, 0.6)";
      ctx.font = "11px 'Cascadia Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText("等待运行...", w / 2, h / 2);
      return;
    }

    // ===== 数值范围与网格 =====
    const padL = 48;
    const padR = 10;
    const padT = 16;
    const padB = 22;
    const pw = w - padL - padR;
    const ph = h - padT - padB;
    let min = Infinity;
    let max = -Infinity;
    for (const v of history) {
      if (Number.isFinite(v)) {
        min = Math.min(min, v);
        max = Math.max(max, v);
      }
    }
    // 无有效数值时使用 0~1 兜底
    if (min === Infinity) {
      min = 0;
      max = 1;
    }
    // min/max 相等时要扩展范围，否则所有点都在同一行
    if (min === max) {
      min -= 1;
      max += 1;
    }
    const span = max - min;
    min -= span * 0.08;
    max += span * 0.08;

    ctx.font = "10px 'Cascadia Mono', monospace";
    ctx.fillStyle = "rgba(139, 160, 189, 0.78)";
    ctx.strokeStyle = "rgba(139, 160, 189, 0.16)";
    ctx.lineWidth = 1;
    ctx.textBaseline = "middle";
    for (let g = 0; g <= 4; g++) {
      const y = padT + (ph * g) / 4;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(padL + pw, y);
      ctx.stroke();
      ctx.textAlign = "right";
      ctx.fillText(ColorUtils.formatNum(max - ((max - min) * g) / 4), padL - 6, y);
    }
    ctx.textAlign = "center";
    ctx.fillText("0", padL, h - 7);
    ctx.fillText(String(Math.round(history.length / 2)), padL + pw / 2, h - 7);
    ctx.fillText(String(history.length - 1), padL + pw, h - 7);

    // 把历史值映射为画布坐标，x 按索引均分
    // ===== 折线与面积绘制 =====
    const pts = history.map((v, i) => [
      padL + (i / Math.max(1, history.length - 1)) * pw,
      padT + ((max - v) / (max - min)) * ph
    ]);
    // 面积渐变填充，突出收敛趋势
    const area = ctx.createLinearGradient(0, padT, 0, padT + ph);
    area.addColorStop(0, ColorUtils.toRGBA(color, 0.28));
    area.addColorStop(1, ColorUtils.toRGBA(color, 0.02));
    ctx.fillStyle = area;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts) ctx.lineTo(p[0], p[1]);
    ctx.lineTo(pts[pts.length - 1][0], padT + ph);
    ctx.lineTo(pts[0][0], padT + ph);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 6;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (const p of pts) ctx.lineTo(p[0], p[1]);
    ctx.stroke();
    ctx.restore();

    // 末端高亮当前最优值
    const last = pts[pts.length - 1];
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.arc(last[0], last[1], 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.textAlign = "left";
    ctx.fillText(ColorUtils.formatNum(history[history.length - 1]), padL + 6, padT + 8);
  };
})();
