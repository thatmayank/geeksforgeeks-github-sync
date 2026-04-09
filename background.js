// ─── CONFIG — fill these in ───────────────────────────────────────────────────
const GITHUB_TOKEN = "";
const GITHUB_USERNAME = "";
const REPO_NAME = "";
const BRANCH = "";
// ──────────────────────────────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "PUSH_TO_GITHUB") {
    pushToGitHub(message.payload).then(sendResponse).catch((err) => {
      sendResponse({ success: false, error: err.message });
    });
    return true; 
  }
  return true;
});

async function pushToGitHub({ slug, code, lang }) {
  const ext = { java: "java", python3: "py", python: "py", cpp: "cpp", javascript: "js" }[lang] || lang;
  const className = slugToClassName(slug);
  const timestamp = getTimestamp();
  const fileName = `${className}_${timestamp}.${ext}`;
  const filePath = `solutions/${className}/${fileName}`;
  const fileContent = btoa(unescape(encodeURIComponent(code)));

  const apiUrl = `https://api.github.com/repos/${GITHUB_USERNAME}/${REPO_NAME}/contents/${filePath}`;
  const headers = {
    Authorization: `token ${GITHUB_TOKEN}`,
    "Content-Type": "application/json",
  };

  const body = {
    message: `add: ${fileName}`,
    content: fileContent,
    branch: BRANCH,
  };

  const res = await fetch(apiUrl, {
    method: "PUT",
    headers,
    body: JSON.stringify(body),
  });

  if (res.ok) {
    console.log(`[GFG Sync] ✅ Pushed ${filePath} to GitHub`);
    return { success: true, filePath };
  } else {
    const err = await res.json();
    console.error("[GFG Sync] ❌ GitHub push failed:", err);
    return { success: false, error: err.message };
  }
}

// Convert "matrix-chain-multiplication" → "MatrixChainMultiplication"
function slugToClassName(slug) {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("");
}

// Returns "2026-03-24_14-30-55" in local time
function getTimestamp() {
  const now = new Date();
  const date = now.toLocaleDateString("en-CA"); // YYYY-MM-DD
  const time = now.toTimeString().slice(0, 8).replace(/:/g, "-"); // HH-MM-SS
  return `${date}_${time}`;
}