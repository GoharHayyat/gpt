(() => {
  const DEFAULT_KEEP_LAST = 10;
  const DEFAULT_ENABLED = true;
  const DEFAULT_DELETE_MODE = true;
  const HIDDEN_ATTR = "data-section-hider-hidden";
  const TOAST_ID = "long-chat-optimizer-toast";
  let keepLast = DEFAULT_KEEP_LAST;
  let enabled = DEFAULT_ENABLED;
  let deleteMode = DEFAULT_DELETE_MODE;
  let toastTimer = null;
  let deferredToastTimer = null;
  let lastToastMessage = "";

  function normalizeKeepLast(value) {
    const parsed = Number.parseInt(value, 10);
    if (Number.isNaN(parsed) || parsed < 1) {
      return DEFAULT_KEEP_LAST;
    }
    return parsed;
  }

  function readSettingsFromStorage(callback) {
    chrome.storage.sync.get({
      keepLast: DEFAULT_KEEP_LAST,
      enabled: DEFAULT_ENABLED,
      deleteMode: DEFAULT_DELETE_MODE
    }, (result) => {
      if (chrome.runtime.lastError) {
        keepLast = DEFAULT_KEEP_LAST;
        enabled = DEFAULT_ENABLED;
        deleteMode = DEFAULT_DELETE_MODE;
      } else {
        keepLast = normalizeKeepLast(result.keepLast);
        enabled = typeof result.enabled === "boolean" ? result.enabled : DEFAULT_ENABLED;
        deleteMode = typeof result.deleteMode === "boolean"
          ? result.deleteMode
          : DEFAULT_DELETE_MODE;
      }
      callback();
    });
  }

  function getConversationSections() {
    return Array.from(document.querySelectorAll("section[data-testid^='conversation-turn-']"));
  }

  function getOrCreateToast() {
    let toast = document.getElementById(TOAST_ID);
    if (toast) {
      return toast;
    }

    toast = document.createElement("div");
    toast.id = TOAST_ID;
    toast.style.position = "fixed";
    toast.style.right = "16px";
    toast.style.bottom = "16px";
    toast.style.zIndex = "2147483647";
    toast.style.maxWidth = "92vw";
    toast.style.padding = "10px 12px";
    toast.style.borderRadius = "10px";
    toast.style.background = "#047857";
    toast.style.color = "#ecfdf5";
    toast.style.fontSize = "13px";
    toast.style.fontWeight = "600";
    toast.style.boxShadow = "0 8px 24px rgba(0, 0, 0, 0.25)";
    toast.style.opacity = "0";
    toast.style.transition = "opacity 160ms ease";
    toast.style.pointerEvents = "none";

    document.body.appendChild(toast);
    return toast;
  }

  function hideToast() {
    const toast = document.getElementById(TOAST_ID);
    if (!toast) {
      return;
    }
    toast.style.opacity = "0";
  }

  function showToast(message) {
    const toast = getOrCreateToast();
    if (message !== lastToastMessage) {
      toast.textContent = message;
      lastToastMessage = message;
    }

    toast.style.opacity = "1";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      hideToast();
    }, 2200);
  }

  function showToastAfterProcessing(message) {
    clearTimeout(deferredToastTimer);
    deferredToastTimer = setTimeout(() => {
      showToast(message);
    }, 120);
  }

  function updateSections() {
    const sections = getConversationSections();
    const totalBefore = sections.length;

    if (!enabled) {
      let restoredCount = 0;
      sections.forEach(section => {
        const wasHidden = section.style.display === "none" || section.hasAttribute(HIDDEN_ATTR);
        section.style.display = "";
        section.removeAttribute(HIDDEN_ATTR);
        if (wasHidden) {
          restoredCount += 1;
        }
      });
      if (restoredCount > 0) {
        showToastAfterProcessing(`Optimizer disabled: restored ${restoredCount} node(s)`);
        return;
      }
      hideToast();
      return;
    }

    if (sections.length <= keepLast) {
      let restoredCount = 0;
      sections.forEach(section => {
        const wasHidden = section.style.display === "none" || section.hasAttribute(HIDDEN_ATTR);
        section.style.display = "";
        section.removeAttribute(HIDDEN_ATTR);
        if (wasHidden) {
          restoredCount += 1;
        }
      });
      if (restoredCount > 0) {
        showToastAfterProcessing(
          `Optimizer: kept ${sections.length}/${sections.length} node(s) (limit ${keepLast}) — restored ${restoredCount}`
        );
      }
      return;
    }

    const visibleStart = sections.length - keepLast;
    const keptCount = totalBefore - visibleStart;

    if (deleteMode) {
      let removedNow = 0;
      sections.forEach((section, index) => {
        if (index < visibleStart) {
          section.remove();
          removedNow += 1;
        } else {
          section.style.display = "";
          section.removeAttribute(HIDDEN_ATTR);
        }
      });
      if (removedNow > 0) {
        const removedPercent = Math.round((removedNow / totalBefore) * 100);
        showToastAfterProcessing(
          `Optimizer: kept ${keptCount}/${totalBefore} node(s) (limit ${keepLast}) — removed ${removedNow} (~${removedPercent}%)`
        );
      }
      return;
    }

    let changedCount = 0;
    sections.forEach((section, index) => {
      if (index < visibleStart) {
        const isAlreadyHidden = section.style.display === "none" && section.getAttribute(HIDDEN_ATTR) === "true";
        section.style.display = "none";
        section.setAttribute(HIDDEN_ATTR, "true");
        if (!isAlreadyHidden) {
          changedCount += 1;
        }
      } else {
        const wasHidden = section.style.display === "none" || section.hasAttribute(HIDDEN_ATTR);
        section.style.display = "";
        section.removeAttribute(HIDDEN_ATTR);
        if (wasHidden) {
          changedCount += 1;
        }
      }
    });

    if (changedCount > 0) {
      const hiddenCount = visibleStart;
      const hiddenPercent = Math.round((hiddenCount / totalBefore) * 100);
      showToastAfterProcessing(
        `Optimizer: kept ${keptCount}/${totalBefore} node(s) (limit ${keepLast}) — hidden ${hiddenCount} (~${hiddenPercent}%)`
      );
    }
  }

  function debounce(fn, delay = 150) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  }

  const safeUpdate = debounce(updateSections, 120);

  function init() {
    readSettingsFromStorage(() => {
      safeUpdate();
    });

    const observer = new MutationObserver(() => {
      safeUpdate();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    window.addEventListener("load", safeUpdate);
    window.addEventListener("focus", safeUpdate);

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "sync" || (!changes.keepLast && !changes.enabled && !changes.deleteMode)) {
        return;
      }

      if (changes.keepLast) {
        keepLast = normalizeKeepLast(changes.keepLast.newValue);
      }

      if (changes.enabled) {
        enabled = typeof changes.enabled.newValue === "boolean"
          ? changes.enabled.newValue
          : DEFAULT_ENABLED;
      }

      if (changes.deleteMode) {
        deleteMode = typeof changes.deleteMode.newValue === "boolean"
          ? changes.deleteMode.newValue
          : DEFAULT_DELETE_MODE;
      }

      safeUpdate();
    });
  }

  init();
})();