# [Dingrui Wang · DR-42](https://dingrui.dev/)

My research homepage and a conversational guide to my work in autonomous driving and robot learning. Read the [papers](https://dingrui.dev/#publications), browse the projects, or ask about them in English or Chinese.

## How it works

Drag Blazy Brain to rotate it, or focus it and use the arrow keys. Press Home to reset its orientation. Scroll to reveal the navigation and browse the full academic profile. The profile is also readable without JavaScript.

Blazy Brain projects three folded ribbons from four dimensions. The first rendered frame fades in once ready. A worker draws up to 30 frames per second on Canvas 2D and pauses offscreen. Each point responds to the pointer with a spring and damping.

## Research demonstrations

- [Target-Bench](https://target-bench.github.io/) uses the project’s public [Veo video](https://target-bench.github.io/resources/evaluation_pipeline/sample_291_vggt_veo.mp4) and [VGGT reconstruction](https://target-bench.github.io/resources/evaluation_pipeline/sample_291_vggt_veo.glb) for sample 291. The page loads a silent transcode and a 24,000-point subset on demand. The cloud turns slowly until you orbit it manually. Reset view resumes automatic rotation during playback. An articulated robot dog follows eight interpolated camera positions in relative coordinates. Playback approximates the timing and does not run inference.
- [DualAD](https://dingrui.dev/#dualad) illustrates the speed intervention in [Eq. 9](https://arxiv.org/pdf/2409.18053#page=4). Switch the pedestrian’s direction and open **Inspect the decision** to see how a scene description and an example LLM response affect a rule-based planner. The planner starts at 10 m/s and applies the lower of its own speed and the cap. Change the cap to test the rule. The street view uses a scene and two walking cycles rendered offline in Blender. Both views use the same synthetic prediction. The example runs locally with preset model outputs.
- [ESP](https://dingrui.dev/#esp) opens with the [project’s emergency scenario](https://esp-dataset.github.io/). The silent edit switches from the [left camera](https://esp-dataset.github.io/static/videos/left_cam.mp4) to the [front camera](https://esp-dataset.github.io/static/videos/front_cam.mp4) 2.5 seconds into the clip. Select **Forecast** to explore the time of a lane crossing in a simulation inspired by [Figure 1](https://arxiv.org/pdf/2405.04100#page=1). Gold shows the predicted path and mint the simulated path. The displayed timing error is capped at two seconds.

Select **Drive the truck** to try a simulated maneuver inspired by the footage. Watch the left mirror. A white sedan accelerates from behind the truck. It passes you, approaches a slower truck and brakes as it moves right toward the exit. Hold ↓ or S to brake and ↑ or W to accelerate. The truck stays in its lane. Use R to retry or Escape to exit. You can also use the onscreen pedals.

The sedan follows a scripted trajectory. The simulated truck responds gradually to the pedals. The outcome and the alternative timing shown at the end use the same simplified vehicle dynamics. The distances and speeds illustrate the scenario and are independent of the measurements in the recording.

The driver module and its five textures load only when you enter the cab. WebGL 2 draws the road and traffic, with a Canvas fallback for slower devices. The steering wheel, console and mirror housings use offline renders of the cab. The instruments respond to the simulation. The main and wide-angle mirrors share a small buffer and use simplified rear projections of the same traffic and road, updated up to 25 times per simulation second. Lighting, sky and reflections use [Kloppenheim 03 by Greg Zaal, Poly Haven](https://polyhaven.com/a/kloppenheim_03) (CC0). Roadside trees are generated procedurally.

## Journey

The robot dog first appears in the navigation bar when the profile comes into view. During a sprint its back flexes, the hind legs swing under the body and all four feet leave the ground twice per stride. The gait is inspired by the [two flight phases of a cheetah’s gallop](https://www.nature.com/articles/s41598-021-88879-0). Each contact toggles their colors. The dog runs straight into the Target-Bench reconstruction when you reach the research section and follows the right edge below it. Reversing the scroll brings it back along the same route. Drag the right-hand position control to scroll or use the arrow keys, Page Up, Page Down, Home and End.

Press and hold the dog to pick it up, move it around, then release to let it hop back. The right edge doubles as a scroll control. Drag vertically to scroll, or hold briefly to lift the dog. With keyboard focus on the dog, hold Space or Enter and release to put it down. Escape cancels the gesture.

The [journey](https://dingrui.dev/#experience) visits seven cities between China and Europe, including two stops in Shanghai. The experience picker initially shows NEURA Robotics, ByteDance and TUM. The map and picker work independently. Scroll, swipe, click or use the arrow keys to select a role. Press play on the map to resume the tour. The map pauses offscreen. With reduced motion enabled, the route stays still and research demos wait for playback.

A single locally hosted map uses [Natural Earth shaded relief](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-shaded-relief/), [land](https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-land/), lakes and boundaries. Highlighted regions use simplified [Natural Earth outlines](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/), enlarged where necessary for visibility.

## Projects for Fun

[Short Catch](https://dingrui.dev/short-catch/) is an [open-source simulation](https://github.com/Dingrui-Wang/short-catch) of two rocket stages landing on the same pair of tower arms. The film, five physics plots and 2,068 control samples share the [299-byte controller](https://dingrui.dev/short-catch/#controller). In 10,000 simulated missions per scenario it passed 99.29% in ordinary weather and 81.59% in combined disturbances. These figures apply only to those samples.

[Watch both catches](https://dingrui.dev/short-catch/catches.mp4) or open the [English](https://dingrui.dev/short-catch/) or [Chinese](https://dingrui.dev/short-catch/zh.html) project page. The launch loop is silent and pauses when hidden. The full films and 3D models load on demand.

The Bilibili player for *Stick Figure vs. Math* loads after you press play. The view count is a snapshot. Click the title to open the original video on Bilibili.

## Contact

[Request a coffee chat](https://dingrui.dev/#contact) opens Cal.com in a new tab. Pick a time for a 30-minute Google Meet. I review each request before the meeting is confirmed. Pending requests leave the time available.

## Chat

The three suggested questions open prepared answers locally, even if the inference service is busy. For custom questions, DR-42 retrieves public profile notes and streams answers from a separate server. Some answers appear sentence by sentence while the server checks profile details. A labeled extract is available if the service is busy or unreachable.

Choose **Who is Dingrui?** and follow up with **What’s Dingrui like?** or **Why go all in on AI?** The profile distinguishes Dingrui’s views on AI from the assistant’s impressions. These answers, collaborator roles and booking instructions use reviewed bilingual notes.

During generation, select an input token to inspect its ID and a sample of its embedding. The layer animation illustrates the [model architecture](https://huggingface.co/Qwen/Qwen3.5-4B/blob/main/config.json). The progress, token probabilities and timings come from the running model. Open a stage for an explanation, replay the next-token choices, or use **View trace** for the sources and timing breakdown.

Voice input is optional. Start recording explicitly, then review the transcription before sending your question. The app keeps the conversation in tab memory. Its Privacy panel explains what is sent to the server.

## Page counts

A first-party counter keeps separate daily totals by approximate country or region and by device type for a 30-day reporting window. It estimates the region on the server with a local copy of [IP to Country Lite from DB-IP](https://db-ip.com/db/download/ip-to-country-lite) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). The counter stores no raw addresses, browser identifiers, referrers or chat data. Repeat visits may count again. [Turn off page counts](https://dingrui.dev/#privacy) or enable Global Privacy Control or Do Not Track in your browser.

## Preview and deployment

Run `python3 -m http.server 8000 --bind 127.0.0.1` in this directory to preview the static site. The live API accepts browser requests from the deployed site. A local preview can exercise the profile fallback.

GitHub Pages serves the root of `main` over HTTPS. Keep `CNAME`, `.nojekyll` and the self-hosted font licenses in the repository. This repository contains the public site only.


## Reuse the website

The [standalone template](template/) has a [live preview](https://dingrui.dev/template/), editable fictional content, a local question guide and no server dependencies. The [MIT license](template/LICENSE) covers only the template directory.
