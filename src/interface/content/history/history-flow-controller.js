(() => {
  "use strict";

  const root = window.WAT || (window.WAT = {});

  function resolveFlow() {
    try {
      if (root.historyFlow) return root.historyFlow;
      if (root.resolve) {
        const flow = root.resolve("HistoryFlow");
        root.historyFlow = flow;
        return flow;
      }
    } catch (err) {
      console.error("[WAT/history-flow-controller] No se pudo resolver HistoryFlow", err);
    }
    return null;
  }

  const flow = resolveFlow();
  if (flow) {
    root.historyFlow = flow;
    window.WATR_HIST = flow;
  }
})();
