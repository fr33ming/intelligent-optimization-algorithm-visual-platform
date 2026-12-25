# 智能优化算法可视化平台 —— 从零开始的代码与架构详解

## 目录

- [第 1 章 项目全貌：这是什么、长什么样、用了什么技术](#第-1-章-项目全貌)
- [第 2 章 读懂本项目需要的 JavaScript 基础](#第-2-章-javascript-基础速览)
- [第 3 章 目录结构与脚本加载顺序](#第-3-章-目录结构与脚本加载顺序)
- [第 4 章 整体架构：分层设计与数据流](#第-4-章-整体架构)
- [第 5 章 核心基建精讲（状态、注册表、调度器、算法基类）](#第-5-章-核心基建精讲)
- [第 6 章 工具库精讲（含手写表达式编译器）](#第-6-章-工具库精讲)
- [第 7 章 问题场景层：三大问题是怎么定义的](#第-7-章-问题场景层)
- [第 8 章 五种智能优化算法精讲（原理 + 实现）](#第-8-章-五种算法精讲)
- [第 9 章 渲染层精讲（Canvas 与 3D 投影）](#第-9-章-渲染层精讲)
- [第 10 章 main.js 总控制器精讲](#第-10-章-mainjs-总控制器)
- [第 11 章 一次完整运行的执行追踪](#第-11-章-一次完整运行的执行追踪)
- [第 12 章 样式系统](#第-12-章-样式系统)
- [第 13 章 动手扩展实战](#第-13-章-动手扩展实战)
- [第 14 章 学习路线与练习题](#第-14-章-学习路线与练习题)
- [附录 A 术语速查表](#附录-a-术语速查表)

---

# 第 1 章 项目全貌

## 1.1 这个项目是什么

一句话概括：**一个跑在浏览器里的"智能优化算法实验室"**。

你可以在网页上选择一个优化问题（比如"旅行商问题：找一条最短的环路走遍所有城市"），
再选择一种智能优化算法（比如"遗传算法"），然后按下播放键——

- 画布上会**动态演示**一群"候选解"如何一步步逼近最优解；
- 右侧的**收敛曲线**会实时画出"当前找到的最优值"随迭代次数的变化；
- 你可以随时调整算法参数（种群大小、变异率、温度……）、增删问题数据（点击画布增删城市）、导出图片。

它覆盖 **3 类问题 × 5 种算法**：

| 问题场景（scenario） | 问题本质 | 可用算法 |
|---|---|---|
| `continuous` 连续函数优化 | 在一片"函数地形"上找最低谷（最小化） | PSO、GA、SA、TS |
| `tsp` 旅行商问题 | 找一条访问所有城市且总长最短的闭环（最小化） | GA、SA、ACO、TS |
| `knapsack` 0-1 背包 | 在容量限制内挑物品，让总价值最高（最大化） | GA、SA、TS |

> 注意对照表里的规律：PSO 天生为连续空间设计（它靠"坐标 + 速度"运动，没法表达"城市排列"），
> ACO 天生为图/排列问题设计（它靠"城市之间的边"沉积信息素），所以它们各自只出现在一个场景里。
> 而 GA / SA / TS 是"通用框架"，换一种**编码方式**就能适配任何问题——这正是本项目代码结构的精髓。

## 1.2 界面长什么样

页面是经典的"三栏工作区"布局（`index.html`）：

```
┌─────────────────────────── 顶栏 topbar ───────────────────────────┐
│ ◇ 品牌   [01 连续函数优化][02 TSP 旅行商][03 0-1 背包]   ● 已就绪  │
├─────────────┬──────────────────────────────────┬──────────────────┤
│  左侧栏      │           中间舞台 stage          │   右侧统计面板    │
│  S 场景参数  │                                  │   R 运行状态      │
│  （表单）    │   ┌────────────────────────┐    │   （状态卡片格）  │
│  ─拖动分割线─ │   │     主画布 mainCanvas   │    │   ──分割线──      │
│  A 算法引擎  │   │   （曲面/路径/物品块）   │    │   C 收敛曲线      │
│  [PSO][GA]… │   │                        │    │   （折线图）      │
│  （参数表单） │   └────────────────────────┘    │                  │
│             │  ▶ › ⟲  倍速──── 迭代 0 · 最优 -- │                  │
└─────────────┴──────────────────────────────────┴──────────────────┘
```

## 1.3 技术栈清单（重要：它的"简单"是刻意设计）

| 项 | 用的什么 | 说明 |
|---|---|---|
| 语言 | **原生 JavaScript（ES6+）** | 没有 TypeScript |
| UI 框架 | **无** | 没有 Vue/React，DOM 操作全靠原生 API |
| 构建工具 | **无** | 不需要 npm install、不需要打包，双击 `index.html` 或起个静态服务器就能跑 |
| 第三方库 | **0 个** | 图表不用 ECharts，曲面不用 Three.js，全部用**原生 Canvas 2D** 手绘 |
| 模块系统 | **无 import/export** | 用 `<script>` 标签按依赖顺序加载 + IIFE 模块模式（第 2、3 章详述） |
| 样式 | 原生 CSS + CSS 变量 | 深色主题，`css/theme.css` 定义变量，`css/style.css` 布局 |
| 存储 | 纯内存 | 无后端、无数据库、无 localStorage |

**为什么这么设计？** 可移植、可教学：把所有复杂度收敛到"HTML + JS + Canvas"三件套，
任何一个浏览器打开就能看，任何一层代码都能单独读懂。代价是：全局变量多、
脚本顺序敏感、没有类型检查——这些取舍我们在对应章节都会指出。

## 1.4 两个已有的文档

- `README.md` —— 实际内容是《算法与场景扩展指南》：教你如何注册新算法/新场景。
- `智能优化算法可视化平台 纯前端轻量版实现文档.md` —— 立项时的设计文档（含早期 MVP 单文件版本）。

本教程不重复它们，而是**逐行拆解现有代码**，补上"为什么这样写"。

---

# 第 2 章 JavaScript 基础速览

本项目没有用任何框架，所以读懂它只需要原生 JS。下面列出**项目里实际用到的**语言特性，
每一条都配项目中的真实例子。如果你已熟悉 JS，本章可以跳读。

## 2.1 IIFE：立即执行函数表达式（本项目的"模块系统"）

打开任何一个 JS 文件，你会发现整个文件被包成这样：

```js
(function () {
  "use strict";
  // ... 整个文件的代码 ...
})();
```

`(function () { ... })()` 的意思是：**定义一个匿名函数并立刻调用它**。
这么做有两个目的：

1. **隔离作用域**：函数内部声明的变量（`const`/`let`）不会泄漏到全局，
   不会污染其他文件的同名变量。
2. **显式出口**：想对外提供什么，就主动挂到 `window` 上。例如 `js/utils/mathUtils.js:103`：

```js
window.MathUtils = MathUtils;   // 对外只暴露这一个名字
```

于是其他文件就能直接使用全局的 `MathUtils`。
**这种"IIFE + window 挂载"就是没有模块系统时代的模块写法。**
它也解释了为什么 `index.html` 中 `<script>` 的顺序不能乱——
`PSO.js` 第一行就用了 `MathUtils`，所以 `mathUtils.js` 必须先加载（第 3 章展开）。

## 2.2 `"use strict"` 严格模式

每个 IIFE 的第一行都是 `"use strict"`。它开启 JS 的严格模式：
禁止未声明变量赋值、禁止重复参数名等，把一些"静默错误"变成显式报错，是很好的习惯。

## 2.3 ES6 class 与继承

算法层大量使用 class。看 `js/algorithms/base.js:9`：

```js
class BaseAlgorithm {
  constructor(problem, params) { ... }
  reset() { ... }
  step() { ... }
}
```

子类继承（`js/algorithms/PSO.js:11`）：

```js
class PSOContinuous extends BaseAlgorithm {
  initPopulation() { ... }   // 覆写父类的"抽象方法"
  iterate() { ... }
}
```

- `extends` 建立原型继承链：`pso` 实例上找不到 `step`，会沿着 `PSOContinuous → BaseAlgorithm` 查找。
- `this.constructor.name`（`base.js:10`）能拿到实例的类名（如 `"PSOContinuous"`）。
- 父类方法里抛错是**模板方法模式**的惯用写法（`base.js:63`）：

```js
initPopulation() {
  throw new Error("initPopulation not implemented");
}
```

意思是："子类必须实现我，否则一调用就报错"，用于开发期发现遗漏。

## 2.4 对象字面量与"函数当值"

JS 里函数是一等公民，可以像数字一样被存进对象、当参数传递。本项目最典型的例子是调度器（`js/core/scheduler.js:10`）：

```js
new Scheduler({
  step()   { ... },   // 传入一个函数
  render() { ... },   // 传入另一个函数
  onStatusChange() { ... }
})
```

`Scheduler` 并不知道"算法是什么"，它只知道"到点了就调用 `this.step()`"。
**把"做什么"和"什么时候做"分离**，这是回调（callback）思想。

## 2.5 箭头函数、模板字符串、解构、展开运算符

```js
const $ = (id) => document.getElementById(id);      // 箭头函数，main.js:9
const [x0, x1] = problem.xRange;                    // 数组解构，contour.js:12
`迭代 ${state.iteration} · 最优 ${fmt(...)}`          // 模板字符串，main.js:228
const next = sorted.slice(0, eliteCount).map((e) => ({ genes: e.genes.slice(), fitness: e.fitness }));  // 对象展开，GA.js:95
{ ...p, value: overrides[p.key] !== undefined ? ... } // 对象展开，main.js:43
```

箭头函数还有一个关键区别：**它不绑定自己的 `this`**，所以 `scheduler.js:19` 里
`this.tick = this.tick.bind(this)` 用普通方法 + bind 来保证 rAF 回调里 `this` 指向调度器实例。

## 2.6 Map 与 Set

`registry.js:13` 用 `const map = new Map()` 存注册表。`Map` 就是"键值对字典"，
比普通对象多了 `get/set/all` 这类更明确的方法，且键可以是任意类型。
`TS.js:93` 用 `new Set()` 做**去重**（`seen.has(key)` 判断是否已存在）。

## 2.7 可选链 / 空值合并

```js
this.params.w ?? 0.7                 // 空值合并：w 存在且不是 null/undefined 才用 w（PSO.js:52）
state.extra.currentFitness ?? ...    // 同上（main.js:198）
```

注意 `??` 和 `||` 的区别：`0 || 0.7` 会得到 `0.7`（0 是假值），而 `0 ?? 0.7` 得到 `0`。
所以涉及数值参数的地方都用 `??`，避免把合法的 `0` 当成"没设置"。

## 2.8 事件监听与 Pointer Events

```js
$("playBtn").addEventListener("click", () => AppState.scheduler.toggle());   // main.js:311
wrap.addEventListener("pointerdown", (e) => { ... });                        // main.js:379
```

Pointer Events 是统一的鼠标/触摸输入接口：`pointerdown`（按下）、`pointermove`（移动）、
`pointerup`（抬起）。`e.button` 区分按键：`0` 左键、`2` 右键（TSP 画布增删城市就靠它，
`js/problems/tspScenario.js:89`）。
`setPointerCapture(e.pointerId)`（`main.js:387`）把后续指针事件"锁定"到当前元素，
即使鼠标拖出画布也能继续收到 move 事件——拖拽旋转视角的关键。

## 2.9 requestAnimationFrame（rAF）

浏览器提供的"下一帧回调"：`requestAnimationFrame(fn)` 会在浏览器下一次重绘前调用 `fn`，
一般每秒 60 次。**它是本项目整个动画引擎的心跳**（`scheduler.js:69` 每帧结尾再次申请下一帧，
形成循环）。相比 `setInterval`，rAF 与屏幕刷新同步、页面切后台时自动暂停，更流畅也更省电。

## 2.10 Canvas 2D 基础（先混个眼熟，第 9 章细讲）

```js
const ctx = canvas.getContext("2d");   // 拿到"画笔"
ctx.fillStyle = "#0a1220";             // 设置填充色
ctx.fillRect(0, 0, w, h);              // 画矩形
ctx.beginPath();                       // 开始一条路径
ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);// 移动/连线
ctx.stroke();                          // 描边
ctx.arc(x, y, r, 0, Math.PI * 2);      // 圆弧
ctx.fill();                            // 填充
```

Canvas 是"即时模式"绘图：**画完就忘了**，没有"图元对象"。
想改画面只能整幅重画——所以本项目每次迭代都会清屏重绘全部内容。

---

# 第 3 章 目录结构与脚本加载顺序

## 3.1 目录树（带职责注释）

```
智能优化算法可视化平台/
├── index.html                     # 页面骨架 + <script> 加载清单（顺序即依赖）
├── css/
│   ├── theme.css                  # 21 行：CSS 变量（配色、字体）
│   └── style.css                  # 906 行：三栏布局与全部控件样式
├── js/
│   ├── main.js                    # 490 行：总控制器（装配页面、绑定事件、驱动一切）
│   ├── core/                      # —— 核心基建层 ——
│   │   ├── registry.js            # 两张注册表：AlgorithmRegistry / ScenarioRegistry
│   │   ├── stateManager.js        # 全局唯一状态对象 AppState
│   │   └── scheduler.js           # rAF 动画调度器（播放/暂停/单步/倍速）
│   ├── algorithms/                # —— 算法层（只管"算"，不管"画"）——
│   │   ├── base.js                # BaseAlgorithm 基类：生命周期 + 状态协议
│   │   ├── PSO.js                 # 粒子群（仅连续场景）
│   │   ├── GA.js                  # 遗传算法（1 个注册项 + 3 个编码子类）
│   │   ├── SA.js                  # 模拟退火（3 个子类）
│   │   ├── ACO.js                 # 蚁群（仅 TSP）
│   │   └── TS.js                  # 禁忌搜索（3 个子类）
│   ├── problems/                  # —— 问题层（把"业务问题"翻译成"问题契约"）——
│   │   ├── testFunctions.js       # 7 个内置测试函数 + 自定义占位
│   │   ├── tspInstances.js        # TSP 城市生成（随机/环形/网格）与边界计算
│   │   ├── knapsackData.js        # 背包物品随机生成
│   │   ├── continuousScenario.js  # 连续场景注册（表单、联动、校验、buildProblem）
│   │   ├── tspScenario.js         # TSP 场景注册（含画布点选增删城市）
│   │   └── knapsackScenario.js    # 背包场景注册（含可编辑物品表格）
│   ├── renderers/                 # —— 渲染层（只管"画"，不管"算"）——
│   │   ├── common.js              # 画图公共件：圆角矩形/网格/最优标记/闭合路径
│   │   ├── contour.js             # 连续函数 → 3D 曲面（手写投影）
│   │   ├── tsp.js                 # TSP → 城市 + 路径 + 信息素
│   │   ├── knapsack.js            # 背包 → 容量条 + 物品块
│   │   └── chart.js               # 收敛曲线折线图
│   └── utils/                     # —— 工具层（零业务含义，最底层）——
│       ├── mathUtils.js           # 随机数/洗牌/TSP 距离/背包目标/交叉算子
│       ├── expression.js          # 表达式编译器（词法→AST→求值）
│       ├── formulaUtils.js        # AST → 类 LaTeX 公式 HTML
│       ├── colorUtils.js          # HSL→RGB / hex→rgba / 数值格式化
│       └── domUtils.js            # 参数表单生成与读取
├── README.md                      # 实为"算法与场景扩展指南"
└── 智能优化算法可视化平台 纯前端轻量版实现文档.md   # 立项设计文档
```

**分层依赖方向**（下层不知道上层存在）：

```
renderers ──► problems ──► algorithms ──► core ──► utils
   ▲                                                        ▲
   └──────────────────── main.js（唯一知道所有人的"装配层"）─┘
```

一个可以检验理解的问题：为什么 `Renderers` 对象定义在 `renderers/common.js`，
而 `contour.js` 里直接写 `Renderers.contour = ...`？—— 因为 common.js 第 9 行
`window.Renderers = window.Renderers || {}` 先创建了全局对象，
后续文件只是往这个对象上挂属性。**文件之间的协作全靠这种全局命名空间约定。**

## 3.2 index.html：脚本顺序 = 依赖顺序

`index.html:106-131` 一口气列了 24 个 `<script>`。浏览器会**从上到下、同步地**执行它们，
所以顺序错一个，后面文件就会因为"全局变量还没定义"而崩溃。顺序分六组：

```
① utils（mathUtils → expression → formulaUtils → colorUtils → domUtils）
② core（registry → stateManager → scheduler）
③ algorithms（base → PSO → GA → SA → ACO → TS）
④ problems 数据（testFunctions → tspInstances → knapsackData）
⑤ problems 场景（continuousScenario → tspScenario → knapsackScenario）
⑥ renderers（common → contour → tsp → knapsack → chart）
⑦ main.js（最后：此时所有全局对象都已就位）
```

几条值得记住的细节：

- `base.js` 必须在五个算法文件之前——它们 `extends BaseAlgorithm`。
- `testFunctions.js` 必须在 `continuousScenario.js` 之前——后者注册场景时要用
  `TestFunctions` 生成下拉选项（`continuousScenario.js:49`）。
- 场景文件注册进 `ScenarioRegistry`，但 **main.js 才去消费注册表渲染界面**，
  所以"注册"发生在第⑤步、"消费"发生在第⑦步，中间隔了整整一层。

> 💡 思考：如果换成带构建工具的现代工程（如 Vite + ES Module），这些顺序问题会被
> `import` 语句自动解决。本项目不用它们，是为了"零依赖、双击即开"——你日后自己
> 重构时可以把 IIFE 改成 ES Module 练手。

---

# 第 4 章 整体架构

## 4.1 三层职责与"问题契约"

整个系统围绕一个核心概念运转：**问题契约（problem）**。

每个场景把自己的业务数据加工成一个**统一形状的对象**，算法和渲染器都只认这个对象：

| 场景 | problem 对象的样子 | 来源 |
|---|---|---|
| continuous | `{ type:"continuous", fn, xRange:[a,b], yRange:[a,b], maximize:false }` | `continuousScenario.js:114-120` |
| tsp | `{ type:"tsp", cities:[{x,y}...], maximize:false }` | `tspScenario.js:70` |
| knapsack | `{ type:"knapsack", items:[{weight,value}...], capacity, maximize:true, penalty }` | `knapsackScenario.js:67-76` |

- `type`：算法工厂据此选择对应的编码实现（见第 8 章）。
- `maximize`：**优化方向**。GA/SA/TS/PSO 的代码里都通过
  `MathUtils.betterThan(problem, a, b)`（`mathUtils.js:84`）统一判断"谁更优"，
  一行代码同时兼容最大化和最小化——这是全项目最重要的抽象之一。
- 场景字段：连续问题给"函数 + 定义域"，TSP 给"城市坐标"，背包给"物品 + 容量 + 惩罚系数"。

## 4.2 一次迭代的数据流（背下来，后面全是细节）

```
用户点"播放"
   │
   ▼
Scheduler.tick()  ──── 每帧调用 step 若干次（倍速决定次数）
   │
   ▼  scheduler.js 的 step 回调 → main.js:470
AppState.algorithm.step()            ← BaseAlgorithm.step()
   │  = iterate()（子类实现：真正的一代进化）
   │  + iteration++ + fitnessHistory.push(bestFitness)
   │
   ▼  main.js:472 的 render 回调
AppState.state = algorithm.getState()   ← 生成只读快照
   │
   ▼
renderAll()  ──┬──► Renderers[scenario.renderer] 画主画布
               ├──► Renderers.chart 画收敛曲线
               └──► updateStats() 刷新右侧状态卡片（读 state，不改算法）
```

注意两个方向的隔离：

- **下行**（控制流）：main.js → scheduler → algorithm.step()。
- **上行**（数据流）：algorithm → getState() 快照 → renderers/stats **只读**。

`base.js:49` 的注释点明了为什么快照里要 `.slice()` 复制数组：
防止渲染层不小心改到算法内部数据（比如把 `fitnessHistory` 排序了）。
这是"防御性拷贝"，代价小、收益大。

## 4.3 全局状态 AppState（stateManager.js）

`js/core/stateManager.js` 只有 26 行，就是声明一个大对象挂到 `window.AppState`：

```js
window.AppState = {
  scenario: "continuous",  // 当前场景 id
  algo: "pso",             // 当前算法 id
  problem: null,           // 场景 buildProblem() 的产出（问题契约）
  algorithm: null,         // 当前算法实例（调度器调它的 step()）
  state: null,             // 算法最新状态快照（渲染层只读）
  view: { rotX: 0.35, rotY: -0.55, zoom: 1 },  // 连续场景 3D 视角
  scheduler: null,         // 调度器实例
  data: {}                 // data[场景id] = 场景私有数据（城市/物品/上次的表达式）
};
```

两个设计点：

1. **`data` 按场景 id 隔离**（`stateManager.js:24`）：切换场景时各自的"城市坐标、
   物品列表、上次输入的自定义表达式"互不覆盖。你切走再切回来，数据还在。
2. **它只存状态不写 DOM**（文件头注释）：
   "状态"与"视图"分离——谁改状态（事件处理）、谁读状态（渲染），职责清楚。

## 4.4 注册表模式（registry.js）：整个项目的扩展性来源

两张注册表长得几乎一样，就是包了一层 `Map`：

```js
window.AlgorithmRegistry = (() => {
  const map = new Map();
  return {
    register(kind, def) { map.set(kind, def); },  // 注册（同 id 覆盖）
    get(kind) { return map.get(kind); },          // 查询
    all() { return [...map.values()]; },          // 全部
    forScenario(sid) { return [...map.values()].filter(d => d.scenarios.includes(sid)); }
  };
})();
```

**谁调用 register？** 每个算法/场景文件自己。例如 `PSO.js:109`：

```js
AlgorithmRegistry.register("pso", {
  name: "粒子群", short: "PSO",
  scenarios: ["continuous"],        // 支持哪些场景
  params: [ ...参数表单定义... ],    // 生成 UI 用
  defaults: { ... },                // 各场景的默认参数覆盖
  create(problem, params) {         // 工厂函数：new 一个实例
    return new PSOContinuous(problem, params);
  }
});
```

**谁消费注册表？** 只有 main.js：

- 顶部场景按钮 = `ScenarioRegistry.all()` 自动生成（`main.js:53`）；
- 算法按钮 = 当前场景的 `algos` 数组 + `AlgorithmRegistry.get(kind)`（`main.js:140`）；
- 创建算法 = `AlgorithmRegistry.get(AppState.algo).create(problem, params)`（`main.js:274`）。

这就是**注册表模式（Registry Pattern）**的价值：

> 新增算法/场景 = 新建文件 + 调 register + 在 index.html 加一行 script。
> main.js、按钮、调度、渲染分派**一行都不用改**。

还有一个容易忽略的工厂细节：GA 只注册了一次（`GA.js:287`），但它的 `create`
内部按 `problem.type` 分派三个不同的类（`GA.js:314-320`）——
**"一个算法名，多种编码实现"** 就是靠这层工厂函数隔开的。

## 4.5 冷参数 vs 热参数（本项目独创的交互设计）

参数表单定义里有个 `cold: true` 标记（如 GA 的 `popSize`、PSO 的 `particles`、SA 的 `T0`）。

- **冷参数**：改变后必须**重建算法实例**。因为种群规模、初始温度这类东西写死在
  初始化阶段，改了它们等于要"从头再来"。
- **热参数**：改变后直接改 `algorithm.params[key]`，算法**下一轮迭代就生效**。
  比如把变异率从 0.1 拖到 0.3，不用重置，立刻影响下一代。

处理逻辑在 `main.js:176-187`，非常短：

```js
if (input.dataset.cold) {
  AppState.algorithm = AlgorithmRegistry.get(AppState.algo).create(AppState.problem, params);
  AppState.state = AppState.algorithm.getState();
  renderAll();
} else {
  AppState.algorithm.params[input.dataset.field] = params[input.dataset.field];
}
```

`domUtils.js:13` 在生成 HTML 时把 cold 标记写成 `data-cold="1"` 属性，
main.js 就能从 DOM 元素上读回这个标记（`input.dataset.cold`）。

---

# 第 5 章 核心基建精讲

## 5.1 Scheduler：动画调度器（js/core/scheduler.js，74 行）

### 5.1.1 它解决什么问题

"每秒迭代 30 代算法 + 每次迭代重绘画布"——需要一个稳定的心跳。
`requestAnimationFrame`（rAF）提供心跳，`Scheduler` 在它之上封装了
**播放控制**和**倍速换算**两件事。

### 5.1.2 构造：注入三个回调

```js
constructor({ step, render, onStatusChange }) {
  this.step = step;              // 推进算法一代
  this.render = render;          // step 之后读取状态并重绘
  this.onStatusChange = onStatusChange || function () {};
  this.running = false;
  this.rafId = null;
  this.frame = 0;                // 低速模式下的帧计数器
  this.speed = 3;                // 倍速
  this.tick = this.tick.bind(this);   // ★ 关键：绑定 this
}
```

`main.js:468-480` 注入的真实回调：

- `step()`：`AppState.algorithm.step()`——只推进，不渲染。
- `render()`：`AppState.state = AppState.algorithm.getState(); renderAll();`——同步快照再画。
- `onStatusChange()`：把播放按钮在 "▶ / ❚❚" 之间切换，并刷新顶部状态胶囊。

### 5.1.3 播放控制与防重入

```js
start() {
  if (this.running) return;          // 防重入：已在跑就不再叠一个 rAF 循环
  this.running = true;
  this.frame = 0;
  this.onStatusChange(true);
  this.tick();
}
pause() {
  this.running = false;
  if (this.rafId) cancelAnimationFrame(this.rafId);  // 必须取消，否则回调链还会跑
  this.rafId = null;
  this.onStatusChange(false);
}
toggle()  { this.running ? this.pause() : this.start(); }
stepOnce(){ this.pause(); this.step(); this.render(); }   // 单步前先暂停
```

两个易错点都被处理了：

1. **重复点播放** → `if (this.running) return`，否则会同时存在多个 rAF 循环，倍速翻倍。
2. **暂停** → 必须 `cancelAnimationFrame`，因为 `tick()` 末尾会再排下一帧，
   只把 `running` 置 false 也能停（`tick` 开头有检查），但显式取消更干净利落。

`stepOnce()` 的顺序是"先 pause 再 step"：保证点单步时如果正在播放，动画会先停住，
你点一下走一步。

### 5.1.4 倍速算法（tick 函数，scheduler.js:55-70）

```js
tick() {
  if (!this.running) return;
  const speed = this.speed;
  let steps;
  if (speed >= 1) {
    steps = Math.round(speed);        // 3.0× → 每帧 3 步
  } else {
    this.frame++;
    steps = this.frame % Math.ceil(1 / speed) === 0 ? 1 : 0;  // 0.5× → 每 2 帧走 1 步
  }
  for (let i = 0; i < steps; i++) this.step();
  if (steps > 0) this.render();       // 没执行过 step 就不重绘，省一次白画
  this.rafId = requestAnimationFrame(this.tick);   // 排下一帧
}
```

- **加速**（speed ≥ 1）：每帧执行 `round(speed)` 步。上限是 UI 滑块的 20×（每帧 20 步）。
- **减速**（speed < 1）：分频。`speed=0.5` → `ceil(1/0.5)=2` → 每 2 帧执行 1 步；
  `speed=0.1` → 每 10 帧执行 1 步。
- UI 上滑块范围是 1~200，实际速度 = 值/10，即 0.1×~20×（`main.js:370-371`）。
- `steps > 0` 才 render：低速模式下空帧不重绘，避免浪费。

> 💡 rAF 心跳约 60fps。所以 3× 实际是"每秒约 180 代"。倍速大时一帧里连跑 20 步，
> 画布每秒只更新 60 次——你看到的是"抽样画面"，这是所有可视化动画的标准做法。

## 5.2 BaseAlgorithm：算法基类与统一状态协议（js/algorithms/base.js，81 行）

### 5.2.1 生命周期

```
constructor(problem, params)
    │  记录 kind/problem/params，初始化 iteration=0
    │  bestFitness = maximize ? -Infinity : +Infinity   ★ 方向感知
    └─► reset()
          │  清空历史
          ├─► initPopulation()   ← 子类实现：建种群/初始解
          └─► fitnessHistory.push(bestFitness)  ★ 第 0 代就有数据
```

构造函数里这行（`base.js:17`）值得单独看：

```js
this.bestFitness = problem.maximize ? -Infinity : Infinity;
```

最小化问题从 `+Infinity` 出发（任何有限值都比它好）；
最大化问题从 `-Infinity` 出发。配合 `MathUtils.betterThan`，
**算法代码里没有一处 if (maximize)**——方向逻辑全部收敛在这两处。

### 5.2.2 step：调度器唯一入口

```js
step() {
  this.iterate();            // 子类的"一代进化"
  this.iteration++;
  this.fitnessHistory.push(this.bestFitness);
}
```

注意历史记录的是 `bestFitness`（**历史最优**）而不是当前种群值，
所以收敛曲线是单调改善的阶梯/曲线——这也是行业惯例（记录 best-so-far）。

### 5.2.3 getState：统一状态协议

```js
getState() {
  return {
    iteration: this.iteration,
    bestFitness: this.bestFitness,
    bestPosition: this.bestPosition ? this.bestPosition.slice() : null,
    fitnessHistory: this.fitnessHistory.slice(),
    individuals: this.getIndividuals(),   // 子类实现：画出哪些个体
    extra: this.getExtra()                // 子类实现：算法专属展示数据
  };
}
```

这份**协议**是算法层与渲染层之间唯一的接口。两个扩展点：

- `getIndividuals()`：决定主画布上画什么。不同算法返回的东西完全不同：
  - PSO → 一堆 `{x, y, vx, vy, fitness, type}`（粒子带速度向量，渲染器据此画箭头）；
  - GA-TSP → 最短的前 5 条路径 `{path, fitness, type:"elite"/"normal"}`；
  - SA → 只有 1 个当前解 `{type:"current"}`；
  - TS-连续 → 一堆候选点 `{type:"candidate"}` + 当前点；
  - ACO → 前 3 条蚂蚁路径。
  - 背包类 → `{bits, ...}`（0/1 向量）。
- `getExtra()`：决定右侧状态卡片和特效画什么（温度、接受率、禁忌项、信息素矩阵……）。
  main.js 的 `updateStats()`（`main.js:191-231`）就是**按 extra 里有没有某个字段**来决定
  是否显示对应卡片——鸭子类型：`state.extra.temperature !== undefined` 就加一张"温度"卡。

> 💡 这种设计让"加一个新算法"不影响任何现有代码：新算法只要按协议吐快照，
> 渲染器遇到不认识的 kind 就走默认绘制分支。

---

# 第 6 章 工具库精讲

## 6.1 mathUtils.js：算法层的"数学积木"

### 6.1.1 基础随机（mathUtils.js:13-26）

```js
randRange(min, max) { return min + R() * (max - min); }
randInt(min, max)  { return Math.floor(min + R() * (max - min + 1)); }
clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
```

- `randRange`：均匀分布，`[min, max)`。
- `randInt`：注意 `+1`，闭区间 `[min, max]` 都可能取到。
- `clamp`：把值夹回区间，全项目防越界的标配（粒子出界、TSP 邻域出界都靠它）。

**高斯近似（gauss，mathUtils.js:22-25）**：

```js
gauss() {
  let s = 0;
  for (let i = 0; i < 6; i++) s += R();
  return (s - 3) / 1.5;
}
```

真高斯随机数一般用 Box-Muller 变换，这里用了更土但够用的办法：**中心极限定理**。
6 个独立的 U(0,1) 相加，期望是 3、方差是 6×(1/12)=0.5；减 3 变成零均值，
除以 1.5 让标准差变成 √0.5/1.5 ≈ 0.47 ≈ 0.5。于是 `gauss()` ≈ N(0, 0.5) 的近似正态数。
SA 和 TS 用它生成邻域扰动：大多数步子很小，偶尔有大步——正是局部搜索想要的步长分布。

### 6.1.2 排列与 TSP 工具（mathUtils.js:27-82）

**Fisher-Yates 洗牌（shuffle）**——生成随机排列的标准算法：

```js
shuffle(arr) {
  const a = arr.slice();                     // 复制，不改调用方数据
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));     // j ∈ [0, i]
    [a[i], a[j]] = [a[j], a[i]];             // 交换
  }
  return a;
}
```

从后往前，每次把第 i 个元素与 `[0, i]` 中随机一个交换。数学上可证明每种排列
出现概率恰好相等（朴素"随机交换 n 次"是做不到均匀的）。TSP 的初始路径全靠它。

**环游距离（tourDist）**：

```js
for (let i = 0; i < perm.length; i++) {
  const a = cities[perm[i]];
  const b = cities[perm[(i + 1) % perm.length]];   // % 让最后一位连回第一位 → 闭环
  d += Math.hypot(a.x - b.x, a.y - b.y);
}
```

输入是**城市下标的排列**（不是城市坐标），`perm = [2,0,3,1]` 表示走 2→0→3→1→回 2。
`Math.hypot` 是欧氏距离 √(dx²+dy²)。

**2-opt 邻域（reverseSegment）**：把 `i..j` 区间反转，返回新数组。
反转一段路径等价于把环游里两条边 `(i-1,i)` 和 `(j,j+1)` 断开重新接成 `(i-1,j)`、`(i,j+1)`，
是 TSP 局部搜索最经典的邻域操作。

**顺序交叉 OX（orderCrossover）**——排列编码的 GA 必须用特殊交叉，
因为普通交叉会产生"重复城市"的非法路径。OX 的做法（`mathUtils.js:62-82`）：

```
父1:  [1 2 |3 4 5| 6 7]      随机取一段（竖线之间）
父2:  [5 4 |3 8 1| 7 2]
第 1 步：父1 的片段原位放入子代 → [ _ _ 3 4 5 _ _ ]
第 2 步：从父2 左起顺序扫描，跳过片段里已有的基因（3、4、5）：
         5✗ 4✗ 3✗ 8✓ 1✓ 7✓ 2✓ → 把 8 1 7 2 依序填进空位
子代:  [8 1 3 4 5 7 2]
效果：子代仍是合法排列；既保留父1的连续片段，又继承父2的相对顺序。
```

### 6.1.3 优化方向与背包目标（mathUtils.js:84-100）

```js
betterThan(problem, a, b) {
  return problem.maximize ? a > b : a < b;
}
```

全项目所有"谁更优"的比较都走这里（约 10 处调用）。

**背包目标函数（knapObjective）**——处理约束的常用手段：**罚函数法**：

```js
knapObjective(problem, bits) {
  let weight = 0, value = 0;
  bits.forEach((选了就累加 weight/value));
  const over = Math.max(0, weight - problem.capacity);   // 超重多少
  return value - (problem.penalty || 1e9) * over;        // 超重部分狠狠扣分
}
```

惩罚系数在场景层定为 `penalty = 总价值 + 1`（`knapsackScenario.js:74`）：
任何超重方案的目标值必然**低于所有可行方案**（因为最多扣掉全部价值再多 1）。
这样算法"以为"自己在解一个无约束问题，实际上不可行解永远竞争不过可行解。
GA/SA/TS 三种算法直接复用这个函数，无需各自写约束逻辑。

## 6.2 expression.js：手写表达式编译器（226 行，教学金矿）

连续场景允许用户输入任意二元函数，如 `sin(x)*cos(y) + (x*x + y*y)/20`。
最省事的实现是 `eval(expr)`，但 eval 会执行**任意代码**（用户输入 `alert(1)` 甚至更糟的东西）。
本项目选择手写一个**迷你编译器**，完整走"词法分析 → 语法分析 → 求值"三步，
这是从零学编译原理的最佳入门材料。

### 6.2.1 第一步：词法分析 tokenize（expression.js:35-71）

把字符串切成一个个**记号（token）**：

```
"sin(x)*2 + y^2"
  → [id:sin] [(] [id:x] [)] [*] [num:2] [+] [id:y] [^] [num:2] [eof]
```

实现就是逐字符扫描：空白跳过；`[0-9.]` 开头用正则
`/^(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/` 撕下整个数字（支持小数和科学计数法 1e-3）；
`[A-Za-z_]` 开头撕下标识符；`+-*/^(),` 每个符号自成 token；其余字符报错
"无法识别的字符"（这就是**白名单**的第一道防线）。

末尾补一个 `{type:"eof"}`——解析器看到它就知道"读完了"。

### 6.2.2 第二步：递归下降解析 Parser（expression.js:75-178）

解析器把 token 流组织成**抽象语法树（AST）**，核心思想是：
**运算符优先级 → 从低到高的解析函数链**：

```
parse()      最高层：解析完检查 eof
parseAdd()   + -        （最低优先级）
parseMul()   * /
parsePow()   ^          （右结合！）
parseUnary() 一元 +/-
parsePrimary() 数字/括号/函数/变量/常量（原子）
```

以 `1 + 2 * 3` 为例：

1. `parseAdd` 先调 `parseMul` 得到 `1`；
2. 看到 `+`，再调 `parseMul` 解析右边——`parseMul` 内部读到了 `2 * 3`
   （因为 `*` 优先级高，在 parseMul 里就被消化掉了）；
3. 结果树：`(+ 1 (* 2 3))` —— 加法是根，乘法是右孩子。

**优先级靠"谁调用谁"表达**：乘除在加减的下一层，所以乘除自然绑得更紧。
括号在 `parsePrimary` 里处理：遇到 `(` 就递归调 `parseAdd` 解析整段再要求 `)`。

两个精妙细节：

- **幂是右结合**（`expression.js:128-137`）：`parsePow` 解析完左边后如果看到 `^`，
  递归调用**自己**解析右边 → `2^3^2` 变成 `2^(3^2)=512` 而不是 `(2^3)^2=64`（数学惯例）。
- **函数调用**（`expression.js:160-169`）：标识符后面跟 `(` 就是函数——参数列表
  解析完后查白名单 `FUNCS`，不在名单里直接抛 `未知函数`。

### 6.2.3 AST 长什么样

`sin(x)*cos(y) + (x*x + y*y)/20` 的 AST（示意）：

```
            (+)
           /    \
        (*)      (/)
       /   \    /   \
   func:   func:  (+)   20
   sin     cos   /  \
     |      |  (*)  (*)
   var:x  var:y  | |   | |
               x x   y y
```

节点共 6 种：`num / var / const / unary / bin / func`。

### 6.2.4 第三步：求值 evalNode（expression.js:183-211）

对 AST 做递归遍历：

```js
case "bin": {
  const a = evalNode(node.left, x, y);    // 先算左子树
  const b = evalNode(node.right, x, y);   // 再算右子树
  switch (node.op) { "+": a+b; "-": a-b; "*": a*b; "/": a/b; "^": Math.pow(a,b); }
}
case "func":
  return FUNCS[node.name].apply(null, node.args.map(n => evalNode(n, x, y)));
```

`compileMathExpr`（expression.js:214-222）把三步串起来，返回一个**闭包**：

```js
const fn = (x, y) => evalNode(ast, x, y);   // ast 被闭包捕获
fn.ast = ast;                               // 挂上 AST 给公式预览用
```

之后 `problem.fn(x, y)` 每次调用都是走这棵树。**编译一次、求值百万次**，
每个粒子/个体/采样点都在重复解释这棵小树，性能完全够用。

### 6.2.5 安全性总结

- 不用 `eval` / `new Function`，用户输入永远只是"数据"而非"代码"；
- 函数白名单（sin/cos/tan/exp/log/sqrt/abs/min/max/双曲函数等 19 个）；
- 常量白名单（只有 `pi` 和 `e`）；
- 变量白名单（只有 `x`、`y`）；
- 任何不认识的东西都会在解析阶段抛错，main.js 用 try/catch 接住并显示"表达式错误"
  （`main.js:103-111`，输入框会加红色 `invalid` 样式）。

## 6.3 formulaUtils.js：把 AST 画成"数学公式"

输入框下面有一条实时公式预览，`sin(x)/x` 会显示成真正的分数线分式。
它是**逆向工程**：拿 6.2 的 AST，递归渲染成 HTML（`formulaUtils.js:55-109`）。

关键技巧是**优先级驱动的加括号**：

```js
renderNode(node, parentPrec)   // parentPrec = 父节点优先级
// 子节点优先级低于父节点时，套一层 <span class="formula-group">（等价于加括号）
```

例如 `(x+y)*2`：乘法节点渲染时先渲染左孩子 `x+y`，因为 `+`（优先级 1）低于 `*`（2），
所以自动包上括号；而 `x+y+2` 里 `+` 与 `+` 平级就不需要括号。

特殊节点的美化：

- `/` → 上下结构的分数 `<span class="frac">…`
- `^` → 上标 `<sup>`
- `*` → 中点 `·`
- `sqrt` → 根号 `√` + 下划线体；`abs` → 绝对值竖线；`floor/ceil` → ⌊⌋ ⌈⌉

渲染失败（表达式非法）时回退为纯文本（`formulaUtils.js:117-118`），
**预览模块绝不能把页面搞崩**——这是工具函数的自保原则。

> 用户每敲一个字符（`input` 事件），main.js 就重新编译+渲染一次预览（`main.js:89-97`），
> 并在表达式合法时自动把"测试函数"下拉切到"自定义函数"（`continuousScenario.js:93-96`）。

## 6.4 colorUtils.js 与 domUtils.js

**colorUtils.js** 三个小函数：

- `hslToRgb`：标准色相环换算公式，曲面渲染靠它按高度上色（低处蓝 → 高处橙）；
- `toRGBA(hex, alpha)`：`#36d6e7` + 0.5 → `rgba(54,214,231,0.5)`，位运算拆 RGB 通道；
- `formatNum`：数值显示格式化——超过 1e6 或小于 0.01 用科学计数法，
  整数原样，其余保留两位。状态卡片数字不会撑爆格子全靠它。

**domUtils.js** 是"注册参数定义 → HTML 表单"的翻译器，支持 6 种控件
（`range/select/number/text/button/row`，外加 `formula` 预览占位）。
核心两个函数：

- `fieldHtml(def)`：按 `def.type` 分发模板字符串。注意 `def.cold` 会写成
  `data-cold="1"` 属性（第 4.5 节的伏笔）；未知类型返回空串安全降级。
- `readFields(container)`：扫描容器里所有 `[data-field]` 元素，
  number/range 转 parseFloat，其余保留字符串，返回 `{字段名: 值}`。
  main.js 的 `readScenarioFields()/readAlgoParams()` 都是对它的一行封装。

场景参数和算法参数**共用**这一套：注册定义即 UI，UI 读取即参数对象——
"数据驱动 UI"的一次小规模实践。

---

# 第 7 章 问题场景层

场景层的职责一句话：**把一个"现实问题"加工成两样东西——
①参数表单（人怎么配置它）②问题契约 problem（算法怎么消费它）**。
每个场景 = 一个 `ScenarioRegistry.register("id", {...})` 调用 + 一份场景私有数据。

场景定义的完整钩子（README 里也有，这里是带解释的版本）：

| 钩子 | 何时被调 | 干什么 |
|---|---|---|
| `params` | main.js 生成表单时 | 参数定义数组（复用 domUtils 的 6 种控件） |
| `createData()` | 页面初始化 | 返回场景私有数据对象（存进 `AppState.data[id]`） |
| `onRender(container, fields, data)` | 表单渲染后 | 同步 UI 显示（如表达式回填） |
| `onFieldChange(key, fields, data, container)` | 任一参数变化 | 场景内联动（如自动切自定义函数） |
| `validate(fields)` | 参数变化后 | 返回 false 则标红并阻止重置 |
| `buildProblem(fields, data)` | 每次重置 | **产出问题契约** |
| `onRegenerate(fields, data)` | 点"重新生成" | 强制重建场景数据 |
| `renderExtra(container, fields, data, onChange)` | 表单渲染后 | 追加自定义控件（背包的物品表格） |
| `handlePointer(event, problem, data, canvas)` | 画布按下 | 画布交互，返回 true 则触发 resetApp |

## 7.1 连续函数场景（continuousScenario.js + testFunctions.js）

### 7.1.1 内置测试函数库

`testFunctions.js` 每个函数三件套：`label`（下拉显示名）、`expr`（公式预览文本）、
`fn`（数值实现）、`range`（建议坐标范围）。7 个函数是优化领域的"标准考题"：

| 函数 | 特点 | 全局最优点 |
|---|---|---|
| Sphere `x²+y²` | 单峰漏斗，最简单，用来验证算法没写错 | (0,0)，值 0 |
| Rastrigin | 大量规律排布的局部极小，**多峰**，专坑贪心算法 | (0,0)，值 0 |
| Ackley | 中心深井 + 表面细密噪声，多峰 | (0,0)，值 0 |
| Griewank | 大尺度抛物面 + 小尺度余弦涟漪 | (0,0)，值 0 |
| Rosenbrock `(1-x)²+100(y-x²)²` | 香蕉形狭长山谷，最优点在谷底尽头，**最难**的经典 | (1,1)，值 0 |
| Booth / Matyas | 两个简单的二次函数，热身用 | 各自固定点 |

选函数时注意 `range` 要覆盖最优点附近（`testFunctions.js:12` 注释），
否则 3D 画面里根本看不到谷底在哪。

### 7.1.2 参数联动（syncExpressionBox）

场景参数有：测试函数下拉、表达式文本框、公式预览、X/Y 范围四个数字输入。
联动逻辑在 `syncExpressionBox`（`continuousScenario.js:13-33`）：

- 选了内置函数 → 表达式框**回填**该函数的 expr（用户可以直接在其上修改）；
- 编辑表达式框 → 公式预览实时刷新，且下拉自动切到"自定义函数"；
- 切到自定义再切回来 → `data.lastCustom` 记住了你上次输的表达式，不丢失。

`createData()` 返回 `{ lastCustom: null }`——这就是场景私有数据的例子，
它被 `AppState.data.continuous` 持有，与其他场景完全隔离。

### 7.1.3 校验与契约构建

```js
validate(fields) {
  return fields.xMin < fields.xMax && fields.yMin < fields.yMax;   // 防止范围颠倒
}
buildProblem(fields, data) {
  const fn = fields.function === "custom"
    ? compileMathExpr(fields.customExpr)     // main.js 已预先 try/catch 编译过
    : (TestFunctions[fnName] || TestFunctions.rastrigin).fn;
  return { type: "continuous", fn, xRange: [...], yRange: [...], maximize: false };
}
```

注意分工：**表达式合法性在 main.js 里先校验**（`main.js:103`），
`buildProblem` 里直接信任并编译——避免同一处逻辑写两遍。

## 7.2 TSP 场景（tspScenario.js + tspInstances.js）

### 7.2.1 城市生成（tspInstances.js）

城市坐标约定在一个 **1000×600 的虚拟画布**里，渲染器和交互都按同一约定换算，
这样"逻辑坐标"和"屏幕坐标"解耦（改画布大小不影响数据）：

- **random**：在 (80..920, 60..540) 均匀撒点；
- **ring**：以 (500,300) 为圆心、150 半径均布角度 + 半径/位置抖动 → 近似圆环（考验算法绕环）；
- **grid**：按接近正方形的行列铺开 + 抖动（考验算法别走回头路）。

`bounds(cities)` 计算所有城市的包围盒，渲染器用它把逻辑坐标线性映射到屏幕
（也用于点击反算），空数组返回 0/1 兜底防除零。

### 7.2.2 "manual 手动锁"：数据再生的触发条件（tspScenario.js:11-29）

`ensureTspCities` 是理解场景数据管理的钥匙：

```js
if (!data.cities || data.instance !== instance || data.forceRegen
    || (!data.manual && data.count !== count)) {
  data.cities = TspInstances.generate(count, instance);   // 重新生成
  ...
}
```

四种再生条件：①无数据（首次）②算例类型变了 ③点了"重新生成"（forceRegen）
④城市数量滑块变了**且用户没手动编辑过**。

第 ④ 条里的 `manual` 标记是精妙之处：**你在画布上点出/删掉城市后，`manual=true`**——
此后拖动"城市数量"滑块**不会**把你辛苦布置的城市冲掉。
要重新生成只有两条路：切换算例类型，或点"重新生成城市"按钮。

### 7.2.3 画布交互：点选增删城市（tspScenario.js:75-123）

`handlePointer` 收到画布 pointerdown：

- **坐标反算**：屏幕坐标 → 虚拟画布坐标（把渲染器的映射公式反过来用）。
  注意 `wy` 里有个 `b.maxY -`，因为屏幕 Y 轴向下、逻辑 Y 轴向上，需要翻转。
- **左键**：在该处新增城市（上限 60），置 `manual=true`，返回 `true`；
- **右键**：找 34px 内最近的城市删掉（下限保留 3 个，3 个城市才能构成环游）。

返回 `true` 的含义是"我改了数据"→ main.js 里 `resetApp()` 重建问题与算法，
让新城市进入后续迭代（`main.js:404-409`）。

## 7.3 背包场景（knapsackScenario.js + knapsackData.js）

### 7.3.1 物品生成与再生条件

`KnapsackData.generate(count, wMin, wMax, vMin, vMax)` 纯随机出
`{weight, value}` 列表。`ensureKnapsackItems`（`knapsackScenario.js:11-32`）的再生条件
比 TSP 多一个：重量/价值范围也参与判断（`rangesKey = "1-15-1-40"`）——
只改范围不重生成的话，物品数据和滑块就对不上了。

### 7.3.2 问题契约：罚函数

```js
buildProblem(fields, data) {
  const totalValue = items.reduce((s, it) => s + it.value, 0);
  return {
    type: "knapsack", items, capacity: ...,
    maximize: true,                       // ★ 唯一一个最大化问题
    penalty: totalValue + 1               // 罚函数系数（6.1.3 节）
  };
}
```

`maximize: true` 会一路传导：`BaseAlgorithm` 构造时 bestFitness 从 `-Infinity` 出发、
`betterThan` 反向比较、SA 的 Metropolis 判据反向（第 8 章细说）。

### 7.3.3 renderExtra：可编辑物品表格

背包场景是唯一用了 `renderExtra` 钩子的场景（`knapsackScenario.js:79-106`）：
在场景参数下方渲染一张 HTML 表格，每行两个 `<input>`（重量/价值）。
任何一格 `change` 后：重读全部行 → 更新 `data.items` → 置 `manual=true` →
调 `onChange()` 回调（main.js 传入的是 `() => resetApp()`）→ 算法用新数据从头开始。

> 表格直接操作 DOM 并读回值，属于"没状态管理库时的朴素做法"——
> 每次编辑全表重建数据，数据量小（≤30 行）没有性能问题。

---

# 第 8 章 五种算法精讲

> 每种算法按"直觉 → 数学 → 本项目实现 → 参数调优"展开。
> 先建立统一的视角：**所有这些算法都是"在解空间里游走的探索策略"**，
> 差别只在于"怎么产生新解"和"怎么决定接不接受新解"。

```
          产生新解的方式          接受新解的方式
PSO      群体速度场（飞向好解）    只往好的方向飞
GA       选择+交叉+变异           精英保留 + 概率选择
SA       单点随机扰动             Metropolis 概率（温度控制）
ACO      按信息素概率构造完整解    路径越短沉积信息素越多
TS       邻域采样选最优            非禁忌最优 + 破禁特赦
```

## 8.1 PSO 粒子群（PSO.js，仅连续场景）

### 8.1.1 直觉

想象一群鸟在山谷里找食物。每只鸟记着**自己见过食物最多的位置**（pBest），
鸟群之间**互通情报**（都知道当前全群最好的位置 gBest）。
每只鸟的飞行 = 惯性（保持当前方向）+ 回忆（被拉向 pBest）+ 从众（被拉向 gBest）。

### 8.1.2 数学与实现（PSO.js:51-83）

```js
p.vx = w * p.vx + c1 * Math.random() * (p.pBest.x - p.x) + c2 * Math.random() * (gBest.x - p.x);
p.vy = 同上（y 分量）
p.vx = M.clamp(p.vx, -vCap, vCap);          // 限速
p.x  = M.clamp(p.x + p.vx, xMin, xMax);     // 位置夹回区间
p.fitness = fn(p.x, p.y);
// 再按方向更新 pBest 与 gBest
```

| 符号 | 参数 | 默认 | 作用 |
|---|---|---|---|
| w | 惯性权重 | 0.7 | 大→探索广（冲劲），小→收敛快 |
| c1 | 认知因子 | 1.6 | 向 pBest 拉的强度 |
| c2 | 社会因子 | 1.8 | 向 gBest 拉的强度 |
| vMax | 速度上限 | 0.35 | **比例**上限，实际 vCap = vMax × 定义域宽度（PSO.js:57） |

三处工程细节：

1. `p.pBest` 在初始化时就设为初始位置（`PSO.js:30`）——否则第一代会拿 null 做运算；
2. 初始化末尾立刻 `updateBest()` 汇总一次 gBest（`PSO.js:35`），同理；
3. 速度上限用**相对比例**而不是绝对值，这样无论用户把坐标范围设成 ±5 还是 ±500，
   参数行为一致——把参数与问题尺度解耦的小技巧。

`getExtra()` 还吐出所有粒子的 pBest（`PSO.js:102`），渲染器把它们画成半透明小点，
你能直观看到"群体记忆"的分布。

## 8.2 GA 遗传算法（GA.js，322 行，本项目最长的算法文件）

### 8.2.1 直觉与共同骨架

生物进化隐喻：种群（一批候选解）→ 适者生存（选择）→ 繁殖（交叉）→ 基因突变（变异）→
精英不退化（精英保留）。三个问题的编码不同，但**迭代骨架完全一样**：

```js
iterate() {
  sorted = 排序
  next = 前 eliteCount 个精英（直接拷贝）        // 精英保留：最优解永不丢失
  while (next.length < popSize) {
    p1 = select(); p2 = select();               // 选择
    child = 交叉(p1, p2)（按 crossoverRate）     // 交叉
    变异(child)（按 mutationRate）               // 变异
    next.push({ 解: child, fitness: 评估 })
  }
  this.pop = next; this.updateBest();
}
```

### 8.2.2 选择算子：锦标赛与轮盘赌（GA.js:44-74）

- **锦标赛**（三个子类都用）：随机抽 3 个取最优。简单、选择压力适中、
  天然兼容最大化/最小化（比大小就行）。
- **轮盘赌**（仅连续场景可选）：适应度越好，被抽中概率越大。难点是
  "最小化问题里适应度越小越好，但轮盘需要权重越大越好"，所以先做**方向归一**：

```js
const weights = pop.map(p =>
  problem.maximize ? p.fitness - min + 1e-6   // 最大化：离最差越远权重越大
                   : max - p.fitness + 1e-6); // 最小化：同样"越大越优"
// 1e-6 保证最差个体权重不为 0（仍有一线生机）
let r = Math.random() * total;
for (i...) { r -= weights[i]; if (r <= 0) return pop[i]; }   // 转轮盘
```

### 8.2.3 连续编码 GA（GAContinuous）

- **编码**：`genes = [x, y]` 实数对，随机初始化在定义域内。
- **交叉（BLX-α）**（GA.js:100-110）：子代落在父代连线的**扩展区间**上——

```js
const alpha = M.randRange(-0.25, 1.25);       // 负数和 >1 都允许 → 子代可"越出"父代连线
child = [p1.x + alpha*(p2.x - p1.x), p1.y + alpha*(p2.y - p1.y)];
```

  α∈[-0.25,1.25] 意味着子代大概率在两父之间，偶尔在连线延长线上——探索性更好。
- **变异**：高斯扰动 `genes += gauss() × 定义域宽 × 0.1`，再 clamp 回区间（GA.js:76-86）。
- `getIndividuals` 给前 eliteCount 个标 `type:"elite"`（金色大点），其余 normal。

### 8.2.4 排列编码 GA（GATSP，TSP 场景）

- **编码**：城市下标的随机排列（`shuffle([0..n-1])`），fitness = 环游长度（越小越好）。
- **交叉**：顺序交叉 OX（第 6.1.2 节图解）——保证子代是**合法排列**。
- **变异**：随机挑两个位置交换。
- **展示优化**（GA.js:196-202）：种群 50 条路径全画出来会糊成一团，
  所以 `getIndividuals` 只返回**最短的 5 条**，第 1 条标 elite。

### 8.2.5 0/1 编码 GA（GAKnapsack，背包场景）

- **编码**：`bits[i] = true/false` 表示第 i 件物品装不装。随机初始化各 50%。
- **交叉**（GA.js:262）：按位混合——每个基因位独立以 crossoverRate 概率
  在两个父本间随机选一个。这是均匀交叉与" crossoverRate 是否参与"的混合写法，
  读懂这一行需要小心：

```js
const bits = p1.bits.map((v, i) =>
  Math.random() < crossoverRate
    ? (Math.random() < 0.5 ? v : p2.bits[i])   // 参与交叉：50/50 随机取父
    : v);                                       // 不参与：保留父1
```

- **变异**：每位独立以 mutationRate 概率取反。
- **方向**：背包最大化，所以排序 `b.fitness - a.fitness`、锦标赛比 `>`。
- `getExtra` 统计**可行个体数**（总重 ≤ 容量的个体），状态卡片会显示"可行个体"——
  你能直观看到罚函数压力下种群如何向可行域靠拢。

### 8.2.6 注册与 defaults

`GA.js:287-321` 注册一次，`scenarios: ["continuous","tsp","knapsack"]`，
`defaults` 给三个场景各自覆盖默认参数（popSize 30/50/40 等）。
`create` 按 `problem.type` 分派三个类——**同一算法名，三套编码**。

## 8.3 SA 模拟退火（SA.js，201 行）

### 8.3.1 直觉与数学

冶金退火：金属先加热到高温（原子乱跑，能跳出当前晶格结构），再缓慢降温
（逐渐锁定到能量最低的晶格）。对应到优化：

- **当前解** + 随机扰动 → **新解**；
- 新解更好 → 必接受；
- 新解更差 → 以概率 `exp(-Δ/T)` 接受（Δ 是变差幅度，T 是当前温度）；
- 每代 `T × cooling` 几何降温，到 Tmin 为止。

温度高时差解也容易被接受（大胆探索全局）；温度低时几乎只接受好解（精细收敛）。
`exp(-Δ/T)` 曲线保证：**Δ 越大越难接受、T 越小越难接受**——这就是
**Metropolis 准则**，也是 SA 能"跳出局部最优"的全部秘密。

### 8.3.2 三个场景的差异

| | 连续 | TSP | 背包 |
|---|---|---|---|
| 解表示 | (x, y) 实数点 | 城市排列 | 0/1 位串 |
| 邻域扰动 | 高斯步长（步长×定义域宽） | 随机取 i<j 反转片段（2-opt） | 随机翻转一位 |
| 优化方向 | 最小化：`delta<0 \|\| rand<exp(-delta/T)` | 同左 | **最大化**：`delta>0 \|\| rand<exp(delta/T)` |
| 默认 T0/cooling | 100 / 0.96 | 2000 / 0.995 | 200 / 0.96 |

TSP 的 T0=2000 很大——因为路径长度的 Δ 可达数百，需要高温才接受得了；
连续场景函数值 Δ 通常 ≤ 几十，T0=100 够了。**初始温度要与问题的 Δ 量级匹配**。

### 8.3.3 工程细节

- `Math.max(this.T, 1e-9)` 防 T=0 除零（SA.js:37）；
- 每代 `T = Math.max(Tmin, T * cooling)` 保底不再低于 Tmin；
- `accepted/attempts` 记录**接受率**，状态卡片实时显示——退火质量的经验指标
  （早期应接近 1，后期趋近 0）；
- SA 是**单点算法**：`getIndividuals()` 只返回 1 个当前解 `type:"current"`（金色大点），
  画布上你看到的是"一颗粒子在跳"。

## 8.4 ACO 蚁群算法（ACO.js，仅 TSP，175 行）

### 8.4.1 直觉与数学

真实蚂蚁靠信息素找路：走的蚂蚁多的路信息素浓，后面的蚂蚁更倾向跟着走——**正反馈**。
同时信息素会挥发，避免"一条道走到黑"。算法化之后：

1. **每轮**：m 只蚂蚁各自从随机城市出发，按概率规则一步步构造完整环游；
2. 蚂蚁在城市 `cur` 选择下一个城市 `j` 的权重：

```
weight(cur→j) = tau(cur,j)^alpha × eta(cur,j)^beta
  tau    = 信息素浓度（集体经验："大家都这么走"）
  eta    = 启发信息 = 1/距离（个体贪婪："越近越想去"）
  alpha  = 信息素指数（默认 1.2）：越大越从众
  beta   = 启发指数（默认 2.2）：越大越贪婪
```

  按权重轮盘赌选出下一城（与 GA 轮盘赌同款实现，`ACO.js:76-87`）。
  权重总和过小（浮点下溢）时退化为均匀随机，防卡死。
3. **挥发**：`tau[i][j] *= (1 - rho)`，全矩阵。
4. **沉积**：每只蚂蚁在自己的每条边上加 `Q / 路径长`——**路径越短沉积越多**；
   矩阵是对称更新的（`tau[a][b]` 和 `tau[b][a]` 同时加，因为 TSP 边无向）。
5. **精英策略**（ACO.js:122-132）：历史最优路径额外再沉积一份 `Q/bestLen`，
   加速收敛——这是经典 ACS/精英蚂蚁系统的简化版。

### 8.4.2 初始化的讲究

```js
// 预计算距离矩阵 dist 和倒数矩阵 eta（iterate 里高频使用，先算好）
const tau0 = 1 / Math.max(1, totalDist / (n * n));   // 平均边距离的倒数
this.tau = n×n 矩阵全部填 tau0;
```

信息素初值取**平均边距离的倒数**——让"信息素项"和"距离项"在开局量级相当，
不会一开始就被某一项淹没（过早收敛或纯随机游走）。

### 8.4.3 可视化专属数据

`getExtra()` 吐出整个信息素矩阵（`ACO.js:146-157`），TSP 渲染器据此把
**浓度高的边画得又粗又亮**（`tsp.js:32-46`）——你能亲眼看到"蚁群的共识"如何在
最优路径附近凝聚，这是本项目最漂亮的演示之一。状态卡片还显示"信息素峰值"。

## 8.5 TS 禁忌搜索（TS.js，224 行）

### 8.5.1 直觉与机制

爬山法的缺陷：走到局部最优就没棋可走（周围都更差）。
禁忌搜索的对策：**照样接受"当前邻域最优"（哪怕更差）**，但把"刚走过的位置"记进
**禁忌表**，短期内不许回去——逼着搜索继续前进；万一被禁的候选优于历史最优，
允许**破禁（特赦准则 / aspiration）**。

一轮迭代的完整决策流（以连续场景为例，TS.js:24-56）：

```
1. 在当前解附近生成 neighborhood 个高斯候选点
2. 禁忌表所有条目 life--，清掉 life<=0 的                ← 禁忌有"服刑期"
3. 找 bestCand   = 全部候选中最优的（可能被禁忌）
   找 bestFree   = 非禁忌候选中最优的（可能不存在）
4. chosen = bestFree || bestCand                        ← 默认选非禁忌最优
   若 bestCand（即便被禁）优于历史最优 → chosen = bestCand   ← 破禁
5. 把"离开的旧位置"push 进禁忌表（life=tabuLen）
6. current = chosen；若优于历史最优则更新 best
```

### 8.5.2 禁忌键的设计（不同问题"禁忌"的东西不同）

| 场景 | 禁忌键 | 含义 |
|---|---|---|
| 连续 | **空间位置**（记录 x,y） | 判定：新候选距禁忌点 < radius（=定义域宽×stepSize×0.7）就算"回到原地"（TS.js:38-39） |
| TSP | **边对 `"i-j"`**（反转操作的下标） | 同一操作短期不许再用（TS.js:126） |
| 背包 | **物品下标 idx** | 刚翻转过的物品短期不许再翻（TS.js:182） |

连续场景"按距离禁"、离散场景"按操作禁"——因为连续空间里"完全相同的位置"
几乎不会重复出现，必须用邻域半径模糊化。

### 8.5.3 与 SA 的对比（考试重点 😄）

| | SA | TS |
|---|---|---|
| 接受更差解 | 随机（概率 exp(-Δ/T)） | 结构化（邻域最优，哪怕更差） |
| 防止绕圈 | 温度下降自然收敛 | 禁忌表显式禁止 |
| 记忆 | 无（只有温度） | 显式短期记忆 |
| 单步成本 | 评估 1 个新解 | 评估 neighborhood 个候选 |

TS 画布上能看到一圈灰色候选点 + 金色当前点 + 禁忌位置灰色圆斑（连续场景，
`contour.js:136-144`），它的决策过程是完全透明的。

## 8.6 五算法速查总表

| | PSO | GA | SA | ACO | TS |
|---|---|---|---|---|---|
| 类型 | 群体 | 群体 | 单点 | 群体（构造式） | 单点 |
| 支持场景 | continuous | 全部 | 全部 | tsp | 全部 |
| 新解来源 | 速度公式 | 交叉+变异 | 邻域扰动 | 信息素概率构造 | 邻域采样 |
| 接受策略 | 只更好 | 精英+种群替换 | Metropolis | 沉积正反馈 | 非禁忌最优+破禁 |
| 专属状态 | pBest 群、速度箭头 | 精英标记 | 温度、接受率 | 信息素矩阵 | 禁忌表、候选点 |
| 冷参数 | 粒子数 | 种群规模、选择方式 | 初始温度 | 蚂蚁数 | — |
| 关键热参数 | w/c1/c2/vMax | 交叉率、变异率 | 降温系数、步长 | α/β/ρ | 邻域规模、禁忌长度 |

---

# 第 9 章 渲染层精讲

渲染层是一条铁律：**只读 `getState()` 快照，绝不修改算法数据**。
每次 renderAll 都全量重绘（清屏 → 画背景 → 画内容），因为 Canvas 是即时模式。

## 9.1 渲染入口约定与高分屏适配

main.js 的 `renderAll()`（`main.js:234-263`）负责"舞台布置"：

```js
const dpr = window.devicePixelRatio || 1;        // 高分屏（如 2x Retina）
canvas.width = Math.round(w * dpr);              // 物理像素尺寸放大
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);          // 但逻辑坐标系不变
```

**不这样做的后果**：canvas.width=800 在 2 倍屏上会被拉伸到 1600 物理像素宽，
画面模糊。`setTransform(dpr,...)` 相当于"画笔按逻辑像素画，实际落笔在高分像素上"，
一次设置全程清晰。收敛曲线渲染器（`chart.js:11-19`）内部也做了同样的事。

然后按场景名分派：`Renderers[scenario.renderer](ctx, w, h, problem, state, opts)`，
`opts` 带上 `{ view: 3D视角, kind: 算法id }`——kind 用来开算法专属特效分支。

## 9.2 contour.js：手写 3D 曲面投影（本项目最硬核的部分）

没有 Three.js，怎么在一个 2D Canvas 上画会转的曲面？四步走：

### 第 1 步：采样函数值网格（contour.js:20-44)

在定义域上均匀取 **26×26** 的网格，每格算 `fn(wx, wy)`，同时记录 zMin/zMax。
然后把三个坐标**归一化到 [-1, 1]**（把"任意大小的问题"变成"单位立方体里的问题"）：

```js
normX(x) = (x - cx) / rx;     // cx 是定义域中心，rx 是半宽
normZ(z) = ((z - zMin) / (zMax - zMin)) * 2 - 1;   // 函数值也压到 [-1,1]
```

非法值（如 1/0 产生的 NaN/Infinity）兜底为 0；zMin===zMax（平面函数）人为撑开 ±1，防除零。

### 第 2 步：三维旋转投影 project（contour.js:48-60）

把归一化坐标 `(x, y, z)` 变成屏幕像素 `(px, py)`，核心是两次旋转 + 透视：

```js
// 绕 Y 轴转（水平拖拽 → rotY）
rX = x*cos(rotY) + z*sin(rotY);
z1 = -x*sin(rotY) + z*cos(rotY);
// 绕 X 轴转（垂直拖拽 → rotX）
y2 = y*cos(rotX) - z1*sin(rotX);
z2 = y*sin(rotX) + z1*cos(rotX);
// 透视缩放：z2 越远（越"往屏幕里"），除以越大的数 → 近大远小
persp = 1 / (1 + clamp(z2 * 0.2, -0.5, 0.8));
s = min(w, h) * 0.34 * view.zoom;               // 基准缩放
return [w/2 + rX*s*persp, h*0.52 - y2*s*persp, z2];   // y 翻转（屏幕 Y 向下）
```

这就是图形学里最基础的**欧拉旋转 + 简化透视投影**。返回值第三个元素 z2 是"深度"，
下一步排序用。

### 第 3 步：画家算法（Painter's Algorithm）（contour.js:68-98）

把 26×26 网格切成 25×25 = 625 个小四边形（quad），每个记录四个投影点和平均深度。
**按深度从远到近排序后依次绘制**——近的画在远的上面，模拟遮挡。
Canvas 没有深度缓冲（Z-Buffer），画家算法是最朴素的替代方案。

每个 quad 按平均高度上色（伪彩色地形图）：

```js
ratio = (avgNz + 1) / 2;              // 高度比 0..1
hue = 205 - ratio * 145;              // 色相从 205°（蓝，低处）滑到 60°（橙黄，高处）
ctx.fillStyle = rgba(hslToRgb(hue, 0.68, ...), 0.9);
```

### 第 4 步：叠加坐标轴与算法个体

- 画三条坐标轴（x/y/z，±1.45 处）帮助建立空间感；
- PSO：先画所有 pBest 半透明点，再画粒子——粒子带 `vx/vy` 时画一小段速度箭头
  （把粒子位置和"位置+0.4×速度"两点连线，`contour.js:161-174`）；
- TS：画禁忌位置的灰色圆斑；
- 个体点按 type 分色：current 金色大点+辉光 / elite 橙点 / candidate 灰点 / normal 青点；
- 最后画全局最优标记 `drawBestMarker`（外圈 + 十字线 + 辉光，`common.js:43-64`）。

注意个体也要投影到 3D：`draw3DPoint` 会先算 `z = fn(x, y)` 把它"贴"在曲面上。

## 9.3 tsp.js：城市与路径

坐标映射（`tsp.js:21-23`）——从虚拟 1000×600 画布到屏幕：

```js
sx = (x) => pad + ((x - b.minX) / spanX) * (w - pad*2);   // 线性缩放 + 内边距
sy = (y) => pad + (1 - (y - b.minY) / spanY) * (h - pad*2);  // ★ 1- 翻转 Y 轴
```

绘制层次（从下到上）：

1. 背景 + 参考网格（`drawGrid`，8×8 淡线）；
2. **ACO 特效**：信息素边——`ratio = tau/maxTau`，低于 0.03 跳过，透明度
   `0.08+ratio*0.65`、线宽 `0.6+ratio*2.4`，浓度可视化；
3. 当前/普通路径：GA 的前 4 条淡蓝细线、当前解青色辉光粗线；
4. **历史最优路径**：金色 2.6px + 辉光，永远最后画（视觉焦点）；
5. 城市：白点蓝描边；**第 0 号城市**金色 + 外框方块（环游的"起点"标记）。

路径绘制统一走 `RendererCommon.drawPath`：首尾 `closePath()` 画出闭环。

## 9.4 knapsack.js：容量条 + 物品块

- **顶部容量条**：圆角矩形底槽 + 绿→橙渐变填充，填充比例
  `min(1, bestWeight/cap)`（超重也不溢出槽外），中央文字"已用重量 X / cap"；
- **物品块**：每件物品一根柱子，高度 = `0.35 + 0.65×(weight/maxWeight)`（重的更高），
  间距和字号随 n 缩放（n>20 间隙 2px、只显示编号，n>14 用 9px 字…）；
- **选中状态的三种视觉**：
  - 被最优解选中 → 绿橙渐变填充；
  - 仅被当前解选中 → 黄色描边（你能看到"当前方案"在试探哪些物品）；
  - 都没选 → 深色底块；
- **底部汇总**：左下最优价值（绿）、右下当前价值与重量（青）。

每个物品块上的三行文字：`#编号`、`重量w`、`价值v`——数据全在画面上，无需查表。

## 9.5 chart.js：收敛曲线

输入只有 `fitnessHistory`（第 0 代起的 best-so-far 序列）。要点：

- **范围处理**：扫描 min/max；全相等时撑开 ±1；再各留 8% 余量——曲线不顶天立地；
- **坐标轴**：4 条水平网格线 + 右对齐刻度值；X 轴标 0 / 中点 / 末点（迭代序号）；
- **面积渐变**：折线下方填充 `toRGBA(color, 0.28) → 0.02` 的渐变，收敛趋势一目了然；
- **末端高亮**：最后一点画金色圆点，左上角标注最新值；
- 空历史显示"等待运行..."。

这张图是判断算法行为的主要工具：快速下降=收敛快；长期平台=陷入局部最优；
抖动大=探索性强（或参数太大）。

## 9.6 common.js：渲染公共件

四个纯函数，全部"不修改传入数据"：

- `roundRect`：`arcTo` 画圆角矩形（背包槽、物品块）；
- `drawGrid`：8×8 参考网格；
- `drawBestMarker`：十字圈最优标记（带 `shadowBlur` 辉光）；
- `drawPath`：闭合折线（可设线宽/透明度）。

文件头一句 `window.Renderers = window.Renderers || {}` 是整个渲染层的"锚"：
第一个被加载的渲染器文件创建全局对象，其余文件往里挂函数。

---

# 第 10 章 main.js 总控制器

490 行的 main.js 是唯一"认识所有模块"的文件，按职责分六块。

## 10.1 初始化 init（main.js:463-489）

```js
function init() {
  // 1. 为每个场景创建私有数据（哪怕暂时用不到，切场景时直接可用）
  ScenarioRegistry.all().forEach((s) => { AppState.data[s.id] = s.createData(); });
  // 2. 默认算法 = 当前场景字母序第一个
  AppState.algo = sortedAlgos(ScenarioRegistry.get(AppState.scenario))[0];
  // 3. 创建调度器（注入 step/render/onStatusChange 三个回调）
  AppState.scheduler = new Scheduler({ ... });
  // 4. 渲染场景按钮、场景表单、算法按钮、算法表单
  renderScenarioTabs(); renderScenarioParams(); renderAlgoTabs(); renderAlgoParams();
  // 5. 绑定全部全局事件
  bindEvents();
  // 6. 构建问题 + 创建算法 + 首次渲染
  resetApp();
}
```

## 10.2 resetApp：万物归零的单点（main.js:267-282）

几乎所有交互最终都汇到这里：切换场景/算法、改冷参数、改场景参数、
画布增删城市、编辑物品表格、点"重新生成"……

```js
function resetApp() {
  if (AppState.scheduler) AppState.scheduler.pause();     // 先停动画
  $("playBtn").textContent = "▶";
  try {
    AppState.problem   = scenario.buildProblem(readScenarioFields(), AppState.data[scenario]);
    AppState.algorithm = AlgorithmRegistry.get(AppState.algo).create(AppState.problem, readAlgoParams());
    AppState.state     = AppState.algorithm.getState();   // 初始快照
    AppState.frame = 0;
    renderAll();
  } catch (err) {
    setStatus("error", "参数错误");                        // 兜底：不让页面崩
    console.error(err);
  }
}
```

**"重建一切"是最简单的正确性策略**：不做增量更新、不担心旧状态残留——
反正一代迭代只要几毫秒，重来就重来。

## 10.3 表单事件的三条处理链

**场景参数变化**（`onScenarioFieldChange`，main.js:92-122）：

```
input 事件
 → 更新滑块旁的数值显示
 → scenario.onFieldChange（场景内联动，如自动切自定义函数）
 → 若是 customExpr：try 编译，失败标红显示"表达式错误"并中止
 → scenario.validate（如 xMin<xMax），失败标红中止
 → resetApp()（合法：整体重置）
 → scenario.renderExtra（刷新扩展控件，如物品表格）
```

**算法参数变化**（`onAlgoParamChange`，main.js:176-187）：冷参数重建实例、
热参数直接写 `algorithm.params`（4.5 节已详述）。

**切换场景/算法**（`switchScenario` / `switchAlgorithm`）：改 AppState → 重渲染两组
按钮和表单 → resetApp。切换场景时自动选该场景字母序第一个算法（`main.js:290`）。

## 10.4 updateStats：状态卡片（main.js:191-231）

固定 4 张卡（迭代次数 / 最优值·金色 / 当前值 / 算法名）+ 按 `state.extra` 字段
动态追加（温度、接受率、禁忌项、平均适应度、信息素峰值、可行个体），最多 8 张。
这是**鸭子类型**：算法多吐一个字段，界面就多一张卡，main.js 不需要知道任何算法细节。

同时更新三处文本：播放条"迭代 N · 最优 X"、图表下方"点数 N · 最新 X"、
顶栏场景描述。

## 10.5 画布交互（bindEvents，main.js:377-422）

按场景分流：

- **连续场景**：pointerdown 开始拖拽 → 记录起点 → pointermove 里
  `rotY += dx*0.01; rotX += dy*0.008`（rotX 夹在 ±1.2 防止翻转过头）→ 每次都 renderAll；
  滚轮缩放 `zoom *= 0.94/1.06`（夹在 0.4~2.5）。滚轮监听显式传 `{passive: false}`
  才能调用 `e.preventDefault()` 阻止页面滚动。
- **其他场景**：交给 `scenario.handlePointer`（TSP 增删城市），
  返回 true 则 resetApp。
- 两个场景都屏蔽了右键菜单（`contextmenu` preventDefault）。
- "默认视角"按钮把 view 重置回 `{rotX:0.35, rotY:-0.55, zoom:1}`。

## 10.6 其他交互细节

- **倍速数字可直接点击编辑**（main.js:328-369）：点击 "3.0×" 变成 `<input type=number>`，
  Enter 提交 / Esc 取消 / 失焦提交，范围钳制 0.1~20，结束后替换回 span 并重新绑事件——
  一个 40 行的"行内编辑器"小控件，值得模仿。
- **导出 PNG**（main.js:320-325）：`canvas.toDataURL("image/png")` 塞进 `<a download>`，
  一次点击完成导出（文件名带场景和算法名）。
- **侧栏拖拽调高**（main.js:425-445）：splitter 用 Pointer Capture 拖动，
  高度夹在 150px ~ (侧栏高-130px)。
- **ResizeObserver 防抖**（main.js:448-458）：窗口/面板尺寸变化后 120ms 防抖重绘——
  不防抖的话拖动窗口会触发一连串 renderAll 卡顿。
- **状态胶囊** `updateStatus`：running→"运行中"、有迭代→"已暂停"、否则"已就绪"。

---

# 第 11 章 一次完整运行的执行追踪

把前面所有章节串起来：**从双击 index.html 到粒子动起来，浏览器里发生了什么。**

## 11.1 启动阶段（毫秒级，同步完成）

```
1. 浏览器解析 index.html
2. 按顺序执行 24 个 <script>：
   utils → core → algorithms → problems → renderers
   （每个文件 = 一个 IIFE：定义内部函数 → 挂 window 全局 → 自注册进 Registry）
3. 执行 main.js 的 init()：
   a. AppState.data = { continuous: {...}, tsp: {...}, knapsack: {...} }
   b. algo = "ga"（continuous 场景字母序：GA < PSO < SA < TS）
   c. new Scheduler({ step, render, onStatusChange })
   d. 渲染顶部 3 个场景按钮、左侧场景表单 + 算法按钮 + 算法表单
   e. bindEvents()
   f. resetApp()：
      - buildProblem → { type:"continuous", fn: rastrigin, xRange:[-5.12,5.12], ... }
      - AlgorithmRegistry.get("ga").create(problem, params) → new GAContinuous
        （构造函数 → reset → initPopulation → 30 个随机个体 → updateBest → 历史记下第 0 代）
      - getState() 存入 AppState.state
      - renderAll()：26×26 采样 Rastrigin 曲面 → 625 个 quad 深度排序上色 →
        30 个 GA 个体点 → 收敛曲线（只有 1 个点）→ 状态卡片
4. 页面静止，等待用户操作。
```

## 11.2 点击播放之后（每帧发生的事）

```
用户点击 ▶
  → scheduler.toggle() → start() → tick()
  ┌── 以下每 ~16ms 重复（60fps）───────────────────────┐
  │ speed=3 → 本帧执行 3 次 step()：                     │
  │   GAContinuous.iterate()：                          │
  │     排序 → 保留 2 精英 → 循环"选择/BLX交叉/变异"      │
  │     生成新一代 30 个体 → updateBest                  │
  │   iteration++ → fitnessHistory.push(bestFitness)    │
  │ render()：                                          │
  │   AppState.state = getState()（快照拷贝）             │
  │   renderAll()：清屏 → 重画曲面 → 重画 30 个点         │
  │   → 收敛曲线 +1 个点 → 状态卡片数字刷新               │
  │ requestAnimationFrame(tick)  ← 排下一帧             │
  └─────────────────────────────────────────────────────┘
用户点击 ❚❚ → pause() → cancelAnimationFrame → 一切静止
```

## 11.3 换个场景（点"02 TSP 旅行商"）

```
switchScenario("tsp")
  → AppState.scenario = "tsp"
  → algo = sortedAlgos(tsp)[0]；TSP 场景算法按 short 字母序排为 [ACO, GA, SA, TS]，取第一个 "aco"
  → 重渲染场景按钮/表单、算法按钮/表单
  → resetApp()
      buildProblem：ensureTspCities 首次生成 16 个随机城市
        → { type:"tsp", cities:[...], maximize:false }
      AlgorithmRegistry.get("aco").create → new ACOTSP
        initPopulation：距离矩阵、eta 矩阵、tau0 信息素矩阵、随机初始解
      renderAll → Renderers.tsp：灰网格 → 信息素边（开局均匀淡青）→ 金色最优路径 → 城市点
每帧：25 只蚂蚁轮盘赌构造环游 → 挥发 → 沉积 → 精英加强
      画布上信息素逐渐"凝聚"到最优路径附近
```

## 11.4 交互改参数（拖"变异概率"滑块）

```
input 事件 → onAlgoParamChange
  mutationRate 没有 cold 标记 → 热参数
  → AppState.algorithm.params.mutationRate = 新值   （就这一行！）
  → 下一代迭代立刻用新值，动画不中断
```

对比拖"种群规模"（cold:true）：

```
→ 重建 GAContinuous 实例（新种群、iteration 归零、收敛曲线清空）
→ renderAll 重画初始状态
```

---

# 第 12 章 样式系统

## 12.1 theme.css：设计令牌

21 行全是 CSS 变量（`:root` 作用域）：

```css
--bg: #0b1220;         /* 页面底色：深夜蓝 */
--panel: #101a2c;      /* 面板底 */
--border: #20314b;     /* 边框 */
--text: #dce8f7;       /* 主文字 */
--text-dim: #8ba0bd;   /* 次级文字 */
--accent: #36d6e7;     /* 主强调色（青）——也是收敛曲线默认色 */
--accent-2: #ffc24b;   /* 副强调（金）——画布上"最优解"同款 */
--ok/--warn/--danger   /* 语义色 */
--mono: "Cascadia Mono", Consolas, ...  /* 等宽字体栈 */
```

注意 CSS 变量与 Canvas 常量是**手工保持一致**的（如 `--accent: #36d6e7` 和
`chart.js` 默认色、TSP 路径色都是 `#36d6e7`；`#ffd166` 金色同时出现在 CSS 和
画布最优标记里）。Canvas 画不了 CSS 变量，只能硬编码——这是本项目的
一个小重复点，你重构时可以抽一个 JS 常量表统一管理。

## 12.2 style.css：布局骨架

- **整体**：`body { overflow: hidden; height: 100% }`，页面是"应用式"布局，
  不滚动；内部滚动发生在侧栏和表格区（自定义 8px 滚动条样式）。
- **workspace**：`display: grid`，三列 = 侧栏（自适应）/ 舞台（弹性）/ 统计面板；
  舞台内 canvas-wrap 弹性填充，播放条固定高度。
- **面板**：半透明深色卡片 + 1px 边框 + 圆角，标题带字母角标（S/A/R/C）。
- **param-row**：标签行（label + 实时数值）+ 控件行；range 滑块自定义了轨道和拇指样式。
- **status-pill**：状态胶囊有 running/paused/error 三种变体类，配小圆点呼吸动画。
- **响应式**：窄屏断点下侧栏和统计面板收纳为抽屉/隐藏（具体见文件末尾 media query）。

样式细节不是本教程重点，建议你开着浏览器 DevTools 对照看：改一个变量
（如 `--accent`）立刻全局变色，是理解"设计令牌"最快的方式。

---

# 附录 A 术语速查表

| 术语 | 英文/全称 | 一句话解释 |
|---|---|---|
| 元启发式算法 | Metaheuristic | 不依赖问题具体结构的通用搜索框架（本项目 5 种全是） |
| 适应度 | Fitness | 评价一个解好坏的数值（= 目标函数值） |
| 种群/个体 | Population / Individual | 一批候选解 / 其中一个解 |
| 精英保留 | Elitism | 每代直接复制最优个体到下一代，防退化 |
| 轮盘赌选择 | Roulette selection | 按适应度比例随机选择父本 |
| 锦标赛选择 | Tournament selection | 随机抽 k 个取最优 |
| BLX-α 交叉 | Blend crossover | 实数编码：子代在父代连线的扩展区间取值 |
| OX 交叉 | Order crossover | 排列编码：保片段+补序，产出合法排列 |
| 2-opt | Two-opt 邻域 | TSP：反转一段路径产生新解 |
| Metropolis 准则 | Metropolis criterion | SA：以 exp(-Δ/T) 概率接受更差的解 |
| 退火/降温 | Annealing/Cooling | 温度从高到低几何下降，探索→收敛 |
| 信息素 | Pheromone (tau) | ACO 中"集体经验"的量化，沉积在边上 |
| 启发信息 | Heuristic (eta) | ACO 中 1/距离，"贪婪"成分 |
| 挥发 | Evaporation (rho) | 信息素按比例衰减，防过早收敛 |
| 禁忌表 | Tabu list | TS 的短期记忆，记录刚做过的操作 |
| 破禁/特赦 | Aspiration criterion | 被禁候选若优于历史最优则放行 |
| 局部最优 | Local optimum | 邻域内最好但全局不是最好——元启发式的头号敌人 |
| 收敛 | Convergence | 种群/解趋于稳定不再改善 |
| AST | Abstract Syntax Tree | 表达式的树形结构表示 |
| 词法分析 | Tokenize | 字符串 → token 序列 |
| 递归下降 | Recursive descent | 按优先级逐层调用函数写解析器的手法 |
| IIFE | Immediately Invoked Function Expression | `(function(){...})()`，无模块时代的模块写法 |
| rAF | requestAnimationFrame | 浏览器逐帧回调，动画心跳 |
| DPR | devicePixelRatio | 物理像素/逻辑像素比，高分屏适配 |
| 画家算法 | Painter's algorithm | 按深度从远到近绘制模拟遮挡 |
| 罚函数 | Penalty function | 把约束违反量折算进目标值（背包超重扣分） |
| 问题契约 | problem contract | 场景层产出的统一数据形状（type/maximize/场景字段） |

---

