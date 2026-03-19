const DEFAULT_KEEP_LAST = 10;
const DEFAULT_ENABLED = true;
const DEFAULT_DELETE_MODE = true;

function normalizeKeepLast(value) {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed) || parsed < 1) {
    return DEFAULT_KEEP_LAST;
  }
  return parsed;
}

function setStatus(message, isError = false) {
  const status = document.getElementById("status");
  status.textContent = message;
  status.classList.remove("success", "error");
  status.classList.add(isError ? "error" : "success");
}

function loadCurrentValue() {
  chrome.storage.sync.get({
    keepLast: DEFAULT_KEEP_LAST,
    enabled: DEFAULT_ENABLED,
    deleteMode: DEFAULT_DELETE_MODE
  }, (result) => {
    if (chrome.runtime.lastError) {
      setStatus("Failed to load setting.", true);
      return;
    }

    const enabledInput = document.getElementById("enabled");
    const deleteModeInput = document.getElementById("deleteMode");
    const input = document.getElementById("keepLast");
    enabledInput.checked = typeof result.enabled === "boolean" ? result.enabled : DEFAULT_ENABLED;
    deleteModeInput.checked = typeof result.deleteMode === "boolean"
      ? result.deleteMode
      : DEFAULT_DELETE_MODE;
    input.value = String(normalizeKeepLast(result.keepLast));
  });
}

function saveValue(event) {
  event.preventDefault();

  const enabledInput = document.getElementById("enabled");
  const deleteModeInput = document.getElementById("deleteMode");
  const input = document.getElementById("keepLast");
  const enabled = Boolean(enabledInput.checked);
  const deleteMode = Boolean(deleteModeInput.checked);
  const keepLast = normalizeKeepLast(input.value);
  input.value = String(keepLast);

  chrome.storage.sync.set({ keepLast, enabled, deleteMode }, () => {
    if (chrome.runtime.lastError) {
      setStatus("Failed to save setting.", true);
      return;
    }

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const activeTab = tabs && tabs[0];
      if (!activeTab || typeof activeTab.id !== "number") {
        setStatus("Saved.");
        return;
      }

      chrome.tabs.reload(activeTab.id, {}, () => {
        if (chrome.runtime.lastError) {
          setStatus("Saved, but refresh failed.", true);
          return;
        }
        setStatus("Saved and refreshed.");
      });
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  loadCurrentValue();
  document.getElementById("settings-form").addEventListener("submit", saveValue);
});