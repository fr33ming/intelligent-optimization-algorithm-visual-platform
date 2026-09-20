# 算法与场景扩展指南

本项目采用注册表方式管理算法和场景：新增内容时只需要新建文件并调用注册接口，不需要修改 `main.js` 里的核心调度逻辑。

## 当前目录结构

```Plaintext
智能优化算法可视化平台/
├── index.html                  # 入口页面
├── css/
│   ├── theme.css               # 主题变量
│   └── style.css               # 布局与控件样式
├── 智能优化算法可视化平台 纯前端轻量版实现文档.md  # 纯前端实现与架构说明
├── js/
│   ├── main.js                 # 入口控制器、事件绑定、动画调度接入
│   ├── core/
│   │   ├── registry.js         # AlgorithmRegistry / ScenarioRegistry
│   │   ├── stateManager.js     # AppState 全局状态
│   │   └── scheduler.js        # 播放/暂停/单步/倍速调度器
│   ├── algorithms/
│   │   ├── base.js             # BaseAlgorithm 基类与统一状态协议
│   │   ├── PSO.js              # 粒子群算法（连续函数）
│   │   ├── GA.js               # 遗传算法（连续/TSP/背包）
│   │   ├── SA.js               # 模拟退火（连续/TSP/背包）
│   │   ├── ACO.js              # 蚁群算法（TSP，维护信息素矩阵）
│   │   └── TS.js               # 禁忌搜索（连续/TSP/背包，维护禁忌表）
│   ├── problems/
│   │   ├── testFunctions.js    # 连续函数库
│   │   ├── tspInstances.js     # TSP 算例生成
│   │   ├── knapsackData.js     # 背包数据生成
│   │   ├── continuousScenario.js  # 连续函数场景：测试函数/自定义表达式/坐标范围
│   │   ├── tspScenario.js      # TSP 场景：城市生成与画布点击增删城市
│   │   └── knapsackScenario.js # 背包场景：物品生成、容量与物品表编辑
│   ├── renderers/
│   │   ├── common.js           # 通用 Canvas 绘制工具
│   │   ├── contour.js          # 连续函数场景渲染
│   │   ├── tsp.js              # TSP 场景渲染
│   │   ├── knapsack.js         # 背包场景渲染
│   │   └── chart.js            # 收敛曲线渲染
│   └── utils/
│       ├── mathUtils.js        # 数学工具：随机数/洗牌/TSP 距离/背包适应度/交叉算子
│       ├── expression.js       # 自定义函数表达式解析器
│       ├── formulaUtils.js     # 表达式转类 LaTeX 预览
│       ├── colorUtils.js       # 颜色转换与数值显示格式化
│       └── domUtils.js         # 参数表单生成与读取
└── 算法与场景扩展指南.md       # 本文档：算法与场景扩展说明
```

## 核心接口

### 1. 算法统一接口（`js/algorithms/base.js`）

所有算法继承 `BaseAlgorithm`，并实现以下生命周期：

```JavaScript
class MyAlgorithm extends BaseAlgorithm {
  initPopulation() {}   // 初始化种群/个体
  iterate() {}          // 执行一次迭代
  getIndividuals() {}   // 返回当前个体集合
  getExtra() {}         // 返回算法专属数据（温度、信息素等）
}
```

调度器只调用 `step()` 和 `getState()`，渲染层只读取 `getState()` 返回的统一状态：

```JavaScript
{
  iteration: Number,
  bestFitness: Number,
  bestPosition: [x, y] | Array,
  fitnessHistory: Array,
  individuals: Array,
  extra: Object
}
```

### 2. 算法注册接口（`js/core/registry.js`）

```JavaScript
AlgorithmRegistry.register("myAlgo", {
  name: "我的算法 MY",
  short: "MY",
  scenarios: ["continuous", "tsp"],
  params: [
    { key: "popSize", type: "range", label: "种群规模", min: 10, max: 100, step: 1, value: 30, cold: true }
  ],
  defaults: {
    continuous: { popSize: 30 },
    tsp: { popSize: 50 }
  },
  create(problem, params) {
    return new MyAlgorithm(problem, params);
  }
});
```

参数说明：

| 字段 | 含义 |
|---|---|
| `name` | 算法显示名称 |
| `short` | 字母短名，算法栏按它排序 |
| `scenarios` | 该算法支持的场景 id 列表 |
| `params` | 算法参数表单定义 |
| `defaults` | 不同场景下的默认参数覆盖 |
| `create` | 根据问题类型创建算法实例的工厂函数 |

算法栏会自动横向排列，并按 `short` 的字母顺序排序；新增算法后不需要改按钮逻辑。

## 如何添加算法

1. 新建 `js/algorithms/MyAlgorithm.js`。
2. 实现 `MyAlgorithm extends BaseAlgorithm`。
3. 调用 `AlgorithmRegistry.register(...)` 完成注册。
4. 在 `index.html` 中，按顺序加入：

```HTML
<script src="js/algorithms/MyAlgorithm.js"></script>
```

注意必须放在 `js/algorithms/base.js` 之后。

5. 如果新算法支持某个场景，把算法 key 加入该场景定义中的 `algos` 数组，例如：

```JavaScript
algos: ["ga", "sa", "myAlgo", "ts"]
```

6. 如需专属视觉特效，在对应 `js/renderers/*.js` 中根据 `opts.kind === "myAlgo"` 增加绘制分支。

## 如何添加场景

1. 新建 `js/problems/myScenario.js`，调用 `ScenarioRegistry.register(...)`。

场景注册接口：

```JavaScript
ScenarioRegistry.register("myScenario", {
  name: "我的场景",
  desc: "场景说明",
  renderer: "myScenario",       // 对应 Renderers.myScenario
  chartColor: "#36d6e7",
  algos: ["ga", "sa", "ts"],
  params: [
    { key: "instance", type: "select", label: "算例", value: "a", options: [...] }
  ],
  createData() { return {}; },                          // 场景私有数据
  buildProblem(fields, data) { return { type: "myScenario", ... }; },
  onRender(container, fields, data) {},                 // 可选：表单渲染后同步
  onFieldChange(key, fields, data, container) {},       // 可选：参数变化联动
  validate(fields) { return true; },                    // 可选：参数校验
  onRegenerate(fields, data) {},                        // 可选：重新生成按钮
  renderExtra(container, fields, data, onChange) {},    // 可选：表格等扩展控件
  handlePointer(event, problem, data, canvas) {}        // 可选：画布交互，返回 true 表示已修改
});
```

2. 如需专属数据，可另建 `js/problems/myData.js` 存放生成逻辑。
3. 新建 `js/renderers/myScenario.js`，实现：

```JavaScript
Renderers.myScenario = (ctx, w, h, problem, state, opts) => {
  // 绘制场景
};
```

4. 在 `index.html` 中加入：

```HTML
<script src="js/problems/myScenario.js"></script>
<script src="js/renderers/myScenario.js"></script>
```

5. 顶部场景按钮由 `main.js` 根据 `ScenarioRegistry.all()` 自动生成，不需要改 HTML。

## 当前算法与场景对照

| 场景 | 可用算法 |
|---|---|
| `continuous` 连续函数优化 | GA、PSO、SA、TS |
| `tsp` TSP 旅行商 | ACO、GA、SA、TS |
| `knapsack` 0-1 背包 | GA、SA、TS |

算法按钮的显示顺序由 `main.js` 中的 `sortedAlgos()` 按 `short` 字母排序，因此新增算法后排序也会自动生效。
