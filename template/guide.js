// All content, including the guide’s answers, lives in index.html.
(() => {
  const byId = id => document.getElementById(id);
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mast = byId('mast'), home = byId('home'), input = byId('question');
  const menu = byId('hamburger'), guide = document.querySelector('#hello span').textContent;
  const owner = mast.querySelector('.brand').textContent.trim();
  const firstName = owner.split(/\s+/)[0];
  const themeKey = 'portfolio-theme:' + location.pathname;
  const element = (tag, text, cls = '') => {
    const node = document.createElement(tag);
    node.textContent = text;
    node.className = cls;
    return node;
  };

  function setTheme(theme) {
    root.dataset.theme = theme;
    const dark = theme === 'dark';
    byId('theme').setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    document.querySelector('[name="theme-color"]').content = dark ? '#03091a' : '#c1d9fa';
    document.dispatchEvent(new Event('themechange'));
  }
  let preference;
  try { preference = localStorage.getItem(themeKey); } catch {}
  setTheme(preference === 'light' ? 'light' : 'dark');
  byId('theme').onclick = () => {
    setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
    try { localStorage.setItem(themeKey, root.dataset.theme); } catch {}
  };

  // The intro is cosmetic. Focus, typing or scrolling immediately skips it.
  let timer;
  function skipIntro() {
    clearTimeout(timer);
    delete root.dataset.welcome;
  }
  function greet() {
    skipIntro();
    if (reduced.matches) return;
    const name = owner.length > 16 ? firstName : owner;
    const text = 'Welcome to ' + name + '’s homepage';
    byId('welcome').dataset.line = text;
    root.dataset.welcome = 'start';
    let index = 0;
    function next() {
      byId('typed').textContent = text.slice(0, ++index);
      if (index < text.length) timer = setTimeout(next, 40);
      else timer = setTimeout(() => {
        root.dataset.welcome = 'leaving';
        timer = setTimeout(skipIntro, 240);
      }, 2100);
    }
    next();
  }
  input.addEventListener('focus', skipIntro);
  reduced.addEventListener('change', skipIntro);

  function expand(open) {
    mast.classList.toggle('expanded', open);
    menu.setAttribute('aria-expanded', open);
  }
  menu.onclick = () => {
    const open = !mast.classList.contains('expanded');
    expand(open);
    if (open) byId('tabs').querySelector('a').focus({preventScroll: true});
  };
  document.addEventListener('click', e => { if (!menu.contains(e.target)) expand(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && mast.classList.contains('expanded')) {
      expand(false);
      menu.focus();
    }
  });
  let frame = 0;
  function updateNav() {
    frame = 0;
    const progress = Math.max(0, Math.min(1, (scrollY - 5) / Math.max(110, innerHeight * .3)));
    const visible = reduced.matches ? Number(progress > 0) : progress * progress * (3 - 2 * progress);
    mast.style.setProperty('--reveal', visible.toFixed(3));
    mast.classList.toggle('revealed', visible > 0);
    mast.inert = visible < .28;
    if (visible > .15) skipIntro();
    if (mast.inert && mast.classList.contains('expanded')) expand(false);
  }
  function scheduleNav() {
    if (!frame) frame = requestAnimationFrame(updateNav);
  }
  for (const event of ['scroll', 'resize', 'pageshow']) addEventListener(event, scheduleNav, {passive: true});

  // Match whole words only. The visitor’s text never becomes HTML or a URL.
  const words = text => new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
  const topics = [...document.querySelectorAll('[data-topic]')].map(section => ({
    id: section.id,
    label: section.dataset.topic,
    prompt: section.dataset.prompt,
    keywords: words(section.dataset.topic + ' ' + (section.dataset.keywords || '')),
    answer: section.querySelector('[data-answer]')?.textContent.trim()
  })).filter(topic => topic.id && topic.answer);
  function lookup(question) {
    const terms = words(question);
    let best, highest = 0;
    for (const topic of topics) {
      if (topic.prompt?.toLowerCase() === question.toLowerCase()) return topic;
      let hits = 0;
      for (const term of terms) if (topic.keywords.has(term)) hits++;
      if (hits > highest) { highest = hits; best = topic; }
    }
    return best;
  }

  const thread = byId('thread'), reader = byId('reader');
  byId('assistant').textContent = guide;
  function setPlaceholder() {
    input.placeholder = input.clientWidth < 400
      ? 'Ask me about ' + firstName
      : 'What would you like to know about ' + firstName + '?';
  }
  function viewChat(active) {
    home.classList.toggle('chatting', active);
    for (const panel of [byId('chat'), byId('topics'), document.querySelector('.local-note')]) {
      panel.hidden = !active;
    }
  }
  function clearChat() {
    thread.replaceChildren();
    reader.textContent = input.value = '';
    for (const button of byId('index').children) button.removeAttribute('aria-current');
    viewChat(false);
  }
  function ask(question, topic = lookup(question)) {
    if (!question) return;
    skipIntro();
    viewChat(true);
    input.value = '';
    const reply = topic?.answer || 'I can answer questions about ' + topics.map(t => t.label.toLowerCase()).join(', ') + '. Pick a section below to explore it.';
    const answer = element('div', '', 'answer');
    answer.append(element('strong', guide, 'head'), element('p', reply, 'text'));
    for (const entry of topic ? [topic] : topics) {
      const link = element('a', entry.label + ' ↗', 'source');
      link.href = '#' + entry.id;
      answer.append(link);
    }
    for (const button of byId('index').children) {
      if (button.dataset.topicId === topic?.id) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
    thread.append(element('p', question, 'user'), answer);
    while (thread.childElementCount > 40) { thread.firstChild.remove(); thread.firstChild.remove(); }
    thread.scrollTop = thread.scrollHeight;
    reader.textContent = reply;
    if (scrollY > 0) window.scrollTo({top: 0, behavior: 'instant'});
    if (document.activeElement?.closest('#starters')) thread.focus({preventScroll: true});
  }
  for (const topic of topics) {
    const entry = element('button', topic.label);
    entry.dataset.topicId = topic.id;
    entry.onclick = () => ask(topic.prompt || topic.label, topic);
    byId('index').append(entry);
    if (topic.prompt) {
      const starter = element('button', topic.prompt);
      starter.onclick = entry.onclick;
      byId('starters').append(starter);
    }
  }
  byId('questionForm').onsubmit = e => {
    e.preventDefault();
    ask(input.value.trim());
  };
  byId('clear').onclick = () => { clearChat(); input.focus({preventScroll: true}); };
  byId('back').onclick = () => { clearChat(); (byId('orb') || input).focus({preventScroll: true}); };
  for (const link of document.querySelectorAll('[href="#home"]')) {
    link.addEventListener('click', () => { clearChat(); greet(); });
  }
  home.hidden = mast.hidden = byId('top').hidden = false;
  setPlaceholder();
  addEventListener('resize', setPlaceholder, {passive: true});
  updateNav();
  if (!location.hash || location.hash === '#home') greet();
})();

// Independent, drawn examples. Any of the three figures can be removed.
(() => {
  const byId = id => document.getElementById(id);
  const {sin, cos, PI, exp} = Math;
  const aqua = '#7ce5ed', lilac = '#ccb2ff';
  function add(parent, tag, attrs) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    parent.append(node);
    return node;
  }
  function line(svg, points, stroke, opacity = 1, width = 1.5) {
    const d = points.map(([x, y]) => x.toFixed(1) + ',' + y.toFixed(1)).join(' ');
    return add(svg, 'polyline', {points: d, stroke, opacity, fill: 'none', 'stroke-width': width});
  }
  function sample(count, fn) {
    return Array.from({length: count + 1}, (_, i) => fn(i / count));
  }
  function reveal(svg) { svg.closest('figure').hidden = false; }

  // A fictional group of islands. Timeline positions are illustrative.
  const map = byId('map'), places = [...document.querySelectorAll('.timeline li')];
  if (map && places.length) {
    for (const [x, y, radius] of [[15, 75, 156], [295, 292, 171], [484, -22, 111]]) {
      for (let layer = 0; layer < 17; layer++) {
        const points = sample(132, t => {
          const a = t * 2 * PI, r = (radius - layer * 6) * (1 + .14 * sin(4*a+x) + .09 * cos(7*a));
          return [x + r * cos(a), y + r * sin(a) * .78];
        });
        line(map, points, aqua, .2 + layer / 90, 1);
      }
    }
    const stops = places.map((_, i) => {
      const t = i / Math.max(1, places.length - 1);
      return [410 - 336*t, 78 + t*98 + 60*sin(2*PI*t)];
    });
    line(map, stops, lilac, .8).setAttribute('stroke-dasharray', '4 5');
    for (const [cx, cy] of stops) add(map, 'circle', {cx, cy, r: 4, fill: '#f0efff'});
    const marker = add(map, 'circle', {cx: 0, cy: 0, r: 9, fill: aqua, stroke: '#c4fbff', 'stroke-width': 2});
    const rows = places.map((li, i) => {
      const button = document.createElement('button');
      button.append(...li.childNodes);
      li.append(button);
      button.onclick = () => {
        rows.forEach(row => row.setAttribute('aria-pressed', row === button));
        marker.style.transform = 'translate(' + stops[i][0] + 'px,' + stops[i][1] + 'px)';
        byId('station').textContent = button.querySelector('b').textContent;
      };
      return button;
    });
    reveal(map);
    rows[0].click();
  }

  const waves = byId('signals');
  if (waves) {
    const bearing = byId('bearing');
    function update() {
      const angle = +bearing.value, delay = sin(angle * PI / 180);
      byId('delay').textContent = angle + '° · ' + delay.toFixed(2) + ' ms';
      waves.replaceChildren();
      for (const [center, y, color] of [[240, 66, aqua], [240 + 120 * delay, 165, lilac]]) {
        line(waves, [[center, 15], [center, 215]], color, .36, 1);
        line(waves, sample(460, t => {
          const x = t * 440 + 20, dx = x - center;
          return [x, y - 43 * cos(dx * .37) * exp(-((dx/36) ** 2))];
        }), color, 1, 2.2);
      }
    }
    bearing.oninput = update;
    update();
    reveal(waves);
  }

  const print = byId('print');
  if (print) {
    const petals = byId('petals');
    function update() {
      print.replaceChildren();
      byId('count').textContent = petals.value;
      add(print, 'rect', {width: 480, height: 260, fill: '#091735'});
      for (let i = 0; i < 32; i++) {
        const points = sample(320, t => {
          const a = 2 * PI * t, r = 76 + 28 * cos(petals.value*a + i*.12) + 10 * sin(3*a + i*.2);
          return [240 + r * cos(a), 130 + r * sin(a)];
        });
        line(print, points, i < 16 ? aqua : lilac, .64, .85);
      }
    }
    petals.oninput = update;
    update();
    reveal(print);
    byId('save').hidden = false;
    byId('save').onclick = () => {
      const copy = print.cloneNode(true);
      copy.removeAttribute('id');
      const svg = new XMLSerializer().serializeToString(copy);
      const url = URL.createObjectURL(new Blob([svg], {type:'image/svg+xml'}));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'tide-print-' + petals.value + '.svg';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
  }
})();
