/* Le récit au défilement. Chaque [data-scene] reçoit --p, sa progression de 0 à 1, lissée image par image ;
   toute l'animation est ensuite écrite en CSS à partir de cette seule valeur.
   data-scene="pin" ou "rail" : scène figée, --p suit la traversée de sa hauteur. Sinon : passage dans l'écran. */
(() => {
  const root = document.documentElement, all = s => [...document.querySelectorAll(s)];
  const clamp = v => Math.min(1, Math.max(0, v));
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('js');
  all('[data-par]').forEach(e => e.style.setProperty('--par', e.dataset.par));

  // Le manifeste se lit mot à mot.
  const grand = document.getElementById('grand'), mots = grand.textContent.trim().split(/\s+/);
  grand.innerHTML = mots.map((m, w) => `<span style="--w:${w}">${m}</span>`).join(' ');
  grand.style.setProperty('--count', mots.length);

  // Apparitions à l'entrée dans l'écran, et compteur des abonnés.
  const nf = new Intl.NumberFormat('fr-FR');
  function compte(el) {
    const fin = +el.dataset.count, t0 = performance.now();
    const pas = t => { const k = clamp((t - t0) / 1600); el.textContent = nf.format(Math.round(fin * (1 - (1 - k) ** 3))); if (k < 1) requestAnimationFrame(pas); };
    requestAnimationFrame(pas);
  }
  const vu = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); vu.unobserve(e.target);
    const c = e.target.querySelector('[data-count]'); if (c && !calme) compte(c);
  }), { rootMargin: '0px 0px -10% 0px' });
  all('[data-reveal]').forEach(e => vu.observe(e));

  if (calme) { root.classList.add('calme'); return; }

  const scenes = all('[data-scene]').map(el => ({ el, fige: !!el.dataset.scene, cur: null, to: 0 }));
  const galerie = document.getElementById('collection'), rail = document.getElementById('rail'), pieces = document.getElementById('pieces');
  const fil = document.getElementById('fil'), filNom = document.getElementById('filNom'), filPct = document.getElementById('filPct');
  const hero = document.getElementById('seuil'), large = matchMedia('(min-width: 900px)');
  let vh = innerHeight, raf = 0, souris = { x: 0, y: 0, cx: 0, cy: 0 }, nom = '';

  function mesure() {
    vh = innerHeight;
    root.classList.toggle('pin-rail', large.matches);
    galerie.style.height = '';
    if (large.matches) {
      const dist = Math.max(0, rail.scrollWidth - innerWidth), p = pieces.firstElementChild;
      galerie.style.height = vh + dist + 'px';
      rail.style.setProperty('--dist', dist);
      if (p) { // repères du parallaxe : --loc vaut 0 quand la pièce est au centre de l'écran
        rail.style.setProperty('--k1', (dist / p.offsetWidth).toFixed(4));
        rail.style.setProperty('--k0', ((p.offsetLeft + p.offsetWidth / 2 - innerWidth / 2) / p.offsetWidth).toFixed(4));
      }
    }
    lire();
  }

  function lire() {
    let chapitre = nom;
    const mi = vh / 2;
    for (const s of scenes) {
      if (s.el.hidden) continue;
      const r = s.el.getBoundingClientRect();
      if (!r.height) continue;
      s.to = s.fige ? clamp(-r.top / Math.max(1, r.height - vh)) : clamp((vh - r.top) / (vh + r.height));
      if (s.el.dataset.chapter && r.top <= mi && r.bottom > mi) chapitre = s.el.dataset.chapter;
    }
    const total = clamp(scrollY / Math.max(1, root.scrollHeight - vh));
    fil.style.setProperty('--scroll', total.toFixed(4));
    filPct.textContent = Math.round(total * 100);
    if (chapitre !== nom) filNom.textContent = nom = chapitre;
    if (!raf) raf = requestAnimationFrame(pas);
  }

  function pas() {
    let bouge = false;
    for (const s of scenes) {
      if (s.cur === null) s.cur = s.to;
      const d = s.to - s.cur;
      if (Math.abs(d) > .0004) { s.cur += d * .16; bouge = true; } else s.cur = s.to;
      if (s.vu !== s.cur) s.el.style.setProperty('--p', (s.vu = s.cur).toFixed(4));
    }
    const dx = souris.x - souris.cx, dy = souris.y - souris.cy;
    if (Math.abs(dx) + Math.abs(dy) > .002) {
      souris.cx += dx * .08; souris.cy += dy * .08; bouge = true;
      hero.style.setProperty('--mx', souris.cx.toFixed(3)); hero.style.setProperty('--my', souris.cy.toFixed(3));
    }
    raf = bouge ? requestAnimationFrame(pas) : 0;
  }

  addEventListener('scroll', lire, { passive: true });
  addEventListener('resize', mesure);
  addEventListener('load', mesure);
  addEventListener('hashchange', () => requestAnimationFrame(mesure));
  // Le catalogue se redessine (formule, rupture, prix) : on reprend les mesures.
  new MutationObserver(() => requestAnimationFrame(mesure)).observe(pieces, { childList: true });
  if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', e => {
    souris.x = e.clientX / innerWidth * 2 - 1; souris.y = e.clientY / innerHeight * 2 - 1;
    if (!raf) raf = requestAnimationFrame(pas);
  }, { passive: true });
  mesure();
})();
