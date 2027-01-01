# Recall 150

**[Try the live demo →](https://sam-uel-h.github.io/recall-150/)** · No download or sign-in. Log a review, snooze a problem, or explore Progress. The demo starts with fictional data and resets on refresh.

Recall turns the [NeetCode 150](https://neetcode.io/practice/practice/neetcode150) into a daily practice plan. It tracks which problems you solved independently, how much help you needed on the others, and when to try each one again.

**For your own practice**, [run Recall locally](#quick-start). Your history stays in your browser. An optional Chrome extension can bring in accepted problems from LeetCode and NeetCode.

[Quick start](#quick-start) · [Screenshots](#screenshots) · [Chrome sync](#optional-chrome-sync) · [Backups](#back-up-or-move-your-history) · [Development](#development)

![A review of Daily Temperatures, from a hint-assisted attempt to an independent solve and a new review date](docs/images/walkthrough.gif)

## Quick start

Install [Node.js 24](https://nodejs.org/) with npm. Clone the repository or download and extract the ZIP from GitHub.

```sh
git clone https://github.com/Sam-uel-H/recall-150.git
cd recall-150
npm ci
npm start
```

If you downloaded the ZIP, open a terminal in the extracted folder and run just the last two commands. Wait for the local URLs to appear.

- **[Try the local demo](http://127.0.0.1:5187/?demo)** with 24 fictional solves. Log a review, snooze another, then open Progress. Demo changes stay in memory and reset on refresh. Sync and backup controls are off.
- **[Start your own tracker](http://127.0.0.1:5187/)** in a regular browser window. Keep the terminal open while you practice. Press Ctrl+C to stop the server.

Both links run on your computer. On later visits you can start the existing build with `node desktop/serve.mjs`. Run `npm start` after changing source files to rebuild.

### Windows shortcut

With Node.js installed in the default Program Files folder, double-click **Setup Recall.cmd** in the project folder. If the built app is missing, the script installs dependencies and builds it. It then compiles a small launcher using the .NET Framework compiler. Open **Recall** from the desktop. Keep the project folder in place.

## Your first practice session

1. **Today** starts with two new problems and up to three reviews. Open the problem title for LeetCode or use the NeetCode button. Adjust your topic, daily targets, difficulty and goal in **Settings**.
2. Choose **Log attempt**. Enter optional minutes or notes first. Choosing an outcome saves immediately and schedules the next review.
3. Open **NeetCode 150** to search by title or number. Expand a row to edit an attempt or compare it with earlier ones. **Needs practice** finds problems where the last attempt was assisted or unfinished.
4. Check **Progress** to compare completion with independent solves. Solving the same problem again can improve your review performance without inflating the completion count.

### How reviews work

| Latest outcome | Next review |
| --- | --- |
| Unfinished or needed the solution | Tomorrow |
| Solved with hints | In 2 days |
| Independent with difficulty | In 4 days |
| Independent and comfortable | In 7 days, then 14, 30 and 60 on consecutive comfortable attempts on distinct dates |

A same-day repeat cannot advance the comfortable streak. A problem reaches mastery after at least three comfortable practice dates in a row, with at least one gap of 14 days or more. Mastered problems still return for maintenance.

**Too many overdue reviews?** Choose **Later** to snooze for 1, 7 or 30 days or pause indefinitely. **Manage older reviews** groups items overdue by at least 30 days for selection. Use **Undo** or **Today → Set aside → Resume** to bring them back. A new manual attempt also resumes scheduling. Pausing never earns practice credit or erases history.

## Screenshots

All images use the built-in sample history. [View the mobile layout](docs/images/mobile.png).

![Today with three reviews, two new tree problems and a six-day practice streak](docs/images/today.png)

<details>
<summary>Compare two attempts on the same problem</summary>

![Daily Temperatures history with ratings, dates, minutes and notes](docs/images/history.png)

</details>

<details>
<summary>See progress by difficulty and week</summary>

![Progress with completion by difficulty, review success and an eight-week chart](docs/images/progress.png)

</details>

## Optional Chrome sync

Manual tracking works without signing in. To import existing solves, use the same Chrome profile for Recall and both study sites.

1. Sign in to [LeetCode](https://leetcode.com/progress/) and [NeetCode](https://neetcode.io/practice/practice/neetcode150).
2. Open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked** and select the [extension](extension/) folder. Keep that folder in place.
3. Open or reload [Recall](http://127.0.0.1:5187/). Select the sync status in the header to see matches from each site, retry or turn off automatic sync.

The extension opens temporary tabs to read progress using your signed-in sessions. It sends results to the local tracker. It does not submit solutions or change your checklists. The bridge only runs at the root page on `http://127.0.0.1:5187/` outside demo mode.

- Matches from both sites count once toward completion. Dated submissions are grouped by problem and local day.
- Imported solves start **unrated** and stay out of performance rates until rated. An undated solve counts toward completion and is due when detected, without adding a streak day.
- The sites may omit older attempts or dates. Sync cannot reconstruct your personal notes, hints or confidence. LeetCode skill totals can include problems outside the 150.

## Back up or move your history

Recall saves attempts, notes, settings, review holds and optional sync data in browser `localStorage` under `recall.nc150.v1`. There is no Recall cloud account or server database. A different browser profile, hostname or port has separate storage.

1. In the original browser, choose **Settings → Export JSON**. Keep a private copy outside the project before clearing site data or moving devices.
2. On the destination, open the same local URL. If the browser already has progress, export it separately first.
3. Choose **Settings → Import JSON** and check the attempt count. **Replace and import** overwrites the entire local history and settings. To compare two histories, use a separate browser profile.
4. Reload and check a familiar problem's dates and notes before reconnecting sync.

Never post a real backup in an issue or commit it to the repository. It can contain study notes, dates, preferences and profile statistics.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| The local link will not open | Start the server, wait for the build to finish, then open the printed URL. Use `127.0.0.1` exactly. |
| Port 5187 is busy | Check whether Recall is already running before starting a second copy. |
| My history looks empty | Check the original browser profile and port. Exit demo mode. Preserve any existing data before importing. |
| Sync is partial or unavailable | Check each site's sign-in and progress page in the same profile. Reload the extension after updating its files. The sites can change their layouts. |
| Windows setup fails | Use the terminal quick start, which does not require the Windows launcher. In PowerShell you can use `npm.cmd` in place of `npm`. |

## Development

The [public demo](https://sam-uel-h.github.io/recall-150/) uses a dedicated Pages build. It keeps edits in memory, omits storage and sync controls, and blocks outgoing data connections. Your local tracker and its JSON exports are separate. The demo uses the same scheduler as the local app.

After both CI jobs pass on `main`, GitHub Actions deploys only the checked `dist-pages/` artifact. For local verification, run `npm run build:pages` and `npm run preview -- --mode pages`, then open the printed URL under `/recall-150/`.

Run `npm ci` first. Use `npm run dev -- --port 5190` for an isolated development origin without automatic sync. Open [the development demo](http://127.0.0.1:5190/?demo) to reproduce the sample data.

| Command | Purpose |
| --- | --- |
| `npm test` | Exercise the catalog, calendar math, scheduling, backups, demo and sync behavior |
| `npm run build` | Type-check with TypeScript and build the React app with Vite |
| `npm run build:pages` | Build and check the demo-only Pages artifact |
| `npm run check:scripts` | Check syntax in the extension and desktop server |
| `npm run check:privacy` | In a Git checkout, inspect indexed and nonignored working files for common private files and text patterns |

The [CI workflow](.github/workflows/ci.yml) runs checks on Linux and Windows with Node 24 and compiles the Windows launcher. Run the privacy check **before pushing** and review your diff, history and media manually. Pattern checks cannot identify every secret or personal detail.

| Code | Responsibility |
| --- | --- |
| [model.ts](src/model.ts) | Derive schedules, mastery and performance from attempts and review holds. Validate backups. |
| [sync.ts](src/sync.ts) and [extension/](extension/) | Match site results to the catalog and preserve manual ratings during repeat imports. |
| [main.tsx](src/main.tsx), [pages.tsx](src/pages.tsx) and [components.tsx](src/components.tsx) | Render the tracker, handle local persistence and keep [demo data](src/demo.ts) in memory. |
| [desktop/](desktop/) | Serve built files on loopback and optionally launch the app on Windows. |

Recall is an independent study tool. It links to the original problems on LeetCode and NeetCode and is not affiliated with either platform.

## License

[MIT](LICENSE) © 2026 Sam-uel-H
