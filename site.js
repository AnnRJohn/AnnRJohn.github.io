/* Everything here is optional: the site still reads fine without JavaScript. */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const make = (tag, props = {}) => Object.assign(document.createElement(tag), props);

  /* ---------- Light and dark switch ---------- */
  const root = document.documentElement;
  const dark = () => root.dataset.theme !== 'light'; // dark unless the visitor picks light
  const theme = make('button', { type: 'button', className: 'theme' });
  const label = () => { theme.textContent = dark() ? '☀️ Light' : '🌙 Dark'; theme.setAttribute('aria-label', dark() ? 'Switch to light colors' : 'Switch to dark colors'); };
  theme.onclick = () => { root.dataset.theme = dark() ? 'light' : 'dark'; try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {} label(); };
  label();
  ($('.nav .wrap') || document.body).append(theme);

  /* ---------- Menu, sections that appear on scroll, back to top ---------- */
  root.classList.add('js');
  const bar0 = $('.nav');
  const up = make('button', { type: 'button', className: 'top', hidden: true, textContent: '↑ Top' });
  up.setAttribute('aria-label', 'Back to top');
  up.onclick = () => { scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); $('.brand').focus({ preventScroll: true }); };
  document.body.append(up);
  const spots = $$('.nav nav a').map(a => [a, a.getAttribute('href').startsWith('#') && $(a.getAttribute('href'))]).filter(x => x[1]);
  const onScroll = () => {
    if (bar0) bar0.classList.toggle('stuck', scrollY > 8);
    up.hidden = scrollY < innerHeight;
    let on = null;
    spots.forEach(([a, s]) => { if (s.getBoundingClientRect().top < innerHeight * .4) on = a; });
    if (spots.length && innerHeight + scrollY >= root.scrollHeight - 4) on = spots[spots.length - 1][0];
    spots.forEach(([a]) => a === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    reveals.forEach(r => io.observe(r));
  } else reveals.forEach(r => r.classList.add('seen'));

  /* ---------- Filter projects by skill ---------- */
  const gallery = $('.gallery');
  if (gallery) {
    const cards = $$('.card', gallery);
    const alias = { 'SMART on FHIR': 'FHIR' };
    const skillsOf = c => $$('.tags li', c).map(t => alias[t.dataset.name || t.textContent] || t.dataset.name || t.textContent);
    const map = new Map(cards.map(c => [c, skillsOf(c)]));
    const count = s => cards.filter(c => map.get(c).includes(s)).length;
    const main = ['Python', 'Excel', 'Tableau', 'Power BI', 'Healthcare', 'Finance', 'Machine Learning', 'Data Visualization'].filter(count);
    const bar = make('div', { className: 'filters' });
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Filter projects by skill');
    const status = make('p', { className: 'status' });
    status.setAttribute('role', 'status');
    let current = '';

    const paint = () => {
      cards.forEach(c => { c.hidden = !!current && !map.get(c).includes(current); });
      $$('[data-skill]').forEach(b => b.setAttribute('aria-pressed', b.dataset.skill === current));
      const extra = $('.extra', bar);
      if (extra) extra.remove();
      if (current && !main.includes(current)) bar.append(chip(current, 'extra'));
      const n = cards.filter(c => !c.hidden).length;
      status.textContent = current ? `Showing ${n} ${n === 1 ? 'project' : 'projects'} with ${current}` : `Showing all ${n} projects`;
    };
    const pick = (skill, jump) => {
      current = skill === current && !jump ? '' : skill;
      if (document.startViewTransition && !calm.matches) document.startViewTransition(paint); else paint();
      if (jump) $('#work').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' });
    };
    function chip(skill, cls = '') {
      const b = make('button', { type: 'button', className: ('chip ' + cls).trim(), textContent: skill || 'All' });
      b.dataset.skill = skill;
      b.setAttribute('aria-pressed', skill === current);
      b.onclick = () => pick(skill);
      return b;
    }
    bar.append(chip(''), ...main.map(s => chip(s)));
    gallery.before(bar, status);
    cards.forEach((c, i) => { c.style.viewTransitionName = 'card-' + i; });

    /* Skills with a matching project become buttons that filter the gallery */
    $$('.skills li').forEach(li => {
      const skill = li.textContent, n = count(skill);
      if (!n) return;
      const b = make('button', { type: 'button' });
      b.append(make('span', { textContent: skill }), make('span', { className: 'n', textContent: `See ${n} ${n === 1 ? 'project' : 'projects'}` }));
      b.onclick = () => pick(skill, true);
      li.classList.add('linked');
      li.replaceChildren(b);
    });
    paint();
  }

  /* ---------- Bike chart: switch what it compares ---------- */
  const bike = $('[data-chart="bike"]');
  if (bike) {
    const views = {
      Commute: ['by commute', [['Under 1 mile', 200, 366], ['1–2 miles', 77, 169], ['2–5 miles', 95, 162], ['5–10 miles', 76, 192], ['Over 10', 33, 111]]],
      Age: ['by age', [['Under 31', 39, 110], ['31 to 54', 383, 701], ['55 and over', 59, 189]]],
      Cars: ['by cars owned', [['No cars', 151, 247], ['1 car', 152, 267], ['2 cars', 124, 342], ['3 cars', 33, 85], ['4 cars', 21, 59]]]
    };
    const title = $('strong', bike), list = $('.bars', bike);
    const tabs = make('div', { className: 'switch' });
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Compare bike buyers by');
    const show = name => {
      const [text, rows] = views[name], low = Math.min(...rows.map(r => r[1] / r[2]));
      title.textContent = 'Share who bought a bike, ' + text;
      list.replaceChildren(...rows.map(([l, b, t]) => {
        const li = make('li', { className: b / t === low ? 'hot' : '' }), track = make('span', { className: 'track' }), i = make('i');
        const pct = Math.round(b / t * 100);
        i.style.setProperty('--w', (b / t / .65 * 100).toFixed(1) + '%');
        li.dataset.tip = `${b} of ${t} customers bought a bike`;
        track.append(i, make('b', { textContent: pct + '%' }));
        li.append(make('span', { textContent: l }), track);
        return li;
      }));
      $$('button', tabs).forEach(b => b.setAttribute('aria-pressed', b.textContent === name));
    };
    Object.keys(views).forEach(n => tabs.append(make('button', { type: 'button', textContent: n, onclick: () => show(n) })));
    bike.prepend(tabs);
    show('Commute');
  }

  /* ---------- Escape timeline: read any year ---------- */
  const years = $('.years');
  if (years) {
    const per = {};
    $$('rect', years).forEach(r => {
      const [y, v] = $('title', r).textContent.split(':').map(Number);
      per[y] = v; r.dataset.y = y; $('title', r).remove();
    });
    const plot = years.closest('.plot'), out = $('strong', plot), base = out.textContent;
    const slider = make('input', { type: 'range', min: 1971, max: 2020, value: 1986, className: 'year' });
    slider.setAttribute('aria-label', 'Year');
    const set = y => {
      const n = per[y] || 0;
      const say = `${y}: ${n || 'no'} escape ${n === 1 ? 'attempt' : 'attempts'}`;
      out.textContent = say; slider.value = y; slider.setAttribute('aria-valuetext', say);
      $$('rect', years).forEach(r => r.classList.toggle('dim', +r.dataset.y !== y));
    };
    const clear = () => { out.textContent = base; $$('.dim', years).forEach(r => r.classList.remove('dim')); };
    slider.oninput = () => set(+slider.value);
    slider.onblur = clear;
    years.addEventListener('pointermove', e => { const b = years.getBoundingClientRect(); set(Math.max(1971, Math.min(2020, 1971 + Math.floor((e.clientX - b.left) / b.width * 50)))); });
    years.addEventListener('pointerleave', () => { if (document.activeElement !== slider) clear(); });
    years.after(slider);
    plot.classList.add('live');
  }

  /* ---------- Tooltips on bars ---------- */
  const tip = make('div', { className: 'tip', hidden: true });
  document.body.append(tip);
  document.addEventListener('pointermove', e => {
    const t = e.target.closest && e.target.closest('[data-tip]');
    tip.hidden = !t;
    if (!t) return;
    tip.textContent = t.dataset.tip;
    tip.style.left = Math.max(8, Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8)) + 'px';
    tip.style.top = e.clientY - tip.offsetHeight - 12 + 'px';
  });

  /* ---------- Case study pages ---------- */
  const study = $('main.study');
  if (study) {
    /* Contents list that follows along */
    const heads = $$('h2', study).filter(h => !h.closest('.summary'));
    const nav = make('nav', { className: 'toc' });
    nav.setAttribute('aria-label', 'On this page');
    heads.forEach((h, i) => { h.id = h.id || 'part-' + (i + 1); nav.append(make('a', { href: '#' + h.id, textContent: h.textContent.replace(/^\d+\.\s*/, '').split(':')[0] })); });
    document.body.append(nav);
    const mark = () => {
      let on = 0;
      heads.forEach((h, i) => { if (h.getBoundingClientRect().top < innerHeight * .35) on = i; });
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) on = heads.length - 1;
      $$('a', nav).forEach((a, i) => i === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    };
    addEventListener('scroll', mark, { passive: true });
    mark();

    /* Click a chart to enlarge it */
    const box = make('dialog', { className: 'zoom' });
    box.setAttribute('aria-label', 'Enlarged chart');
    const big = make('img'), close = make('button', { type: 'button', textContent: 'Close', onclick: () => box.close() });
    box.append(close, big);
    box.onclick = e => { if (e.target === box) box.close(); };
    document.body.append(box);
    $$('figure > img', study).forEach(img => {
      const b = make('button', { type: 'button', className: 'enlarge' });
      b.setAttribute('aria-label', 'Enlarge: ' + img.alt);
      img.replaceWith(b); b.append(img);
      b.onclick = () => { big.src = img.src; big.alt = img.alt; box.showModal(); };
    });
  }

  /* ---------- Wildlife: compare the two model runs ---------- */
  const model = $('[data-model]');
  if (model) {
    const runs = [
      { name: 'Run 1: default', acc: '94.25%', hit: 1484, miss: 2470, alarm: 849 },
      { name: 'Run 2: adjusted', acc: '83.39%', hit: 3231, miss: 723, alarm: 8581 }
    ];
    const f = n => n.toLocaleString('en-US');
    const tabs = make('div', { className: 'switch' });
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Model run');
    const grid = make('div', { className: 'dots' });
    grid.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 100; i++) grid.append(make('i'));
    const text = make('p');
    text.setAttribute('role', 'status');
    const show = k => {
      const r = runs[k], pct = Math.round(r.hit / (r.hit + r.miss) * 100);
      $$('i', grid).forEach((d, i) => d.classList.toggle('on', i < pct));
      text.innerHTML = `<strong>Catches ${pct} of every 100 damaging strikes.</strong> It finds ${f(r.hit)} and misses ${f(r.miss)}, with ${f(r.alarm)} false alarms. Overall accuracy is ${r.acc}.`;
      $$('button', tabs).forEach((b, i) => b.setAttribute('aria-pressed', i === k));
    };
    runs.forEach((r, k) => tabs.append(make('button', { type: 'button', textContent: r.name, onclick: () => show(k) })));
    model.append(make('h3', { textContent: 'Compare the two runs' }), tabs, grid, text);
    show(0);
  }
})();
