# Mac capture

Footage of a native Mac app comes from ScreenCaptureKit, recording one window: `templates/window-capture.swift`. Only that window's pixels reach the file, so windows above it, notifications, the menu bar and the desktop cannot leak into a take. On a Retina screen it records every backing pixel, which is 2x footage. `screencapture -v -R` (a rectangle of the screen) is the fallback, and it takes whatever is inside the rectangle.

| Recorder | What it records | Verdict |
| --- | --- | --- |
| `window-capture.swift <id> <s> out.mov` | One window, at the screen's pixel scale | Default. Nothing else can appear |
| `screencapture -v -V <s> -R x,y,w,h` | A rectangle of the screen, 2x on Retina | Fallback. Anything overlapping the rectangle is recorded |
| `screencapture -l <id>` | One window, but a still, and it came out at 1x in testing | Stills for checking only |

## Privacy gate (all of it, every take)

| Check | How |
| --- | --- |
| Read the user's own rules first | Some users forbid named apps, folders, accounts or local ports from ever reaching a model or a file. Those win over anything below. Never open, list or capture them, not even to check. |
| Stand-in data only | The app's demo, mock or screenshot mode (IOSpec: `-mock`). Real readings only if the user chose them (see "Mock or real") and the app has stand-in names for them. |
| Nothing else on screen | Window capture of the app's own window. With the `-R` fallback, other windows hidden or moved off the rectangle. |
| No menu bar | Window capture leaves it out. With `-R`, the rectangle starts below the menu bar, so no menu bar extras, clock or user name. |
| No notifications | Do Not Disturb on for the whole take, even with window capture. macOS has no supported command for it: ask the user to turn it on in Control Center, or run their own Focus shortcut with `shortcuts run "<name>"`, and confirm. |
| No paths, names or accounts | Window titles, sidebars and recents show only invented items. |
| Read the contact sheet | Every frame, before the footage goes anywhere. A leak means delete the take, not crop it. |

## Mock or real

Mock or demo data shows made-up numbers. That is right for a skill test and fine for many films, but a launch film for a product whose README promises real sensors or real data shows something the product never measured. Decide with the user before capture:

- **Real readings with stand-in names.** The film shows true behaviour. Needs an app mode that renames processes, models and devices on screen (IOSpec does this only in `-exportLiveScreenshots`, a stills export, not in the live app).
- **Mock data.** Safe and repeatable. Say so in the brief, and keep claims to what the README says, never to the numbers on screen.

## Steps

1. **Quit the installed copy** of the app, and note it was running, so you can reopen it after the take.
2. **Launch the build in stand-in mode** through LaunchServices (`open -n <App>.app --args ...`), opening the window to film. For a menu bar app, film a window it can open (a floating panel or detail window), not the dropdown under the menu bar. If a dev build opens no window, try the installed release copy with the same arguments.
3. **Set the units and format the README uses** (temperatures in °F if the user wants °F, for example).
4. **Ask for Do Not Disturb**, and wait for the user's yes.
5. **Record one window** for the take's length, then convert to 30 fps with dense keyframes.
6. **Reopen the user's own copy** as it was.

```bash
osascript -e 'tell application "/Applications/IOSpec.app" to quit'            # the installed copy
open -n /Applications/IOSpec.app --args -mock -openFloatingPanel -temperatureUnit fahrenheit

swiftc -parse-as-library -O <skill>/templates/window-capture.swift -o window-capture
./window-capture --list                     # id, app, size, layer; titles are never printed
./window-capture 6209 10 take.mov           # the panel's id, 10 s
ffmpeg -i take.mov -vf "fps=30,format=yuv420p" -c:v libx264 -crf 16 -g 30 -keyint_min 30 -sc_threshold 0 capture.mp4
node <skill>/scripts/qa.mjs probe capture.mp4              # 734x968 for a 367x484 pt panel: 2x
node <skill>/scripts/qa.mjs sheet capture.mp4 --every 1 --width 367 --out sheet.png

osascript -e 'tell application "/Applications/IOSpec.app" to quit' && open /Applications/IOSpec.app   # as it was
```

- `-temperatureUnit fahrenheit` works because macOS reads `-key value` launch arguments as settings for that run only. The same trick sets most `UserDefaults` keys without changing the user's saved choice.
- The first time, macOS asks for Screen Recording for the terminal app. Only the user can grant it, in System Settings, Privacy and Security. If it is not granted, say the capture cannot run; never work around it.
- Fallback with a rectangle: `screencapture -v -V 10 -R x,y,w,h -x take.mov`, in points, `y` below the menu bar (about 25 to 40 points, more on a notched screen). `-x` turns off the camera sound. Make the rectangle exactly the window; anything overlapping it is recorded.

## Moving the app on cue

There is no Playwright for a native app. Ways to make the take move, best first:

1. **The app's own demo mode**, which animates on its own (IOSpec's `-mock` source changes every tick).
2. **Launch arguments** that open a state (`-openDetail`, `-openFloatingPanel`).
3. **A UI test target** (XCUITest) that drives the app while `window-capture` records: repeatable, and the app's own code.
4. **AppleScript or System Events clicks**, last, because coordinates drift.

## Edit notes for Mac footage

- Footage is the window, not a 16:9 screen. Set `LAYOUT` in the composition to the window in points (367 x 484 for the panel above) and `scale: 2`, and size `.shot` to the pixels (734 x 968).
- At z 2 a window fills the frame only if it is at least 960 x 540 points. A smaller one (the panel above) never does: `view()` pins it to the top-left corner, `qa.mjs edges` fails it, and so does `camera.mjs check` when `LAYOUT` is that window's size. Centre it on a plate of the app's own background colour instead: a `<video>` with its own class, not `.shot`, placed with `tl.set("#m1", { x: 593, y: 56 }, 0)` (half of 1920 - 734 and of 1080 - 968). Those two checks do not see it, so look at it on the contact sheet.
- Keep z at 2 or less: Retina recording is 2x, and that is the ceiling.
