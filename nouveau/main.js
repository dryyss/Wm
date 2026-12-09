/* Boulangerie W&M — animations. Aucune dépendance hormis Lenis (défilement adouci). */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fin = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const body = document.body;
  // hauteur d'écran de référence : figée au doigt, pour que le repli de la barre d'adresse ne fasse rien sauter
  let VH = innerHeight;

  /* ---------- Défilement adouci ---------- */
  let lenis = null;
  if (!calme && fin && window.Lenis) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1 });
    lenis.stop();
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const cible = $(a.getAttribute('href'));
      if (!cible) return;
      e.preventDefault();
      lenis.scrollTo(cible, { duration: 1.6 });
      cible.setAttribute('tabindex', '-1');
      cible.focus({ preventScroll: true });
    }));
  } else {
    document.documentElement.style.scrollBehavior = calme ? 'auto' : 'smooth';
  }

  /* ---------- Ouverture ---------- */
  const seuil = $('#seuil'), compte = $('#compte');
  const ouvrir = () => {
    seuil.classList.add('part');
    body.classList.remove('is-loading');
    lenis && lenis.start();
    setTimeout(() => seuil.classList.add('fini'), 1400);
    lancerHero();
  };
  if (calme) { ouvrir(); }
  else {
    const debut = performance.now(), duree = 1700;
    let pret = false;
    const img = $('.hero-pile img');
    const marquerPret = () => { pret = true; };
    img.complete ? marquerPret() : (img.addEventListener('load', marquerPret), img.addEventListener('error', marquerPret));
    setTimeout(marquerPret, 3500);
    const pas = t => {
      let p = borne((t - debut) / duree);
      if (!pret) p = Math.min(p, 0.9);
      const e = 1 - Math.pow(1 - p, 3);
      compte.textContent = String(Math.round(e * 100)).padStart(2, '0');
      seuil.style.setProperty('--reste', 100 - e * 100);
      p < 1 ? requestAnimationFrame(pas) : setTimeout(ouvrir, 220);
    };
    requestAnimationFrame(pas);
  }

  /* ---------- Héro : cadre qui change de pièce ---------- */
  const pile = $$('#heroPile img'), heroNom = $('#heroNom');
  let rang = 0, minuterie = null, enPause = calme;
  const pause = $('#heroPause'), suite = $('#heroSuite');
  const suivante = (sens = 1) => {
    const avant = pile[rang];
    rang = (rang + sens + pile.length) % pile.length;
    const apres = pile[rang];
    pile.forEach(i => i.classList.remove('sous'));
    avant.classList.add('sous'); avant.classList.remove('on');
    avant.style.zIndex = 1; apres.style.zIndex = 2;
    apres.classList.add('on');
    heroNom.textContent = apres.dataset.nom;
  };
  function arreterHero() { clearInterval(minuterie); minuterie = null; }
  function lancerHero() {
    if (calme || enPause || minuterie !== null || document.hidden) return;
    minuterie = setInterval(() => { if ($('.hero').getBoundingClientRect().bottom > VH*.25) suivante(); }, 6800);
  }
  function reglerLecture(stop) {
    enPause = stop;
    arreterHero();
    pause.textContent = stop ? 'Reprendre' : 'Pause';
    pause.setAttribute('aria-label',stop ? 'Reprendre le défilement' : 'Mettre le défilement en pause');
    if (!stop) lancerHero();
  }
  pause.hidden = calme;
  pause.addEventListener('click',() => reglerLecture(!enPause));
  const choisir = sens => {reglerLecture(true); suivante(sens);};
  suite.addEventListener('click',() => choisir(1));
  document.addEventListener('visibilitychange',() => document.hidden ? arreterHero() : lancerHero());
  const tirage = $('#heroCadre');
  let depart = null;
  tirage.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || !e.isPrimary) return;
    depart = [e.pointerId,e.clientX,e.clientY];
    tirage.setPointerCapture(e.pointerId);
  });
  tirage.addEventListener('pointercancel',() => { depart = null; });
  tirage.addEventListener('pointerup', e => {
    if (!depart || depart[0] !== e.pointerId) return;
    const dx=e.clientX-depart[1],dy=e.clientY-depart[2]; depart=null;
    if (Math.abs(dx)>32 && Math.abs(dx)>1.4*Math.abs(dy)) choisir(dx<0 ? 1 : -1);
  });

  /* ---------- État d'ouverture (lundi-samedi, 6 h - 21 h, heure de Paris) ---------- */
  (() => {
    const parts = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'short', hour: 'numeric', hour12: false }).formatToParts(new Date());
    const jour = parts.find(p => p.type === 'weekday').value;
    const heure = +parts.find(p => p.type === 'hour').value;
    const dimanche = jour.startsWith('dim');
    const ouvert = !dimanche && heure >= 6 && heure < 21;
    const pastille = $('#pastille'), etat = $('#etat'), vivant = $('#vivant');
    pastille.className = ouvert ? 'ouvert' : 'ferme';
    $('#etatCourt').textContent = ouvert ? 'Ouvert' : 'Fermé';
    etat.textContent = ouvert ? 'Ouvert jusqu’à 21 h' : (dimanche || (jour.startsWith('sam') && heure >= 21) ? 'Fermé · retour lundi 6 h' : 'Fermé · ouvre à 6 h');
    vivant.textContent = ouvert ? 'Ouvert en ce moment' : 'Fermé pour l’instant';
    vivant.classList.toggle('ouvert', ouvert);
  })();

  /* ---------- Révélations à l'entrée dans l'écran ---------- */
  const vue = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('vu');
    vue.unobserve(e.target);
    $$('[data-compte]', e.target).forEach(compter);
  }), { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
  $$('[data-voir],[data-lignes]').forEach(el => vue.observe(el));

  function compter(el) {
    const but = +el.dataset.compte;
    if (calme) return;
    const t0 = performance.now();
    const pas = t => {
      const p = borne((t - t0) / 1600), e = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(but * e);
      p < 1 && requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  }

  /* ---------- Couleurs : chaque section a son fond, le héro et la galerie prennent celle du fruit affiché ---------- */
  const TONS = { nuit: ['#14120f', '#f2eee5'], jour: ['#f2eee5', '#17140f'], pistache: ['#b9cf7a', '#14120f'], mangue: ['#f2a30f', '#14120f'] };
  const themes = $$('[data-theme]');
  let tonActuel = '', zoneActuelle = '';
  const melanger = (a,b,p) => {
    const canal = (s,i) => parseInt(s.slice(i,i+2),16);
    return '#' + [1,3,5].map(i=>Math.round(mix(canal(a,i),canal(b,i),p)).toString(16).padStart(2,'0')).join('');
  };
  // Les centres des tirages servent de repères. Entre deux, la couleur suit
  // le doigt (ou le scroll) au lieu de basculer au franchissement d'un seuil.
  const gamme = () => {
    const centre = innerWidth/2;
    let precedent = null;
    for (const el of gammes) {
      const r=el.getBoundingClientRect(), x=r.left+r.width/2;
      const c=el.dataset.c || TONS.jour[0], e=el.dataset.e || TONS.jour[1];
      if (x>=centre) {
        if (!precedent) return [c,e];
        const q=borne((centre-precedent.x)/Math.max(1,x-precedent.x)), p=q*q*(3-2*q);
        const fond=melanger(precedent.c,c,p);
        if (precedent.e===e) return [fond,e];
        const lumiere=[1,3,5].map(i=>parseInt(fond.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
        return [fond,.2126*lumiere[0]+.7152*lumiere[1]+.0722*lumiere[2]>.18 ? TONS.nuit[0] : TONS.nuit[1]];
      }
      precedent={x,c,e};
    }
    return TONS.jour;
  };
  const majTheme = () => {
    const milieu = VH * 0.55;
    // hors de toute section (pied de page), on garde le ton de la dernière traversée
    let t = zoneActuelle || 'nuit';
    for (const s of themes) { const r = s.getBoundingClientRect(); if (r.top <= milieu && r.bottom > milieu) { t = s.dataset.theme; break; } }
    let ton = TONS[t];
    if (t === 'hero') ton = [pile[rang].dataset.c, pile[rang].dataset.e];
    else if (t === 'pieces') ton = gamme();
    else if (t === 'vitrine') { const l = ligneActive || lignes[0]; ton = [l.dataset.c, l.dataset.e]; }
    body.classList.toggle('suit-galerie',t==='pieces' && zoneActuelle==='pieces');
    if (t !== zoneActuelle) {
      body.classList.toggle('suit-vitrine', t === 'vitrine');
      // sur les aplats francs, le texte secondaire reprend l'encre pleine (contraste AA)
      body.classList.toggle('ton-vif', t === 'vitrine' || t === 'pistache' || t === 'mangue');
    }
    zoneActuelle=t;
    const cle = ton.join();
    if (cle === tonActuel) return;
    tonActuel = cle;
    body.style.setProperty('--fond', ton[0]);
    body.style.setProperty('--encre', ton[1]);
  };


  /* ---------- Bandeau : vitesse liée au défilement ---------- */
  const rangs = $$('.bande-rang').map(r => {
    const piste = $('.bande-piste', r);
    for (let i = 0; i < 2; i++) r.append(piste.cloneNode(true));
    return { el: r, pistes: $$('.bande-piste', r), sens: +r.dataset.sens, x: 0, l: 0 };
  });
  const mesurerBande = () => rangs.forEach(r => { r.l = r.pistes[0].offsetWidth; });

  /* ---------- Galerie horizontale ---------- */
  const pieces = $('#pieces'), piste = $('#piecesPiste'), fond = $('#piecesFond');
  const cartes = $$('.piece', piste), barre = $('#piecesBarre'), pNum = $('#piecesNum');
  const tirages = cartes.map(c => $('img', c)), fixe = $('.pieces-fixe');
  const gammes = [...piste.children];
  let course = 0, natif = false, palier = 0;
  const mesurerPieces = () => {
    natif = calme;
    pieces.classList.toggle('natif', natif);
    $('.glisse', piste).firstChild.textContent = natif ? 'Faites glisser ' : 'Continuez de défiler ';
    if (natif) { pieces.style.height = ''; piste.style.transform = ''; return; }
    course = Math.max(0, piste.scrollWidth - innerWidth);
    // sur téléphone, l'intro reste posée un instant une fois la galerie épinglée, avant que la piste ne parte
    palier = innerWidth <= 700 ? Math.round(innerHeight * .32) : 0;
    pieces.style.height = `${course + palier + innerHeight}px`;
  };
  const majPieces = () => {
    if (natif) return;
    const r = pieces.getBoundingClientRect();
    const p = borne((-r.top - palier) / course);
    const x = -p * course;
    piste.style.transform = `translate3d(${x}px,0,0)`;
    fond.style.transform = `translate3d(${-p * 38}vw,0,0)`;
    barre.style.transform = `scaleX(${p})`;
    const centre = innerWidth / 2;
    let proche = 0, dmin = 1e9;
    cartes.forEach((c, i) => {
      const cx = c.offsetLeft + c.offsetWidth / 2 + x;
      const d = (cx - centre) / innerWidth;
      if (Math.abs(d) < 1.2) tirages[i].style.transform = `translate3d(${d * -9}%,0,0)`;
      if (Math.abs(d) < dmin) { dmin = Math.abs(d); proche = i; }
    });
    const txt = String(proche + 1).padStart(2, '0');
    if (pNum.textContent !== txt) pNum.textContent = txt;
  };

  // à la souris, la galerie se tire comme au doigt : glisser vers la gauche (ou vers le haut) fait avancer la page.
  // Un vrai glisser (plus de 6 px) annule le clic sur la fiche relâchée.
  if (fin) {
    let tire = null;
    const viser = y => lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y);
    fixe.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || natif) return;
      tire = { x: e.clientX, y: e.clientY, depart: scrollY, bouge: false };
      fixe.classList.add('tire');
    });
    addEventListener('pointermove', e => {
      if (!tire) return;
      const dx = e.clientX - tire.x, dy = e.clientY - tire.y;
      if (!tire.bouge && Math.hypot(dx, dy) > 6) tire.bouge = true;
      if (tire.bouge) { e.preventDefault(); viser(tire.depart - dx * 1.4 - dy); }
    });
    const lacher = () => {
      if (!tire) return;
      const bouge = tire.bouge; tire = null; fixe.classList.remove('tire');
      if (!bouge) return;
      // le clic qui suit immédiatement le relâcher est annulé ; s'il n'y en a pas, la garde est retirée
      const garde = ev => { ev.preventDefault(); ev.stopPropagation(); };
      fixe.addEventListener('click', garde, { capture: true, once: true });
      setTimeout(() => fixe.removeEventListener('click', garde, { capture: true }), 0);
    };
    addEventListener('pointerup', lacher); addEventListener('pointercancel', lacher);
    fixe.addEventListener('dragstart', e => e.preventDefault());
  }

  // au clavier, la fiche qui prend le focus est ramenée au centre de la galerie épinglée
  fixe.addEventListener('scroll', () => { if (!natif && fixe.scrollLeft) fixe.scrollLeft = 0; });
  piste.addEventListener('focusin', e => {
    const c = e.target.closest('.piece');
    if (!c || natif || !e.target.matches(':focus-visible')) return;
    fixe.scrollLeft = 0;
    const cible = pieces.offsetTop + palier + borne(c.offsetLeft + c.offsetWidth / 2 - innerWidth / 2, 0, course);
    lenis ? lenis.scrollTo(cible, { immediate: true }) : scrollTo({ top: cible, behavior: 'auto' });
  });

  /* ---------- Comparateur de découpe ---------- */
  const compar = $('#compar'), plage = $('#comparPlage'), poignee = $('.compar-trait b', compar);
  let joue = false, comparL = 0, coupeV = 100, coupePose = -1;
  const poser = v => {
    const w = comparL || compar.offsetWidth, x = w * v / 100, m = 34;
    compar.style.setProperty('--p', `${v}%`);
    poignee.style.left = `${Math.min(w - m, Math.max(m, x)) - x}px`;
  };
  plage.addEventListener('input', () => { joue = true; poser(plage.value); });
  if (calme) { plage.value = 50; }
  // tant que personne n'a touché au trait, c'est le défilement qui ouvre la pomme
  const majCoupe = y => {
    if (joue) return;
    const c = (scene.compar - y) / VH;
    if (c < -.7 || c > 1.7) return;
    const p = borne((.82 - c) / .52), cible = mix(100, 40, p * p * (3 - 2 * p));
    coupeV = lenis ? cible : mix(coupeV, cible, .2);
    if (Math.abs(coupeV - coupePose) < .04) return;
    coupePose = coupeV; plage.value = coupeV; poser(coupeV);
  };

  /* ---------- Vitrine : la ligne au centre de l'écran est active, sa photo et sa couleur suivent ---------- */
  const apercu = $('#apercu'), apercuPile = $('#apercuPile'), index = $('#index');
  const lignes = $$('li', index), vues = new Map();
  const large = matchMedia('(min-width:1001px)');
  let ligneActive = null, survol = null, centres = [];
  const montrer = li => {
    let vue = vues.get(li);
    const avant = $('img.on', apercuPile);
    if (!vue) { vue = new Image(); vue.alt = ''; vue.src = $('img', li).getAttribute('src'); apercuPile.append(vue); vues.set(li, vue); }
    if (vue === avant) return;
    vues.forEach(i => { i.classList.remove('sous', 'on'); i.style.zIndex = 0; });
    if (avant) { avant.classList.add('sous'); avant.style.zIndex = 1; }
    vue.dataset.sens = avant && lignes.indexOf(li) < +avant.dataset.rang ? 'haut' : 'bas';
    vue.dataset.rang = lignes.indexOf(li);
    vue.style.zIndex = 2;
    void vue.offsetWidth;
    vue.classList.add('on');
  };
  const activer = li => {
    if (!li) return;
    if (li !== ligneActive) {
      ligneActive && ligneActive.classList.remove('centre');
      li.classList.add('centre'); ligneActive = li;
    }
    if (large.matches && vues.get(li) !== $('img.on', apercuPile)) montrer(li);
  };
  if (fin) {
    lignes.forEach(li => li.addEventListener('mouseenter', () => { survol = li; }));
    index.addEventListener('mouseleave', () => { survol = null; });
  }
  const majLignes = y => {
    const haut = scene.index - y;
    if (haut > VH * 1.2 || haut + scene.indexH < -VH * .2) return;
    let proche = survol;
    if (!proche) {
      const mi = y + VH * .5; let dmin = 1e9;
      centres.forEach((c, i) => { const d = Math.abs(c - mi); if (d < dmin) { dmin = d; proche = lignes[i]; } });
    }
    activer(proche);
  };

  /* ---------- Curseur, aimants, parallaxe à la souris ---------- */
  const curseur = $('#curseur'), bulle = curseur.firstElementChild;
  const souris = { x: innerWidth / 2, y: innerHeight / 2, cx: innerWidth / 2, cy: innerHeight / 2, nx: 0, ny: 0, lx: 0, ly: 0 };
  const ap = { r: 0, y: 0 };
  if (fin) {
    addEventListener('pointermove', e => {
      souris.x = e.clientX; souris.y = e.clientY;
      souris.nx = e.clientX / innerWidth - .5; souris.ny = e.clientY / innerHeight - .5;
      curseur.classList.remove('dehors');
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => curseur.classList.add('dehors'));
    document.addEventListener('pointerover', e => {
      const z = e.target.closest('#compar,.pieces-fixe,a,button');
      curseur.classList.remove('lien', 'mot'); bulle.textContent = '';
      if (!z) return;
      if (z.id === 'compar') { curseur.classList.add('mot'); bulle.textContent = 'Glisser'; }
      else if (z.matches('.piece a')) { curseur.classList.add('mot'); bulle.textContent = 'Voir'; }
      else if (z.matches('.pieces-fixe')) { if (!natif) { curseur.classList.add('mot'); bulle.textContent = 'Défiler'; } }
      else curseur.classList.add('lien');
    });
    if (!calme) $$('[data-aimant]').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        b.style.transition = 'transform .2s ease-out, color .5s, border-color .5s';
        b.style.transform = `translate(${dx * .28}px,${dy * .4}px)`;
        b.firstElementChild.style.transform = `translate(${dx * .1}px,${dy * .14}px)`;
      });
      b.addEventListener('pointerleave', () => {
        b.style.transition = 'transform .9s cubic-bezier(.16,1,.3,1), color .5s, border-color .5s';
        b.style.transform = ''; b.firstElementChild.style.transform = '';
      });
    });
  }

  /* ---------- Parallaxes ---------- */
  const cadre = $('#heroCadre'), sats = $$('.hero-sat'), hero = $('.hero');
  const glisses = $$('[data-glisse]'), eventail = $('#eventail'), tete = $('#tete');
  const pileEl = $('#heroPile'), contour = $('.hero-titre .contour');
  const aplat = $('.apercu-aplat');
  const heroL1 = $$('.hero-titre .l1'), heroL2 = $('.hero-titre .l2');
  const racine = document.documentElement;
  let vitPosee = 0, heroEcarte = false;
  let dernierY = scrollY, vitesse = 0, teteCachee = false, dernierT = 0;

  // Calques au défilement : data-para="x,y,r[,b]" (x en vw, y en part d'écran, r en degrés, par unité de progression ;
  // b = progression comptée depuis la fin de page). data-para-m remplace ces valeurs sous 1000 px.
  // Les positions sont mesurées une fois (hors transformations), la boucle ne lit plus que scrollY.
  const etroit = matchMedia('(max-width:1000px)');
  // sur téléphone, les calques se déplacent plus franchement (les rotations restent celles prévues)
  const AMPLI_M = 1.6;
  const paras = calme ? [] : $$('[data-para],[data-para-m]').map(el => ({ el, d: null }));
  const scene = { compar: 0, index: 0, indexH: 0, ev: 0, evH: 0, page: 0 };
  const ev = { o: -1, t: 0 };
  const hautDoc = el => { let y = 0; for (; el; el = el.offsetParent) y += el.offsetTop; return y; };
  const mesurerScenes = () => {
    scene.page = document.documentElement.scrollHeight;
    paras.forEach(p => {
      const brut = (etroit.matches && p.el.dataset.paraM) || p.el.dataset.para || '';
      const [x = 0, y = 0, r = 0, b] = brut.split(',');
      const a = etroit.matches && p.el.dataset.paraM ? AMPLI_M : 1;
      p.x = x * a; p.y = y * a; p.r = +r; p.fin = b === 'b';
      p.actif = !!brut && p.el.offsetParent !== null;
      if (!p.actif) { p.el.style.translate = ''; p.el.style.rotate = ''; p.d = null; return; }
      p.h = p.el.offsetHeight; p.c = hautDoc(p.el) + p.h / 2;
    });
    comparL = compar.offsetWidth; scene.compar = hautDoc(compar) + compar.offsetHeight / 2;
    poser(+plage.value); coupePose = -1;
    scene.index = hautDoc(index); scene.indexH = index.offsetHeight;
    centres = lignes.map(li => hautDoc(li) + li.offsetHeight / 2);
    scene.ev = hautDoc(eventail); scene.evH = eventail.offsetHeight;
  };
  const majParas = y => {
    const mi = y + VH / 2, vw = largeur / 100;
    for (const p of paras) {
      if (!p.actif) continue;
      let d;
      if (p.fin) d = borne((scene.page - y - VH) / VH - .08);
      else {
        d = (p.c - mi) / VH;
        const lim = .8 + p.h / (2 * VH);
        if (d > lim || d < -lim) { p.d = null; continue; }
      }
      // sans Lenis (au doigt), on lisse la valeur pour que le calque flotte au lieu de trembler
      p.d = p.d === null || lenis ? d : mix(p.d, d, .18);
      if (p.x || p.y) p.el.style.translate = `${(p.x * p.d * vw).toFixed(1)}px ${(p.y * p.d * VH).toFixed(1)}px`;
      if (p.r) p.el.style.rotate = `${(p.r * p.d).toFixed(2)}deg`;
    }
  };
  const majEventail = y => {
    const haut = scene.ev - y;
    if (haut > VH * 1.3 || haut + scene.evH < -VH * .3) return;
    const o = borne((VH * .98 - haut) / (VH * .78), 0, 1.12), t = borne((haut + scene.evH / 2 - VH / 2) / VH, -1, 1);
    const prem = ev.o < 0;
    ev.o = prem || lenis ? o : mix(ev.o, o, .18); ev.t = prem || lenis ? t : mix(ev.t, t, .18);
    eventail.style.setProperty('--o', ev.o.toFixed(3));
    eventail.style.setProperty('--t', ev.t.toFixed(3));
  };

  let largeur = innerWidth;
  const mesurer = () => { VH = innerHeight; largeur = innerWidth; mesurerBande(); mesurerPieces(); mesurerScenes(); };
  // au doigt, la barre d'adresse change la hauteur en défilant : on ne remesure que si la largeur change
  addEventListener('resize', () => { if (fin || innerWidth !== largeur) mesurer(); });
  addEventListener('load', mesurer);
  document.fonts && document.fonts.ready.then(mesurer);
  mesurer();
  // si la hauteur de la page bouge (image tardive, police), les repères sont repris
  let hCorps = body.offsetHeight;
  window.ResizeObserver && new ResizeObserver(() => { if (Math.abs(body.offsetHeight - hCorps) > 2) { hCorps = body.offsetHeight; mesurerScenes(); } }).observe(body);

  /* ---------- Boucle ---------- */
  const boucle = t => {
    lenis && lenis.raf(t);
    const k = dernierT ? Math.min(3, (t - dernierT) / 16.7) : 1; dernierT = t;
    tete.classList.toggle('fond', scrollY > 80);
    const y = scrollY, dy = y - dernierY; dernierY = y;
    vitesse = mix(vitesse, dy, .12);

    // en-tête : se retire en descendant, revient en remontant
    if (y > VH * .6 && dy > 2 && !teteCachee) { tete.classList.add('cache-haut'); teteCachee = true; }
    else if ((dy < -2 || y < 80) && teteCachee) { tete.classList.remove('cache-haut'); teteCachee = false; }

    if (!calme) {
      souris.lx = mix(souris.lx, souris.nx, .06); souris.ly = mix(souris.ly, souris.ny, .06);
      souris.cx = mix(souris.cx, souris.x, .22); souris.cy = mix(souris.cy, souris.y, .22);
      curseur.style.transform = `translate3d(${souris.cx}px,${souris.cy}px,0)`;

      if (y < VH * 1.1) {
        const p = y / VH;
        cadre.style.transform = `translate3d(${souris.lx * -12}px,${souris.ly * -9 + p * VH * .055}px,0) rotate(${souris.lx * 1.8}deg)`;
        sats.forEach(s => {
          const k = +s.dataset.prof;
          s.style.transform = `translate3d(${souris.lx * 22 * k}px,${souris.ly * 18 * k - p * VH * .07 * Math.abs(k)}px,0)`;
        });
        // téléphone : le titre s'écarte de part et d'autre de la photo, qui grossit en montant
        if (etroit.matches) {
          const q = borne(p * 1.4), e = q * q;
          heroL1.forEach(l => { l.style.translate = `${(-e * 55).toFixed(2)}vw ${(-q * 9).toFixed(2)}vh`; });
          heroL2.style.translate = `${(e * 55).toFixed(2)}vw ${(q * 6).toFixed(2)}vh`;
          cadre.style.transform += ` scale(${(1 + q * .14).toFixed(3)})`;
          heroEcarte = true;
        }
      }
      if (heroEcarte && !etroit.matches) {
        heroL1.forEach(l => { l.style.translate = ''; }); heroL2.style.translate = ''; heroEcarte = false;
      }
      // téléphone : les photos se déforment avec la vitesse du défilement
      if (etroit.matches) {
        const v = borne(vitesse * -.35, -6, 6);
        if (Math.abs(v - vitPosee) > .05) { vitPosee = Math.abs(v) < .05 ? 0 : v; racine.style.setProperty('--vit', `${vitPosee.toFixed(2)}deg`); }
      }

      rangs.forEach(r => {
        if (!r.l) return;
        r.x -= (0.7 * k + Math.abs(vitesse) * .22) * r.sens * (vitesse < -1 ? -1 : 1);
        r.x = ((r.x % r.l) + r.l) % r.l;
        const tx = -r.x;
        r.pistes.forEach(p => { p.style.transform = `translate3d(${tx}px,0,0) skewX(${borne(vitesse * -.12, -7, 7)}deg)`; });
      });

      glisses.forEach(g => {
        const r = g.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > VH * 1.2) return;
        const d = (r.top + r.height / 2 - VH / 2) / VH;
        g.style.translate = `0 ${d * +g.dataset.glisse * -100}%`;
      });

      majParas(y);
      majCoupe(y);
      majEventail(y);

      // scène de la vitrine (grand écran) : la photo penche avec la vitesse, l'aplat part à contresens
      if (large.matches && ligneActive && (Math.abs(vitesse) > .05 || Math.abs(ap.r) > .02)) {
        ap.r = mix(ap.r, borne(vitesse * .22, -7, 7), .1);
        ap.y = mix(ap.y, borne(vitesse * -1.1, -46, 46), .1);
        apercuPile.style.transform = `translate3d(0,${ap.y.toFixed(1)}px,0) rotate(${ap.r.toFixed(2)}deg)`;
        aplat.style.transform = `translate3d(0,${(ap.y * -1.4).toFixed(1)}px,0) rotate(${(ap.r * -1.6).toFixed(2)}deg)`;
      }
    }

    if (y < VH) {
      const rc = pileEl.getBoundingClientRect(), rl = contour.getBoundingClientRect();
      contour.style.clipPath = `inset(${Math.max(0, rc.top - rl.top)}px ${Math.max(0, rl.right - rc.right)}px ${Math.max(0, rl.bottom - rc.bottom)}px ${Math.max(0, rc.left - rl.left)}px)`;
    }
    majLignes(y);
    majPieces();
    majTheme();
    requestAnimationFrame(boucle);
  };
  requestAnimationFrame(boucle);
})();
