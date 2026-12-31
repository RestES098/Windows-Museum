# Windows OS Evolution Simulator — Progress Tracker

## Phase 1: Foundation & Kernel
- [x] Local Node.js v22 LTS toolchain setup
- [x] Vite + React + TypeScript + Tailwind CSS v4 + Zustand + Vitest scaffold
- [x] `src/kernel/`: `types.ts`, `uid.ts`, `zLayers.ts`, `eraConfig.ts`, `geometry.ts`, `vfs.ts`, `registry.ts`, `system.ts`, `windowManager.ts`, `desktopStore.ts`, `appMeta.ts`, `appRegistry.tsx`, `commands.ts`, `hotkeys.ts`
- [x] Pure unit tests: `vfs.test.ts`, `registry.test.ts`, `geometry.test.ts`
- [x] `src/eras/`: Baseline tokens for all 9 eras (`win1`..`win11`) + `baseline/icons.tsx`
- [x] `src/components/`: `WindowFrame`, `WindowLayer`, `DesktopCanvas`, `DesktopIcon`, `ContextMenu`, `BaselineTaskbar`, `AltTabSwitcher`, `ChronoDock`, `DesignXRayOverlay`, `BootTransition`, `SnapPreview`, `MessageBox`, `FileDialog`, `RunDialog`
- [x] `src/apps/`: `Explorer`, `Notepad`, `Settings`, `Winver`, `Properties`
- [x] `ARCHITECTURE.md` & `PROGRESS.md`
- [x] Gate 1 Verification (typecheck, vitest, build, live browser walkthrough)

## Phase 2: All 9 Era Shells, Wallpapers & Bespoke SVG Icon Packs
- [x] Isolated design systems & bespoke inline SVG icon packs for `1.0`, `3.1`, `95/98`, `XP`, `Vista`, `7`, `8`, `10`, `11`
- [x] Procedural SVG/Canvas wallpapers (Bliss, Vista Aurora, Win 7, Win 11 Bloom, etc.)
- [x] Start Menus / Program Manager / Metro Start Screen & Charms Bar / Action Center / Quick Settings
- [x] Vista Flip 3D (`Ctrl+Shift+Tab`), Win 7 Aero Peek & Gadgets, Win 11 Snap Layouts
- [x] Gate 2 Verification

## Phase 3: Full 12-App Cross-Era Suite
- [x] `Paint` (HTML5 Canvas + Set as Wallpaper), `Calculator`, `Terminal` (`dir`, `tree`, `matrix`, etc.)
- [x] `Browser` (era-authentic simulated sites), `Minesweeper`, `MediaPlayer`
- [x] `RegEdit` (live registry editor), `TaskManager` (live CPU/RAM + End Task), `UpgradeWizard` (`D:\setup.exe`)
- [x] Gate 3 Verification

## Phase 4: Procedural Audio, Hardware & Nostalgia Layer
- [x] `src/audio/soundEngine.ts` (9 era startup chimes, SFX, 56k modem, CRT degauss, 3 synth tracks + AnalyserNode)
- [x] `src/components/BootTransition.tsx` (era-authentic boot screens: BIOS POST 640K + `WIN.COM`, XP 3 blue capsules, 95/Vista/7 ribbons, 8/10/11 spinning dots)
- [x] `src/hardware/` modules authored: `CRTOverlay.tsx`, `BSOD.tsx`, `BootMenu.tsx`, `SafeMode.tsx`, `Screensavers.tsx`, `Clippy.tsx`, `DialUpModal.tsx`, `UACModal.tsx`, `FreezeTrailCanvas.tsx`
- [x] Phase 4 runtime wiring (`App.tsx`, `index.css`, `windowManager.ts` Vista UAC, `WindowFrame.tsx` 1998 Freeze Trail stamps, `MessageBox`/`vfs` SFX, `Settings.tsx` & `TaskManager.tsx` controls)
- [x] Gate 4 Verification

## Phase 5: Final Polish, 60fps Audit & Zero-Bug QA
- [x] Edge-case, layout clearance, 60fps listener hygiene, zero-stub/zero-external-asset, & responsive clamping audit across all 9 eras and 12 apps
- [x] Gate 5 Final Verification

---

## Verification Log

### Gate 1 — Phase 1 Foundation & Kernel (PASSED)
- **Typecheck (`npm.cmd run typecheck`):** 0 errors (`tsc --noEmit`).
- **Unit Tests (`npm.cmd test`):** 3 test files, 14/14 tests passed (`registry.test.ts`: 2, `geometry.test.ts`: 5, `vfs.test.ts`: 7).
- **Production Build (`npm.cmd run build`):** Built cleanly in 1.49s (`dist/index.html` 0.84 kB, `dist/assets/index-B71z1Z7A.css` 30.82 kB, `dist/assets/index-B31iWKTg.js` 253.91 kB).
- **Live Browser Verification (`http://127.0.0.1:5173/`, checklist a–l + regression):**
  - Initial pass verified (a), (b), (e), (f), (g), (j), (k), (l) and uncovered 4 defects in (c), (d), (h), and an `Alt+Tab` React warning.
  - **Fixes applied & verified:**
    1. `ContextMenu.tsx`: Stopped capture-phase `pointerdown` from unmounting menus before item `click` by ignoring events inside `[data-context-menu="true"]` -> **(c) PASS**.
    2. `WindowFrame.tsx` & `DesktopCanvas.tsx`: Deferred `setPointerCapture` until drag movement exceeds threshold so stationary double-clicks on `.wm-titlebar` trigger maximize/restore -> **(d) PASS**.
    3. `hotkeys.ts`: Moved `useWindowManager.getState().restore(targetId)` outside `setAltTab` state updater using `altTabRef` -> eliminated React `Cannot update a component (WindowLayer) while rendering a different component (App)` warning -> **(i) PASS** with 0 console warnings.
    4. `RunDialog.tsx` & `MessageBox.tsx`: Moved Run `Enter` submission to `onKeyUp` (guarded by `onKeyDown`) and added 60ms focus delay + 120ms `e.detail === 0` / keydown mount guard in `MessageBox` so `Ctrl+R` → `foo` → `Enter` keeps the error MessageBox open -> **(h) PASS**.
  - **Final Regression Pass:** Verified `Ctrl+R` → `notepad` + `Enter`, Notepad unsaved-changes close guard (`Yes`/`No`/`Cancel` + `Save As` persistence), and desktop `New > Folder` inline rename -> all **PASS** with **0 console errors/warnings**.

### Gate 2 — Phase 2 All 9 Era Shells, Wallpapers & Bespoke SVG Icon Packs (PASSED)
- **Typecheck / Tests / Build:** `tsc --noEmit` 0 errors; `vitest run` 14/14 passed; `vite build` 100 modules transformed cleanly in 1.74s.
- **Live Browser Inspection Across All 9 Eras (`http://127.0.0.1:5173/`, 65 steps):**
  - **9/9 Eras PASSED** with **0 console errors/warnings**:
    1. `1.0`: Tiled layout, 1-bit monochrome icons, MS-DOS EXEC command strip & minimized icon tray restore.
    2. `3.1`: Centered Program Manager MDI groups (`Main`, `Accessories`, `Games & Extras`), Control Menu (`—`), `▼`/`▲` buttons, and **Hot Dog Stand** Easter Egg theme toggle.
    3. `95/98`: Cascading Start Menu with vertical `"Windows 98"` sidebar, `Programs` / `Documents` (live VFS files) / `Settings` flyouts, and `Shut Down Windows` modal.
    4. `xp`: Procedural **Bliss** SVG wallpaper, cream Balloon Tooltip, 2-column Luna Start Menu, and live **Luna Blue / Olive Green / Silver** theme switching.
    5. `vista`: Aurora wallpaper, overflowing Start Orb, instant Start Search, and interactive **CSS 3D Flip 3D** perspective carousel.
    6. `7`: Harmony wallpaper, draggable **Analog Clock** & **CPU/RAM Dual Dial** Gadgets, icon-only Superbar with mouse-tracking glow, **Live Thumbnail Previews**, and **Aero Peek** glass wireframes.
    7. `8/8.1`: Fullscreen horizontally scrollable **Metro Start Screen** with animated Weather/Photos/Mail/Desktop Live Tiles + slide-out **Charms Bar** & large corner clock overlay.
    8. `10`: Hero laser wallpaper, taskbar search box, Hybrid Start Menu (left rail + A-Z list + tiles), and slide-in **Action Center** with live **Night Light** warm screen filter & Dark/Light toggle.
    9. `11`: Folded-glass **Bloom** (Light & Dark) wallpaper, centered floating taskbar with micro-bounce, Start Menu with Pinned apps & Recommended VFS files, Quick Settings **Brightness** & Volume sliders, Calendar flyout, and **Snap Layouts** popup on Maximize hover (`50/50`, `66/33`, `3-column`, `4-quadrant`).
  - **Proactive Visual Refinements Applied:** Enhanced `DesktopIcon` multi-layer drop-shadow contrast on light Bloom wallpaper, improved XP `Silver` active taskbar button contrast, brightened Win 10 `winver` tile glyph, and prevented narrow tiled Explorer address bar clipping.

### Gate 3 — Phase 3 Full 12-App Cross-Era Suite (PASSED)
- **Typecheck / Tests / Build:** `tsc --noEmit` 0 errors; `vitest run` 14/14 passed; `vite build` 111 modules transformed cleanly in 2.07s.
- **Live Browser End-to-End Verification (`http://127.0.0.1:5173/`, 7/7 checks PASSED, 0 console errors):**
  1. **Notepad + Paint + Time-Travel Continuity (`95` → `7` → `11`):** Created `chrono95.txt` in Win 95 Notepad, painted strokes in MS Paint and clicked *Set as Desktop Wallpaper*, traveled forward to Win 7 and Win 11, and verified both the custom Paint wallpaper and `chrono95.txt` (in Explorer `List` & `Details` views) persisted seamlessly.
  2. **Calculator + Time-Capsule Browser + Media Player:** Verified arithmetic (`7 * 8 = 56`) & Scientific toggle, browsed Modern Dashboard & signed the 1996 Web Directory Guestbook, and verified Media Player procedural Web Audio playback with live Spectrum Bars & Alchemy Wave Canvas visualizers.
  3. **Terminal (`cmd`):** Verified `dir`, ASCII `tree`, and `matrix` green digital rain Canvas overlay.
  4. **Minesweeper (`winmine`):** Verified guaranteed safe first click flood-reveal and right-click `[Flag]` flag decrementing the 7-segment LED mine counter (`010` → `009`).
  5. **Registry Editor (`regedit`):** Mutated `HKEY_CURRENT_USER\Software\WindowsSim\NightLight` live (`0` → `1` → `0`) and verified instant screen filter response.
  6. **Task Manager (`taskmgr`):** Verified active process table, killed `minesweeper.exe` via **End Task**, and inspected live CPU & Memory SVG graphs.
  7. **OS Upgrade Wizard (`D:\setup.exe`):** Completed EULA, auto-filled 25-char Product Key, watched file-copy progress reach 100%, and verified live OS upgrade from Win 95 to Win XP preserving all files and custom Paint wallpaper.
  - **Proactive Visual Refinements Applied:** Widened desktop icon grid cells (`76px` → `86px`) so 12-char filenames never wrap a trailing letter, and updated titlebar `line-height` so descenders (`g`, `p`, `y`) never clip.

### Gate 4 — Phase 4 Procedural Audio, Hardware & Nostalgia Layer (PASSED)
- **Typecheck / Tests / Build:** `tsc --noEmit` 0 errors; `vitest run` 14/14 passed; `vite build` 120 modules transformed cleanly.
- **Live Browser End-to-End Verification (`http://127.0.0.1:5173/`, 8/8 checks PASSED, 0 console errors):**
  1. **Authentic Boot Sequences & Startup Chimes:** Verified ROM BIOS 640K POST + `C:\>WIN.COM` for Win 3.1 and pitch-black scrolling royal-blue capsules for Win XP with Web Audio startup motifs.
  2. **Settings Synth Audio & 56k Dial-Up Modem:** Verified live startup chime test button and USRobotics 56K V.90 modem handshake (`ATDT` DTMF tones → carrier screech → `CONNECT 52666 / ARQ / V.90`).
  3. **HTML5 Canvas Screensavers:** Previewed `3D Starfield`, `Mystify Polygons`, and `Bouncing Windows Logo` full-screen at 60fps and verified clean wake/dismissal.
  4. **CRT Monitor Bezel & Electromagnetic Degauss:** Verified scanlines, curvature vignette, and `DEGAUSS` coil button triggering magnetic RGB screen wobble (`data-degaussing="true"`) + degauss sound.
  5. **Clippy Companion & 1998 Freeze Trail Mode:** Verified blinking inline SVG paperclip updating context-aware commentary when opening Notepad, and verified Task Manager's `1998 Freeze Trail` toggle stamping cascading frozen window trails across the desktop during window drags (`Clear` & `Off` verified).
  6. **Windows Vista UAC Secure-Desktop Dim Overlay:** Launched `regedit` in Vista, verified the dimmed secure-desktop UAC shield prompt gated execution, clicked `Allow`, and confirmed Registry Editor opened.
  7. **OS Upgrade Wizard (`D:\win8_setup.exe`):** Stepped through EULA, auto-filled 25-char Product Key, file-copy progress, and live OS upgrade from Windows 7 to Windows 8.1.
  8. **Era-Accurate BSOD → Boot Menu → VGA Safe Mode → Normal Reboot:** Triggered Windows 11 cerulean `:(` BSOD (with `%` counter & inline SVG QR code) → entered BIOS `Windows Advanced Boot Options` → booted into `Safe Mode` (`data-safe-mode="true"`, black VGA desktop, `"Safe Mode"` pinned in all 4 corners) → rebooted cleanly back into Normal Mode.

### Gate 5 — Phase 5 Final Polish, 60fps Audit & Zero-Bug QA (PASSED)
- **Codebase Craftsmanship Audit:**
  - Recursive scan across all 97 files in `src/` confirmed **0** `TODO`/`FIXME`/placeholder strings, **0** `alert()` calls, and **0** external image/audio URLs.
  - Audited all `useEffect` hooks across `src/` and added explicit memoized dependencies to `DesktopCanvas.tsx` and `BootMenu.tsx` so 60fps pointer/marquee frames never churn window event listeners.
  - Added `reclampAll()` on `window.resize` and `era` transitions so floating, snapped, and maximized windows always stay within viewport bounds.
  - Configured Rollup `vendor` chunk splitting in `vite.config.ts` so `npm.cmd run build` completes in ~2.05s with **0 errors and 0 warnings** (`vendor` 145.78 kB + `index` 378.04 kB).
- **Layout & Non-Occlusion Refinements Verified Live in Browser (`862×698` & `1280×800`, 0 console errors):**
  1. **CRT Bezel Non-Occlusion:** Docked the `MULTISYNC CRT-98 / DEGAUSS` hardware pod cleanly above the active era's taskbar with a slim `4px` outer bezel rim; confirmed Win 95 `Start` button, taskbar buttons, and system tray clock remain 100% visible and interactive while CRT mode is active.
  2. **Compact 2-Row ChronoDock & Clearance Zone:** Compacted `ChronoDock` (`y = 8..83.75px`), positioned Win 3.1 `Program Manager` at `y = 112px`, added top clearance + scroll containment on Win 8's Metro Start Screen Live Tiles, and anchored Safe Mode's `↻ Reboot to Normal Mode` diagnostic bar to bottom-center (`y = 622px`) — verified zero overlap or occlusion even with `ChronoDock` permanently pinned open.
  3. **Empty Recycle Bin & Design DNA X-Ray HUD:** Verified `"The Recycle Bin is empty."` state with disabled toolbar/context-menu `Empty Recycle Bin` actions and clean `DESIGN DNA X-RAY` HUD rendering.
