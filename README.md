# Super Mario Bros — Desktop & Mobile App

An offline, full-screen **Super Mario Bros** app built from the HTML5 remake (`html_pages`), featuring smooth 60fps VSync pacing, an accessible bottom controls bar (Options, Controls, Mods, Maps), **Keyboard** + **Controller** support on desktop, and **on-screen Touch Controls** + **Bluetooth/USB Controller** support on Android.

---

## Download Installers

Public installers for **Windows 11**, **macOS**, **Ubuntu**, and **Android (phones & tablets)** are automatically built via GitHub Actions and published on the Releases page (no GitHub sign-in required):

- **[Download Latest Release](https://github.com/jiteshk50/super_mario/releases)**
  - **Windows 11**: `Super Mario Bros Setup 1.0.2.exe`
  - **macOS (Universal)**: `Super Mario Bros-1.0.2-universal.dmg`
  - **Ubuntu**: `supermario-desktop_1.0.2_amd64.deb` or `Super Mario Bros-1.0.2.AppImage`
  - **Android (Phones & Tablets)**: `Super-Mario-Bros-1.0.2.apk`

Once installed, the game runs **100% offline**. When online, the app automatically checks GitHub Releases for newer versions (or you can click **Options → Check for Updates**) and lets you download and install updates right from the app.

---

## Installation Instructions by OS

### Windows 11
1. Download **`Super Mario Bros Setup 1.0.2.exe`** from the [Releases page](https://github.com/jiteshk50/super_mario/releases).
2. Double-click the `.exe` installer.
3. If **Windows Defender SmartScreen** shows *"Windows protected your PC"* (because the app is unsigned):
   - Click **More info** → **Run anyway**.
4. Choose your installation directory (or keep the default) and complete the setup wizard.
5. Launch **Super Mario Bros** from the Start Menu or Desktop shortcut.

---

### macOS (Intel & Apple Silicon)
1. Download **`Super Mario Bros-1.0.2-universal.dmg`** from the [Releases page](https://github.com/jiteshk50/super_mario/releases).
2. Double-click the `.dmg` file to mount it, then drag **Super Mario Bros.app** into your **Applications** folder.
3. Because the app is not notarized with an Apple Developer certificate, macOS Gatekeeper may warn on first launch. To open it:
   - **Method 1 (UI)**: Open **System Settings → Privacy & Security**, scroll down to the *"Super Mario Bros was blocked"* message, and click **Open Anyway**.
   - **Method 2 (Terminal)**:
     ```bash
     xattr -cr "/Applications/Super Mario Bros.app"
     ```
4. Open **Super Mario Bros** from **Applications** or Spotlight.

---

### Ubuntu / Debian Linux

#### Option A: `.deb` Package (Recommended)
1. Download **`supermario-desktop_1.0.2_amd64.deb`** from the [Releases page](https://github.com/jiteshk50/super_mario/releases).
2. Install via terminal (handles dependencies automatically):
   ```bash
   sudo apt update
   sudo apt install ./supermario-desktop_1.0.2_amd64.deb
   ```
3. Launch **Super Mario Bros** from your application launcher (or run `supermario-desktop`).

#### Option B: `.AppImage` (Portable, No Install Required)
1. Download **`Super Mario Bros-1.0.2.AppImage`** from the [Releases page](https://github.com/jiteshk50/super_mario/releases).
2. Make it executable and run it:
   ```bash
   chmod +x "Super Mario Bros-1.0.2.AppImage"
   ./"Super Mario Bros-1.0.2.AppImage"
   ```
   *(On Ubuntu 22.04/24.04+, if AppImage fails to launch due to missing FUSE2, install it with `sudo apt install libfuse2t64` or `sudo apt install libfuse2`.)*

---

### Android (Phones & Tablets)
1. On your Android device, open the [Releases page](https://github.com/jiteshk50/super_mario/releases) and download **`Super-Mario-Bros-1.0.2.apk`**.
2. Tap the downloaded `.apk` file from your browser or **Files** app.
3. If prompted *"For your security, your phone/tablet isn't allowed to install unknown apps from this source"*:
   - Tap **Settings** → enable **Allow from this source**, then go back.
4. Tap **Install** (if Google Play Protect shows a prompt for sideloaded apps, tap **More details → Install anyway**).
5. Open **Super Mario Bros**. It launches in landscape fullscreen with on-screen touch controls enabled automatically (Bluetooth and USB controllers are also supported).

---

## Controls

### Keyboard (Desktop)
| Action | Keys |
| --- | --- |
| Move | `Arrow Keys` or `W` `A` `S` `D` |
| Jump | `W` / `Up Arrow` |
| Sprint / Fireball | `Shift` or `Space` |
| Pause | `P` |
| Toggle Fullscreen | `F11` or `Alt + Enter` |
| Exit Fullscreen | `Esc` |

### Xbox / USB / Bluetooth Controller
| Action | Button |
| --- | --- |
| Move | `D-Pad` / `Left Stick` / `Right Stick` |
| Jump | `A` / `Y` |
| Sprint / Fireball | `B` / `X` / `LT` / `RT` / `View` |
| Pause / Unpause | `Menu (Start)` |

---

## Run from Source

```bash
npm install
npm start
```

### Build Desktop Installer Locally
```bash
npm run dist
```

---

**[Download Installers (Windows 11, macOS, Ubuntu, Android)](https://github.com/jiteshk50/super_mario/releases)**
