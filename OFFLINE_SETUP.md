# TaskFollowUp — Offline New PC Installation Guide

This guide lists everything required to run **TaskFollowUp** with **Local Project Folders, Assigned Programs, Specified File Tracking, and Offline Git Version Control** on a brand-new Windows PC **with no internet access**.

---

## 1. Required Software (Bring Offline Installers on USB)

Only **3 items** are required on the new PC:

1. **Node.js LTS (v20.x or v22.x — Windows 64-bit `.msi` installer)**
   - Needed to run the built-in local offline server (`server/localBridge.mjs`) that serves the app and executes local Git/folder commands.
   - During setup, keep **"Add to PATH"** checked.
   - Verify in Command Prompt: `node -v`

2. **Git for Windows (64-bit `.exe` installer)**
   - Needed for local `git init`, `git status`, `git add`, `git commit`, `git tag`, `git log`, and file restore — works 100% offline.
   - During setup, keep **"Git from the command line and also from 3rd-party software"** selected so `git` is in PATH.
   - Verify in Command Prompt: `git --version`

3. **Modern Web Browser (Microsoft Edge, Google Chrome, or Firefox)**
   - Windows 10/11 already includes Microsoft Edge, so no extra browser install is required unless you prefer Chrome/Firefox.

> **Optional (First-Time Git Identity — Recommended)**
> Run once in Command Prompt on the new PC so your name appears in version history:
> ```bat
> git config --global user.name "Your Name"
> git config --global user.email "your.name@company.local"
> ```
> *(If skipped, TaskFollowUp automatically sets a local fallback identity per project so commits still succeed.)*

---

## 2. How to Prepare the App Folder on an Online PC (Before Copying to Offline PC)

Because the target PC has **no internet**, build the production bundle once on an internet-connected PC:

```bat
npm install
npm run build
```

Then copy the `TaskFollowUp` folder to your USB drive, making sure these items are included:
- `dist/` *(pre-built frontend — means the offline PC does **NOT** need `npm install` or `node_modules/`!)*
- `server/localBridge.mjs` *(zero-dependency local Git & folder server)*
- `Start-TaskFollowUp.bat` *(double-click launcher)*
- `public/backup.json` *(optional seed data)*

*(Tip: You only need to copy `node_modules/` if you plan to edit and rebuild the React source code on the offline PC.)*

---

## 3. First-Time Launch on the Offline PC

1. Copy the `TaskFollowUp` folder anywhere on the PC (for example, `D:\Tools\TaskFollowUp`).
2. Double-click **`Start-TaskFollowUp.bat`**.
3. The local server starts at `http://127.0.0.1:4173` and opens automatically in your browser.
4. Go to **Settings -> Engineering Programs & Local Executable Paths** (optional) to paste `.exe` paths for your installed tools (ANSYS Maxwell, SolidWorks, MATLAB, AutoCAD, VS Code, etc.).
5. Go to **Projects -> Git & Files** on any project card:
   - Assign the **Local Project Folder** (click **Browse** or paste the path).
   - Assign the **Program**.
   - Click **Scan Files** and check the exact files you want to version.
   - Click **Init Local Git** (first time only), enter version `v1.0` + change note, and click **Commit Specified Files**.
