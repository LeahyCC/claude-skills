# Mac capture

Footage of a native Mac app comes from macOS's own screen recorder, `screencapture -v`, limited to the app's window with `-R`. On a Retina screen the recording has twice the window's points in pixels, which is 2x footage. Privacy comes first, because a screen recording takes whatever is in the rectangle.

## Privacy gate (all of it, every take)

| Check | How |
| --- | --- |
| Read the user's own rules first | Some users forbid named apps, folders, accounts or local ports from ever reaching a model or a file. Those win over anything below. Never open, list or capture them, not even to check. |
| Stand-in data only | The app's demo, mock or screenshot mode (IOSpec: `-mock`). Real readings only if the user chose them (see "Mock or real") and the app has stand-in names for them. |
| Nothing else on screen | Region capture of the app's window, not the screen. Other windows hidden or moved off that rectangle. |
| No menu bar | The rectangle starts below the menu bar, so no menu bar extras, clock or user name. |
| No notifications | Do Not Disturb on for the whole take. macOS has no supported command for it: ask the user to turn it on in Control Center, or run their own Focus shortcut with `shortcuts run "<name>"`, and confirm. |
| No paths, names or accounts | Window titles, sidebars and recents show only invented items. |
| Read the contact sheet | Every frame, before the footage goes anywhere. A leak means delete the take, not crop it. |

## Mock or real

Mock or demo data shows made-up numbers. That is right for a skill test and fine for many films, but a launch film for a product whose README promises real sensors or real data shows something the product never measured. Decide with the user before capture:

- **Real readings with stand-in names.** The film shows true behaviour. Needs an app mode that renames processes, models and devices on screen (IOSpec does this only in `-exportLiveScreenshots`, a stills export, not in the live app).
- **Mock data.** Safe and repeatable. Say so in the brief, and keep claims to what the README says, never to the numbers on screen.

## Steps

1. **Quit the installed copy** of the app, so only the build you launch is running and nothing reads the user's real settings into the take.
2. **Launch the dev build in stand-in mode**, opening the window to film. For a menu bar app, film a window it can open (a floating panel or detail window), not the dropdown under the menu bar.
3. **Set units and format the README uses** (temperatures in °F if the user wants °F, for example).
4. **Find the window's rectangle in points** and record only that.
5. **Record**, then convert to 30 fps with dense keyframes.

```bash
APP=build/DerivedData.noindex/Build/Products/Debug/IOSpec.app/Contents/MacOS/IOSpec
osascript -e 'quit app "IOSpec"'                                  # the installed copy
"$APP" -mock -openDetail -temperatureUnit fahrenheit &            # stand-in data, one window, °F

# The window's frame in points (needs Accessibility for the terminal), x,y,w,h:
osascript -e 'tell application "System Events" to tell process "IOSpec" to get {position, size} of window 1'

# 10 s of video of just that rectangle (needs Screen Recording for the terminal):
screencapture -v -V 10 -R 120,140,1200,760 -x take.mov
ffmpeg -i take.mov -vf "fps=30,format=yuv420p" -c:v libx264 -crf 16 -g 30 -keyint_min 30 -sc_threshold 0 capture.mp4
node <skill>/scripts/qa.mjs probe capture.mp4                    # 2400x1520 on Retina: 2x
node <skill>/scripts/qa.mjs sheet capture.mp4 --every 1 --out sheet.png
```

- `-R x,y,w,h` is in points. Keep `y` below the menu bar (about 25 to 40 points, more on a notched screen).
- `-V 10` stops after 10 seconds. `-x` turns off the camera sound. `-C` would show the cursor, `-k` would show clicks; leave both off unless the walk needs a pointer.
- Make the rectangle exactly the window, shadow excluded. Larger shows the desktop; smaller crops the app.
- The first time, macOS asks for Screen Recording (and Accessibility for the window frame) for the terminal app. Only the user can grant them, in System Settings, Privacy and Security. If they are not granted, say the capture cannot run; never work around it.

## Moving the app on cue

There is no Playwright for a native app. Ways to make the take move, best first:

1. **The app's own demo mode**, which animates on its own (IOSpec's `-mock` source changes every tick).
2. **Launch arguments** that open a state (`-openDetail`, `-openFloatingPanel`).
3. **A UI test target** (XCUITest) that drives the app while `screencapture` records: repeatable, and the app's own code.
4. **AppleScript or System Events clicks**, last, because coordinates drift.

## Edit notes for Mac footage

- Footage is the window, not a 16:9 screen. Set `LAYOUT` in the composition to the window in points (1200 x 760) and `scale: 2`, and size `.shot` to the pixels (2400 x 1520).
- A window narrower than 16:9 at z 1.6 cannot fill the frame. Put shots on a plate of the app's own background colour, or keep z high enough that the clamp holds. `camera.mjs check` reports clamped views.
- Keep z at 2 or less: Retina recording is 2x, and that is the ceiling.
