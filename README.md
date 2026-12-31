# [Dingrui Wang · DR-42](https://dingrui.dev/)

My research homepage and a conversational guide to my work in autonomous driving and robot learning. Read the [papers](https://dingrui.dev/#publications), browse the projects, or ask about them in English or Chinese.

## How it works

Drag the particle sphere to rotate it, or focus it and use the arrow keys. Press Home to reset its orientation. Scroll to reveal the navigation and browse the full academic profile. The profile is also readable without JavaScript.

The page uses static HTML, CSS and JavaScript. The browser builds the landscape from SVG paths and projects a 3D point cloud onto a canvas. The sphere slowly turns in 3D with a target of 30 frames per second on accelerated WebGL and 20 on low-core devices or Canvas 2D. Its inner strands pulse gently and nearby points follow the pointer. It pauses out of view. The page respects reduced motion and loads research videos as they approach the viewport. The sun and moon control saves a theme preference. Use `?theme=light` or `?theme=dark` to preview either version.

The three suggested questions open prepared answers locally, even if the inference service is busy. For custom questions, DR-42 retrieves public profile notes and streams answers from a separate server. Some answers appear sentence by sentence while the server checks profile details. A labeled extract is available if the service is busy or unreachable.

During generation, select an input token to inspect its ID and a sample of its embedding. The layer animation illustrates the [model architecture](https://huggingface.co/Qwen/Qwen3.5-4B/blob/main/config.json). The progress, token probabilities and timings come from the running model. Open a stage for an explanation, replay the next-token choices, or use **View trace** for the sources and timing breakdown.

Voice input is optional. Start recording explicitly, then review the transcription before sending your question. The app keeps the conversation in tab memory. Its Privacy panel explains what is sent to the server.

## Preview and deployment

Run `python3 -m http.server 8000 --bind 127.0.0.1` in this directory to preview the static site. The live API accepts browser requests from the deployed site. A local preview can exercise the profile fallback.

GitHub Pages serves the root of `main` over HTTPS. Keep `CNAME`, `.nojekyll` and the self-hosted font licenses in the repository. This repository contains the public site only.
