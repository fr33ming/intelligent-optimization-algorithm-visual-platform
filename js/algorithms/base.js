/*
 * 核心职责：算法统一生命周期与状态协议的基类（模板方法模式）。
 * 子类只需实现 initPopulation()/iterate() 以及可选的状态输出方法；
 * 调度器只调 step()，渲染层只读 getState() 返回的统一快照。
 */
(function () {
  "use strict";

  class BaseAlgorithm {
    constructor(problem, params) {
      this.kind = this.constructor.name;
      this.problem = problem;
      this.params = params || {};
      this.iteration = 0;

      // 优化方向由 problem.maximize 决定：最大化从 -Infinity 出发，最小化从 +Infinity 出发
      this.bestFitness = problem.maximize ? -Infinity : Infinity;
      this.bestPosition = null;
      this.fitnessHistory = [];
      this.reset();
    }


    // ===== 生命周期 =====
    reset() {

      // 冷参数变化时调用：清空历史并重建种群，使算法回到初始状态
      this.iteration = 0;
      this.bestFitness = this.problem.maximize ? -Infinity : Infinity;
      this.bestPosition = null;
      this.fitnessHistory = [];
      this.initPopulation();

      // 把初始最优写入历史，保证收敛曲线从第 0 代开始就有数据
      this.fitnessHistory.push(this.bestFitness);
    }

    // 调度器唯一入口：执行一代迭代，并把最新最优值追加进历史
    step() {
      this.iterate();
      this.iteration++;
      this.fitnessHistory.push(this.bestFitness);
    }


    // ===== 统一状态协议 =====
    getState() {

      // 数组必须复制后再返回，防止渲染层误改算法内部状态
      return {
        iteration: this.iteration,
        bestFitness: this.bestFitness,
        bestPosition: this.bestPosition ? this.bestPosition.slice() : null,
        fitnessHistory: this.fitnessHistory.slice(),
        individuals: this.getIndividuals(),
        extra: this.getExtra()
      };
    }


    // ===== 子类扩展点 =====
    // 以下方法未实现时抛错，便于开发期发现遗漏
    initPopulation() {
      throw new Error("initPopulation not implemented");
    }

    iterate() {
      throw new Error("iterate not implemented");
    }

    getIndividuals() {
      return [];
    }

    getExtra() {
      return {};
    }
  }

  window.BaseAlgorithm = BaseAlgorithm;
})();
