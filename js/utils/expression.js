/*
 * 核心职责：把二元函数表达式编译为可执行的 fn(x, y)。
 * 流程为“词法分析 -> AST 构建 -> 递归求值”；只允许白名单函数和 x/y/pi/e，
 * 不使用 eval，避免用户输入成为任意代码执行入口。
 */
(function () {
  "use strict";

  // ===== 函数与常量白名单 =====
  const FUNCS = {
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    asin: Math.asin,
    acos: Math.acos,
    atan: Math.atan,
    exp: Math.exp,
    log: Math.log,
    ln: Math.log,
    sqrt: Math.sqrt,
    abs: Math.abs,
    floor: Math.floor,
    ceil: Math.ceil,
    round: Math.round,
    min: Math.min,
    max: Math.max,
    sinh: Math.sinh,
    cosh: Math.cosh,
    tanh: Math.tanh
  };

  const CONSTS = { pi: Math.PI, e: Math.E };

  // ===== 词法分析 =====
  function tokenize(src) {
    const tokens = [];
    let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (/\s/.test(ch)) {
        // 空白字符只作分隔，不产生 token
        i++;
        continue;
      }
      if (/[0-9.]/.test(ch)) {
        // 数字支持小数与科学计数法
        const m = src.slice(i).match(/^(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/);
        if (!m) throw new Error("无效数字");
        tokens.push({ type: "num", value: parseFloat(m[1]) });
        i += m[1].length;
        continue;
      }
      if (/[A-Za-z_]/.test(ch)) {
        // 标识符可能是函数名、常量或变量
        const m = src.slice(i).match(/^([A-Za-z_][A-Za-z0-9_]*)/);
        tokens.push({ type: "id", value: m[1] });
        i += m[1].length;
        continue;
      }
      if ("+-*/^(),".includes(ch)) {
        // 运算符与括号直接作为单字符 token
        tokens.push({ type: ch, value: ch });
        i++;
        continue;
      }
      throw new Error(`无法识别的字符 "${ch}"`);
    }
    // 末尾补 eof，供解析器判断是否已消费完所有输入
    tokens.push({ type: "eof" });
    return tokens;
  }

  // ===== 语法分析（AST 构建） =====
  // 递归下降解析：加减 -> 乘除 -> 幂 -> 一元 -> 原子，逐级降低优先级
  class Parser {
    constructor(tokens) {
      this.tokens = tokens;
      this.pos = 0;
    }

    peek() {
      return this.tokens[this.pos];
    }

    next() {
      return this.tokens[this.pos++];
    }

    match(type) {
      if (this.peek().type === type) return this.next();
      return null;
    }

    expect(type) {
      const t = this.next();
      if (t.type !== type) throw new Error(`期望 "${type}"，得到 "${t.value}"`);
      return t;
    }

    parse() {
      // 从最低优先级开始解析，末尾仍有多余 token 则报错
      const node = this.parseAdd();
      const tail = this.peek();
      if (tail.type !== "eof") throw new Error(`多余内容 "${tail.value}"`);
      return node;
    }

    parseAdd() {
      let left = this.parseMul();
      while (this.peek().type === "+" || this.peek().type === "-") {
        const op = this.next().type;
        const right = this.parseMul();
        left = { type: "bin", op, left, right };
      }
      return left;
    }

    parseMul() {
      let left = this.parsePow();
      while (this.peek().type === "*" || this.peek().type === "/") {
        const op = this.next().type;
        const right = this.parsePow();
        left = { type: "bin", op, left, right };
      }
      return left;
    }

    parsePow() {
      let left = this.parseUnary();
      if (this.peek().type === "^") {
        this.next();
        // 幂运算右结合：2^3^2 解析为 2^(3^2)
        const right = this.parsePow();
        left = { type: "bin", op: "^", left, right };
      }
      return left;
    }

    parseUnary() {
      const t = this.peek();
      if (t.type === "-" || t.type === "+") {
        this.next();
        return { type: "unary", op: t.type, expr: this.parseUnary() };
      }
      return this.parsePrimary();
    }

    parsePrimary() {
      const t = this.peek();
      if (t.type === "num") {
        this.next();
        return { type: "num", value: t.value };
      }
      if (t.type === "(") {
        this.next();
        const expr = this.parseAdd();
        this.expect(")");
        return expr;
      }
      if (t.type === "id") {
        this.next();
        const name = t.value;
        if (this.peek().type === "(") {
          this.next();
          const args = [this.parseAdd()];
          while (this.match(",")) args.push(this.parseAdd());
          this.expect(")");
          if (!FUNCS[name]) throw new Error(`未知函数 "${name}"`);
          return { type: "func", name, args };
        }
        if (Object.prototype.hasOwnProperty.call(CONSTS, name)) {
          return { type: "const", name };
        }
        if (name === "x" || name === "y") return { type: "var", name };
        throw new Error(`未知标识符 "${name}"`);
      }
      throw new Error(`意外的记号 "${t.value || t.type}"`);
    }
  }

  // ===== 表达式求值 =====
  // 对 AST 递归求值，只使用白名单函数，不执行任意代码
  function evalNode(node, x, y) {
    switch (node.type) {
      case "num":
        return node.value;
      case "var":
        return node.name === "x" ? x : y;
      case "const":
        return CONSTS[node.name];
      case "unary": {
        const v = evalNode(node.expr, x, y);
        return node.op === "-" ? -v : v;
      }
      case "bin": {
        const a = evalNode(node.left, x, y);
        const b = evalNode(node.right, x, y);
        switch (node.op) {
          case "+": return a + b;
          case "-": return a - b;
          case "*": return a * b;
          case "/": return a / b;
          case "^": return Math.pow(a, b);
        }
        break;
      }
      case "func":
        return FUNCS[node.name].apply(null, node.args.map((n) => evalNode(n, x, y)));
    }
    return NaN;
  }

  // ===== 对外编译接口 =====
  function compileMathExpr(expr) {
    // 空表达式直接抛错，调用方通过 try/catch 显示校验状态
    if (typeof expr !== "string" || !expr.trim()) throw new Error("表达式为空");
    const ast = new Parser(tokenize(expr)).parse();
    const fn = (x, y) => evalNode(ast, x, y);
    // 把 AST 挂在函数上，供公式预览模块直接渲染
    fn.ast = ast;
    return fn;
  }

  window.ExpressionUtils = { compile: compileMathExpr };
  window.compileMathExpr = compileMathExpr;
})();
