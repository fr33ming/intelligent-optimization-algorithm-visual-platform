/*
 * 核心职责：参数表单的 HTML 生成与读取。
 * 支持 range/select/number/text/button/row/formula 六类控件；
 * 场景与算法参数都通过这里渲染，保证表单结构与注册定义一一对应。
 */
(function () {
  "use strict";

  // ===== 字段控件 HTML 生成 =====
  function fieldHtml(def) {
    const key = def.key;
    // cold 标记决定参数变化时是否需要重建算法实例
    const cold = def.cold ? ' data-cold="1"' : "";
    const label = def.noLabel
      ? ""
      : `<div class="param-label"><label for="f_${key}">${def.label}</label>` +
        (def.type === "range" ? `<span class="param-value" data-out="${key}">${def.value}</span>` : "") +
        `</div>`;
    const placeholder = def.placeholder ? ` placeholder="${def.placeholder}"` : "";
    // 按字段类型分发控件模板，未知类型返回空串以便安全降级
    switch (def.type) {
      case "range":
        return (
          `<div class="param-row">${label}` +
          `<input id="f_${key}" data-field="${key}"${cold} type="range" min="${def.min}" max="${def.max}" step="${def.step}" value="${def.value}">` +
          `</div>`
        );
      case "select":
        return (
          `<div class="param-row">${label}` +
          `<select id="f_${key}" data-field="${key}"${cold}>` +
          def.options.map((o) => `<option value="${o.value}"${o.value === def.value ? " selected" : ""}>${o.label}</option>`).join("") +
          `</select></div>`
        );
      case "number":
        if (def.inline) {
          return (
            `<div class="field-block"><label for="f_${key}">${def.label}</label>` +
            `<input id="f_${key}" data-field="${key}"${cold} type="number" value="${def.value}" step="${def.step || "any"}"` +
            `${def.min !== undefined ? ` min="${def.min}"` : ""}${def.max !== undefined ? ` max="${def.max}"` : ""}>` +
            `</div>`
          );
        }
        return (
          `<div class="param-row">${label}` +
          `<input id="f_${key}" data-field="${key}"${cold} type="number" value="${def.value}" step="${def.step || "any"}"` +
          `${def.min !== undefined ? ` min="${def.min}"` : ""}${def.max !== undefined ? ` max="${def.max}"` : ""}>` +
          `</div>`
        );
      case "text":
        return (
          `<div class="param-row">${label}` +
          `<input id="f_${key}" data-field="${key}"${cold} type="text" value="${def.value}"${placeholder} spellcheck="false">` +
          `</div>`
        );
      case "button":
        return `<div class="param-row"><button class="btn" data-action="${def.key}">${def.label}</button></div>`;
      case "row":
        return `<div class="field-row">${def.fields.map(fieldHtml).join("")}</div>`;
      case "formula":
        return `<div class="formula-preview" data-formula-preview></div>`;
      default:
        return "";
    }
  }

  // ===== 参数读取 =====
  function readFields(container) {
    const out = {};
    container.querySelectorAll("[data-field]").forEach((el) => {
      // number/range 统一转数字，其他类型保留字符串
      out[el.dataset.field] =
        el.type === "number" || el.type === "range" ? parseFloat(el.value) : el.value;
    });
    return out;
  }

  // ===== 数值联动显示 =====
  function updateOutput(input) {
    // 拖动 range 时同步刷新标签上的实时数值
    const out = document.querySelector(`[data-out="${input.dataset.field}"]`);
    if (out) out.textContent = input.value;
  }

  window.DomUtils = { fieldHtml, readFields, updateOutput };
})();
