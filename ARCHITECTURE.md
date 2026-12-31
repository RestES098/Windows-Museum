# Windows OS Evolution Simulator — Architecture (1985–Present)

## 1. Tech Stack
- **Build & Runtime:** Vite 6 + React 18 + TypeScript 5.6 (strict mode)
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite` + live CSS custom properties per era & sub-theme)
- **State & Persistence:** Zustand v5 (`persist` middleware backed by `localStorage`)
- **Audio & Graphics:** 100% procedural Web Audio API synthesizer (`AnalyserNode`), bespoke inline SVGs, CSS filters/3D transforms, and 60fps HTML5 Canvas visualizers/screensavers (zero external image or audio URLs)
- **Testing:** Vitest 2.1 (pure kernel logic unit tests under Node environment)

## 2. Local Development Commands
Requires Node.js v20+ (v22 LTS recommended) and npm:
```bash
npm install
npm run typecheck
npm test
npm run build
npm run dev
```

## 3. Modular Folder Map (`src/`)
- `src/kernel/` — Unified cross-era OS kernel:
  - `types.ts`: Core types (`EraId`, `VFSNode`, `WindowState`, `Rect`, `SnapZone`, `AppId`).
  - `eraConfig.ts`: Era metadata, taskbar/titlebar geometry, folder aliases, Design DNA X-Ray specs.
  - `vfs.ts` & `vfs.test.ts`: Persistent Virtual File System (`C:\`) + dynamic virtual optical drive (`D:\` mounting the next era's setup `.exe`) + DOS `8.3` short-name formatter (`toDos83`) + Recycle Bin & HDD seek SFX hooks.
  - `registry.ts` & `registry.test.ts`: Hierarchical 5-hive Windows Registry (`HKCR`, `HKCU`, `HKLM`, `HKU`, `HKCC`), `RunMRU`, live `WindowsSim` keys (`EnableAeroGlass`, `ShowClockSeconds`, `CRTBezel`, `CRTCurvature`, `CRTScanlines`, `DarkMode`, `UACPrompt`, `SoundVolume`, `Muted`, `EnableClippy`, `FreezeTrailMode`, `HDDSeekSounds`, `NightLight`, `ScreenBrightness`), and React hooks (`useSimSetting`, `useEraSetting`).
  - `system.ts`: Active era, Authentic Boot toggle, Design X-Ray toggle, Dock auto-hide, Aero Peek wireframe target, BSOD / Boot Menu / Safe Mode state machine, Screensaver runner, Vista UAC request queue, 56k Dial-Up modal state, and CRT degauss pulse state.
  - `geometry.ts` & `geometry.test.ts`: Pure math for `workArea`, `clampWindow`, `snapZoneAt`, `snapBounds`, Win 11 `layoutSlots`, and Windows 1.0 `computeTiling`.
  - `windowManager.ts`: Runtime window stack, 8-way bounds, responsive `reclampAll()`, Vista UAC launch gate (`regedit`, `taskmgr`), window swoosh SFX, close guards, Promise-based `MessageBox` & `FileDialog`, and tiling divider ratio/order.
  - `desktopStore.ts`: Desktop grid positions, rubber-band marquee selection, sorting, inline `F2` rename state.
  - `appMeta.ts`, `appRegistry.tsx`, `commands.ts`, `hotkeys.ts`, `zLayers.ts`, `uid.ts`.
- `src/audio/` — Procedural Web Audio Engine:
  - `soundEngine.ts`: 9 polyphonic era startup motifs (`1.0`..`11`), error chord, ding, UAC chime, window swooshes, Recycle Bin paper-crumple noise bursts, electromagnetic CRT Degauss thump-ring, 56k V.90 modem DTMF + carrier screech handshake, retro HDD seek ticks, and 3 multi-voice synth tracks routed through a real-time `AnalyserNode`.
- `src/eras/` — Isolated design systems for all 9 Windows eras:
  - `win1/`, `win31/`, `win95/`, `winxp/`, `vista/`, `win7/` (with `Gadgets.tsx`), `win8/`, `win10/`, `win11/` — each with dedicated `tokens.ts`, bespoke inline SVG `icons.tsx`, and pixel-accurate `Shell.tsx`.
  - `index.ts`, `EraShell.tsx`, `shellActions.tsx`, `icons.tsx`, `appIcons.tsx`, `iconTypes.ts`, `baseline/icons.tsx`, and `wallpapers.tsx` (27 procedural SVG wallpapers across all 9 eras + live VFS Paint custom wallpaper persistence).
- `src/apps/` — Complete 12-application cross-era suite:
  - `explorer/Explorer.tsx`, `notepad/Notepad.tsx`, `paint/Paint.tsx`, `calculator/Calculator.tsx`, `terminal/Terminal.tsx`, `browser/Browser.tsx`, `minesweeper/Minesweeper.tsx`, `mediaplayer/MediaPlayer.tsx`, `regedit/RegEdit.tsx`, `taskmgr/TaskManager.tsx`, `settings/Settings.tsx` (+ `system/Winver.tsx`, `system/Properties.tsx`), and `upgrade/UpgradeWizard.tsx`.
- `src/hardware/` — Hardware Emulation & Nostalgia Layer:
  - `CRTOverlay.tsx` (retro phosphor scanlines, tube curvature, non-occluding rim, and `DEGAUSS` coil button)
  - `BSOD.tsx` (95 `#0000AA` fatal exception `0E`, XP/Vista/7 `IRQL_NOT_LESS_OR_EQUAL` hex dump, 8/10/11 cerulean `:(` + inline SVG QR code)
  - `BootMenu.tsx` (BIOS/NTLDR Windows Advanced Boot Options menu with keyboard & mouse navigation + countdown)
  - `SafeMode.tsx` (VGA black desktop override + `"Safe Mode"` pinned in all 4 corners + bottom diagnostic reboot strip)
  - `Screensavers.tsx` (60fps HTML5 Canvas `3D Starfield`, `Mystify Polygons`, `Bouncing Windows Logo`)
  - `Clippy.tsx` (blinking animated inline SVG paperclip + context-aware app/era tips)
  - `UACModal.tsx` (Vista secure-desktop dim overlay + 4-quadrant security shield)
  - `DialUpModal.tsx` (USRobotics 56K V.90 Faxmodem LED strip & DTMF/carrier handshake)
  - `FreezeTrailCanvas.tsx` (1998 `"Not Responding"` cascading window drag trails)
- `src/components/` — Shared windowing & hypervisor chrome:
  - `WindowFrame.tsx`, `WindowLayer.tsx`, `DesktopCanvas.tsx`, `DesktopIcon.tsx`, `ContextMenu.tsx`, `AltTabSwitcher.tsx`, `Flip3DOverlay.tsx`, `SnapLayoutsPopup.tsx`, `SnapPreview.tsx`, `ShutDownModal.tsx`, `BootTransition.tsx`, `ChronoDock.tsx`, `DesignXRayOverlay.tsx`, `MessageBox.tsx`, `FileDialog.tsx`, `RunDialog.tsx`.

## 4. Zustand Stores & Persistence
1. **`useVFS`** (`winsim-vfs`): Persists `C:\` VFS nodes; synthesizes dynamic `D:\` upgrade media per era.
2. **`useRegistry`** (`winsim-registry`): Persists all 5 Registry hives, `WindowsSim` live OS keys, per-era theme/wallpaper keys, and `RunMRU`.
3. **`useSystem`** (`winsim-system`): Persists `era`, `authenticBoot`, `xray`, `dockAutoHide`; manages transient boot, Safe Mode, BSOD, screensaver, UAC, Dial-Up, Aero Peek, and CRT degauss states.
4. **`useDesktopStore`** (`winsim-desktop`): Persists desktop icon grid coordinates and sort mode.
5. **`useWindowManager`** (runtime): 60fps DOM-transform drag/resize window stack, responsive viewport clamping (`reclampAll`), Win 1.0 tiling layout, Aero Snap / Win 11 Snap Layouts, and modal dialog promises.

## 5. Global Hotkeys
- `Alt + Tab` (browser-safe fallback **`Alt + \``**): Era-styled `AltTabSwitcher`.
- `Ctrl + Shift + Tab` (browser-safe fallback **`Ctrl + Alt + F`**): Windows Vista 3D perspective `Flip3DOverlay`.
- `Ctrl + R` (fallback `Ctrl + Alt + R`): `Run` dialog (`notepad`, `calc`, `mspaint`, `cmd`, `regedit`, `taskmgr`, `explorer`, `wmp`, `iexplore`/`msedge`, `winmine`, `control`, `winver`, `d:\..._setup.exe`, `bsod`).
- `Ctrl + Shift + T` (browser-safe fallback **`Ctrl + Alt + H`**): Toggle `ChronoDock`.
