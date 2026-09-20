/*
 * 核心职责：连续函数场景的内置测试函数库。
 * 每个函数同时提供 label（显示名）、expr（公式预览文本）与 fn（数值实现）；
 * custom 条目由场景侧动态编译表达式，fn 保持 null。
 */
(function () {
  "use strict";



  // ===== 内置测试函数 =====
  // range 必须覆盖函数最优点附近，否则三维画面看不到最优区域
  const TEST_FUNCTIONS = {
    sphere: {
      label: "Sphere",
      expr: "x^2 + y^2",
      fn: (x, y) => x * x + y * y,
      range: [-5, 5]
    },
    rastrigin: {
      label: "Rastrigin",
      expr: "20 + x^2 - 10*cos(2*pi*x) + y^2 - 10*cos(2*pi*y)",
      fn: (x, y) =>
        20 + x * x - 10 * Math.cos(2 * Math.PI * x) + y * y - 10 * Math.cos(2 * Math.PI * y),
      range: [-5.12, 5.12]
    },
    ackley: {
      label: "Ackley",
      expr: "-20*exp(-0.2*sqrt(0.5*(x^2+y^2))) - exp(0.5*(cos(2*pi*x)+cos(2*pi*y))) + 20 + e",
      fn: (x, y) =>
        -20 * Math.exp(-0.2 * Math.sqrt(0.5 * (x * x + y * y))) -
        Math.exp(0.5 * (Math.cos(2 * Math.PI * x) + Math.cos(2 * Math.PI * y))) +
        20 +
        Math.E,
      range: [-5, 5]
    },
    griewank: {
      label: "Griewank",
      expr: "(x^2+y^2)/4000 - cos(x)*cos(y/sqrt(2)) + 1",
      fn: (x, y) => (x * x + y * y) / 4000 - Math.cos(x) * Math.cos(y / Math.SQRT2) + 1,
      range: [-10, 10]
    },
    rosenbrock: {
      label: "Rosenbrock",
      expr: "(1-x)^2 + 100*(y-x^2)^2",
      fn: (x, y) => (1 - x) * (1 - x) + 100 * (y - x * x) * (y - x * x),
      range: [-2.5, 2.5]
    },
    booth: {
      label: "Booth",
      expr: "(x+2*y-7)^2 + (2*x+y-5)^2",
      fn: (x, y) => (x + 2 * y - 7) * (x + 2 * y - 7) + (2 * x + y - 5) * (2 * x + y - 5),
      range: [-10, 10]
    },
    matyas: {
      label: "Matyas",
      expr: "0.26*(x^2+y^2) - 0.48*x*y",
      fn: (x, y) => 0.26 * (x * x + y * y) - 0.48 * x * y,
      range: [-10, 10]
    },
    custom: {
      label: "自定义函数",
      expr: "sin(x)*cos(y) + (x*x + y*y)/20",
      fn: null,
      range: [-5, 5]
    }
  };


  // ===== 对外暴露 =====
  window.TestFunctions = TEST_FUNCTIONS;
})();
