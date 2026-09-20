/*
 * 核心职责：数学与随机工具集，供算法模块复用。
 * 涵盖随机数、高斯扰动、洗牌、TSP 距离、路径反转、顺序交叉、
 * 优化方向比较和背包目标函数；本模块不依赖 DOM，可在算法层独立使用。
 */
(function () {
  "use strict";

  const R = Math.random;

  // ===== 基础随机与数学工具 =====
  const MathUtils = {
    randRange(min, max) {
      return min + R() * (max - min);
    },
    randInt(min, max) {
      return Math.floor(min + R() * (max - min + 1));
    },
    clamp(v, min, max) {
      return Math.max(min, Math.min(max, v));
    },
    gauss() {
      let s = 0;
      for (let i = 0; i < 6; i++) s += R();
      return (s - 3) / 1.5;
    },
    // ===== 排列与 TSP 工具 =====
    shuffle(arr) {
      // 复制数组后原地洗牌，不修改调用方数据
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(R() * (i + 1));
        const t = a[i];
        a[i] = a[j];
        a[j] = t;
      }
      return a;
    },
    // 闭合环游距离：末位城市再连回首位，适合 TSP 目标函数
    tourDist(cities, perm) {
      let d = 0;
      for (let i = 0; i < perm.length; i++) {
        const a = cities[perm[i]];
        const b = cities[perm[(i + 1) % perm.length]];
        d += Math.hypot(a.x - b.x, a.y - b.y);
      }
      return d;
    },
    // 反转片段并返回新数组；用于 2-opt 等邻域操作
    reverseSegment(arr, i, j) {
      const a = arr.slice();
      while (i < j) {
        const t = a[i];
        a[i] = a[j];
        a[j] = t;
        i++;
        j--;
      }
      return a;
    },
    // 顺序交叉 OX：保留父本 1 的连续片段，再用父本 2 的其余基因按序补位
    orderCrossover(p1, p2) {
      const n = p1.length;
      let a = MathUtils.randInt(0, n - 1);
      let b = MathUtils.randInt(0, n - 1);
      if (a > b) {
        const t = a;
        a = b;
        b = t;
      }
      const child = new Array(n).fill(-1);
      const seg = new Set(p1.slice(a, b + 1));
      for (let i = a; i <= b; i++) child[i] = p1[i];
      let pos = 0;
      for (const gene of p2) {
        if (!seg.has(gene)) {
          while (child[pos] !== -1) pos = (pos + 1) % n;
          child[pos] = gene;
        }
      }
      return child;
    },
    // ===== 优化方向与目标函数 =====
    betterThan(problem, a, b) {
      // 统一最大化/最小化：算法层只需传入 problem.maximize，无需分别写两套比较
      return problem.maximize ? a > b : a < b;
    },
    knapObjective(problem, bits) {
      let weight = 0;
      let value = 0;
      for (let i = 0; i < bits.length; i++) {
        if (bits[i]) {
          weight += problem.items[i].weight;
          value += problem.items[i].value;
        }
      }
      const over = Math.max(0, weight - problem.capacity);
      // 超重部分按惩罚系数扣除，使不可行解劣于可行解
      return value - (problem.penalty || 1e9) * over;
    }
  };

  window.MathUtils = MathUtils;
})();
