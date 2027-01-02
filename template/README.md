# A static portfolio with a local guide

Copy this directory to start a personal website. The sample researcher Aster Quill, the institutions and the projects are fictional. All illustrations are drawn by the included code. The page uses system fonts and has no package, build, account or API requirements.

## Run locally

Open `index.html` in a recent browser. To test deployment from a web server, run the following command **inside this directory** and visit [the local preview](http://127.0.0.1:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Upload the contents of this directory to any static host. Keep the filenames together. All local paths are relative, so a subdirectory works. Leave the parent repository’s domain settings and other files behind.

## Make it yours

1. Edit `index.html`. Replace the title, description, name in `.brand` and `#about`, initials, biography, timeline, articles, contact address and preview footer. Set the guide’s name in `#hello span`.
2. Each section with a unique `id`, a `data-topic` and a visible `data-answer` paragraph supplies one answer. Put extra whole words in `data-keywords`. A `data-prompt` adds a suggested question to the opening screen. Short prompts fit well on phones.
3. Keep the navigation’s fragment links in sync with your section IDs. Keep `#about` and `#research` for the robot’s transition from the header to the scroll track. The example map generates a stop for each timeline item and takes its label from the item’s `b` element. All map coordinates are illustrative.
4. Customize the two theme palettes at the top of `style.css`, the sky colors in the horizon section and the favicon in `mark.svg`. The two example figures use small SVG drawing functions in the second half of `guide.js`. Remove a figure and its associated controls together if you no longer need it.
5. The robot is optional. Remove the `rover.js` script tag and the `#trail` block for native scrolling alone. To drop the particle display and line landscape, remove the `sky.js` script tag, `#orb`, `#gesture` and `#terrain`.

For example, add a new topic inside `.wrap` and optionally link it from `#tabs`.

```html
<section id="teaching" data-topic="Teaching" data-keywords="teach classes students"
         data-prompt="What do you teach?">
  <h2>Teaching</h2>
  <p data-answer>I teach an introductory course on building sensors.</p>
</section>
```

## How it works

The guide matches the words in a question against the topic labels and keywords. It chooses the highest match count and resolves ties in page order. Unmatched questions reveal links to the available sections. Suggested questions select a section directly. Every reply links back to the original paragraph. Only include content intended for publication.

Questions stay in the page’s memory. Clear chat or reload to remove the visible conversation. The theme preference is the only value the code writes to local storage. The included content security policy blocks network connections from scripts. The example uses no analytics or model service.

The particle display uses a canvas worker when available, pauses outside the viewport and respects reduced motion. You can drag the field or use arrow keys and Home. On the profile, hold the robot with the pointer or Space. The profile text and contact link remain available with JavaScript disabled.

## Quick check before publishing

- Ask a suggested question, enter a freeform question and follow its section link.
- Try both themes, a narrow mobile viewport, keyboard navigation and reduced motion.
- Check every link and replace all sample text, including both occurrences of `hello@example.com`.

## License

The [MIT license](LICENSE) applies only to original template code and accompanying documentation in this directory. Keep the copyright and permission notice with copies. Files elsewhere in the parent repository and any materials you add are outside this grant.
