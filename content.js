// Runs in MAIN world
const originalFetch = window.fetch;
let lastSubmittedCode = null;
let lastSubmittedLang = null;
let lastSubmissionId = null;
let lastSlug = null;

window.fetch = async function (...args) {
  const url = typeof args[0] === "string" ? args[0] : (args[0]?.url || "");

  // 1. Intercept Compile Request safely (NON-DESTRUCTIVE & POLYFILL-SAFE)
  if (url.includes("/submit/compile/")) {
    try {
      // Grab slug
      const match = url.match(/\/problems\/([^\/]+)\/submit\/compile/);
      if (match) lastSlug = match[1];

      let bodyStr = null;

      if (args[0] instanceof Request) {
        // If it's a full Request object, safely clone and read text
        bodyStr = await args[0].clone().text();
      } else if (args[1] && args[1].body) {
        const body = args[1].body;
        
        // "Duck Typing": If it has a .get() method, it's FormData or URLSearchParams.
        // We can safely read it without locking the stream!
        if (typeof body.get === "function") {
          lastSubmittedCode = body.get("userCode");
          lastSubmittedLang = body.get("language");
        } else if (typeof body === "string") {
          bodyStr = body;
          
          // JSON check just in case they A/B test APIs
          if (bodyStr.trim().startsWith("{")) {
             try {
                 const json = JSON.parse(bodyStr);
                 lastSubmittedCode = json.userCode || lastSubmittedCode;
                 lastSubmittedLang = json.language || lastSubmittedLang;
             } catch(e) {}
          }
        }
      }

      // Regex fallback if it's a raw multipart/form-data string payload
      if (!lastSubmittedCode && bodyStr) {
        const extract = (field) => {
          // Look for name="field", skip to double newline, grab everything until --
          const regex = new RegExp(`name="${field}"[\\s\\S]*?(?:\\r?\\n){2}([\\s\\S]*?)(?:\\r?\\n--|$)`, "i");
          const m = bodyStr.match(regex);
          return m ? m[1].trim() : null;
        };
        lastSubmittedCode = extract("userCode");
        lastSubmittedLang = extract("language");
      }

      console.log(`[GFG Sync] 💾 Captured Lang: ${lastSubmittedLang} | Code length: ${lastSubmittedCode?.length || 0}`);
    } catch (e) {
      console.error("[GFG Sync] ❌ Error extracting data safely:", e);
    }
  }

  // Execute the actual network request entirely untouched
  const response = await originalFetch.apply(this, args);

  // 2. Intercept Compile Response to grab the new submission ID
  if (url.includes("/submit/compile/")) {
    try {
      const clone = response.clone();
      const data = await clone.json();
      if (data?.results?.submission_id) {
        lastSubmissionId = data.results.submission_id;
        console.log("[GFG Sync] 📨 New Submission ID:", lastSubmissionId);
      }
    } catch (e) {}
  }

  // 3. Intercept Result Response to check if the submission passed
  if (url.includes("/submission/submit/result/")) {
    try {
      const clone = response.clone();
      const data = await clone.json();

      if (data.status === "SUCCESS") {
        console.log("[GFG Sync] 🏁 Result checked. Sub_status:", data.sub_status);
        
        // sub_status 1 or view_mode "correct" means fully correct
        if (data.sub_status === 1 || data.view_mode === "correct") {
          if (lastSubmissionId) {
            handleAccepted();
            lastSubmissionId = null; // Clear so we don't double-fire
          }
        } else {
          console.log("[GFG Sync] 🚫 Not accepted, skipping.");
          lastSubmissionId = null;
        }
      }
    } catch (e) {}
  }

  return response;
};

function handleAccepted() {
  const code = lastSubmittedCode;
  const lang = lastSubmittedLang ? lastSubmittedLang.toLowerCase() : "";

  console.log("[GFG Sync] ✅ Accepted! Lang:", lang);

  if (lang !== "java") {
    console.warn("[GFG Sync] ⚠️ Not java, skipping.");
    return;
  }

  if (!code) {
    console.error("[GFG Sync] ❌ No code captured.");
    showToast("❌ Could not extract code", "error");
    return;
  }

  showToast("⏳ Pushing to GitHub...", "pending");

  window.dispatchEvent(new CustomEvent("gfg-push-github", {
    detail: { slug: lastSlug || "UnknownProblem", code, lang }
  }));
}

// Listen for push result from relay.js
window.addEventListener("gfg-push-result", (e) => {
  if (e.detail?.success) {
    showToast(`✅ Saved to GitHub!\n📁 ${e.detail.filePath}`, "success");
  } else {
    showToast(`❌ GitHub push failed\n${e.detail?.error || "Unknown error"}`, "error");
  }
});

// ── Toast ─────────────────────────────────────────────────────────────────────
function showToast(message, type) {
  const existing = document.getElementById("gfg-gh-toast");
  if (existing) existing.remove();

  const colors = { pending: "#f59e0b", success: "#22c55e", error: "#ef4444" };
  const toast = document.createElement("div");
  toast.id = "gfg-gh-toast";
  toast.innerText = message;
  Object.assign(toast.style, {
    position: "fixed", bottom: "24px", left: "24px",
    background: colors[type], color: "#fff",
    padding: "12px 18px", borderRadius: "10px",
    fontSize: "14px", fontFamily: "monospace",
    whiteSpace: "pre-line", boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
    zIndex: "99999", transition: "opacity 0.5s ease", opacity: "1",
  });
  document.body.appendChild(toast);

  if (type !== "pending") {
    setTimeout(() => {
      toast.style.opacity = "0";
      setTimeout(() => toast.remove(), 500);
    }, 5000);
  }
}