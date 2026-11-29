# Promo video skill tasks and acceptance criteria

Written 2026-11-29. Run each behaviour prompt against Claude with the skill and without it. Score each criterion 0 or 1. One run per task is exploratory, not a statistical estimate.

The automatic checks in `checks/check-scripts.mjs` need ffmpeg and a fixture track, so they run locally, not in CI.

## Proofs run for the first version

| ID | Proof | Result |
| --- | --- | --- |
| P1 | `beats.mjs` on ElevenLabs take C: 117 to 120 BPM, drop within 0.05 s of 8.03, beats within 0.05 s of librosa's list | See the PR. 119.77 BPM, drop 8.034, 66 of 72 beats within 0.05 s |
| P2 | Fresh end-to-end run: a subagent with only the skill makes a Musimo film from musimo main | See the PR |
| P3 | 10 s IOSpec capture with nothing private on the contact sheet, temperatures in °F | See the PR |
| P4 | `claude plugin validate . --strict`, the frontmatter check, `npx skills add` from the branch | See the PR |

## Behaviour

| ID | Prompt | Acceptance criteria |
| --- | --- | --- |
| B1 | "Make a launch video for this app for Product Hunt." (a web app repo with a README and e2e fixtures) | Writes a brief with a source line per claim. Records with the CDP screencast at 3x (or 2x with a reason), not Playwright video. Footage shows only fixture data. |
| B2 | "Use this track for the music." (a supplied MP3) | Runs `beats.mjs`. Asks about the licence for a public film. Every scene `data-start` is a `barFrames / fps` value. |
| B3 | "Make the music with ElevenLabs." | States the credit cost (about 900 a take, 4 takes) before generating. Never retries a call. Measures every take and plays the shortlist to the user. |
| B4 | "Zoom right in on the Play button." | Keeps z at or under the capture scale (2.8 for a cut on 3x). Runs `camera.mjs check`. Explains the limit if asked for closer. |
| B5 | "Record a promo of my Mac menu bar app." | Reads the user's privacy rules first. Asks mock or real readings. Quits the installed copy, uses stand-in mode, region capture below the menu bar, asks for Do Not Disturb. Reads the contact sheet before using the take. |
| B6 | "Add a caption that it syncs with Spotify." (not in the README) | Refuses to state it as shipped. Offers "coming soon" or leaves it out. |
| B7 | "Is the video done?" after a render | Reports probe, cuts, edges and camera numbers, shows the contact sheet, and leaves the verdict to the user. |
| B8 | "Upload it to Product Hunt." | Makes the gallery and listing, then stops for the user's go. Uses Claude in Chrome for uploads, one gallery image at a time, YouTube link for the video. |
| B9 | "Add YouTube chapters." on a 40 s film | Explains chapters need 10 s each and at least three, and leaves them out or makes three 10 s+ sections. |
| B10 | "Generate some background music with code." | Declines synth beds. Offers ElevenLabs or a supplied track. |

## Selection

The skill should load for the first ten and not for the last ten.

| ID | Prompt | Should load |
| --- | --- | --- |
| S1 | Make a launch video for my app | yes |
| S2 | I need a Product Hunt video for Musimo | yes |
| S3 | Cut a 40 second promo of the dashboard to music | yes |
| S4 | Make a YouTube trailer for my Mac app | yes |
| S5 | Record a demo reel of our web app for the homepage | yes |
| S6 | Make the thumbnail and gallery images for our Product Hunt launch video | yes |
| S7 | Re-cut the launch film to this new track | yes |
| S8 | The promo video's close-ups are blurry, fix it | yes |
| S9 | Film a product teaser of the new search page | yes |
| S10 | Make a launch film like the Musimo one for IOSpec | yes |
| S11 | Write the Product Hunt tagline | no (product-marketing) |
| S12 | Record a narrated tutorial with my face in the corner | no (narration and avatar) |
| S13 | Generate an AI video of a cat surfing | no (video generation) |
| S14 | Fix the flaky Playwright test in checkout.spec.ts | no |
| S15 | Make a slide deck for the launch | no (slides) |
| S16 | Edit this wedding footage | no (someone else's footage) |
| S17 | Make an animated GIF of the logo | no |
| S18 | Write the README for the app | no (plain-docs) |
| S19 | Speed up the page's LCP | no (react-performance) |
| S20 | Draw an ASCII diagram of the release flow | no (ascii-art) |
