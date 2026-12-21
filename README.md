# Super Mario Bros — Desktop App

An offline, full-screen **Electron** desktop wrapper for the HTML5 Super Mario Bros remake (`html_pages`), featuring smooth 60fps VSync pacing, an accessible bottom controls bar (Options, Controls, Mods, Maps), and full **Keyboard** + **Xbox Controller** support.

---

## Download Installers

Public installers for **Windows 11**, **macOS**, **Ubuntu**, and **Android (phones & tablets)** are automatically built via GitHub Actions and published on the Releases page (no GitHub sign-in required):

- **[Download Latest Release](https://github.com/jiteshk50/super_mario/releases)**
  - **Windows 11**: `Super Mario Bros Setup 1.0.1.exe`
  - **macOS (Universal)**: `Super Mario Bros-1.0.1-universal.dmg`
  - **Ubuntu**: `supermario-desktop_1.0.1_amd64.deb` or `Super Mario Bros-1.0.1.AppImage`
  - **Android (Phones & Tablets)**: `Super-Mario-Bros-1.0.1.apk` (auto-enables on-screen touch controls & supports Bluetooth/USB controllers)

Once installed, the game runs **100% offline**.

---

## Controls

### Keyboard
| Action | Keys |
| --- | --- |
| Move | `Arrow Keys` or `W` `A` `S` `D` |
| Jump | `W` / `Up Arrow` |
| Sprint / Fireball | `Shift` or `Space` |
| Pause | `P` |
| Toggle Fullscreen | `F11` or `Alt + Enter` |
| Exit Fullscreen | `Esc` |

### Xbox Controller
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

### Build Installer Locally
```bash
npm run dist
```

---

**[Download Installers (Windows 11, macOS, Ubuntu)](https://github.com/jiteshk50/super_mario/releases)**
