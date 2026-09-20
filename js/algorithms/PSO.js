/*
 * 核心职责：粒子群优化，仅用于连续函数场景。
 * 每个粒子同时参考“个体历史最优 pBest”与“全局最优 gBest”更新速度，
 * 并借助 MathUtils.betterThan 统一适配最大化/最小化。
 */
(function () {
  "use strict";

  const M = MathUtils;

  class PSOContinuous extends BaseAlgorithm {

    // ===== 种群初始化 =====
    initPopulation() {
      const count = this.params.particles || 30;
      this.swarm = [];
      for (let i = 0; i < count; i++) {
        const x = M.randRange(this.problem.xRange[0], this.problem.xRange[1]);
        const y = M.randRange(this.problem.yRange[0], this.problem.yRange[1]);
        const p = {
          x,
          y,
          vx: M.randRange(-0.1, 0.1),
          vy: M.randRange(-0.1, 0.1),
          fitness: this.problem.fn(x, y),
          pBest: null
        };

        // 初始位置即个体历史最优
        p.pBest = { x, y, fitness: p.fitness };
        this.swarm.push(p);
      }

      // 初始化阶段必须先汇总全局最优，否则首次 iterate 会读取到 null
      this.updateBest();
    }

    // 扫描整个种群，按优化方向更新全局最优
    updateBest() {
      // 速度 = 惯性项 + 认知项(飞向 pBest) + 社会项(飞向 gBest)
      for (const p of this.swarm) {
        if (M.betterThan(this.problem, p.fitness, this.bestFitness)) {
          this.bestFitness = p.fitness;
          this.bestPosition = [p.x, p.y];
        }
      }
    }


    // ===== 速度与位置更新 =====
    iterate() {
      const w = this.params.w ?? 0.7;
      const c1 = this.params.c1 ?? 1.6;
      const c2 = this.params.c2 ?? 1.8;

      // vMax 是相对搜索区间的比例，换算成实际速度上限
      const vCap = (this.params.vMax ?? 0.35) *
        Math.max(
          this.problem.xRange[1] - this.problem.xRange[0],
          this.problem.yRange[1] - this.problem.yRange[0]
        );
      for (const p of this.swarm) {

        p.vx = w * p.vx + c1 * Math.random() * (p.pBest.x - p.x) + c2 * Math.random() * (this.bestPosition[0] - p.x);
        p.vy = w * p.vy + c1 * Math.random() * (p.pBest.y - p.y) + c2 * Math.random() * (this.bestPosition[1] - p.y);
        p.vx = M.clamp(p.vx, -vCap, vCap);
        p.vy = M.clamp(p.vy, -vCap, vCap);

        // 位置越界后直接钳制到搜索区间边界
        p.x = M.clamp(p.x + p.vx, this.problem.xRange[0], this.problem.xRange[1]);
        p.y = M.clamp(p.y + p.vy, this.problem.yRange[0], this.problem.yRange[1]);
        p.fitness = this.problem.fn(p.x, p.y);

        // 同步更新个体最优与全局最优
        if (M.betterThan(this.problem, p.fitness, p.pBest.fitness)) {
          p.pBest = { x: p.x, y: p.y, fitness: p.fitness };
        }
        if (M.betterThan(this.problem, p.fitness, this.bestFitness)) {
          this.bestFitness = p.fitness;
          this.bestPosition = [p.x, p.y];
        }
      }
    }


    // ===== 状态输出 =====
    getIndividuals() {
      return this.swarm.map((p) => ({
        x: p.x,
        y: p.y,
        vx: p.vx,
        vy: p.vy,
        fitness: p.fitness,
        type: "normal"
      }));
    }

    getExtra() {
      return {
        currentFitness: this.bestFitness,
        gbest: { x: this.bestPosition[0], y: this.bestPosition[1], fitness: this.bestFitness },
        pbest: this.swarm.map((p) => p.pBest)
      };
    }
  }


  // ===== 注册：仅连续场景 =====
  AlgorithmRegistry.register("pso", {
    name: "粒子群",
    short: "PSO",
    scenarios: ["continuous"],
    params: [

      // particles 是冷参数：修改后必须重建实例，否则种群数量不会生效
      { key: "particles", type: "range", label: "粒子数", min: 10, max: 100, step: 1, value: 30, cold: true },
      { key: "w", type: "range", label: "惯性权重 w", min: 0.1, max: 1.2, step: 0.05, value: 0.7 },
      { key: "c1", type: "range", label: "认知因子 c1", min: 0.5, max: 2.5, step: 0.1, value: 1.6 },
      { key: "c2", type: "range", label: "社会因子 c2", min: 0.5, max: 2.5, step: 0.1, value: 1.8 },
      { key: "vMax", type: "range", label: "速度上限", min: 0.05, max: 1, step: 0.05, value: 0.35 }
    ],
    defaults: {},
    create(problem, params) {
      // 工厂创建连续场景的 PSO 实例
      return new PSOContinuous(problem, params);
    }
  });
})();
