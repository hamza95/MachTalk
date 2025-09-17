(() => {
  "use strict";

  const container = window.WAT_RUNTIME?.container;
  if (!container) return;

  const root = window.WAT || (window.WAT = {});
  root.resolve = root.resolve || ((token) => container.resolve(token));
  root.register = root.register || ((token, factory, options) => container.register(token, factory, options));
  root.container = container;
})();
