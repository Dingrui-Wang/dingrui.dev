# [Dingrui Wang · DR-42](https://dingrui.dev/)

My research homepage and a conversational guide to my work in autonomous driving and robot learning. Read the [papers](https://dingrui.dev/#publications), browse the projects, or ask about them in English or Chinese.

## How it works

Drag Blazy Brain to rotate it, or focus it and use the arrow keys. Press Home to reset its orientation. Scroll to reveal the navigation and browse the full academic profile. The profile is also readable without JavaScript.

Blazy Brain projects three folded ribbons from four dimensions. A worker draws up to 30 frames per second on Canvas 2D and pauses offscreen. Each point responds to the pointer with a spring and damping.

## Research demonstrations

- [Target-Bench](https://target-bench.github.io/) uses the project’s public [Veo video](https://target-bench.github.io/resources/evaluation_pipeline/sample_291_vggt_veo.mp4) and [VGGT reconstruction](https://target-bench.github.io/resources/evaluation_pipeline/sample_291_vggt_veo.glb) for sample 291. The page loads a silent transcode and a 24,000-point subset on demand. The cloud turns slowly until you orbit it manually. Reset view resumes automatic rotation during playback. An articulated robot dog follows eight interpolated camera positions in relative coordinates. Playback approximates the timing and does not run inference.
- [DualAD](https://arxiv.org/abs/2409.18053) illustrates the speed intervention in Eq. 9 with a user-controlled cap and a 10 m/s baseline.
- [ESP](https://arxiv.org/abs/2405.04100) illustrates Figure 1. A white sedan approaches the orange truck, then cuts in front of the blue ego truck to take the exit. Gold shows the predicted route, and mint tracks the actual motion. The demonstration uses a 2 s clamp and compares the onset of a lane crossing over five seconds following three seconds of history. Both driving scenes use synthetic examples. Drag the 3D scenes or use the arrow keys to change the view. Click the ESP scene to drive the truck on a simulated Chinese expressway. Hold ↓ or S to brake and ↑ or W to accelerate. The truck stays in its lane. Use R to retry or Escape to exit. The illustration uses a fixed cut-in and simplified vehicle dynamics.

The driver view loads two textures on demand. The sky and reflections use a reduced copy of [Kloppenheim 03 by Greg Zaal, Poly Haven](https://polyhaven.com/a/kloppenheim_03) (CC0). The trees are procedurally generated. WebGL 2 draws the road and traffic, with a Canvas fallback for slower devices.

## Journey and contact

The robot dog first appears in the navigation bar when the profile comes into view. It runs between my name and the theme switch, joins the Target-Bench reconstruction when you scroll into the research section, then follows the right edge. Drag the right-hand position control to scroll or use the arrow keys, Page Up, Page Down, Home and End.

The [journey](https://dingrui.dev/#experience) loops through eight stops in seven cities, including two visits to Shanghai. The timeline is ordered from newest to oldest. Selecting a timeline entry lights up its location. The map uses a compact land mask derived from [Natural Earth](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/). Arrival highlights use simplified [Natural Earth boundaries](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/), enlarged for small areas. The map pauses offscreen. With reduced motion enabled, the route stays still and research demos wait for playback.

The coffee chat button loads the public Calendly page on demand. Availability, time zones, meeting details and booking confirmation are handled by Calendly.

## Chat

The three suggested questions open prepared answers locally, even if the inference service is busy. For custom questions, DR-42 retrieves public profile notes and streams answers from a separate server. Some answers appear sentence by sentence while the server checks profile details. A labeled extract is available if the service is busy or unreachable.

During generation, select an input token to inspect its ID and a sample of its embedding. The layer animation illustrates the [model architecture](https://huggingface.co/Qwen/Qwen3.5-4B/blob/main/config.json). The progress, token probabilities and timings come from the running model. Open a stage for an explanation, replay the next-token choices, or use **View trace** for the sources and timing breakdown.

Voice input is optional. Start recording explicitly, then review the transcription before sending your question. The app keeps the conversation in tab memory. Its Privacy panel explains what is sent to the server.

## Preview and deployment

Run `python3 -m http.server 8000 --bind 127.0.0.1` in this directory to preview the static site. The live API accepts browser requests from the deployed site. A local preview can exercise the profile fallback.

GitHub Pages serves the root of `main` over HTTPS. Keep `CNAME`, `.nojekyll` and the self-hosted font licenses in the repository. This repository contains the public site only.
