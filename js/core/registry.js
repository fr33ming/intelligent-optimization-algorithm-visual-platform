/*
 * 核心职责：算法与场景的注册中心（工厂注册表模式）。
 * 各算法/场景模块加载后调用 register() 自注册；main.js 只按 id 查询，
 * 因此新增算法或场景时无需改动页面装配与调度逻辑。
 */
(function () {
  "use strict";


  // ===== 算法注册表 =====
  // key 是算法 id（如 "pso"），value 是名称、参数定义、create 工厂等完整定义。
  window.AlgorithmRegistry = (() => {
    const map = new Map();
    return {
      register(kind, def) {
        // 相同 id 重复注册会覆盖旧定义，注册文件之间不要重名。
        map.set(kind, def);
      },
      get(kind) {
        return map.get(kind);
      },
      all() {
        return [...map.values()];
      },
      // 过滤出支持指定场景 id 的算法，场景切换时用它生成算法按钮。
      forScenario(scenarioId) {
        return [...map.values()].filter((d) => d.scenarios.includes(scenarioId));
      }
    };
  })();


  // ===== 场景注册表 =====
  window.ScenarioRegistry = (() => {
    const map = new Map();
    return {
      register(id, def) {
        // 把 id 并入定义对象，保证注册后的场景自带 id 字段。
        map.set(id, { id, ...def });
      },
      get(id) {
        return map.get(id);
      },
      all() {
        return [...map.values()];
      }
    };
  })();
})();
