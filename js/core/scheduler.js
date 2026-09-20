/*
 * 核心职责：用 requestAnimationFrame 驱动算法迭代的动画调度器。
 * 对外接口：start/pause/toggle/stepOnce；倍速 >=1 时每帧执行多步，
 * 倍速 <1 时按帧数分频执行，降低迭代频率。
 */
(function () {
  "use strict";

  class Scheduler {
    constructor({ step, render, onStatusChange }) {
      // step：推进一次算法；render：在 step 之后读取最新状态并重绘
      this.step = step;
      this.render = render;
      this.onStatusChange = onStatusChange || function () {};
      this.running = false;
      this.rafId = null;
      this.frame = 0;
      this.speed = 3;
      this.tick = this.tick.bind(this);
    }


    // ===== 播放控制 =====
    start() {
      if (this.running) return; // 防重入：已运行时直接返回，避免多个 rAF 循环叠加
      this.running = true;
      this.frame = 0;
      this.onStatusChange(true);
      this.tick();
    }

    pause() {
      this.running = false;
      // 必须取消 rAF，否则回调链会继续执行
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.rafId = null;
      this.onStatusChange(false);
    }

    toggle() {
      if (this.running) this.pause();
      else this.start();
    }


    // 单步：先暂停，保证“只执行一步”后动画不会继续
    stepOnce() {
      this.pause();
      this.step();
      this.render();
    }


    // ===== 帧循环与倍速换算 =====
    tick() {
      if (!this.running) return;
      // 倍速 >=1：一帧内执行 round(speed) 步；<1：按帧计数分频
      const speed = this.speed;
      let steps;
      if (speed >= 1) {
        steps = Math.round(speed);
      } else {
        this.frame++;
        steps = this.frame % Math.ceil(1 / speed) === 0 ? 1 : 0;
      }
      for (let i = 0; i < steps; i++) this.step();
      // 只有真正执行过 step 才渲染，避免空帧白白重绘
      if (steps > 0) this.render();
      this.rafId = requestAnimationFrame(this.tick);
    }
  }

  window.Scheduler = Scheduler;
})();
