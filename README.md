# [Dingrui Wang · DR-42](https://dingrui.dev/)

My research homepage and a conversational guide to my work in autonomous driving and robot learning. Read the [papers](https://dingrui.dev/#publications), browse the projects, or ask about them in English or Chinese.

## How it works

The page ships as static HTML, CSS and JavaScript. The browser draws the animated point cloud, respects reduced motion and loads research videos as they approach the viewport. The full academic profile is readable without JavaScript. The sun and moon control saves a theme preference. Use `?theme=light` or `?theme=dark` to preview either version.

DR-42 retrieves public profile notes and generates answers on a separate server. Open **Inside DR-42** to see the model and device in use. After a live answer, **View trace** shows input tokens, sources, candidate tokens and measured inference timings. A labeled profile extract remains available when the service is busy or unreachable.

Voice input is optional. Start recording explicitly, then review the transcription before sending your question. The app keeps the conversation in tab memory. Its Privacy panel explains what is sent to the server.

## Preview and deployment

Run `python3 -m http.server 8000 --bind 127.0.0.1` in this directory to preview the static site. The live API accepts browser requests from the deployed site. A local preview can exercise the profile fallback.

GitHub Pages serves the root of `main` over HTTPS. Keep `CNAME`, `.nojekyll` and the self-hosted font licenses in the repository. This repository contains the public site only.
