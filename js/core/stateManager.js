/*
 * 核心职责：全局运行时状态的唯一容器。
 * 数据流边界：data 按场景 id 隔离，各场景私有数据互不混用；
 * view 是连续函数三维视角专用；本模块只存状态，不写 DOM。
 */
(function () {
  "use strict";

  // ===== 全局状态对象 =====
  window.AppState = {
    scenario: "continuous", // 当前场景 id，决定参数、渲染器与可用算法
    algo: "pso", // 当前算法 id
    problem: null, // 场景 buildProblem 产出的问题契约，算法与渲染器共享
    algorithm: null, // 当前算法实例，调度器通过 step() 驱动
    state: null, // 算法最新状态快照，渲染层只读
    terrainCanvas: null,
    // 连续场景三维视角：rotX/rotY 为旋转角，zoom 为缩放倍率
    view: { rotX: 0.35, rotY: -0.55, zoom: 1 },
    running: false, // 播放状态由调度器维护，这里仅缓存
    speed: 3, // 当前播放倍速，>=1 表示每帧迭代步数
    frame: 0, // 低速模式下的帧计数
    scheduler: null, // 动画调度器实例
    // data[scenarioId] 保存各场景私有数据（城市、物品、自定义表达式等）
    data: {}
  };
})();
