/*
 * 核心职责：蚁群算法，仅用于 TSP。
 * 蚂蚁按“信息素^alpha × 启发信息^beta”的轮盘赌构造环游；
 * 每轮先挥发信息素，再按路径长度沉积，并额外加强历史最优路径。
 */
(function () {
  "use strict";

  const M = MathUtils;

  class ACOTSP extends BaseAlgorithm {

    // ===== 信息素与启发信息初始化 =====
    initPopulation() {
      const n = this.problem.cities.length;
      this.dist = [];
      this.eta = [];
      let totalDist = 0;
      for (let i = 0; i < n; i++) {
        this.dist.push([]);
        this.eta.push([]);
        for (let j = 0; j < n; j++) {
          const d = Math.max(1e-9, Math.hypot(
            this.problem.cities[i].x - this.problem.cities[j].x,
            this.problem.cities[i].y - this.problem.cities[j].y
          ));
          this.dist[i].push(d);
          this.eta[i].push(1 / d);
          totalDist += d;
        }
      }

      // 初始信息素取平均边距离的倒数量级，避免开局过早收敛
      const tau0 = n > 0 ? 1 / Math.max(1, totalDist / (n * n)) : 0.1;
      this.tau = Array.from({ length: n }, () => Array(n).fill(tau0));
      this.bestTour = M.shuffle(Array.from({ length: n }, (_, i) => i));
      this.bestFitness = M.tourDist(this.problem.cities, this.bestTour);
      this.bestPosition = this.bestTour.slice();
      this.antTours = [];
    }


    // ===== 蚂蚁构造环游 =====
    iterate() {
      const ants = this.params.ants || 25;
      const alpha = this.params.alpha || 1.2;
      const beta = this.params.beta || 2.2;
      const rho = this.params.rho || 0.12;
      const Q = this.params.Q || 100;
      const n = this.problem.cities.length;
      const tours = [];
      let sumLen = 0;

      for (let k = 0; k < ants; k++) {
        const visited = new Array(n).fill(false);
        let cur = M.randInt(0, n - 1);
        visited[cur] = true;
        const tour = [cur];
        while (tour.length < n) {

          // 每个未访问城市按权重进入轮盘赌；权重 = 信息素^alpha × 启发信息^beta
          const candidates = [];
          let total = 0;
          for (let j = 0; j < n; j++) {
            if (!visited[j]) {
              const weight = Math.pow(this.tau[cur][j], alpha) * Math.pow(this.eta[cur][j], beta);
              candidates.push({ j, weight });
              total += weight;
            }
          }
          let pick = null;
          if (!candidates.length) break;

          // 浮点误差导致总权重过小时退化为随机选择
          if (total <= 1e-12) {
            pick = candidates[M.randInt(0, candidates.length - 1)].j;
          } else {
            let r = Math.random() * total;
            for (const c of candidates) {
              r -= c.weight;
              if (r <= 0) {
                pick = c.j;
                break;
              }
            }
            if (pick === null) pick = candidates[candidates.length - 1].j;
          }
          tour.push(pick);
          visited[pick] = true;
          cur = pick;
        }
        const len = M.tourDist(this.problem.cities, tour);
        sumLen += len;
        tours.push({ tour, len });

        // 本轮蚂蚁中更优的路径直接更新全局最优
        if (len < this.bestFitness) {
          this.bestFitness = len;
          this.bestPosition = tour.slice();
          this.bestTour = tour.slice();
        }
      }


      // ===== 信息素挥发与沉积 =====
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          this.tau[i][j] *= 1 - rho;
        }
      }
      // 越短的路径沉积越多；矩阵对称更新 tau[a][b] 与 tau[b][a]
      for (const t of tours) {

        const deposit = Q / t.len;
        for (let e = 0; e < t.tour.length; e++) {
          const a = t.tour[e];
          const b = t.tour[(e + 1) % n];
          this.tau[a][b] += deposit;
          this.tau[b][a] += deposit;
        }
      }
      // 精英策略：对历史最优路径额外沉积，引导后续蚂蚁围绕最优区域搜索
      if (this.bestTour) {

        const bestDeposit = Q / this.bestFitness;
        for (let e = 0; e < this.bestTour.length; e++) {
          const a = this.bestTour[e];
          const b = this.bestTour[(e + 1) % n];
          this.tau[a][b] += bestDeposit;
          this.tau[b][a] += bestDeposit;
        }
      }
      this.antTours = tours.slice(0, 3).map((t) => t.tour);
    }


    // ===== 状态输出与注册 =====
    getIndividuals() {
      return this.antTours.map((path, i) => ({
        path,
        fitness: M.tourDist(this.problem.cities, path),
        type: i === 0 ? "current" : "normal"
      }));
    }

    getExtra() {
      let maxTau = 0;
      for (const row of this.tau) {
        for (const v of row) maxTau = Math.max(maxTau, v);
      }
      return {
        pheromone: this.tau,
        pheromoneMax: maxTau,
        bestPath: this.bestTour ? this.bestTour.slice() : null,
        currentFitness: this.bestFitness
      };
    }
  }

  AlgorithmRegistry.register("aco", {
    name: "蚁群算法",
    short: "ACO",
    scenarios: ["tsp"],
    params: [
      { key: "ants", type: "range", label: "蚂蚁数量", min: 5, max: 60, step: 1, value: 25, cold: true },
      { key: "alpha", type: "range", label: "信息素权重 α", min: 0.2, max: 4, step: 0.1, value: 1.2 },
      { key: "beta", type: "range", label: "启发因子 β", min: 0.5, max: 6, step: 0.1, value: 2.2 },
      { key: "rho", type: "range", label: "挥发系数 ρ", min: 0.02, max: 0.5, step: 0.01, value: 0.12 }
    ],
    defaults: { tsp: { ants: 25, alpha: 1.2, beta: 2.2, rho: 0.12 } },
    create(problem, params) {
      return new ACOTSP(problem, params);
    }
  });
})();
