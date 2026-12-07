# Deployment Guide: Vercel + Google Sheets

This guide deploys the Tech Hub Knowledge Repository as a public website on **Vercel**, with a **Google Sheet** as its shared database.
Plan on about 20 minutes the first time.

| #   | Piece                      | Where it runs          | Purpose                                     |
| --- | -------------------------- | ---------------------- | ------------------------------------------- |
| 1   | Google Sheet + Apps Script | Google (free)          | Database and API                            |
| 2   | React app                  | Your computer (to test) | Check everything works before going live   |
| 3   | React app                  | Vercel (free tier)     | The public website                          |

**How it fits together:** the website calls an Apps Script web app with `fetch`. The script reads and writes three tabs in your Google Sheet. Every visitor sees the same data.

```
Browser (Vercel site)  ──GET / POST──▶  Apps Script web app (/exec)  ──▶  Google Sheet
```

**Before you start, you need:**

- A Google account (it will own the sheet).
- A Vercel account: <https://vercel.com/signup> (signing up with GitHub is easiest).
- [Node.js](https://nodejs.org/) 18 or newer (`node -v` to check).
- For the Git-based deploy: the project in a GitHub, GitLab or Bitbucket repository.

> **Open access by design.** The repository has no login: anyone who can open the website can add, edit and delete resources. The Apps Script URL is also built into the site's JavaScript, so anyone who finds it can call it directly. Only share the site with people you trust to edit it, and use the sheet's version history (see [Backups](#backups)) to undo mistakes.

---

## Step 1: Create the Google Sheet and Apps Script backend

### 1.1 Create the sheet

1. Open <https://sheets.new>, signed in to the account that should own the data.
2. Rename it, for example `Tech Hub Knowledge Repository`.
3. Don't create any tabs. The script creates `Categories`, `Subcategories` and `Resources` itself.

### 1.2 Add the script

1. In the sheet, open **Extensions → Apps Script**.
2. Delete everything in `Code.gs` and paste in the full contents of [apps-script/Code.gs](apps-script/Code.gs).
3. Click **Save** (Ctrl+S). Optionally rename the project, for example `Tech Hub API`.

### 1.3 Run setup and authorize

1. In the toolbar's function dropdown, pick **`setup`**, then click **Run**.
2. **Authorization required** appears. Click **Review permissions** and choose your account.
3. **"Google hasn't verified this app"** is normal for your own scripts. Click **Advanced → Go to Tech Hub API (unsafe)**, then **Allow**. The script only asks to view and manage this spreadsheet.
4. Wait for **Execution completed**. Back in the sheet, the three tabs now exist with header rows.

### 1.4 Deploy as a web app

1. In Apps Script, click **Deploy → New deployment**.
2. Click the gear icon next to *Select type* and choose **Web app**.
3. Fill in:
    - **Description:** `v1`
    - **Execute as:** **Me**. Required: the script edits the sheet as you.
    - **Who has access:** **Anyone**. Required: website visitors call it without signing in to Google.
4. Click **Deploy** and copy the **Web app URL**. It ends in **`/exec`**.

> Use the `/exec` URL. The `/dev` URL from *Test deployments* only works for you while you are signed in.

### 1.5 Check the API

Open the `/exec` URL in a browser. You should see:

```json
{"ok":true,"categories":[],"subcategories":[],"resources":[]}
```

Empty lists are correct: you haven't added anything yet.

---

## Step 2: Run the app locally (recommended)

### 2.1 Configure the environment

From the project folder:

```bash
cp .env.example .env
```

Edit `.env` and paste your URL:

```ini
VITE_SHEETS_API_URL=https://script.google.com/macros/s/AKfy.../exec
```

> This value is **not a secret**: it is built into the public JavaScript. See the open-access note at the top.

### 2.2 Install and start

```bash
npm install
npm run dev
```

Open <http://localhost:5173>. The bar under the header should say **"Shared via Google Sheets: changes are saved for everyone"**.
If it says *"Saved in this browser only"*, the app didn't pick up `VITE_SHEETS_API_URL`. Check `.env`, then stop and restart `npm run dev`.

### 2.3 Add your categories

The sheet starts empty, so the page shows **No categories yet**:

- Click **Add starter categories** to load the suggested set (Frontend, Backend, Full Stack, AI / GenAI, DevOps, System Design, Architecture, Career & Growth, Certifications, each with subcategories), **or**
- Click **Add Category** to build your own.

Then add a resource and confirm a new row appears in the sheet's **Resources** tab.

---

## Step 3: Deploy to Vercel

The app builds to static files in `dist/`. **`VITE_` variables are read at build time**, so set them in Vercel, not only in your local `.env`. Your `.env` file is git-ignored and is never uploaded.

### Option A: Import from Git (redeploys on every push)

1. Push the project to GitHub, GitLab or Bitbucket.
2. In Vercel, click **Add New… → Project** and import the repository.
3. Vercel detects **Vite**. Check the settings:

    | Setting          | Value           |
    | ---------------- | --------------- |
    | Framework Preset | Vite            |
    | Root Directory   | the folder containing `package.json` (`./` if it is the repo root) |
    | Build Command    | `npm run build` |
    | Output Directory | `dist`          |
    | Install Command  | `npm install`   |

4. Open **Environment Variables** and add:

    | Name                  | Value                                              | Environments                       |
    | --------------------- | -------------------------------------------------- | ---------------------------------- |
    | `VITE_SHEETS_API_URL` | `https://script.google.com/macros/s/AKfy.../exec`  | Production, Preview, Development   |
    | `VITE_ROADMAP_URL`    | *(optional)* URL of the career-roadmap site        | Production, Preview                |

5. Click **Deploy**. You get a URL like `https://tech-hub-yourname.vercel.app`.

### Option B: Vercel CLI (no Git)

```bash
npm install -g vercel
vercel login
vercel                      # first run: links the folder to a new Vercel project (accept the detected Vite settings)
vercel env add VITE_SHEETS_API_URL production    # paste the /exec URL when asked
vercel env add VITE_SHEETS_API_URL preview
vercel --prod               # builds on Vercel with the variable and deploys to production
```

### 3.1 Check the live site

1. Open your Vercel URL.
2. The bar under the header says **"Shared via Google Sheets: changes are saved for everyone"**.
3. You see the same categories and resources as in local testing.
4. Open the site in a second browser or device. A change made in one appears in the other within about 30 seconds, or straight away when you switch back to its tab.

### 3.2 Changing an environment variable later

Vercel only applies a changed variable to **new builds**. After editing one under **Project → Settings → Environment Variables**, go to **Deployments**, open the latest deployment's **⋯** menu and choose **Redeploy**.

### 3.3 Custom domain (optional)

In **Project → Settings → Domains**, add your domain and follow the DNS instructions. No change is needed in Apps Script: it accepts requests from any site.

---

## Updating the Apps Script later

If you change `Code.gs`, publish a new version **without changing the URL**:

1. **Deploy → Manage deployments**.
2. Select the active deployment, click the **pencil (Edit)** icon.
3. **Version:** choose **New version**, then **Deploy**.

> **Deploy → New deployment** creates a **different** `/exec` URL. If you do that, update `VITE_SHEETS_API_URL` in Vercel and redeploy.

---

## How the data is stored

| Tab             | Columns                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------ |
| `Categories`    | `id`, `name`, `description`, `order`                                                             |
| `Subcategories` | `id`, `categoryId`, `name`, `order`                                                              |
| `Resources`     | `id`, `categoryId`, `subcategoryId`, `title`, `owner`, `content`, `createdAt`, `updatedAt`, `order` |

- `order` on a resource is its drag-and-drop position within its subcategory. It is empty until someone reorders that subcategory.
- Text is stored as plain text, so content starting with `=`, `+`, `-` or `@` is never treated as a formula.
- You can edit cells directly in the sheet. Keep the header row and the `id` column intact, and never reuse an `id`. Columns are matched by header name, so you can reorder them or add your own columns to the right.
- Deleting a category in the app never silently deletes its resources: the app asks whether to move them or delete them.

### Backups

Google Sheets keeps every change: **File → Version history → See version history** to view or restore an earlier state.
For a snapshot, use **File → Download → Microsoft Excel (.xlsx)** or **File → Make a copy**.

---

## Limits

| Limit                               | Value                          | Notes                                                          |
| ----------------------------------- | ------------------------------ | -------------------------------------------------------------- |
| Content per resource                | 49,000 characters              | A Google Sheets cell holds at most 50,000.                     |
| Title / Owner / Category name       | 200 / 80 / 60 characters       | Checked by the script.                                         |
| Refresh of other people's changes   | about 30 seconds               | Also on returning to the tab.                                  |
| Simultaneous script runs            | about 30 (Google's limit)      | Writes take a short lock, so busy moments may show *"The sheet is busy. Please try again."* |
| Practical size                      | a few thousand resources       | Every page load reads the whole sheet; beyond that, consider a real database. |

---

## Troubleshooting

| Symptom | Cause and fix |
| ------- | ------------- |
| Bar says **"Saved in this browser only"** on Vercel | `VITE_SHEETS_API_URL` was missing at build time. Add it in Vercel (step 3, point 4) and **Redeploy**. |
| **"Google Sheets returned an unexpected response"** | The URL is wrong or not the `/exec` one, or the deployment's access isn't **Anyone**. Open the URL in a private browser window: it must show JSON, not a Google sign-in page. |
| **"Google Sheets request failed (404)"** | The deployment was archived or deleted. Use **Manage deployments** to find the active `/exec` URL. |
| Saving fails with **"Unknown action"** | `Code.gs` in Apps Script is older than the app. Paste the latest file and publish a **New version** (see *Updating the Apps Script later*). |
| Saving fails with a **"…is too long"** message | The text exceeds the limits above. Split very long content into two resources. |
| **"The sheet is busy. Please try again."** | Many people saved at the same moment. Try again; nothing was written. |
| Changes made directly in the sheet don't show | Wait up to 30 seconds or switch tabs and back. Check the row still has its `id`. |
| A browser console **CORS error** on save | Usually a script error, not CORS: Apps Script returns an error page without CORS headers. In Apps Script open **Executions** to see the real error. |

---

## Local-only and claude.ai modes

Without `VITE_SHEETS_API_URL`, the app still runs:

- **Locally or on any host:** data stays in that browser only, and the header says so.
- **Published as a claude.ai artifact:** it uses the artifact's built-in shared database instead of Google Sheets.
