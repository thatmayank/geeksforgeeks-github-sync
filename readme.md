# GeeksForGeeks GitHub Sync — Browser Extension

Automatically pushes your accepted GeeksForGeeks solutions to GitHub the moment they are accepted. No extra steps required.

---

## How It Works

1. You submit a solution on GeeksForGeeks
2. The extension intercepts the submission and waits for the result
3. If the result is **Accepted**, it captures your code and pushes it to your GitHub repo
4. A toast notification appears in the bottom-right corner confirming success or failure

---

## File Structure

```
gfg-github-sync/
├── manifest.json     # Extension configuration
├── content.js        # Runs in page context, intercepts fetch & captures code
├── relay.js          # Bridges between page context and chrome.runtime
└── background.js     # Handles GitHub API push
```

---

## Setup

### 1. Create a GitHub Repository

Create a new repo (e.g. `geeksforgeeks-solutions`) on GitHub. This is where your solutions will be saved.

### 2. Generate a GitHub Personal Access Token

1. Go to [github.com](https://github.com) → **Settings** → **Developer Settings** → **Personal Access Tokens** → **Tokens (classic)**
2. Click **Generate new token (classic)**
3. Fill in:
   - **Token name**: `geeksforgeeks-sync`
   - **Expiration**: Your choice (no expiration is fine for personal use)
   - **Repository access**: Select only your `geeksforgeeks-solutions` repo
   - **Permissions**: Under **Repository permissions**, set **Contents** to **Read and write**
4. Click **Generate token** and copy it immediately — GitHub only shows it once

### 3. Configure `background.js`

Open `background.js` and fill in your details at the top:

```javascript
const GITHUB_TOKEN = "ghp_your_token_here";
const GITHUB_USERNAME = "your-github-username";
const REPO_NAME = "geeksforgeeks-solutions";
const BRANCH = "main";
```

### 4. Load the Extension in Brave / Chrome

1. Go to `brave://extensions` (or `chrome://extensions`)
2. Enable **Developer Mode** (toggle in top-right)
3. Click **Load unpacked**
4. Select the `geeksforgeeks-github-sync/` folder
5. The extension should appear as **GeeksForGeeks GitHub Sync**

---

## Usage

1. Open a **fresh tab** and navigate to a GeeksForGeeks problem
2. Write your solution and click **Submit**
3. Wait for the result — if **Accepted**, you will see:
   - 🟡 `⏳ Pushing to GitHub...`
   - 🟢 `✅ Saved to GitHub! 📁 solutions/TwoSum/TwoSum_2026-03-24_14-30-55.java`
4. Check your GitHub repo — the file will be under `solutions/ProblemName/`

> ⚠️ Always open a **fresh GeeksForGeeks tab** after loading or refreshing the extension. The fetch intercept only activates on a fresh page load.

---

## File Naming Convention

Solutions are saved as:

```
solutions/{ProblemName}/{ProblemName}_{YYYY-MM-DD}_{HH-MM-SS}.java
```

Example:
```
solutions/TwoSum/TwoSum_2026-03-24_14-30-55.java
solutions/TwoSum/TwoSum_2026-04-01_09-12-33.java   ← revisited later
```

This structure means:
- Problems are grouped in their own folders
- Files inside each folder sort chronologically
- Multiple attempts on the same problem are all preserved — no overwrites

---

## Updating the Extension

Whenever you edit any file:

1. Save the file on your PC
2. Go to `brave://extensions`
3. Click the 🔄 **refresh icon** on the extension
4. **Close and reopen** the GeeksForGeeks tab

You do **not** need to remove and re-add the extension. Brave reads directly from your local folder.

---

## Supported Languages

Currently configured for **Java only**. To add other languages, edit this line in `content.js`:

```javascript
if (lang !== "java") {
```

Change it to allow multiple languages:

```javascript
const supported = ["java", "python3", "cpp", "javascript"];
if (!supported.includes(lang)) {
```

The file extension is automatically determined in `background.js`:
```javascript
const ext = { java: "java", python3: "py", cpp: "cpp", javascript: "js" }[lang] || lang;
```

---

## Security

- Your GitHub token is stored in plain text in `background.js`
- **Never share or publish** `background.js` with your real token
- If uploading this project to GitHub, either:
  - Add `background.js` to `.gitignore`, or
  - Push a version with placeholder values and keep your real token only locally
- Never publish this extension to the Chrome/Brave Web Store

---

## Project built with

- Manifest V3 Chrome Extension API
- GitHub Contents API
- Vanilla JavaScript (no dependencies)
