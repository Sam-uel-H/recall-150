# Recall

Recall is a local study tracker for the [NeetCode 150](https://neetcode.io/practice/practice/neetcode150). It combines accepted problems from LeetCode and NeetCode, recommends daily practice and schedules reviews based on how much help you needed.

## Move to a Windows laptop

1. On the old laptop, open **Settings → Export JSON**. Keep this file private. It contains your history, notes, skills and preferences. GitHub holds the source code only.
2. Install Node.js 24 for Windows x64 in the default Program Files location. Use Chrome as the default browser for the shortcut, and sign in to both study sites in the same Chrome profile.
3. Extract the complete transfer ZIP into a permanent folder or clone the private repository with `git clone https://github.com/Sam-uel-H/recall-150.git`.
4. Double-click **Setup Recall.cmd** in that folder. It creates the desktop shortcut. A fresh clone also downloads dependencies and builds the app on first setup. The transfer ZIP includes the build.
5. Open `chrome://extensions`, turn on **Developer mode**, select **Load unpacked** and choose the **extension** folder next to the setup file. Leave that folder in place.
6. Open **Recall** from the desktop. Choose **Settings → Import JSON** and confirm the replacement on the new laptop. Reload to sync again. Check the sync button for results from both sites.

The launcher starts a local server at [127.0.0.1 on port 5187](http://127.0.0.1:5187/) and opens the default browser. If it opens another profile or browser, use that link in the Chrome profile with Recall Sync installed. Each browser profile and address has separate local storage. Export again before clearing site data or switching devices. Import replaces the current data after validation.

## Automatic sync

On each page load, Recall Sync opens two temporary background tabs. It reads progress using your existing signed-in sessions and returns the results to local Recall. It does not collect credentials, cookies or solution code. The extension never submits answers or changes your checklist. Use the sync button to pause or retry. If a site fails, check your sign-in and retry. Existing entries remain available offline.

Only problems in the 150 count toward the study plan. A problem solved on both sites counts once. Dated LeetCode submissions are grouped by problem and local day. Recent submissions can supply dates, but the sites may omit older dates or repeat attempts. Undated solves count toward completion and are due for review when first detected. They do not add streak days. LeetCode skill counts describe tags on your profile and can include problems outside the 150.

Imported attempts start unrated. Recall cannot infer hints, confidence or notes from an accepted answer. Add these in **NeetCode 150** when useful. Sync preserves existing ratings and notes. Use the JSON backup to transfer this detail and older history between devices.

## Study

- **Today** suggests new problems and due reviews. Use **Settings** to change daily limits, topic, difficulty and goal.
- **NeetCode 150** supports search by title or number. Expand a row to view, edit or delete attempts. To log a result, fill in any optional fields before choosing the outcome.
- **Progress** tracks completion, independent solves, review performance, streaks and skills. Unrated imports stay out of performance rates.

Review intervals start at one day after seeing a solution or leaving a problem unfinished, two days after hints and four days after a difficult independent solve. Comfortable solves on distinct days advance through 7, 14, 30 and 60 days.

## Development

Use Node.js 24 and npm in the project folder.

```sh
npm ci
npm test
npm run build
npm run dev -- --port 5190
```

Port 5190 keeps development data separate. Automatic sync runs only at `http://127.0.0.1:5187`. Run `npm run build` after source updates to refresh the desktop build. Reload the extension in Chrome after changing its files. The Windows setup script compiles the launcher from `desktop/Launcher.cs` using the .NET Framework compiler.
