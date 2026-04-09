// Runs in ISOLATED world — has access to chrome.runtime
// Bridges between MAIN world (content.js) and background.js

window.addEventListener("gfg-push-github", (e) => {
  console.log("[GFG Relay] 📡 Received push request:", e.detail.slug);

  chrome.runtime.sendMessage(
    { type: "PUSH_TO_GITHUB", payload: e.detail },
    (response) => {
      window.dispatchEvent(new CustomEvent("gfg-push-result", {
        detail: response
      }));
    }
  );
});