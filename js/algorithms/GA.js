/*
 * 核心职责：遗传算法，用同一套“选择-交叉-变异-精英保留”框架适配三种问题。
 * create 工厂按 problem.type 分派编码：连续=实数、TSP=排列、背包=0/1；
 * 优化方向统一交给 MathUtils.betterThan / 各自的比较逻辑处理。
 */
(function () {
  "use strict";

  const M = MathUtils;


  // ===== 连续编码 GA =====
  class GAContinuous extends BaseAlgorithm {
    fitness(genes) {
      return this.problem.fn(genes[0], genes[1]);
    }

    compare(a, b) {
      return M.betterThan(this.problem, a, b);
    }

    initPopulation() {
      const popSize = this.params.popSize || 30;
      this.pop = [];
      for (let i = 0; i < popSize; i++) {
        const genes = [
          M.randRange(this.problem.xRange[0], this.problem.xRange[1]),
          M.randRange(this.problem.yRange[0], this.problem.yRange[1])
        ];
        this.pop.push({ genes, fitness: this.fitness(genes) });
      }
      this.updateBest();
    }

    updateBest() {
      for (const ind of this.pop) {
        if (this.compare(ind.fitness, this.bestFitness)) {
          this.bestFitness = ind.fitness;
          this.bestPosition = ind.genes.slice();
        }
      }
    }

    select() {
      // 轮盘赌：把适应度换算成“越大越优”的权重，再按权重随机选择
      if (this.params.selection === "roulette") {
        let min = Infinity;
        let max = -Infinity;
        for (const p of this.pop) {
          min = Math.min(min, p.fitness);
          max = Math.max(max, p.fitness);
        }

        // 按优化方向换算权重：最大化取 f-min、最小化取 max-f，统一成“越大越优”
        const weights = this.pop.map((p) =>
          this.problem.maximize ? p.fitness - min + 1e-6 : max - p.fitness + 1e-6
        );
        const total = weights.reduce((s, w) => s + w, 0);
        let r = Math.random() * total;
        for (let i = 0; i < weights.length; i++) {
          r -= weights[i];
          if (r <= 0) return this.pop[i];
        }
        return this.pop[this.pop.length - 1];
      }

      // 锦标赛：随机抽 3 个取最优，兼顾选择压力与随机性
      let best = null;
      for (let i = 0; i < 3; i++) {
        const p = this.pop[M.randInt(0, this.pop.length - 1)];
        if (!best || this.compare(p.fitness, best.fitness)) best = p;
      }
      return best;
    }

    mutate(genes) {
      const rate = this.params.mutationRate || 0.12;
      const xw = this.problem.xRange[1] - this.problem.xRange[0];
      const yw = this.problem.yRange[1] - this.problem.yRange[0];

      // 高斯扰动后钳制到搜索区间，防止基因越界
      if (Math.random() < rate) genes[0] += M.gauss() * xw * 0.1;
      if (Math.random() < rate) genes[1] += M.gauss() * yw * 0.1;
      genes[0] = M.clamp(genes[0], this.problem.xRange[0], this.problem.xRange[1]);
      genes[1] = M.clamp(genes[1], this.problem.yRange[0], this.problem.yRange[1]);
    }

    iterate() {
      const popSize = this.params.popSize || 30;
      const crossoverRate = this.params.crossoverRate || 0.85;
      const eliteCount = this.params.eliteCount || 2;
      const sorted = this.pop.slice().sort((a, b) => (this.compare(a.fitness, b.fitness) ? -1 : 1));

      // 精英直接保留，其余个体通过交叉与变异补足种群
      const next = sorted.slice(0, eliteCount).map((e) => ({ genes: e.genes.slice(), fitness: e.fitness }));
      while (next.length < popSize) {
        const p1 = this.select();
        const p2 = this.select();
        let child;
        // 实数交叉（BLX-α）：子代在父本连线的扩展区间内取值
        if (Math.random() < crossoverRate) {

          const alpha = M.randRange(-0.25, 1.25);
          child = [
            p1.genes[0] + alpha * (p2.genes[0] - p1.genes[0]),
            p1.genes[1] + alpha * (p2.genes[1] - p1.genes[1])
          ];
        } else {
          child = [p1.genes[0], p1.genes[1]];
        }
        this.mutate(child);
        next.push({ genes: child, fitness: this.fitness(child) });
      }
      this.pop = next;
      this.updateBest();
    }

    getIndividuals() {
      return this.pop.map((p, i) => ({
        x: p.genes[0],
        y: p.genes[1],
        fitness: p.fitness,
        type: i < (this.params.eliteCount || 2) ? "elite" : "normal"
      }));
    }

    getExtra() {
      const avg = this.pop.reduce((s, p) => s + p.fitness, 0) / this.pop.length;
      return { currentFitness: avg, avgFitness: avg };
    }
  }


  // ===== 排列编码 GA（TSP） =====
  class GATSP extends BaseAlgorithm {
    initPopulation() {
      const popSize = this.params.popSize || 50;
      const n = this.problem.cities.length;
      // 排列编码：每个个体是一条完整的城市访问顺序
      const base = Array.from({ length: n }, (_, i) => i);

      this.pop = [];
      for (let i = 0; i < popSize; i++) {
        const path = M.shuffle(base);
        this.pop.push({ path, fitness: M.tourDist(this.problem.cities, path) });
      }
      this.updateBest();
    }

    updateBest() {
      for (const ind of this.pop) {
        if (ind.fitness < this.bestFitness) {
          this.bestFitness = ind.fitness;
          this.bestPosition = ind.path.slice();
        }
      }
    }

    select() {
      let best = null;
      for (let i = 0; i < 3; i++) {
        const p = this.pop[M.randInt(0, this.pop.length - 1)];
        if (!best || p.fitness < best.fitness) best = p;
      }
      return best;
    }

    iterate() {
      const popSize = this.params.popSize || 50;
      const crossoverRate = this.params.crossoverRate || 0.9;
      const mutationRate = this.params.mutationRate || 0.15;
      const eliteCount = 2;
      const sorted = this.pop.slice().sort((a, b) => a.fitness - b.fitness);
      const next = sorted.slice(0, eliteCount).map((e) => ({ path: e.path.slice(), fitness: e.fitness }));
      while (next.length < popSize) {
        const p1 = this.select();
        const p2 = this.select();

        // 顺序交叉 OX 保证子代仍是排列；变异随机交换两个下标
        let child = Math.random() < crossoverRate ? M.orderCrossover(p1.path, p2.path) : p1.path.slice();
        if (Math.random() < mutationRate) {
          const a = M.randInt(0, child.length - 1);
          const b = M.randInt(0, child.length - 1);
          const t = child[a];
          child[a] = child[b];
          child[b] = t;
        }
        next.push({ path: child, fitness: M.tourDist(this.problem.cities, child) });
      }
      this.pop = next;
      this.updateBest();
    }

    getIndividuals() {

      // 只输出前 5 条最短路径供渲染，避免画布被大量个体路径淹没
      return this.pop
        .slice()
        .sort((a, b) => a.fitness - b.fitness)
        .slice(0, 5)
        .map((p, i) => ({ path: p.path, fitness: p.fitness, type: i === 0 ? "elite" : "normal" }));
    }

    getExtra() {
      const avg = this.pop.reduce((s, p) => s + p.fitness, 0) / this.pop.length;
      return { currentFitness: avg, avgFitness: avg, bestPath: this.bestPosition.slice() };
    }
  }


  // ===== 0/1 编码 GA（背包） =====
  class GAKnapsack extends BaseAlgorithm {
    initPopulation() {
      const popSize = this.params.popSize || 40;
      const n = this.problem.items.length;

      this.pop = [];
      for (let i = 0; i < popSize; i++) {
        // 0/1 编码：bits[i] 表示是否装入第 i 件物品
        const bits = Array.from({ length: n }, () => Math.random() < 0.5);
        this.pop.push({ bits, fitness: M.knapObjective(this.problem, bits) });
      }
      this.updateBest();
    }

    updateBest() {
      for (const ind of this.pop) {
        if (ind.fitness > this.bestFitness) {
          this.bestFitness = ind.fitness;
          this.bestPosition = ind.bits.slice();
        }
      }
    }

    select() {
      let best = null;
      for (let i = 0; i < 3; i++) {
        const p = this.pop[M.randInt(0, this.pop.length - 1)];
        if (!best || p.fitness > best.fitness) best = p;
      }
      return best;
    }

    mutate(bits) {
      const rate = this.params.mutationRate || 0.1;
      for (let i = 0; i < bits.length; i++) {
        if (Math.random() < rate) bits[i] = !bits[i];
      }
    }

    iterate() {
      const popSize = this.params.popSize || 40;
      const crossoverRate = this.params.crossoverRate || 0.9;
      const eliteCount = 2;
      const sorted = this.pop.slice().sort((a, b) => b.fitness - a.fitness);
      const next = sorted.slice(0, eliteCount).map((e) => ({ bits: e.bits.slice(), fitness: e.fitness }));
      while (next.length < popSize) {
        const p1 = this.select();
        const p2 = this.select();

        // 按位交叉：每个基因位以交叉概率从两个父本中随机选择
        const bits = p1.bits.map((v, i) => (Math.random() < crossoverRate ? (Math.random() < 0.5 ? v : p2.bits[i]) : v));
        this.mutate(bits);
        next.push({ bits, fitness: M.knapObjective(this.problem, bits) });
      }
      this.pop = next;
      this.updateBest();
    }

    getIndividuals() {
      return [{ bits: this.bestPosition, fitness: this.bestFitness, type: "elite" }];
    }

    getExtra() {
      const avg = this.pop.reduce((s, p) => s + p.fitness, 0) / this.pop.length;

      // 统计不超过容量约束的可行个体数量，供状态卡片展示
      const feasible = this.pop.filter(
        (p) => p.bits.reduce((w, b, i) => w + (b ? this.problem.items[i].weight : 0), 0) <= this.problem.capacity
      ).length;
      return { currentFitness: avg, avgFitness: avg, feasibleCount: feasible };
    }
  }


  // ===== 注册与工厂 =====
  AlgorithmRegistry.register("ga", {
    name: "遗传算法",
    short: "GA",
    scenarios: ["continuous", "tsp", "knapsack"],
    params: [

      // popSize/selection 为冷参数：改变后必须重建种群
      { key: "popSize", type: "range", label: "种群规模", min: 10, max: 120, step: 5, value: 40, cold: true },
      { key: "crossoverRate", type: "range", label: "交叉概率", min: 0.5, max: 1, step: 0.05, value: 0.9 },
      { key: "mutationRate", type: "range", label: "变异概率", min: 0.02, max: 0.4, step: 0.02, value: 0.12 },
      {
        key: "selection",
        type: "select",
        label: "选择方式",
        value: "tournament",
        cold: true,
        options: [
          { value: "tournament", label: "锦标赛" },
          { value: "roulette", label: "轮盘赌" }
        ]
      }
    ],
    defaults: {
      continuous: { popSize: 30, crossoverRate: 0.85, mutationRate: 0.12 },
      tsp: { popSize: 50, crossoverRate: 0.9, mutationRate: 0.15 },
      knapsack: { popSize: 40, crossoverRate: 0.9, mutationRate: 0.1 }
    },
    create(problem, params) {

      // 工厂分派：按问题类型选择对应的编码实现
      if (problem.type === "tsp") return new GATSP(problem, params);
      if (problem.type === "knapsack") return new GAKnapsack(problem, params);
      return new GAContinuous(problem, params);
    }
  });
})();
