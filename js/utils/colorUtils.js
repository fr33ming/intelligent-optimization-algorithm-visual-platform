/*
 * 核心职责：颜色与数字格式化工具。
 * 提供 HSL 转 RGB、十六进制颜色转 rgba、统一数值显示格式，
 * 供渲染器绘制曲面、路径和统计文本时复用。
 */
(function () {
  "use strict";

  // ===== 颜色转换 =====
  function hslToRgb(h, s, l) {
    let r;
    let g;
    let b;
    if (s === 0) {
      r = g = b = l;
    } else {
      const hue2rgb = (p, q, t) => {
        // 标准 HSL 分段色相换算：将色相归一化到 [0,1) 后分区间映射
        let tt = t;
        if (tt < 0) tt += 1;
        if (tt > 1) tt -= 1;
        if (tt < 1 / 6) return p + (q - p) * 6 * tt;
        if (tt < 1 / 2) return q;
        if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
        return p;
      };
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = hue2rgb(p, q, h + 1 / 3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1 / 3);
    }
    return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
  }

  // 只接受 #rrggbb 格式，按位拆出红、绿、蓝通道并拼成 rgba
  function toRGBA(hex, alpha) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  }

  // ===== 数值格式化 =====
  function formatNum(v) {
    // 过大、过小或非有限值使用科学计数法，避免数字挤满界面
    if (!Number.isFinite(v)) return "--";
    if (Math.abs(v) >= 1e6) return v.toExponential(2);
    if (Number.isInteger(v)) return String(v);
    if (Math.abs(v) < 0.01) return v.toExponential(2);
    return v.toFixed(2);
  }

  window.ColorUtils = { hslToRgb, toRGBA, formatNum };
})();
