/* Boulangerie W&M — animations. Aucune dépendance hormis Lenis (défilement adouci). */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fin = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const body = document.body;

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
    minuterie = setInterval(() => { if ($('.hero').getBoundingClientRect().bottom > innerHeight*.25) suivante(); }, 6800);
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
    void 0;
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
  const TONS = { nuit: ['#14120f', '#f2eee5'], jour: ['#f2eee5', '#17140f'] };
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
    const milieu = innerHeight * 0.55;
    let t = 'nuit';
    for (const s of themes) { const r = s.getBoundingClientRect(); if (r.top <= milieu && r.bottom > milieu) { t = s.dataset.theme; break; } }
    let ton = TONS[t];
    if (t === 'hero') ton = [pile[rang].dataset.c, pile[rang].dataset.e];
    else if (t === 'pieces') ton = gamme();
    body.classList.toggle('suit-galerie',t==='pieces' && zoneActuelle==='pieces');
    zoneActuelle=t;
    const cle = ton.join();
    if (cle === tonActuel) return;
    tonActuel = cle;
    body.style.setProperty('--fond', ton[0]);
    body.style.setProperty('--encre', ton[1]);
  };

  /* ---------- Manifeste : les mots s'allument au fil du défilement ---------- */
  const manifeste = $('#manifeste');
  const morceaux = [];
  [...manifeste.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(m => {
        if (!m.trim()) { frag.append(m); return; }
        const s = document.createElement('span'); s.className = 'mot'; s.textContent = m; frag.append(s); morceaux.push(s);
      });
      n.replaceWith(frag);
    } else { morceaux.push(n); }
  });
  const majManifeste = () => {
    const r = manifeste.getBoundingClientRect();
    const p = borne((innerHeight * 0.82 - r.top) / (r.height + innerHeight * 0.3));
    const n = Math.round(p * morceaux.length);
    morceaux.forEach((m, i) => m.classList.toggle('lu', calme || i < n));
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
  const gammes = [...piste.children];
  let course = 0, natif = false;
  const mesurerPieces = () => {
    natif = calme;
    pieces.classList.toggle('natif', natif);
    $('.glisse', piste).firstChild.textContent = natif ? 'Faites glisser ' : 'Continuez de défiler ';
    if (natif) { pieces.style.height = ''; piste.style.transform = ''; return; }
    course = Math.max(0, piste.scrollWidth - innerWidth);
    pieces.style.height = `${course + innerHeight}px`;
  };
  const majPieces = () => {
    if (natif) return;
    const r = pieces.getBoundingClientRect();
    const p = borne(-r.top / course);
    const x = -p * course;
    piste.style.transform = `translate3d(${x}px,0,0)`;
    fond.style.transform = `translate3d(${-p * 38}vw,0,0)`;
    barre.style.transform = `scaleX(${p})`;
    const centre = innerWidth / 2;
    let proche = 0, dmin = 1e9;
    cartes.forEach((c, i) => {
      const cx = c.offsetLeft + c.offsetWidth / 2 + x;
      const d = (cx - centre) / innerWidth;
      if (Math.abs(d) < 1.2) c.firstElementChild.firstElementChild.style.transform = `translate3d(${d * -9}%,0,0)`;
      if (Math.abs(d) < dmin) { dmin = Math.abs(d); proche = i; }
    });
    const txt = String(proche + 1).padStart(2, '0');
    if (pNum.textContent !== txt) pNum.textContent = txt;
  };

  /* ---------- Comparateur de découpe ---------- */
  const compar = $('#compar'), plage = $('#comparPlage');
  const poser = v => {
    const w = compar.offsetWidth, x = w * v / 100, m = 34;
    compar.style.setProperty('--p', `${v}%`);
    compar.querySelector('.compar-trait b').style.left = `${Math.min(w - m, Math.max(m, x)) - x}px`;
  };
  plage.addEventListener('input', () => { joue = true; poser(plage.value); });
  let joue = false;
  new IntersectionObserver((es, o) => es.forEach(e => {
    if (!e.isIntersecting) return;
    o.disconnect();
    if (calme) { plage.value = 50; poser(50); return; }
    const t0 = performance.now();
    const pas = t => {
      if (joue) return;
      const p = borne((t - t0 - 350) / 1700), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      const v = mix(100, 46, e);
      plage.value = v; poser(v);
      p < 1 && requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  }), { threshold: 0.55 }).observe(compar);

  /* ---------- Index : aperçu qui suit le curseur ---------- */
  const apercu = $('#apercu'), apercuPile = $('#apercuPile'), index = $('#index');
  const ap = { x: 0, y: 0, tx: 0, ty: 0, r: 0 };
  if (fin && !calme) {
    const vues = {};
    $$('li', index).forEach(li => {
      const im = new Image(); im.src = `assets/photos/${li.dataset.img}.jpg`; im.alt = '';
      apercuPile.append(im); vues[li.dataset.img] = im;
      li.addEventListener('mouseenter', () => {
        $$('img', apercuPile).forEach(i => { i.classList.remove('on'); i.style.zIndex = 1; });
        im.style.zIndex = 2; im.classList.add('on');
      });
    });
    index.addEventListener('mouseenter', () => apercu.classList.add('actif'));
    index.addEventListener('mouseleave', () => apercu.classList.remove('actif'));
  }

  /* ---------- Curseur, aimants, parallaxe à la souris ---------- */
  const curseur = $('#curseur'), bulle = curseur.firstElementChild;
  const souris = { x: innerWidth / 2, y: innerHeight / 2, cx: innerWidth / 2, cy: innerHeight / 2, nx: 0, ny: 0, lx: 0, ly: 0 };
  if (fin) {
    addEventListener('pointermove', e => {
      souris.x = e.clientX; souris.y = e.clientY;
      souris.nx = e.clientX / innerWidth - .5; souris.ny = e.clientY / innerHeight - .5;
      ap.tx = e.clientX; ap.ty = e.clientY;
      curseur.classList.remove('dehors');
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => curseur.classList.add('dehors'));
    document.addEventListener('pointerover', e => {
      const z = e.target.closest('#compar,.pieces-fixe,a,button');
      curseur.classList.remove('lien', 'mot'); bulle.textContent = '';
      if (!z) return;
      if (z.id === 'compar') { curseur.classList.add('mot'); bulle.textContent = 'Glisser'; }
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
  const lignes = $$('li', index); let ligneCentre = null;
  let dernierY = scrollY, vitesse = 0, teteCachee = false, dernierT = 0;

  const mesurer = () => { mesurerBande(); mesurerPieces(); };
  // au doigt, la barre d'adresse change la hauteur en défilant : on ne remesure que si la largeur change
  let largeur = innerWidth;
  addEventListener('resize', () => { if (fin || innerWidth !== largeur) { largeur = innerWidth; mesurer(); } });
  addEventListener('load', mesurer);
  document.fonts && document.fonts.ready.then(mesurer);
  mesurer();

  /* ---------- Boucle ---------- */
  const boucle = t => {
    lenis && lenis.raf(t);
    const k = dernierT ? Math.min(3, (t - dernierT) / 16.7) : 1; dernierT = t;
    tete.classList.toggle('fond', scrollY > 80);
    const y = scrollY, dy = y - dernierY; dernierY = y;
    vitesse = mix(vitesse, dy, .12);

    // en-tête : se retire en descendant, revient en remontant
    if (y > innerHeight * .6 && dy > 2 && !teteCachee) { tete.classList.add('cache-haut'); teteCachee = true; }
    else if ((dy < -2 || y < 80) && teteCachee) { tete.classList.remove('cache-haut'); teteCachee = false; }


    if (!calme) {
      souris.lx = mix(souris.lx, souris.nx, .06); souris.ly = mix(souris.ly, souris.ny, .06);
      souris.cx = mix(souris.cx, souris.x, .22); souris.cy = mix(souris.cy, souris.y, .22);
      curseur.style.transform = `translate3d(${souris.cx}px,${souris.cy}px,0)`;

      if (y < innerHeight * 1.1) {
        const p = y / innerHeight;
        cadre.style.transform = `translate3d(${souris.lx * -12}px,${souris.ly * -9 + p * innerHeight * .055}px,0) rotate(${souris.lx * 1.8}deg)`;
        sats.forEach(s => {
          const k = +s.dataset.prof;
          s.style.transform = `translate3d(${souris.lx * 22 * k}px,${souris.ly * 18 * k - p * innerHeight * .07 * Math.abs(k)}px,0)`;
        });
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
        if (r.bottom < 0 || r.top > innerHeight) return;
        const d = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        g.style.translate = `0 ${d * +g.dataset.glisse * -100}%`;
      });

      const re = eventail.getBoundingClientRect();
      eventail.style.setProperty('--o', borne((innerHeight * .95 - re.top) / (innerHeight * .7)).toFixed(3));

      if (apercu.classList.contains('actif')) {
        const vx = ap.tx - ap.x;
        ap.x = mix(ap.x, ap.tx, .1); ap.y = mix(ap.y, ap.ty, .1);
        ap.r = mix(ap.r, borne(vx * .12, -12, 12), .1);
        const aw = apercu.offsetWidth, ah = apercu.offsetHeight;
        const ax = ap.x + 36 + aw > innerWidth - 16 ? ap.x - 36 - aw : ap.x + 36;
        const ay = borne(ap.y - ah * .5, 16, innerHeight - ah - 16);
        apercu.style.transform = `translate3d(${ax}px,${ay}px,0) rotate(${ap.r}deg)`;
      } else { ap.x = ap.tx; ap.y = ap.ty; }
    }

    if (y < innerHeight) {
      const rc = pileEl.getBoundingClientRect(), rl = contour.getBoundingClientRect();
      contour.style.clipPath = `inset(${Math.max(0, rc.top - rl.top)}px ${Math.max(0, rl.right - rc.right)}px ${Math.max(0, rl.bottom - rc.bottom)}px ${Math.max(0, rc.left - rl.left)}px)`;
    }
    if (!fin && !calme) {
      const ri = index.getBoundingClientRect();
      if (ri.bottom > 0 && ri.top < innerHeight) {
        let proche = null, dmin = 1e9;
        for (const li of lignes) { const r = li.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - innerHeight * .5); if (d < dmin) { dmin = d; proche = li; } }
        if (proche !== ligneCentre) { ligneCentre && ligneCentre.classList.remove('centre'); proche.classList.add('centre'); ligneCentre = proche; }
      }
    }
    majManifeste();
    majPieces();
    majTheme();
    requestAnimationFrame(boucle);
  };
  requestAnimationFrame(boucle);
})();
