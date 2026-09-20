/*
 * 核心职责：注册“连续函数优化”场景。
 * 对外接口是 ScenarioRegistry.register 传入的场景定义：参数表、表达式联动、
 * 参数校验，以及 buildProblem 产出的问题契约。
 */
(function () {
  "use strict";

  const CUSTOM_DEFAULT = "sin(x)*cos(y) + (x*x + y*y)/20";


  // ===== 表达式与公式预览同步 =====
  function syncExpressionBox(container, fields, data) {
    const select = container.querySelector('[data-field="function"]');
    const input = container.querySelector('[data-field="customExpr"]');
    if (!select || !input) return;
    // 自定义模式：回填用户上一次输入，避免切换后丢表达式
    if (fields.function === "custom") {

      input.value = data.lastCustom || CUSTOM_DEFAULT;
      input.placeholder = "表达式格式，如 sin(x)*cos(y)+(x*x+y*y)/20";
    // 测试函数模式：回填该函数的内置表达式
    } else {

      const tf = TestFunctions[fields.function] || TestFunctions.rastrigin;
      input.value = tf.expr;
      input.placeholder = "";
    }

    // 同步刷新公式预览
    const preview = container.querySelector("[data-formula-preview]");
    if (preview) preview.innerHTML = FormulaUtils.render(input.value);
  }


  // ===== 场景注册 =====
  ScenarioRegistry.register("continuous", {
    name: "连续函数优化",
    desc: "连续函数优化 · 多算法迭代演示",
    renderer: "contour",
    chartColor: "#36d6e7",
    algos: ["pso", "ga", "sa", "ts"],
    params: [
      {
        key: "function",
        type: "select",
        label: "测试函数",
        value: "rastrigin",
        options: Object.entries(TestFunctions).map(([value, f]) => ({ value, label: f.label }))
      },
      {
        key: "customExpr",
        type: "text",
        noLabel: true,
        value: CUSTOM_DEFAULT,
        placeholder: "表达式格式，如 sin(x)*cos(y)+(x*x+y*y)/20"
      },
      { key: "formulaPreview", type: "formula" },
      {
        key: "xRange",
        type: "row",
        fields: [
          { key: "xMin", type: "number", label: "X 最小", value: -5.12, step: 0.1, inline: true },
          { key: "xMax", type: "number", label: "X 最大", value: 5.12, step: 0.1, inline: true }
        ]
      },
      {
        key: "yRange",
        type: "row",
        fields: [
          { key: "yMin", type: "number", label: "Y 最小", value: -5.12, step: 0.1, inline: true },
          { key: "yMax", type: "number", label: "Y 最大", value: 5.12, step: 0.1, inline: true }
        ]
      }
    ],
    createData() {
      return { lastCustom: null };
    },
    onRender(container, fields, data) {
      syncExpressionBox(container, fields, data);
    },
    onFieldChange(key, fields, data, container) {
      const select = container.querySelector('[data-field="function"]');
      const input = container.querySelector('[data-field="customExpr"]');
      if (key === "function") {
        syncExpressionBox(container, fields, data);
      }
      // 用户编辑表达式时实时刷新预览，并自动切到“自定义函数”
      if (key === "customExpr") {

        const preview = container.querySelector("[data-formula-preview]");
        if (preview) preview.innerHTML = FormulaUtils.render(input.value);
        if (fields.function !== "custom" && select) {
          select.value = "custom";
        }
      }
    },
    // 校验范围边界，防止 xMin>=xMax 导致采样与渲染异常
    validate(fields) {

      return fields.xMin < fields.xMax && fields.yMin < fields.yMax;
    },
    buildProblem(fields, data) {
      const fnName = fields.function || "rastrigin";
      let fn;
      // main.js 已先编译校验过表达式，这里直接编译并缓存 lastCustom
      if (fnName === "custom") {

        fn = compileMathExpr(fields.customExpr);
        data.lastCustom = fields.customExpr;
      } else {
        fn = (TestFunctions[fnName] || TestFunctions.rastrigin).fn;
      }
      return {
        type: "continuous",
        fn,
        xRange: [fields.xMin, fields.xMax],
        yRange: [fields.yMin, fields.yMax],
        maximize: false
      };
    }
  });
})();
