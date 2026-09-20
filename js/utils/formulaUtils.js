/*
 * 核心职责：把表达式 AST 渲染成 HTML 数学样式，用于公式实时预览。
 * 依赖 expression.js 编译出的 fn.ast；渲染失败时回退为普通文本，
 * 不能抛出异常中断页面。
 */
(function () {
  "use strict";

  // ===== 函数名映射与 HTML 转义 =====
  const FUNC_NAMES = {
    sin: "sin",
    cos: "cos",
    tan: "tan",
    asin: "arcsin",
    acos: "arccos",
    atan: "arctan",
    exp: "exp",
    log: "log",
    ln: "ln",
    sqrt: "sqrt",
    abs: "abs",
    floor: "floor",
    ceil: "ceil",
    round: "round",
    min: "min",
    max: "max",
    sinh: "sinh",
    cosh: "cosh",
    tanh: "tanh"
  };

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ===== 优先级计算 =====
  function nodePrec(node) {
    // 数字越小优先级越低；子节点优先级低于父节点时需要加括号
    if (!node) return 5;
    switch (node.type) {
      case "bin":
        return node.op === "+" || node.op === "-" ? 1 : node.op === "^" ? 4 : 2;
      case "unary":
        return 3;
      default:
        return 5;
    }
  }

  // ===== AST 递归渲染 =====
  function renderNode(node, parentPrec) {
    if (!node) return "";
    switch (node.type) {
      case "num":
        return String(node.value);
      case "var":
        return `<i>${node.name}</i>`;
      case "const":
        return node.name === "pi" ? "<i>π</i>" : "<i>e</i>";
      case "unary": {
        const inner = renderNode(node.expr, 3);
        const body = `−${inner}`;
        return nodePrec(node) < parentPrec ? `<span class="formula-group">${body}</span>` : body;
      }
      case "bin": {
        if (node.op === "^") {
          // 幂运算渲染为上标
          const base = renderNode(node.left, 5);
          const exp = renderNode(node.right, 5);
          return `<span class="formula-pow">${base}<sup>${exp}</sup></span>`;
        }
        const opPrec = node.op === "+" || node.op === "-" ? 1 : 2;
        const left = renderNode(node.left, opPrec);
        const right = renderNode(node.right, opPrec + 1);
        let body;
        if (node.op === "/") {
          // 除法渲染为上下结构的分数
          body = `<span class="frac"><span class="num">${left}</span><span class="den">${right}</span></span>`;
        } else if (node.op === "*") {
          // 乘法用点号连接，视觉上更像数学式
          body = `${left}<span class="formula-op">·</span>${right}`;
        } else {
          body = `${left}<span class="formula-op">${node.op === "+" ? "+" : "−"}</span>${right}`;
        }
        return opPrec < parentPrec ? `<span class="formula-group">${body}</span>` : body;
      }
      case "func": {
        // 普通函数统一渲染为“函数名(参数列表)”
        const args = node.args.map((a) => renderNode(a, 0)).join("<span class=\"formula-op\">,</span>");
        const name = node.name;
        if (name === "sqrt") {
          // 特殊函数单独定制：根号、绝对值、取整符号
          return `<span class="sqrt"><span class="sqrt-mark">√</span><span class="sqrt-body">${renderNode(node.args[0], 0)}</span></span>`;
        }
        if (name === "abs") {
          return `<span class="abs">|${renderNode(node.args[0], 0)}|</span>`;
        }
        if (name === "floor") return `⌊${renderNode(node.args[0], 0)}⌋`;
        if (name === "ceil") return `⌈${renderNode(node.args[0], 0)}⌉`;
        return `<span class="formula-fn">${escapeHtml(FUNC_NAMES[name] || name)}</span>(${args})`;
      }
      default:
        return "";
    }
  }

  // ===== 对外渲染入口 =====
  function render(expr) {
    try {
      const fn = compileMathExpr(expr);
      return `<span class="formula">${renderNode(fn.ast, 0)}</span>`;
    } catch (e) {
      // 编译失败时回退为普通文本，保证公式预览不中断
      return `<span class="formula formula-invalid">${escapeHtml(expr || "")}</span>`;
    }
  }

  window.FormulaUtils = { render };
})();
