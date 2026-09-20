/*
 * 核心职责：禁忌搜索，在邻域中选择“非禁忌的最优候选”，并通过禁忌表防止原地循环。
 * 禁忌键因问题而异：连续=空间距离、TSP=边对、背包=翻转下标；
 * 候选全被禁忌时退回普通最优，历史最优优于禁忌候选时允许破禁。
 */
(function () {
  "use strict";

  const M = MathUtils;


  // ===== 连续场景实现 =====
  class TSContinuous extends BaseAlgorithm {
    initPopulation() {
      const x = M.randRange(this.problem.xRange[0], this.problem.xRange[1]);
      const y = M.randRange(this.problem.yRange[0], this.problem.yRange[1]);
      this.current = { x, y, fitness: this.problem.fn(x, y) };
      this.bestFitness = this.current.fitness;
      this.bestPosition = [x, y];
      this.tabu = [];
      this.candidates = [];
    }

    iterate() {
      const neighborhood = this.params.neighborhood || 12;
      const stepSize = this.params.stepSize || 0.18;
      const tabuLen = this.params.tabuLen || 18;
      const xw = this.problem.xRange[1] - this.problem.xRange[0];
      const yw = this.problem.yRange[1] - this.problem.yRange[0];
      this.candidates = [];
      for (let i = 0; i < neighborhood; i++) {
        const x = M.clamp(this.current.x + M.gauss() * stepSize * xw, this.problem.xRange[0], this.problem.xRange[1]);
        const y = M.clamp(this.current.y + M.gauss() * stepSize * yw, this.problem.yRange[0], this.problem.yRange[1]);
        this.candidates.push({ x, y, fitness: this.problem.fn(x, y) });
      }
      this.tabu.forEach((t) => t.life--);
      this.tabu = this.tabu.filter((t) => t.life > 0);
      const radius = Math.max(xw, yw) * stepSize * 0.7;
      const isTabu = (c) => this.tabu.some((t) => Math.hypot(t.x - c.x, t.y - c.y) < radius);
      let bestCand = this.candidates[0];
      let bestFree = null;
      for (const c of this.candidates) {
        if (M.betterThan(this.problem, c.fitness, bestCand.fitness)) bestCand = c;
        if (!isTabu(c) && (!bestFree || M.betterThan(this.problem, c.fitness, bestFree.fitness))) bestFree = c;
      }

      // 默认选非禁忌最优；若最优候选被禁忌但优于历史最优，则破禁（特赦准则）
      let chosen = bestFree || bestCand;
      if (bestFree && M.betterThan(this.problem, bestCand.fitness, this.bestFitness)) chosen = bestCand;
      this.tabu.push({ x: this.current.x, y: this.current.y, life: tabuLen });
      this.current = chosen;
      if (M.betterThan(this.problem, chosen.fitness, this.bestFitness)) {
        this.bestFitness = chosen.fitness;
        this.bestPosition = [chosen.x, chosen.y];
      }
    }

    getIndividuals() {
      return [
        ...this.candidates.map((c) => ({ x: c.x, y: c.y, fitness: c.fitness, type: "candidate" })),
        { x: this.current.x, y: this.current.y, fitness: this.current.fitness, type: "current" }
      ];
    }

    getExtra() {
      return {
        currentFitness: this.current.fitness,
        tabuCount: this.tabu.length,
        tabuList: this.tabu.map((t) => ({ x: t.x, y: t.y }))
      };
    }
  }


  // ===== TSP 实现 =====
  class TSTSP extends BaseAlgorithm {
    initPopulation() {
      const n = this.problem.cities.length;
      this.current = M.shuffle(Array.from({ length: n }, (_, i) => i));
      this.currentFitness = M.tourDist(this.problem.cities, this.current);
      this.bestFitness = this.currentFitness;
      this.bestPosition = this.current.slice();
      this.tabu = [];
    }

    iterate() {
      const neighborhood = this.params.neighborhood || 14;
      const tabuLen = this.params.tabuLen || 16;
      const n = this.problem.cities.length;
      const maxMoves = (n * (n - 1)) / 2;
      const size = Math.max(1, Math.min(neighborhood, maxMoves));
      // 用去重集合采样 i<j 的反转操作，避免重复候选
      const seen = new Set();
      const moves = [];

      while (moves.length < size && seen.size < maxMoves) {
        let i = M.randInt(0, n - 1);
        let j = M.randInt(0, n - 1);
        if (i === j) j = (j + 1) % n;
        if (i > j) {
          const t = i;
          i = j;
          j = t;
        }
        const key = `${i}-${j}`;
        if (seen.has(key)) continue;
        seen.add(key);
        moves.push([i, j]);
      }

      let best = null;
      let bestFree = null;
      for (const [i, j] of moves) {
        const path = M.reverseSegment(this.current, i, j);
        const fitness = M.tourDist(this.problem.cities, path);
        const key = `${i}-${j}`;
        const tabu = this.tabu.some((t) => t.key === key);
        if (!best || fitness < best.fitness) best = { path, fitness, key };
        if (!tabu && (!bestFree || fitness < bestFree.fitness)) bestFree = { path, fitness, key };
      }
      let chosen = bestFree || best;
      if (bestFree && best && best.fitness < this.bestFitness) chosen = best;

      this.tabu.forEach((t) => t.life--);
      this.tabu = this.tabu.filter((t) => t.life > 0);
      // 禁忌键使用 "i-j" 边对，表示最近刚用过的邻域操作
      this.tabu.push({ key: chosen.key, life: tabuLen });
      this.current = chosen.path;
      this.currentFitness = chosen.fitness;
      if (chosen.fitness < this.bestFitness) {
        this.bestFitness = chosen.fitness;
        this.bestPosition = chosen.path.slice();
      }
    }

    getIndividuals() {
      return [{ path: this.current, fitness: this.currentFitness, type: "current" }];
    }

    getExtra() {
      return { currentFitness: this.currentFitness, tabuCount: this.tabu.length, bestPath: this.bestPosition.slice() };
    }
  }


  // ===== 背包实现 =====
  class TSKnapsack extends BaseAlgorithm {
    initPopulation() {
      const n = this.problem.items.length;
      this.current = Array.from({ length: n }, () => Math.random() < 0.5);
      this.currentFitness = M.knapObjective(this.problem, this.current);
      this.bestFitness = this.currentFitness;
      this.bestPosition = this.current.slice();
      this.tabu = [];
    }

    iterate() {
      const neighborhood = this.params.neighborhood || 14;
      const tabuLen = this.params.tabuLen || 12;
      const n = this.problem.items.length;
      const size = Math.min(neighborhood, n);
      const seen = new Set();
      let best = null;
      let bestFree = null;
      for (let m = 0; m < size; m++) {
        let idx = M.randInt(0, n - 1);
        while (seen.has(idx)) idx = M.randInt(0, n - 1);
        seen.add(idx);

        // 邻域 = 翻转单个物品，禁忌键是物品下标
        const bits = this.current.slice();
        bits[idx] = !bits[idx];
        const fitness = M.knapObjective(this.problem, bits);
        const tabu = this.tabu.some((t) => t.key === idx);
        if (!best || fitness > best.fitness) best = { bits, fitness, key: idx };
        if (!tabu && (!bestFree || fitness > bestFree.fitness)) bestFree = { bits, fitness, key: idx };
      }
      let chosen = bestFree || best;
      if (bestFree && best && best.fitness > this.bestFitness) chosen = best;
      this.tabu.forEach((t) => t.life--);
      this.tabu = this.tabu.filter((t) => t.life > 0);
      this.tabu.push({ key: chosen.key, life: tabuLen });
      this.current = chosen.bits;
      this.currentFitness = chosen.fitness;
      if (chosen.fitness > this.bestFitness) {
        this.bestFitness = chosen.fitness;
        this.bestPosition = chosen.bits.slice();
      }
    }

    getIndividuals() {
      return [{ bits: this.current, fitness: this.currentFitness, type: "current" }];
    }

    getExtra() {
      return { currentFitness: this.currentFitness, tabuCount: this.tabu.length };
    }
  }


  // ===== 注册与场景默认值 =====
  AlgorithmRegistry.register("ts", {
    name: "禁忌搜索",
    short: "TS",
    scenarios: ["continuous", "tsp", "knapsack"],
    params: [
      { key: "neighborhood", type: "range", label: "邻域规模", min: 4, max: 30, step: 1, value: 14 },
      { key: "tabuLen", type: "range", label: "禁忌表长度", min: 4, max: 40, step: 1, value: 16 },
      { key: "stepSize", type: "range", label: "邻域步长", min: 0.05, max: 0.5, step: 0.01, value: 0.18 }
    ],
    defaults: {

      // stepSize 仅连续场景使用；TSP/背包以 neighborhood/tabuLen 为主
      continuous: { neighborhood: 12, tabuLen: 18, stepSize: 0.18 },
      tsp: { neighborhood: 14, tabuLen: 16 },
      knapsack: { neighborhood: 14, tabuLen: 12 }
    },
    create(problem, params) {
      if (problem.type === "tsp") return new TSTSP(problem, params);
      if (problem.type === "knapsack") return new TSKnapsack(problem, params);
      return new TSContinuous(problem, params);
    }
  });
})();
