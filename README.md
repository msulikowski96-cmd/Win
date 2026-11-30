# WebOS 10

A small hobby windowing system in the style of Windows 10. It runs in the browser on both a computer and a phone. Everything is in one file, `index.html`, with no libraries and no build step.

> This is a fan project. It is not affiliated with Microsoft and does not use their logos.

## What's included

- Boot screen, lock screen and sign-in screen
- Desktop with icons, a context menu (right-click or press and hold on a phone) and wallpapers
- Taskbar: Start menu with tiles, search, open-app buttons, clock with calendar, Action Center (full screen, dark mode, brightness, Wi-Fi, etc.)
- Windows: drag, resize, minimize, maximize (double-tap the title bar or drag it to the top edge)
- **Terminal Linux – a real Linux system** (Linux 4.15 kernel, Ubuntu 18.04 packages) running in the [v86](https://github.com/copy/v86) x86 emulator right in the browser:
  - a real shell (`ls`, `cd`, `cat`, `vi`, `nano`, `grep`, `awk`... from busybox),
  - installing programs with `apt install`, e.g. `python3`, `tcc` (C compiler), `lua5.3`, `sqlite3`, `htop`, `vim`, `nethack`, `figlet` (`apt list` shows everything),
  - **Upload file** button: a file from your phone appears in Linux in `/mnt/pliki` (e.g. a script or a program for Linux i386),
  - **Files from Linux** button: download a file saved in `/mnt/pliki` or copy it to WebOS Documents,
  - special keys bar for the phone (Esc, Tab, Ctrl, arrows).
- **Ubuntu (chmura)** – a full Ubuntu 24.04 desktop (64-bit) in a [GitHub Codespace](https://github.com/features/codespaces), shown in the phone browser through noVNC. It has internet, Firefox, `apt install` for anything, and **Wine** for running many Windows `.exe` programs. The configuration is in `.devcontainer/`; the app in WebOS opens it with one button. See `OTWORZ-UBUNTU.md` for the steps.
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

Files and settings are saved in the browser's `localStorage`. Linux runs in memory: after a restart it starts clean (only `/mnt/pliki` persists for the session).

### What does not work and why

- **Windows programs (.exe)** do not run in the in-browser Terminal Linux or anywhere on the phone itself. Use **Ubuntu (chmura)** with Wine instead: many programs work, but not all (check https://appdb.winehq.org). Real Windows 10 cannot be emulated in a browser and its image is licensed.
- **No internet inside Linux.** Programs are installed from the repository built into WebOS (the `linux/fs` folder), not from the internet.
- First launch downloads about 13 MB (emulator, kernel, base system). Programs are downloaded only on `apt install` (Python about 8.5 MB).
- Linux needs a web server. It works on GitHub Pages or after running `python3 -m http.server`, not when `index.html` is opened straight from a file.

## How to run it on a phone

### Option 1: GitHub Pages (recommended)

1. On GitHub, open **Settings → Pages** in this repository.
2. Under *Source*, choose **Deploy from a branch**, then select the branch (e.g. `main`) and the `/ (root)` folder, and click **Save**.
3. After a minute the page will be available at `https://<your-login>.github.io/<repo-name>/`. Open it in the phone's browser.
4. Tip: in Chrome on Android choose **⋮ → Add to Home screen**. On iPhone, in Safari choose **Share → Add to Home Screen**. The system will then launch like an app, without the address bar.

### Option 2: locally

Download the repository, run `python3 -m http.server 8000` in its folder and open `http://localhost:8000`. The rest of WebOS also works when `index.html` is opened directly, but Linux does not.

## Project structure

- `index.html` – the whole WebOS (HTML, CSS, JavaScript)
- `v86/` – x86 emulator (BSD-2-Clause license)
- `vendor/xterm/` – terminal (MIT license)
- `linux/` – Linux kernel, base system and program repository (sources: `linux/ZRODLA.md`)
- `tools/linux-build/` – scripts that build the Linux image
- `.devcontainer/` – Codespace with an Ubuntu desktop, Firefox and Wine (not tested end to end, see below)
- `OTWORZ-UBUNTU.md` – instructions shown when the Codespace opens

## Notes on the Ubuntu Codespace

The `.devcontainer/` setup was validated statically (valid JSON, shell syntax, the Wine and tool packages resolve on Ubuntu 24.04), but it has **not been run in a real Codespace** from the environment it was written in. The first start may need small fixes. If something fails, open the Codespace terminal and read the log (`Cmd/Ctrl+Shift+P`, then *View Creation Log*).
