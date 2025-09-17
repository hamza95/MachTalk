(() => {
  "use strict";

  const ns = window.WAT_LOGGER || (window.WAT_LOGGER = {});

  function timestamp() {
    try {
      return new Date().toISOString();
    } catch {
      return "";
    }
  }

  function emit(level, tag, args) {
    const line = `[${timestamp()}] ${tag}`;
    const data = Array.isArray(args) ? args : [args];
    switch (level) {
      case "error":
        console.error(line, ...data);
        break;
      case "warn":
        console.warn(line, ...data);
        break;
      case "debug":
        if (ns.enableDebug === false) return;
        console.debug(line, ...data);
        break;
      default:
        console.log(line, ...data);
    }
  }

  function createLogger(tag) {
    const prefix = tag ? String(tag) : "[WAT]";
    return {
      info: (...args) => emit("info", prefix, args),
      warn: (...args) => emit("warn", prefix, args),
      error: (...args) => emit("error", prefix, args),
      debug: (...args) => emit("debug", prefix, args)
    };
  }

  ns.createLogger = ns.createLogger || createLogger;
})();
