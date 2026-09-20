/*
 * 核心职责：模拟退火，按 Metropolis 准则接受新解，温度随冷却系数几何下降。
 * 连续/TSP 是最小化、背包是最大化，接受条件方向相反；T0 属于冷参数。
 */
(function () {
  "use strict";

  const M = MathUtils;


  // ===== 连续场景实现 =====
  class SAContinuous extends BaseAlgorithm {
    initPopulation() {
      this.T = this.params.T0 ?? 100;
      const x = M.randRange(this.problem.xRange[0], this.problem.xRange[1]);
      const y = M.randRange(this.problem.yRange[0], this.problem.yRange[1]);
      this.current = { x, y, fitness: this.problem.fn(x, y) };
      this.bestFitness = this.current.fitness;
      this.bestPosition = [x, y];
      this.accepted = 0;
      this.attempts = 0;
    }

    iterate() {
      const cooling = this.params.cooling ?? 0.96;
      const stepSize = this.params.stepSize ?? 0.2;
      const Tmin = this.params.Tmin ?? 0.01;
      const xw = this.problem.xRange[1] - this.problem.xRange[0];
      const yw = this.problem.yRange[1] - this.problem.yRange[0];
      const nx = M.clamp(this.current.x + M.gauss() * stepSize * xw, this.problem.xRange[0], this.problem.xRange[1]);
      const ny = M.clamp(this.current.y + M.gauss() * stepSize * yw, this.problem.yRange[0], this.problem.yRange[1]);
      const nf = this.problem.fn(nx, ny);
      this.attempts++;
      const delta = nf - this.current.fitness;

      // Metropolis 准则（最小化）：更优必接受；较差解以 exp(-delta/T) 概率接受
      if (delta < 0 || Math.random() < Math.exp(-delta / Math.max(this.T, 1e-9))) {
        this.current = { x: nx, y: ny, fitness: nf };
        this.accepted++;
        if (M.betterThan(this.problem, nf, this.bestFitness)) {
          this.bestFitness = nf;
          this.bestPosition = [nx, ny];
        }
      }

      // 每轮降温并保底不低于 Tmin，保证最终能停止
      this.T = Math.max(Tmin, this.T * cooling);
    }

    getIndividuals() {
      return [{ x: this.current.x, y: this.current.y, fitness: this.current.fitness, type: "current" }];
    }

    getExtra() {
      return {
        temperature: this.T,
        currentFitness: this.current.fitness,
        acceptedRate: this.attempts ? this.accepted / this.attempts : 0
      };
    }
  }


  // ===== TSP 实现 =====
  class SATSP extends BaseAlgorithm {
    initPopulation() {
      const n = this.problem.cities.length;
      this.T = this.params.T0 ?? 2000;
      this.current = M.shuffle(Array.from({ length: n }, (_, i) => i));
      this.currentFitness = M.tourDist(this.problem.cities, this.current);
      this.bestFitness = this.currentFitness;
      this.bestPosition = this.current.slice();
      this.accepted = 0;
      this.attempts = 0;
    }

    iterate() {
      const cooling = this.params.cooling ?? 0.995;
      const Tmin = this.params.Tmin ?? 0.1;
      const n = this.problem.cities.length;
      let i = M.randInt(0, n - 1);
      let j = M.randInt(0, n - 1);
      if (i === j) j = (j + 1) % n;
      if (i > j) {
        const t = i;
        i = j;
        j = t;
      }

      // 2-opt 邻域：随机选两个下标并反转中间路段
      const neighbor = M.reverseSegment(this.current, i, j);
      const nf = M.tourDist(this.problem.cities, neighbor);
      const delta = nf - this.currentFitness;
      this.attempts++;
      // Metropolis 准则（最小化）：更优必接受；较差解以 exp(-delta/T) 概率接受
      if (delta < 0 || Math.random() < Math.exp(-delta / Math.max(this.T, 1e-9))) {
        this.current = neighbor;
        this.currentFitness = nf;
        this.accepted++;
        if (nf < this.bestFitness) {
          this.bestFitness = nf;
          this.bestPosition = this.current.slice();
        }
      }
      // 每轮降温并保底不低于 Tmin，保证最终能停止
      this.T = Math.max(Tmin, this.T * cooling);
    }

    getIndividuals() {
      return [{ path: this.current, fitness: this.currentFitness, type: "current" }];
    }

    getExtra() {
      return {
        temperature: this.T,
        currentFitness: this.currentFitness,
        acceptedRate: this.attempts ? this.accepted / this.attempts : 0,
        bestPath: this.bestPosition.slice()
      };
    }
  }


  // ===== 背包实现 =====
  class SAKnapsack extends BaseAlgorithm {
    initPopulation() {
      const n = this.problem.items.length;
      this.T = this.params.T0 ?? 200;
      this.current = Array.from({ length: n }, () => Math.random() < 0.5);
      this.currentFitness = M.knapObjective(this.problem, this.current);
      this.bestFitness = this.currentFitness;
      this.bestPosition = this.current.slice();
      this.accepted = 0;
      this.attempts = 0;
    }

    iterate() {
      const cooling = this.params.cooling ?? 0.96;
      const Tmin = this.params.Tmin ?? 0.01;
      const idx = M.randInt(0, this.problem.items.length - 1);

      // 邻域：翻转一个物品的 0/1 状态
      const neighbor = this.current.slice();
      neighbor[idx] = !neighbor[idx];
      const nf = M.knapObjective(this.problem, neighbor);
      const delta = nf - this.currentFitness;
      this.attempts++;

      // 背包是最大化：更优必接受；较差解以 exp(delta/T) 概率接受
      if (delta > 0 || Math.random() < Math.exp(delta / Math.max(this.T, 1e-9))) {
        this.current = neighbor;
        this.currentFitness = nf;
        this.accepted++;
        if (nf > this.bestFitness) {
          this.bestFitness = nf;
          this.bestPosition = this.current.slice();
        }
      }
      // 每轮降温并保底不低于 Tmin，保证最终能停止
      this.T = Math.max(Tmin, this.T * cooling);
    }

    getIndividuals() {
      return [{ bits: this.current, fitness: this.currentFitness, type: "current" }];
    }

    getExtra() {
      return {
        temperature: this.T,
        currentFitness: this.currentFitness,
        acceptedRate: this.attempts ? this.accepted / this.attempts : 0
      };
    }
  }


  // ===== 注册与场景默认值 =====
  AlgorithmRegistry.register("sa", {
    name: "模拟退火",
    short: "SA",
    scenarios: ["continuous", "tsp", "knapsack"],
    params: [
      { key: "T0", type: "number", label: "初始温度", value: 200, cold: true },
      { key: "cooling", type: "range", label: "降温系数", min: 0.85, max: 0.999, step: 0.001, value: 0.96 },
      { key: "Tmin", type: "number", label: "终止温度", value: 0.01 },
      { key: "stepSize", type: "range", label: "邻域步长", min: 0.05, max: 0.5, step: 0.01, value: 0.2 }
    ],
    defaults: {

      // 不同场景使用不同初始温度与降温速度，覆盖连续场景的 stepSize 等专属参数
      continuous: { T0: 100, cooling: 0.96, Tmin: 0.01, stepSize: 0.2 },
      tsp: { T0: 2000, cooling: 0.995, Tmin: 0.1 },
      knapsack: { T0: 200, cooling: 0.96, Tmin: 0.01 }
    },
    create(problem, params) {
      if (problem.type === "tsp") return new SATSP(problem, params);
      if (problem.type === "knapsack") return new SAKnapsack(problem, params);
      return new SAContinuous(problem, params);
    }
  });
})();
