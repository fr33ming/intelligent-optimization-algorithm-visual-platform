/*
 * 核心职责：页面入口与总控制器。
 * 根据注册表渲染场景/算法按钮，绑定播放、参数、画布交互，并驱动调度器；
 * 所有脚本必须按 index.html 顺序加载，本文件最后执行。
 */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const DEFAULT_VIEW = { rotX: 0.35, rotY: -0.55, zoom: 1 };

  // ===== 参数读取 =====
  // 场景参数统一从这里读取，返回数字/字符串混合对象
  function readScenarioFields() {

    return DomUtils.readFields($("scenarioParams"));
  }

  // 算法参数统一从这里读取，冷参数变化时需要重建算法实例
  function readAlgoParams() {

    return DomUtils.readFields($("algoParams"));
  }

  function setStatus(mode, text) {
    const pill = $("statusPill");
    pill.className = "status-pill" + (mode ? ` ${mode}` : "");
    pill.textContent = text;
  }

  // 根据调度器与迭代状态刷新顶部状态胶囊
  function updateStatus() {
    if (AppState.scheduler && AppState.scheduler.running) setStatus("running", "运行中");
    else if (AppState.state && AppState.state.iteration > 0) setStatus("paused", "已暂停");
    else setStatus("", "已就绪");
  }

  // 合并算法注册参数与场景默认值，生成当前场景参数表
  function defaultAlgoParams(kind) {
    const def = AlgorithmRegistry.get(kind);
    const overrides = (def.defaults || {})[AppState.scenario] || {};
    return def.params.map((p) => ({
      ...p,
      value: overrides[p.key] !== undefined ? overrides[p.key] : p.value
    }));
  }

  // ===== 场景渲染与切换 =====
  // 场景按钮由注册表自动生成，新增场景无需改 HTML
  function renderScenarioTabs() {

    const tabs = $("scenarioTabs");
    tabs.innerHTML = ScenarioRegistry.all()
      .map(
        (s, i) =>
          `<button class="tab-btn${s.id === AppState.scenario ? " active" : ""}" data-scenario="${s.id}">` +
          `<span class="tab-num">${String(i + 1).padStart(2, "0")}</span><span>${s.name}</span></button>`
      )
      .join("");
    tabs.querySelectorAll("[data-scenario]").forEach((btn) => {
      btn.addEventListener("click", () => switchScenario(btn.dataset.scenario));
    });
  }

  // 渲染当前场景的表单，并挂载自定义表格/公式预览等扩展区域
  function renderScenarioParams() {

    const scenario = ScenarioRegistry.get(AppState.scenario);
    const el = $("scenarioParams");
    el.innerHTML = scenario.params.map(DomUtils.fieldHtml).join("");
    if (scenario.renderExtra) {
      const holder = document.createElement("div");
      holder.id = "scenarioExtra";
      holder.className = "scenario-extra";
      el.appendChild(holder);
      scenario.renderExtra(holder, readScenarioFields(), AppState.data[AppState.scenario], () => resetApp());
    }
    if (scenario.onRender) {
      scenario.onRender(el, readScenarioFields(), AppState.data[AppState.scenario]);
    }
    el.querySelectorAll("input[data-field], select[data-field]").forEach((input) => {
      const handler = () => onScenarioFieldChange(input);
      if (input.type === "range" || input.type === "text") input.addEventListener("input", handler);
      else input.addEventListener("change", handler);
    });
    el.querySelectorAll('[data-action="regenerate"]').forEach((btn) => {
      btn.addEventListener("click", onRegenerate);
    });
  }

  // 参数变化处理：先允许场景做联动（如自动切自定义函数），再校验并重置
  function onScenarioFieldChange(input) {

    const scenario = ScenarioRegistry.get(AppState.scenario);
    const data = AppState.data[AppState.scenario];
    if (input.type === "range") DomUtils.updateOutput(input);
    const before = readScenarioFields();
    if (scenario.onFieldChange) {
      scenario.onFieldChange(input.dataset.field, before, data, $("scenarioParams"));
    }
    const fields = readScenarioFields();
    if (input.dataset.field === "customExpr") {
      try {
        compileMathExpr(fields.customExpr);
        input.classList.remove("invalid");
      } catch (err) {
        input.classList.add("invalid");
        setStatus("error", "表达式错误");
        return;
      }
    }
    if (scenario.validate && !scenario.validate(fields)) {
      input.classList.add("invalid");
      setStatus("error", "参数不合法");
      return;
    }
    input.classList.remove("invalid");
    resetApp();
    if (scenario.renderExtra) {
      scenario.renderExtra($("scenarioExtra"), readScenarioFields(), data, () => resetApp());
    }
  }

  // 重新生成按钮：通知场景重建数据并整体重置
  function onRegenerate() {
    const scenario = ScenarioRegistry.get(AppState.scenario);
    const data = AppState.data[AppState.scenario];
    if (scenario.onRegenerate) scenario.onRegenerate(readScenarioFields(), data);
    resetApp();
    if (scenario.renderExtra) {
      scenario.renderExtra($("scenarioExtra"), readScenarioFields(), data, () => resetApp());
    }
  }

  // ===== 算法渲染与切换 =====
  // 算法按钮横向排列，并按 short 字母排序
  function renderAlgoTabs() {

    const scenario = ScenarioRegistry.get(AppState.scenario);
    $("algoTabs").innerHTML = sortedAlgos(scenario)
      .map((kind) => {
        const def = AlgorithmRegistry.get(kind);
        return (
          `<button class="algo-tab${kind === AppState.algo ? " active" : ""}" data-algo="${kind}">` +
          `<span>${def.name}</span><span class="algo-short">${def.short}</span></button>`
        );
      })
      .join("");
    $("algoTabs").querySelectorAll("[data-algo]").forEach((btn) => {
      btn.addEventListener("click", () => switchAlgorithm(btn.dataset.algo));
    });
  }

  // 根据算法注册的 params 与场景默认值生成参数表单
  function renderAlgoParams() {

    $("algoParams").innerHTML = defaultAlgoParams(AppState.algo).map(DomUtils.fieldHtml).join("");
    $("algoParams").querySelectorAll("input[data-field], select[data-field]").forEach((input) => {
      const handler = () => onAlgoParamChange(input);
      if (input.type === "range") input.addEventListener("input", handler);
      else input.addEventListener("change", handler);
    });
  }

  // 排序只影响显示顺序，不改变场景 algos 的原始声明
  function sortedAlgos(scenario) {

    return scenario.algos.slice().sort((a, b) => {
      const da = AlgorithmRegistry.get(a);
      const db = AlgorithmRegistry.get(b);
      return (da ? da.short : a).localeCompare(db ? db.short : b);
    });
  }

  // cold 参数重建实例，热参数直接写入当前算法
  function onAlgoParamChange(input) {

    if (input.type === "range") DomUtils.updateOutput(input);
    const params = readAlgoParams();
    if (input.dataset.cold) {
      AppState.algorithm = AlgorithmRegistry.get(AppState.algo).create(AppState.problem, params);
      AppState.state = AppState.algorithm.getState();
      renderAll();
    } else {
      AppState.algorithm.params[input.dataset.field] = params[input.dataset.field];
    }
  }

  // ===== 状态卡片与画面刷新 =====
  // 运行状态卡片只读 state 快照，不要在这里修改算法内部数据
  function updateStats() {

    const state = AppState.state;
    const fmt = ColorUtils.formatNum;
    const cards = [
      { label: "迭代次数", value: String(state.iteration) },
      { label: "最优值", value: fmt(state.bestFitness), gold: true },
      { label: "当前值", value: fmt(state.extra.currentFitness ?? state.bestFitness) },
      { label: "算法", value: AlgorithmRegistry.get(AppState.algo).short }
    ];
    if (state.extra.temperature !== undefined) {
      cards.push({ label: "温度", value: fmt(state.extra.temperature) });
    }
    if (state.extra.acceptedRate !== undefined) {
      cards.push({ label: "接受率", value: `${(state.extra.acceptedRate * 100).toFixed(1)}%` });
    }
    if (state.extra.tabuCount !== undefined) {
      cards.push({ label: "禁忌项", value: String(state.extra.tabuCount) });
    }
    if (state.extra.avgFitness !== undefined) {
      cards.push({ label: "平均适应度", value: fmt(state.extra.avgFitness) });
    }
    if (state.extra.pheromoneMax !== undefined) {
      cards.push({ label: "信息素峰值", value: fmt(state.extra.pheromoneMax) });
    }
    if (state.extra.feasibleCount !== undefined) {
      cards.push({ label: "可行个体", value: `${state.extra.feasibleCount}` });
    }
    $("statsGrid").innerHTML = cards
      .slice(0, 8)
      .map(
        (c) =>
          `<div class="metric"><div class="metric-label">${c.label}</div>` +
          `<div class="metric-value${c.gold ? " gold" : ""}">${c.value}</div></div>`
      )
      .join("");
    const last = state.fitnessHistory[state.fitnessHistory.length - 1];
    $("runInfo").textContent = `迭代 ${state.iteration} · 最优 ${fmt(state.bestFitness)}`;
    $("chartMeta").textContent = `点数 ${state.fitnessHistory.length} · 最新 ${fmt(last)}`;
    $("scenarioDesc").textContent = ScenarioRegistry.get(AppState.scenario).desc;
  }

  // 同步画布尺寸、调用对应场景渲染器、绘制收敛曲线并刷新状态
  function renderAll() {

    if (!AppState.problem || !AppState.state) return;
    const scenario = ScenarioRegistry.get(AppState.scenario);
    const canvas = $("mainCanvas");
    // 画布交互：连续场景拖拽旋转视角，其他场景走 scenario.handlePointer
    const wrap = $("canvasWrap");
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(240, wrap.clientWidth || 800);
    const h = Math.max(180, wrap.clientHeight || 520);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const renderer = Renderers[scenario.renderer];
    if (renderer) {
      renderer(ctx, w, h, AppState.problem, AppState.state, {
        view: AppState.view,
        kind: AppState.algo
      });
    }
    Renderers.chart($("chartCanvas"), AppState.state.fitnessHistory, {
      color: scenario.chartColor || "#36d6e7"
    });
    $("overlayScenario").textContent = scenario.name;
    $("overlayAlgo").textContent = AlgorithmRegistry.get(AppState.algo).name;
    $("resetViewBtn").style.display = scenario.id === "continuous" ? "" : "none";
    updateStats();
    updateStatus();
  }

  // ===== 重置与切换 =====
  // 重建问题与算法：停止动画 -> 构建问题 -> 创建算法 -> 渲染初始状态
  function resetApp() {

    if (AppState.scheduler) AppState.scheduler.pause();
    $("playBtn").textContent = "▶";
    try {
      const scenario = ScenarioRegistry.get(AppState.scenario);
      AppState.problem = scenario.buildProblem(readScenarioFields(), AppState.data[AppState.scenario]);
      AppState.algorithm = AlgorithmRegistry.get(AppState.algo).create(AppState.problem, readAlgoParams());
      AppState.state = AppState.algorithm.getState();
      AppState.frame = 0;
      renderAll();
    } catch (err) {
      setStatus("error", "参数错误");
      console.error(err);
    }
  }

  // 切换场景后自动选中该场景字母序第一个算法
  function switchScenario(id) {

    if (id === AppState.scenario) return;
    const scenario = ScenarioRegistry.get(id);
    AppState.scenario = id;
    AppState.algo = sortedAlgos(scenario)[0];
    renderScenarioTabs();
    renderScenarioParams();
    renderAlgoTabs();
    renderAlgoParams();
    resetApp();
  }

  // 切换算法并重置当前问题状态
  function switchAlgorithm(kind) {
    if (kind === AppState.algo) return;
    AppState.algo = kind;
    renderAlgoTabs();
    renderAlgoParams();
    resetApp();
  }

  // ===== 全局事件绑定 =====
  // 所有全局事件绑定集中在这里，便于排查重复监听
  function bindEvents() {

    $("playBtn").addEventListener("click", () => AppState.scheduler.toggle());
    $("stepBtn").addEventListener("click", () => AppState.scheduler.stepOnce());
    $("resetBtn").addEventListener("click", resetApp);
    $("resetViewBtn").addEventListener("click", () => {
      AppState.view.rotX = DEFAULT_VIEW.rotX;
      AppState.view.rotY = DEFAULT_VIEW.rotY;
      AppState.view.zoom = DEFAULT_VIEW.zoom;
      renderAll();
    });
    $("exportBtn").addEventListener("click", () => {
      const a = document.createElement("a");
      a.download = `智能优化算法-${AppState.scenario}-${AppState.algo}.png`;
      a.href = $("mainCanvas").toDataURL("image/png");
      a.click();
    });
    // 速度滑块与可编辑速度值
    const speedRange = $("speedRange");
    function bindSpeedValue() {
      const speedVal = $("speedVal");
      speedVal.addEventListener("click", () => {
        const input = document.createElement("input");
        input.type = "number";
        input.min = "0.1";
        input.max = "20";
        input.step = "0.1";
        input.value = AppState.scheduler.speed.toFixed(1);
        input.className = "speed-input";
        speedVal.replaceWith(input);
        input.focus();
        input.select();
        let done = false;
        const finish = (commit) => {
          if (done) return;
          done = true;
          if (commit) {
            let v = parseFloat(input.value);
            if (!Number.isFinite(v)) v = AppState.scheduler.speed;
            v = Math.min(20, Math.max(0.1, v));
            AppState.scheduler.speed = v;
            speedRange.value = String(Math.round(v * 10));
          }
          const span = document.createElement("span");
          span.id = "speedVal";
          span.className = "speed-value";
          span.textContent = AppState.scheduler.speed.toFixed(1) + "×";
          input.replaceWith(span);
          bindSpeedValue();
        };
        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            finish(true);
          } else if (e.key === "Escape") {
            finish(false);
          }
        });
        input.addEventListener("blur", () => finish(true));
      });
    }
    speedRange.addEventListener("input", () => {
      AppState.scheduler.speed = parseFloat(speedRange.value) / 10;
      const val = $("speedVal");
      if (val && val.tagName === "SPAN") val.textContent = AppState.scheduler.speed.toFixed(1) + "×";
    });
    bindSpeedValue();

    const wrap = $("canvasWrap");
    wrap.addEventListener("contextmenu", (e) => e.preventDefault());
    wrap.addEventListener("pointerdown", (e) => {
      const scenario = ScenarioRegistry.get(AppState.scenario);
      if (scenario.id === "continuous") {
        const startX = e.clientX;
        const startY = e.clientY;
        const startRX = AppState.view.rotX;
        const startRY = AppState.view.rotY;
        try {
          wrap.setPointerCapture(e.pointerId);
        } catch (_) {

        }
        const onMove = (ev) => {
          AppState.view.rotY = startRY + (ev.clientX - startX) * 0.01;
          AppState.view.rotX = Math.max(-1.2, Math.min(1.2, startRX + (ev.clientY - startY) * 0.008));
          renderAll();
        };
        const onUp = () => {
          wrap.removeEventListener("pointermove", onMove);
          wrap.removeEventListener("pointerup", onUp);
        };
        wrap.addEventListener("pointermove", onMove);
        wrap.addEventListener("pointerup", onUp);
        return;
      }
      if (
        scenario.handlePointer &&
        scenario.handlePointer(e, AppState.problem, AppState.data[AppState.scenario], $("mainCanvas"))
      ) {
        resetApp();
      }
    });
    // 连续场景滚轮缩放，关闭被动模式以便阻止默认滚动
    wrap.addEventListener(
      "wheel",
      (e) => {
        if (ScenarioRegistry.get(AppState.scenario).id !== "continuous") return;
        e.preventDefault();
        const factor = e.deltaY > 0 ? 0.94 : 1.06;
        AppState.view.zoom = Math.max(0.4, Math.min(2.5, AppState.view.zoom * factor));
        renderAll();
      },
      { passive: false }
    );

    // 侧栏场景区高度拖拽
    const splitter = $("scenarioSplitter");
    const section = $("scenarioSection");
    const sidebar = $("sidebar");
    let dragging = false;
    let startY = 0;
    let startH = 0;
    splitter.addEventListener("pointerdown", (e) => {
      dragging = true;
      startY = e.clientY;
      startH = section.getBoundingClientRect().height;
      splitter.setPointerCapture(e.pointerId);
    });
    splitter.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const maxH = Math.max(150, sidebar.clientHeight - 130);
      const h = Math.min(maxH, Math.max(150, startH + e.clientY - startY));
      section.style.height = `${h}px`;
    });
    splitter.addEventListener("pointerup", () => {
      dragging = false;
    });

    // ResizeObserver 防抖重绘
    let resizeTimer = null;
    const ro = new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (AppState.problem) {
          renderAll();
        }
      }, 120);
    });
    ro.observe(wrap);
    ro.observe($("chartWrap"));
  }

  // ===== 初始化 =====
  // 初始化场景数据、调度器、渲染器和事件
  function init() {
    ScenarioRegistry.all().forEach((s) => {
      AppState.data[s.id] = s.createData();
    });
    AppState.algo = sortedAlgos(ScenarioRegistry.get(AppState.scenario))[0];
    AppState.scheduler = new Scheduler({
      step() {
        if (AppState.algorithm) AppState.algorithm.step();
      },
      render() {
        AppState.state = AppState.algorithm.getState();
        renderAll();
      },
      onStatusChange() {
        $("playBtn").textContent = AppState.scheduler.running ? "❚❚" : "▶";
        updateStatus();
      }
    });
    renderScenarioTabs();
    renderScenarioParams();
    renderAlgoTabs();
    renderAlgoParams();
    bindEvents();
    resetApp();
  }

  init();
})();
