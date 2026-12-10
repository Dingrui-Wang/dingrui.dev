# dingrui.dev

Personal academic homepage of Dingrui Wang. Plain static HTML/CSS, served by GitHub Pages with the custom domain in `CNAME`.

- Edit `index.html` (content) and `style.css` (look). No build step, no external scripts or fonts.
- Light/dark follows the system; the button overrides it (saved in localStorage). `?theme=dark|light` forces one (used for screenshots).

## Deploy (GitHub Pages + Porkbun)
1. Repo `Dingrui-Wang/dingrui.dev` → Settings → Pages → Deploy from branch `main` / root. Custom domain `dingrui.dev`, then Enforce HTTPS.
2. Porkbun DNS for `dingrui.dev`: A records → 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153; AAAA → 2606:50c0:8000::153, 2606:50c0:8001::153, 2606:50c0:8002::153, 2606:50c0:8003::153; CNAME `www` → `dingrui-wang.github.io`.
