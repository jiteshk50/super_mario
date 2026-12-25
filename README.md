# Super Mario Bros — Desktop & Mobile App

An offline, full-screen **Super Mario Bros** app built from the HTML5 remake (`html_pages`), featuring smooth 60fps VSync pacing, an accessible bottom controls bar (Options, Controls, Mods, Maps), **Keyboard** + **Controller** support on desktop, and **on-screen Touch Controls** + **Bluetooth/USB Controller** support on Android.

---

## Download Installers

Public installers for **Windows 11**, **macOS**, **Ubuntu**, and **Android (phones & tablets)** are automatically built via GitHub Actions and published on the Releases page (no GitHub sign-in required):

- **[Download Latest Release](https://github.com/jiteshk50/super_mario/releases)**
  - **Windows 11**: `Super Mario Bros Setup 1.1.2.exe`
  - **macOS (Universal)**: `Super Mario Bros-1.1.2-universal.dmg`
  - **Ubuntu**: `supermario-desktop_1.1.2_amd64.deb` or `Super Mario Bros-1.1.2.AppImage`
  - **Android (Phones & Tablets)**: `Super-Mario-Bros-1.1.2.apk`

Once installed, the game runs **100% offline**. When online, the app automatically checks GitHub Releases for newer versions (or you can click **Options → Check for Updates**) and lets you download and install updates right from the app.

---

## Installation Instructions by OS

### Windows 11
1. Download **`Super Mario Bros Setup 1.1.2.exe`** from the [Releases page](https://github.com/jiteshk50/super_mario/releases).
2. Double-click the `.exe` installer.
3. If **Windows Defender SmartScreen** shows *"Windows protected your PC"* (because the app is unsigned):
   - Click **More info** → **Run anyway**.
4. Choose your installation directory (or keep the default) and complete the setup wizard.
5. Launch **Super Mario Bros** from the Start Menu or Desktop shortcut.

---

### macOS (Intel & Apple Silicon)
1. Download **`Super Mario Bros-1.1.2-universal.dmg`** from the [Releases page](https://github.com/jiteshk50/super_mario/releases).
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
1. Download **`supermario-desktop_1.1.2_amd64.deb`** from the [Releases page](https://github.com/jiteshk50/super_mario/releases).
2. Install via terminal (handles dependencies automatically):
   ```bash
   sudo apt update
   sudo apt install ./supermario-desktop_1.1.2_amd64.deb
   ```
3. Launch **Super Mario Bros** from your application launcher (or run `supermario-desktop`).

#### Option B: `.AppImage` (Portable, No Install Required)
1. Download **`Super Mario Bros-1.1.2.AppImage`** from the [Releases page](https://github.com/jiteshk50/super_mario/releases).
2. Make it executable and run it:
   ```bash
   chmod +x "Super Mario Bros-1.1.2.AppImage"
   ./"Super Mario Bros-1.1.2.AppImage"
   ```
   *(On Ubuntu 22.04/24.04+, if AppImage fails to launch due to missing FUSE2, install it with `sudo apt install libfuse2t64` or `sudo apt install libfuse2`.)*

---

### Android (Phones & Tablets)
1. On your Android device, open the [Releases page](https://github.com/jiteshk50/super_mario/releases) and download **`Super-Mario-Bros-1.1.2.apk`**.
2. Tap the downloaded `.apk` file from your browser or **Files** app.
3. If prompted *"For your security, your phone/tablet isn't allowed to install unknown apps from this source"*:
   - Tap **Settings** → enable **Allow from this source**, then go back.
4. Tap **Install** (if Google Play Protect shows a prompt for sideloaded apps, tap **More details → Install anyway**).
5. Open **Super Mario Bros**. It launches in landscape fullscreen with on-screen touch controls enabled automatically (Bluetooth and USB controllers are also supported).

---

## Super Mario Desktop — Ubuntu Installation & Uninstallation Guide

**Application:** Super Mario Desktop  
**Version:** 1.1.2
**Platform:** Ubuntu Linux (AMD64)  
**Installer:** `supermario-desktop_1.1.2_amd64.deb`

All commands below are reusable and independent of your Ubuntu username. You can copy each code block directly into your terminal.

### Part A: Completely Uninstall Super Mario Desktop

Follow these steps whenever you want to remove an existing version before installing a new version.

#### Step 1: Close the application

Make sure the application is not running.

```bash
pkill -x supermario-desktop
```

#### Step 2: Remove manually registered executables

This is particularly relevant if you previously applied the workaround for version `1.0.5`.

```bash
sudo update-alternatives --remove supermario-desktop \
  /opt/supermario-desktop/supermario-desktop
```

If the alternative does not exist, proceed to the next step.

#### Step 3: Uninstall the DEB package

```bash
sudo apt purge supermario-desktop
```

Press `Y` if prompted.

#### Step 4: Remove leftover installation directories

These commands remove the original installation and the manually created directories from previous troubleshooting.

```bash
sudo rm -rf "/opt/Super Mario Bros"
sudo rm -rf /opt/supermario-desktop
sudo rm -rf /opt/supermario-sandbox
```

#### Step 5: Remove application menu shortcuts

```bash
rm -f ~/.local/share/applications/supermario-desktop.desktop
sudo rm -f /usr/share/applications/supermario-desktop.desktop
```

Refresh the application database:

```bash
update-desktop-database ~/.local/share/applications
sudo update-desktop-database /usr/share/applications
```

#### Step 6: Remove application settings and cache

> **Warning:** This step permanently deletes locally stored game progress, application preferences, and settings.

```bash
rm -rf ~/.config/supermario-desktop
rm -rf ~/.config/"Super Mario Bros"

rm -rf ~/.cache/supermario-desktop
rm -rf ~/.cache/"Super Mario Bros"

rm -rf ~/.local/share/supermario-desktop
rm -rf ~/.local/share/"Super Mario Bros"
```

#### Step 7: Remove old installers (optional)

Remove the old version `1.0.5` installer:

```bash
rm -f ~/Downloads/supermario-desktop_1.0.5_amd64.deb
```

Remove previously downloaded AppImage versions:

```bash
rm -f ~/Downloads/"Super Mario Bros-"*.AppImage ~/Downloads/Super.Mario.Bros-*.AppImage
```

Do not delete the new version `1.1.2` installer if you intend to reinstall it.

#### Step 8: Verify complete removal

```bash
command -v supermario-desktop
```

If nothing is displayed, the executable is no longer registered.

Check whether the package is still installed:

```bash
dpkg -l | grep -i supermario
```

Search for any remaining files:

```bash
find /opt /usr/share/applications \
  ~/.local/share/applications \
  ~/.config ~/.cache ~/.local/share \
  -iname '*mario*' 2>/dev/null
```

Review any remaining files before deleting them.

### Part B: Fresh Installation of Super Mario Desktop

#### Step 1: Navigate to the Downloads folder

```bash
cd ~/Downloads
```

#### Step 2: Verify that the installer exists

```bash
ls -lh supermario-desktop_1.1.2_amd64.deb
```

#### Step 3: Inspect the installation package

Check the package information:

```bash
dpkg-deb -I supermario-desktop_1.1.2_amd64.deb
```

Check the installation directory and sandbox file:

```bash
dpkg-deb -c supermario-desktop_1.1.2_amd64.deb \
  | grep -E 'chrome-sandbox|\.desktop$'
```

Preferably, the installation directory should not contain spaces (in `1.0.7`+, it is `/opt/supermario-desktop`).

#### Step 4: Install the application

```bash
sudo apt install ./supermario-desktop_1.1.2_amd64.deb
```

Enter your Ubuntu password and press `Y` if prompted.

#### Step 5: Verify the installed version

```bash
dpkg -l supermario-desktop
```

The installed version should be `1.1.2`.

#### Step 6: Verify the executable location

```bash
readlink -f "$(command -v supermario-desktop)"
```

#### Step 7: Launch the application

```bash
supermario-desktop
```

If the application launches successfully, close it and test launching it from the Ubuntu application menu.

If both methods work, no further modifications are required.

### Part C: Troubleshooting Common Errors

Only follow the relevant troubleshooting section if you encounter an error.

#### Error 1: Chromium SUID sandbox permission error

The error may look like this:

```text
FATAL:setuid_sandbox_host.cc(163)
The SUID sandbox helper binary was found,
but is not configured correctly.
```

##### Solution

First, identify the actual sandbox location:

```bash
dpkg -L supermario-desktop | grep '/chrome-sandbox$'
```

For a trusted application, automatically locate and correct the sandbox permissions:

```bash
SANDBOX="$(dpkg -L supermario-desktop | grep '/chrome-sandbox$' | head -n 1)"

if [ -n "$SANDBOX" ] && [ -f "$SANDBOX" ]; then
    sudo chown root:root "$SANDBOX"
    sudo chmod 4755 "$SANDBOX"
    ls -l "$SANDBOX"
else
    echo "Sandbox file not found."
fi
```

The permissions should begin with:

```text
-rwsr-xr-x 1 root root
```

Launch the application again:

```bash
supermario-desktop
```

Do not permanently disable the Chromium sandbox using `--no-sandbox`.

#### Error 2: LaunchProcess failed to execvp

The error encountered in version `1.0.5` was:

```text
LaunchProcess: failed to execvp:
/opt/Super

FATAL:zygote_host_impl_linux.cc(211)
Check failed: . : Invalid argument (22)
```

##### Cause

The installation directory contained spaces:

```text
/opt/Super Mario Bros/
```

##### Temporary solution

*(Fixed in `1.0.7`, which installs directly to `/opt/supermario-desktop`.)* If an older or affected build still uses `/opt/Super Mario Bros`, and `/opt/supermario-desktop` does not already exist, create a physical copy in a directory without spaces:

```bash
sudo cp -a "/opt/Super Mario Bros" /opt/supermario-desktop
```

For a trusted build, correct the sandbox permissions:

```bash
sudo chown root:root /opt/supermario-desktop/chrome-sandbox
sudo chmod 4755 /opt/supermario-desktop/chrome-sandbox
```

Test the application:

```bash
/opt/supermario-desktop/supermario-desktop
```

If successful, register the working executable:

```bash
sudo update-alternatives --install \
  /usr/bin/supermario-desktop supermario-desktop \
  /opt/supermario-desktop/supermario-desktop 100
```

Select the working executable:

```bash
sudo update-alternatives --set supermario-desktop \
  /opt/supermario-desktop/supermario-desktop
```

Test again:

```bash
supermario-desktop
```

> **Note:** This workaround creates a duplicate installation that is not automatically updated by APT. The preferred permanent solution is to use `1.0.7` or newer, where the DEB packaging configuration is fixed.

#### Error 3: Application icon does not launch the game

If the terminal command works but clicking the application icon does not, the desktop shortcut may contain an incorrect executable path.

##### Locate the desktop shortcut

```bash
find /usr/share/applications \
  ~/.local/share/applications \
  -iname '*mario*.desktop' 2>/dev/null
```

##### Inspect the shortcut

Assuming the filename is `supermario-desktop.desktop`:

```bash
cat /usr/share/applications/supermario-desktop.desktop
```

##### Create a user-level shortcut

```bash
mkdir -p ~/.local/share/applications

cp /usr/share/applications/supermario-desktop.desktop \
  ~/.local/share/applications/
```

##### Automatically correct the executable path

```bash
APP_PATH="$(readlink -f "$(command -v supermario-desktop)")"

if [ -n "$APP_PATH" ] && [ -x "$APP_PATH" ]; then
    sed -i "s|^Exec=.*|Exec=\"$APP_PATH\" %U|" \
      ~/.local/share/applications/supermario-desktop.desktop
else
    echo "Application executable not found."
fi
```

##### Refresh the application menu

```bash
update-desktop-database ~/.local/share/applications
```

Test the shortcut directly:

```bash
gtk-launch supermario-desktop
```

If necessary, log out of Ubuntu and log back in.

### Part D: Post-Installation Cleanup

Once the application is working properly, you may delete the downloaded installer to recover disk space.

```bash
rm -i ~/Downloads/supermario-desktop_1.1.2_amd64.deb
```

Deleting the installer does not uninstall the application.

Check available disk space:

```bash
df -h /
```

Check the application installation size:

```bash
sudo du -sh /opt/*[Mm]ario* 2>/dev/null
```

Avoid running `sudo apt autoremove` without reviewing the packages marked for removal, especially NVIDIA drivers and Linux kernels.

### Part E: Quick Reference Commands

Install version `1.1.2`:

```bash
cd ~/Downloads && sudo apt install ./supermario-desktop_1.1.2_amd64.deb
```

Launch application:

```bash
supermario-desktop
```

Check installed version:

```bash
dpkg -l supermario-desktop
```

Check executable path:

```bash
readlink -f "$(command -v supermario-desktop)"
```

Uninstall application:

```bash
sudo apt purge supermario-desktop
```

Remove previous manual installations:

```bash
sudo rm -rf "/opt/Super Mario Bros" /opt/supermario-desktop /opt/supermario-sandbox
```

### Part F: Final Installation Checklist

- [ ] Previous version uninstalled
- [ ] Old manual installation directories removed
- [ ] Old application shortcuts removed
- [ ] Version `1.1.2` installed
- [ ] Installed version verified
- [ ] Sandbox permissions verified
- [ ] Application launches from terminal
- [ ] Application launches from Ubuntu menu
- [ ] Game audio working
- [ ] Fullscreen mode working
- [ ] Game performance satisfactory
- [ ] Unnecessary installer files removed

> **Important:** For future releases, simply replace the version number in the installation commands with the new installer filename. The sandbox and installation-path workarounds are only necessary if the corresponding errors occur.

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

## Graphics modes

Run `npm start`. Select **Classic 8-bit** or **Cinematic 2.5D** during the opening splash using a click, touch, left/right arrow or controller D-pad. The game remembers the selection locally. During play, press **F8** to switch immediately or open **Options → Graphics** to change the mode and 3D resolution. Closing the dialog restores the previous pause state.

![Cinematic gameplay](docs/graphics-preview.png)

The 2.5D renderer uses simplified meshes from the supplied LOUI STL archive, with a custom red M cap, procedural movement and power-up colors. The meshes are bundled in `html_pages/graphics/loui-data.js` for offline use. Objects without a 3D model keep their existing sprites. Both modes share the same simulation and saves. If WebGL initialization or rendering fails, the game switches to Classic. Three.js 0.160.1 is bundled in `html_pages/graphics` with its MIT license.

With Electron installed, run `npx electron tests/graphics.cjs` to check switching, preference persistence, pause handling, standard map entrances, two subareas and simulated WebGL failure. Set `PREVIEW=1` to also save a canvas capture in the working directory.
