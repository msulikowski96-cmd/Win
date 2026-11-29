# WebOS 10

A small hobby windowing system in the style of Windows 10. It runs in the browser on both a computer and a phone. Everything is in one file, `index.html`, with no libraries and no build step.

> This is a fan project. It is not affiliated with Microsoft and does not use their logos.

## What's included

- Boot screen, lock screen and sign-in screen
- Desktop with icons, a context menu (right-click or press and hold on a phone) and wallpapers
- Taskbar: Start menu with tiles, search, open-app buttons, clock with calendar, Action Center (full screen, dark mode, brightness, Wi-Fi, etc.)
- Windows: drag, resize, minimize, maximize (double-tap the title bar or drag it to the top edge)
- Apps:
  - **File Explorer** (Ten komputer, Dokumenty, Obrazy, Pobrane, Muzyka)
  - **Notepad** (saves files to Dokumenty)
  - **Calculator**
  - **Paint** (drawing with a finger or mouse, saves to Obrazy)
  - **Photos**
  - **Command Prompt** (`help`, `dir`, `cd`, `type`, `color`, `ping`...)
  - **Tic-tac-toe** (against the computer or two players)
  - **Clock** with a stopwatch
  - **Recycle Bin**
  - **Settings** (wallpaper, accent color, light/dark mode, 24-hour clock, system reset)

Files and settings are saved in the browser's `localStorage`.

## How to run it on a phone

### Option 1: GitHub Pages (recommended)

1. On GitHub, open **Settings → Pages** in this repository.
2. Under *Source*, choose **Deploy from a branch**, then select the branch (e.g. `main`) and the `/ (root)` folder, and click **Save**.
3. After a minute the page will be available at `https://<your-login>.github.io/<repo-name>/`. Open it in the phone's browser.
4. Tip: in Chrome on Android choose **⋮ → Add to Home screen**. On iPhone, in Safari choose **Share → Add to Home Screen**. The system will then launch like an app, without the address bar.

### Option 2: locally

Download `index.html` and open it in any browser. No server is needed.
