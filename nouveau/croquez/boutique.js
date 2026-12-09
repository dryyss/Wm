/* Boulangerie W&M — page boutique : catalogue, fiche produit, panier, commande, confirmation.
   Toutes les données passent par window.WM (store.js). Routage par hash :
   #/ · #/c/<catégorie> · #/p/<produit> · #/panier · #/commande · #/merci/<commande> */
(() => {
  'use strict';
  const WM = window.WM;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const reduit = matchMedia('(prefers-reduced-motion: reduce)');
  const tactile = matchMedia('(hover: none)');
  const NB = ' ', FINE = ' ';
  const NEUTRE = '#f2eee5';
  const BROUILLON = 'wm-commande-brouillon';

  const vue = $('#vue');
  const etat = { vue: null, cat: null, q: '', tri: '', dispo: false, produit: null, defil: 0, dernierHash: '#/' };

  const heureFr = h => { const [a, b] = h.split(':'); return `${+a}${NB}h${b === '00' ? '' : NB + b}`; };
  const pluriel = (n, un, plusieurs) => `${n}${NB}${n > 1 ? plusieurs : un}`;
  const couleurSure = c => (/^#[0-9a-f]{3,8}$/i.test(c || '') ? c : NEUTRE);
  /* Les produits sans couleur propre passent en « nuit », comme les sections sombres de la vitrine. */
  const teinte = p => {
    const c = couleurSure(p.couleur);
    return c.toLowerCase() === NEUTRE ? { c: '#14120f', e: '#f2eee5' } : { c, e: couleurSure(p.encre) };
  };
  /* Vignettes de petit format (produit.petite) : jamais agrandies, posées comme un tirage sur un aplat. */
  const APLATS = ['#b9cf7a', '#f39a6b', '#f4d21f', '#e3c9a0', '#d81b5a', '#f2a30f'];
  const aplat = p => (couleurSure(p.couleur).toLowerCase() !== NEUTRE ? couleurSure(p.couleur) : APLATS[[...p.id].reduce((n, c) => n + c.charCodeAt(0), 0) % APLATS.length]);
  const nomCategorie = id => (WM.categories().find(c => c.id === id) || {}).nom || '';
  const dansPanier = id => WM.panier().filter(l => l.id === id).reduce((n, l) => n + l.qte, 0);
  const aParfums = p => Array.isArray(p.parfums) && p.parfums.length > 0;
  const colore = p => couleurSure(p.couleur).toLowerCase() !== NEUTRE;
  const boutonCarte = p => (p.stock < 1 ? `<button type="button" class="bouton petit pp-ajout" disabled>Épuisé</button>`
    : aParfums(p) ? `<a class="bouton petit pp-ajout" href="#/p/${encodeURIComponent(p.id)}" aria-label="Choisir les parfums : ${esc(p.nom)}">Choisir<span class="suite"> les parfums</span></a>`
    : `<button type="button" class="bouton petit pp-ajout" data-ajout="${esc(p.id)}" aria-label="Ajouter au panier : ${esc(p.nom)}">Ajouter<span class="suite"> au panier</span></button>`);

  /* ---------- Toast ---------- */
  const toastEl = $('#toast');
  let toastT, toastAction = null;
  const cacherToast = () => { toastEl.classList.remove('vu'); toastEl.inert = true; };
  toastEl.inert = true;
  function toast(message, { erreur = false, action = null } = {}) {
    clearTimeout(toastT);
    toastAction = action;
    toastEl.classList.toggle('erreur', erreur);
    toastEl.innerHTML = `<span>${esc(message)}</span>${action ? `<button type="button" class="lien" data-toast-action>${esc(action.libelle)}</button>` : ''}`;
    toastEl.inert = false;
    requestAnimationFrame(() => toastEl.classList.add('vu'));
    toastT = setTimeout(cacherToast, action ? 6000 : 3600);
  }
  toastEl.addEventListener('click', e => {
    if (!e.target.closest('[data-toast-action]') || !toastAction) return;
    const f = toastAction.fn; toastAction = null;
    cacherToast();
    f();
  });

  /* ---------- Apparitions ---------- */
  const voir = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('vu'); voir.unobserve(e.target); }
  }), { rootMargin: '0px 0px -6% 0px' }) : null;
  /* Au doigt, la carte qui traverse le milieu de l'écran prend l'état « survol ». */
  const centre = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('centre', e.isIntersecting)), { rootMargin: '-38% 0px -38% 0px' }) : null;
  function observer(racine = vue) {
    $$('[data-voir]:not(.vu)', racine).forEach(el => (voir ? voir.observe(el) : el.classList.add('vu')));
    if (centre && tactile.matches) $$('.pp', racine).forEach(el => centre.observe(el));
  }

  /* ---------- Carte produit ---------- */
  const texteStock = p => (p.stock < 1 ? 'Épuisé' : p.stock <= 5 ? `Plus que${NB}${p.stock}` : '');
  function carte(p, i) {
    const t = teinte(p), epuise = p.stock < 1;
    return `<li class="case" data-voir style="--d:${(i % 5) * 70}ms">
      <article class="pp${epuise ? ' epuise' : ''}${p.petite ? ' petite' : ''}" data-id="${esc(p.id)}" style="--c:${t.c};--e:${t.e}${p.petite ? `;--a:${aplat(p)}` : ''}">
        <figure class="pp-photo"><img src="${esc(p.img)}" alt="" width="472" height="834" loading="lazy" decoding="async"></figure>
        <h3 class="pp-nom"><a href="#/p/${encodeURIComponent(p.id)}">${esc(p.nom)}</a></h3>
        <p class="pp-desc">${esc(p.desc)}</p>
        <p class="pp-bas"><span class="prix">${WM.euro(p.prix)}</span><span class="pp-stock" data-stock>${texteStock(p)}</span></p>
        ${boutonCarte(p)}
      </article>
    </li>`;
  }
  /* Met à jour les cartes déjà affichées quand le stock change (commande passée, autre onglet…). */
  function majStocks() {
    $$('.pp[data-id]').forEach(el => {
      const p = WM.produit(el.dataset.id); if (!p) return;
      const epuise = p.stock < 1, b = $('.pp-ajout', el);
      $('[data-stock]', el).textContent = texteStock(p);
      if (el.classList.contains('epuise') !== epuise) { el.classList.toggle('epuise', epuise); b.outerHTML = boutonCarte(p); }
    });
  }

  function ajouter(id, qte, bouton, parfum = null) {
    const p = WM.produit(id), nom = p ? p.nom + (parfum ? ` (${parfum})` : '') : '';
    try { WM.ajouterAuPanier(id, qte, parfum); } catch (err) { toast(err.message, { erreur: true }); return false; }
    toast(qte > 1 ? `${qte} × ${nom} dans votre panier.` : `${nom} est dans votre panier.`, { action: { libelle: 'Voir le panier', fn: () => ouvrirPanier() } });
    if (bouton) {
      bouton.classList.remove('fait'); void bouton.offsetWidth; bouton.classList.add('fait');
      setTimeout(() => bouton.classList.remove('fait'), 900);
    }
    return true;
  }

  /* ---------- Catalogue ----------
     Trois affichages selon ce que le client a demandé :
     - vue d'ensemble (« Tous les rayons », sans filtre) : quelques produits par rayon et un lien « Tout voir » ;
     - un rayon : tous ses produits ;
     - recherche ou tri : une seule liste à plat. La recherche porte toujours sur toute la boutique. */
  const APERCU = 8; /* cartes par rayon dans la vue d'ensemble : une rangée sur ordinateur (la feuille de style masque le surplus), une bande à faire glisser sur téléphone */
  const LOUPE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
  const CROIX = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const large = matchMedia('(min-width: 900px)');
  function produitsFiltres() {
    const q = norm(etat.q.trim());
    const trouve = p => norm(p.nom).includes(q) || norm(nomCategorie(p.cat)).includes(q) || norm(p.desc).includes(q) || p.parfums.some(x => norm(x).includes(q));
    const liste = WM.produits().filter(p => (q ? trouve(p) : !etat.cat || p.cat === etat.cat) && (!etat.dispo || p.stock > 0));
    if (etat.tri) liste.sort((x, y) => (etat.tri === 'prix-desc' ? y.prix - x.prix : x.prix - y.prix) || x.nom.localeCompare(y.nom, 'fr'));
    return liste;
  }
  function majOnglets() {
    const tous = WM.produits(), cats = WM.categories().filter(c => tous.some(p => p.cat === c.id));
    const lien = (href, nom, n, actif) => `<li><a href="${href}"${actif ? ' aria-current="true"' : ''}>${esc(nom)}${n ? `<sup>${n}</sup>` : ''}</a></li>`;
    $('#rayons ul').innerHTML = lien('#/', 'Tous les rayons', 0, !etat.cat) + cats.map(c => lien('#/c/' + c.id, c.nom, tous.filter(p => p.cat === c.id).length, etat.cat === c.id)).join('');
    const a = $('#rayons [aria-current]');
    if (a) { const ul = $('#rayons ul'); ul.scrollTo({ left: a.offsetLeft - (ul.clientWidth - a.offsetWidth) / 2, behavior: reduit.matches ? 'auto' : 'smooth' }); }
  }
  /* Vide la recherche et remet la barre dans son état de repos (les rayons reviennent sur téléphone). */
  function fermerRecherche() {
    etat.q = '';
    const champ = $('#q'), barre = $('#rayons');
    if (champ) champ.value = '';
    if (barre) barre.classList.remove('en-recherche');
  }
  function grille() {
    const el = $('#etal'); if (!el) return;
    const liste = produitsFiltres(), cats = WM.categories(), q = etat.q.trim();
    const apercu = !etat.cat && !q && !etat.tri && !etat.dispo;
    $('#resultats').textContent = pluriel(liste.length, 'produit', 'produits') + (q ? ` pour « ${q} »` : '');
    if (!liste.length) {
      el.innerHTML = `<div class="vide rien">
        <h2 class="t2">${q ? 'Rien à ce nom dans la boutique' : 'Plus rien de disponible ici aujourd’hui'}</h2>
        <p>${q ? `« ${esc(q)} » ne correspond à aucun produit${etat.dispo ? ' disponible aujourd’hui' : ''}. Essayez un mot plus court, comme « flan » ou « pistache ».` : 'Tout est épuisé pour aujourd’hui. Décochez « Disponibles » pour voir quand même la vitrine.'}</p>
        <p class="rien-actions"><button type="button" class="bouton plein" data-effacer>${q ? 'Effacer la recherche' : 'Tout afficher'}</button></p>
      </div>`;
      return;
    }
    let i = 0;
    const tete = (id, titre, n, voir, note = '') => `<header class="rayon-tete"><h2 class="t2" id="rayon-${id}">${esc(titre)}</h2>${note}${voir
      ? `<a class="rayon-voir" href="#/c/${id}">Tout voir<span class="sr"> le rayon ${esc(titre)}</span>${NB}·${NB}${n}</a>`
      : `<p class="repere">${pluriel(n, 'produit', 'produits')}</p>`}</header>`;
    /* Note manuscrite du rayon des trompe-l'œil : visible dans le design coloré, masquée dans le design sobre. */
    const NOTE = '<p class="note-main rayon-note" aria-hidden="true">aucun de ces fruits n’a poussé</p>';
    if (q || etat.tri) {
      const titre = q ? `Résultats pour « ${q} »` : etat.cat ? nomCategorie(etat.cat) : 'Toute la boutique';
      el.innerHTML = `<section class="rayon" aria-labelledby="rayon-liste">${tete('liste', titre, liste.length, false)}<ul class="grille">${liste.map(p => carte(p, i++)).join('')}</ul></section>`;
    } else {
      el.innerHTML = cats.map(c => {
        const ps = liste.filter(p => p.cat === c.id); if (!ps.length) return '';
        return `<section class="rayon${apercu ? ' rayon-apercu' : ''}" aria-labelledby="rayon-${c.id}">${tete(c.id, c.nom, ps.length, apercu && ps.length > 3, ps.every(colore) ? NOTE : '')}<ul class="grille">${(apercu ? ps.slice(0, APERCU) : ps).map(p => carte(p, i++)).join('')}</ul></section>`;
      }).join('');
    }
    observer(el);
  }
  let sortT;
  function changerGrille() {
    const el = $('#etal');
    const y = $('#rayons').offsetTop - $('.tete').offsetHeight + 2;
    if (scrollY > y) scrollTo({ top: y, behavior: reduit.matches ? 'auto' : 'smooth' });
    if (reduit.matches) { grille(); return; }
    el.classList.add('sort');
    clearTimeout(sortT);
    sortT = setTimeout(() => { grille(); el.classList.remove('sort'); }, 220);
  }
  function vueCatalogue() {
    etat.vue = 'catalogue';
    document.title = (etat.cat ? nomCategorie(etat.cat) + ' — ' : '') + 'Boutique — Boulangerie W&M';
    vue.innerHTML = `
      <section class="entree bandeau">
        <div class="bandeau-images" aria-hidden="true">${['plateau', 'beignets', 'etal', 'coupes', 'panier'].map(n => `<img src="../assets/photos/${n}.jpg" alt="" width="478" height="806">`).join('')}</div>
        <div class="bandeau-texte"><div class="cartouche">
          <h1 class="t1" tabindex="-1">La boutique</h1>
          <p class="note-main entree-note" aria-hidden="true">et tout se mange</p>
          <p class="entree-info"><span class="court">Retrait en boutique, du lundi au samedi</span><span class="long">Vous choisissez ici, on prépare votre boîte. Retrait au 1${NB}rue de Sainte-Geneviève, du lundi au samedi, de 6${NB}h à 21${NB}h.</span></p>
        </div></div>
      </section>
      <nav class="rayons${etat.q ? ' en-recherche' : ''}" id="rayons" aria-label="Rayons et recherche">
        <button type="button" class="barre-loupe" id="ouvrirRecherche" aria-label="Rechercher un produit">${LOUPE}</button>
        <ul></ul>
        <div class="recherche-barre" role="search">
          ${LOUPE}
          <label class="sr" for="q">Rechercher un produit</label>
          <input id="q" type="search" placeholder="Rechercher un produit" autocomplete="off" enterkeyhint="search" value="${esc(etat.q)}">
          <button type="button" class="recherche-fermer" id="fermerRecherche" aria-label="Effacer la recherche">${CROIX}</button>
        </div>
      </nav>
      <div class="barre-outils">
        <p role="status" id="resultats"></p>
        <div class="barre-outils-droite">
          <label class="outil-dispo"><input type="checkbox" id="dispo"${etat.dispo ? ' checked' : ''}>Disponibles</label>
          <label class="outil-tri"><span>Trier</span>
            <select id="tri"><option value="">Par rayon</option><option value="prix-asc">Prix croissant</option><option value="prix-desc">Prix décroissant</option></select>
          </label>
        </div>
      </div>
      <div class="etal" id="etal"></div>`;
    majOnglets(); grille();
    const barre = $('#rayons'), champ = $('#q');
    $('#tri').value = etat.tri;
    let t;
    champ.addEventListener('input', e => { etat.q = e.target.value; barre.classList.add('en-recherche'); clearTimeout(t); t = setTimeout(grille, 140); });
    champ.addEventListener('keydown', e => { if (e.key === 'Escape') $('#fermerRecherche').click(); });
    $('#ouvrirRecherche').addEventListener('click', () => { barre.classList.add('en-recherche'); champ.focus(); });
    $('#fermerRecherche').addEventListener('click', () => {
      const avait = !!etat.q.trim();
      fermerRecherche();
      if (avait) grille();
      (large.matches ? champ : $('#ouvrirRecherche')).focus();
    });
    $('#dispo').addEventListener('change', e => { etat.dispo = e.target.checked; changerGrille(); });
    $('#tri').addEventListener('change', e => { etat.tri = e.target.value; changerGrille(); });
  }

  /* ---------- Fiche produit ---------- */
  let qteFiche = 1;
  // quantité choisie pour chaque parfum (index dans p.parfums → nombre) ; le stock reste commun à tous les parfums
  let qteParfums = [];
  const totalParfums = () => qteParfums.reduce((n, q) => n + (q || 0), 0);
  // couleur de pastille devinée d'après le nom du parfum, en attendant une vraie photo par parfum
  const TEINTES_PARFUM = [
    [/pistache/i, '#93b83f'], [/citron|citrus/i, '#f1d33a'], [/mangue|exotique|tropical|passion/i, '#f2a30f'],
    [/myrtille|m[uû]re|violetta/i, '#5b3f86'], [/fraise|framboise|fruits rouges|cerise|groseille|rouge/i, '#d8243c'],
    [/chocolat|atmosph|marbr/i, '#5a3422'], [/cacahu|bueno|snickers|caramel|p[ée]can|noisette|noix|sp[ée]culoos|banane|dubaï/i, '#b07a3c'],
    [/vanille|cr[èe]me|classique|amande|blanc|neige/i, '#efe2b8'], [/pin|champignon/i, '#6b4423'],
  ];
  const teinteParfum = nom => (TEINTES_PARFUM.find(([r]) => r.test(nom)) || [0, '#c6a15b'])[1];
  function majFiche() {
    const p = WM.produit(etat.produit), zone = $('#achat'); if (!p || !zone) return;
    const pris = dansPanier(p.id), max = Math.max(0, p.stock - pris);
    const b = $('#ajoutFiche');
    b.disabled = !max;
    if (aParfums(p)) {
      // si le stock a baissé (ajout au panier ailleurs), on retire l'excédent en partant des derniers parfums
      let trop = totalParfums() - max;
      for (let i = qteParfums.length - 1; trop > 0 && i >= 0; i--) { const r = Math.min(trop, qteParfums[i] || 0); qteParfums[i] = (qteParfums[i] || 0) - r; trop -= r; }
      const total = totalParfums();
      document.querySelectorAll('#parfums li').forEach(li => {
        const i = +li.dataset.parfum, q = qteParfums[i] || 0;
        $('output', li).textContent = q;
        $('[data-pq="-1"]', li).disabled = q < 1;
        $('[data-pq="1"]', li).disabled = total >= max;
        li.classList.toggle('pris', q > 0);
      });
      b.textContent = p.stock < 1 ? 'Épuisé pour aujourd’hui' : !max ? 'Tout le stock est dans votre panier'
        : total ? `Ajouter ${total} au panier · ${WM.euro(p.prix * total)}` : 'Choisissez vos parfums';
    } else {
      qteFiche = Math.max(1, Math.min(qteFiche, max || 1));
      $('#qteFiche').textContent = qteFiche;
      $('[data-qte="-1"]', zone).disabled = qteFiche <= 1 || !max;
      $('[data-qte="1"]', zone).disabled = qteFiche >= max;
      b.textContent = p.stock < 1 ? 'Épuisé pour aujourd’hui' : !max ? 'Tout le stock est dans votre panier' : `Ajouter au panier · ${WM.euro(p.prix * qteFiche)}`;
    }
    const pf = $('#parfums'); if (pf) pf.disabled = !max;
    const morceaux = [];
    if (p.stock < 1) morceaux.push('Il n’en reste plus en vitrine aujourd’hui.');
    else morceaux.push(p.stock <= 5 ? `Plus que ${p.stock} en vitrine.` : 'En vitrine aujourd’hui.');
    if (pris) morceaux.push(`${pris} déjà dans votre panier.`);
    $('#stockFiche').textContent = morceaux.join(' ');
    $('.fiche').classList.toggle('epuise', p.stock < 1);
  }
  function vueFiche(id) {
    etat.vue = 'fiche'; etat.produit = id; qteFiche = 1; qteParfums = [];
    const p = WM.produit(id);
    if (!p || !p.actif) {
      document.title = 'Produit introuvable — Boulangerie W&M';
      vue.innerHTML = `<section class="page-simple"><div class="vide"><p class="repere">Fiche introuvable</p><h1 class="t2" tabindex="-1">Ce produit n’est plus en vitrine</h1><p>Il a peut-être été retiré de la carte. Le reste de la boutique est juste à côté.</p><a class="bouton plein" href="#/">Voir toute la boutique</a></div></section>`;
      return;
    }
    document.title = `${p.nom} — Boulangerie W&M`;
    const t = teinte(p), tous = WM.produits(), k = tous.findIndex(x => x.id === id);
    const prec = tous[(k - 1 + tous.length) % tous.length], suiv = tous[(k + 1) % tous.length];
    const memes = tous.filter(x => x.cat === p.cat && x.id !== id).slice(0, 4);
    const trompe = colore(p);
    vue.innerHTML = `
      <article class="fiche${p.nom.length > 13 ? ' long' : ''}${p.petite ? ' petite' : ''}" style="--fond:${t.c};--encre:${t.e}">
        <a class="fiche-retour" href="#/c/${esc(p.cat)}"><span aria-hidden="true">←</span> Revenir à ${esc(nomCategorie(p.cat))}</a>
        <div class="fiche-scene">
          <div class="fiche-titre">
            <p class="repere">${esc(nomCategorie(p.cat))}</p>
            <h1 class="fiche-nom" tabindex="-1">${esc(p.nom)}</h1>
          </div>
          <figure class="fiche-photo">
            <div class="fiche-cadre"><img src="${esc(p.img)}" alt="${esc(p.nom)}" width="472" height="834"></div>
            ${trompe ? `<figcaption class="note-main" aria-hidden="true">ceci est un gâteau <svg viewBox="0 0 60 28"><path d="M58 20C44 4 22 3 3 15M3 15l11-2M3 15l3-10"/></svg></figcaption>` : ''}
          </figure>
          <div class="fiche-texte">
            <p class="fiche-desc">${esc(p.desc)}</p>
            <p class="fiche-prix">${WM.euro(p.prix)}</p>
            ${aParfums(p) ? `<fieldset class="parfums" id="parfums" data-champ="parfum">
              <legend class="libelle">Parfums et quantités</legend>
              <ul class="parfums-qte">${p.parfums.map((x, i) => {
                const photo = WM.photoParfum(p.id, x);
                return `<li data-parfum="${i}">
                  <span class="parfum-vignette${photo ? ' propre' : ''}" style="--t:${teinteParfum(x)}" aria-hidden="true"><img src="${esc(photo || p.img)}" alt="" width="472" height="834" loading="lazy"></span>
                  <span class="parfum-nom">${esc(x)}</span>
                  <div class="qte petit" role="group" aria-label="Quantité ${esc(x)}">
                    <button type="button" data-pq="-1" aria-label="Enlever un ${esc(p.nom)} ${esc(x)}">−</button>
                    <output aria-live="polite">0</output>
                    <button type="button" data-pq="1" aria-label="Ajouter un ${esc(p.nom)} ${esc(x)}">+</button>
                  </div>
                </li>`; }).join('')}</ul>
              <p class="erreur" id="parfum-err" role="alert" hidden></p>
            </fieldset>` : ''}
            <div class="fiche-achat" id="achat">
              ${aParfums(p) ? '' : `<div class="qte" role="group" aria-label="Quantité">
                <button type="button" data-qte="-1" aria-label="Diminuer la quantité">−</button>
                <output id="qteFiche" aria-live="polite">1</output>
                <button type="button" data-qte="1" aria-label="Augmenter la quantité">+</button>
              </div>`}
              <button type="button" class="bouton plein" id="ajoutFiche">Ajouter au panier</button>
            </div>
            <p class="fiche-stock" id="stockFiche" role="status"></p>
            <dl class="fiche-infos">
              <div><dt>Retrait</dt><dd>En boutique uniquement, au créneau que vous choisissez.<br>1 rue de Sainte-Geneviève, 91240 Saint-Michel-sur-Orge</dd></div>
              <div><dt>Horaires</dt><dd>Du lundi au samedi, 6${NB}h – 21${NB}h</dd></div>
              ${p.infos ? `<div><dt>À savoir</dt><dd>${esc(p.infos)}</dd></div>` : ''}
            </dl>
          </div>
        </div>
        <nav class="voisins" aria-label="Produit précédent et suivant">
          <a href="#/p/${encodeURIComponent(prec.id)}" rel="prev"><span class="repere"><span aria-hidden="true">←</span> Précédent</span><b>${esc(prec.nom)}</b></a>
          <a href="#/p/${encodeURIComponent(suiv.id)}" rel="next"><span class="repere">Suivant <span aria-hidden="true">→</span></span><b>${esc(suiv.nom)}</b></a>
        </nav>
      </article>
      ${memes.length ? `<section class="meme" aria-labelledby="memeTitre">
        <header class="rayon-tete"><h2 class="t2" id="memeTitre">Dans la même vitrine</h2><a class="lien" href="#/c/${esc(p.cat)}">Voir tout le rayon ${esc(nomCategorie(p.cat))}</a></header>
        <ul class="grille">${memes.map(carte).join('')}</ul>
      </section>` : ''}`;
    majFiche();
    observer();
  }

  /* ---------- Panier (panneau latéral) ---------- */
  const panneau = $('#panier'), voile = $('#voile'), corps = $('#panierCorps'), nb = $('#panierNb'), declencheur = $('#ouvrirPanier');
  let retourFocus = null, articlesAvant = WM.totalPanier().articles;
  const nomLigne = l => l.nom + (l.parfum ? ` (${l.parfum})` : '');
  const panierOuvert = () => panneau.classList.contains('ouvert');
  const inertes = () => [$('.tete'), $('.demo'), vue, $('.pied-app'), $('.evite')];

  function majCompteur() {
    const n = WM.totalPanier().articles;
    nb.textContent = n;
    declencheur.setAttribute('aria-label', `Ouvrir le panier, ${n > 1 ? n + ' articles' : n + ' article'}`);
    if (n > articlesAvant) { nb.classList.remove('saute'); void nb.offsetWidth; nb.classList.add('saute'); }
    articlesAvant = n;
  }
  function rendrePanier() {
    const actif = panierOuvert() && corps.contains(document.activeElement) ? document.activeElement : null;
    const cle = actif && actif.dataset.act ? `[data-act="${actif.dataset.act}"][data-cle="${CSS.escape(actif.dataset.cle)}"]` : null;
    const lignes = WM.panier(), { articles, total } = WM.totalPanier();
    const parProduit = {}; lignes.forEach(l => { parProduit[l.id] = (parProduit[l.id] || 0) + l.qte; });
    const premiereCat = WM.categories().find(c => WM.produits({ cat: c.id }).length);
    if (!lignes.length) {
      corps.innerHTML = `<div class="panier-vide">
        <figure><img src="../assets/photos/plateau.jpg" alt="" width="472" height="834" loading="lazy"></figure>
        <p class="t3">Rien dans le panier pour l’instant.</p>
        <p class="sourd">Ajoutez une première pièce, on la met de côté pour votre retrait.</p>
        ${premiereCat ? `<a class="bouton plein" href="#/c/${esc(premiereCat.id)}">Voir le rayon ${esc(premiereCat.nom)}</a>` : ''}
        <a class="lien" href="#/">Parcourir toute la boutique</a>
      </div>`;
    } else {
      const trop = l => parProduit[l.id] > l.stock, bloque = lignes.some(trop);
      corps.innerHTML = `<ul class="panier-lignes">${lignes.map(l => `<li class="ligne-p">
          <a class="ligne-photo" href="#/p/${encodeURIComponent(l.id)}" tabindex="-1" aria-hidden="true"><img src="${esc(l.img)}" alt="" width="472" height="834" loading="lazy"></a>
          <div class="ligne-nom"><a href="#/p/${encodeURIComponent(l.id)}">${esc(l.nom)}</a>${l.parfum ? `<span class="ligne-parfum">${esc(l.parfum)}</span>` : ''}<span class="sourd">${WM.euro(l.prix)} l’unité</span>${trop(l) ? `<span class="ligne-alerte">${l.stock ? `Il n’en reste que ${l.stock} en vitrine${parProduit[l.id] > l.qte ? ', tous parfums confondus' : ''}.` : 'Épuisé entre-temps.'}</span>` : ''}</div>
          <span class="prix">${WM.euro(l.total)}</span>
          <div class="qte petit" role="group" aria-label="Quantité de ${esc(nomLigne(l))}">
            <button type="button" data-act="moins" data-cle="${esc(l.cle)}" aria-label="Enlever un exemplaire de ${esc(nomLigne(l))}"${l.qte <= 1 ? ' disabled' : ''}>−</button>
            <output>${l.qte}</output>
            <button type="button" data-act="plus" data-cle="${esc(l.cle)}" aria-label="Ajouter un exemplaire de ${esc(nomLigne(l))}"${parProduit[l.id] >= l.stock ? ' disabled' : ''}>+</button>
          </div>
          <button type="button" class="lien ligne-retirer" data-act="retirer" data-cle="${esc(l.cle)}" aria-label="Retirer ${esc(nomLigne(l))} du panier">Retirer</button>
        </li>`).join('')}</ul>
        <div class="panier-pied">
          <p class="panier-total"><span>Total · ${articles > 1 ? articles + ' articles' : '1 article'}</span><span class="prix">${WM.euro(total)}</span></p>
          <p class="sourd panier-info">Retrait en boutique, au créneau de votre choix. Vous réglez par carte ou sur place.</p>
          ${bloque ? '<p class="ligne-alerte">Ajustez les quantités signalées avant de commander.</p>' : ''}
          <a class="bouton plein${bloque ? ' bloque' : ''}" href="#/commande"${bloque ? ' aria-disabled="true"' : ''}>Commander · ${WM.euro(total)}</a>
          <button type="button" class="lien" data-fermer>Continuer mes achats</button>
        </div>`;
    }
    if (actif) { const voisin = cle && actif.dataset.cle ? $(`button[data-cle="${CSS.escape(actif.dataset.cle)}"]:not(:disabled)`, corps) : null; const vise = cle && $(cle, corps); ((vise && !vise.disabled && vise) || voisin || $('#panierTitre')).focus(); }
  }
  function ouvrirPanier() {
    if (panierOuvert()) return;
    retourFocus = document.activeElement && document.activeElement !== document.body ? document.activeElement : declencheur;
    rendrePanier();
    panneau.inert = false;
    panneau.classList.add('ouvert'); voile.classList.add('ouvert');
    document.documentElement.classList.add('fige');
    inertes().forEach(el => el && (el.inert = true));
    declencheur.setAttribute('aria-expanded', 'true');
    $('#fermerPanier').focus({ preventScroll: true });
  }
  function fermerPanier(rendreFocus = true) {
    if (!panierOuvert()) return;
    panneau.classList.remove('ouvert'); voile.classList.remove('ouvert');
    document.documentElement.classList.remove('fige');
    inertes().forEach(el => el && (el.inert = false));
    panneau.inert = true;
    declencheur.setAttribute('aria-expanded', 'false');
    if (lireRoute().vue === 'panier') history.replaceState(null, '', etat.dernierHash);
    if (rendreFocus && retourFocus && document.contains(retourFocus)) retourFocus.focus({ preventScroll: true });
  }
  declencheur.setAttribute('aria-haspopup', 'dialog');
  declencheur.setAttribute('aria-expanded', 'false');
  declencheur.addEventListener('click', ouvrirPanier);
  $('#fermerPanier').addEventListener('click', () => fermerPanier());
  voile.addEventListener('click', () => fermerPanier());
  panneau.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); fermerPanier(); return; }
    if (e.key !== 'Tab') return;
    const f = $$('a[href],button:not(:disabled),input,[tabindex="0"]', panneau).filter(x => x.offsetParent !== null && x.tabIndex >= 0);
    if (!f.length) return;
    const premier = f[0], dernier = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === premier || !panneau.contains(document.activeElement) || document.activeElement === $('#panierTitre'))) { e.preventDefault(); dernier.focus(); }
    else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier.focus(); }
  });
  corps.addEventListener('click', e => {
    if (e.target.closest('[data-fermer]')) { fermerPanier(); return; }
    if (e.target.closest('[aria-disabled="true"]')) { e.preventDefault(); return; }
    const lien = e.target.closest('a[href^="#"]');
    if (lien && lien.getAttribute('href') === location.hash) { fermerPanier(); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const l = WM.panier().find(x => x.cle === b.dataset.cle); if (!l) return;
    if (b.dataset.act === 'plus') WM.reglerQuantite(l.cle, l.qte + 1);
    else if (b.dataset.act === 'moins') WM.reglerQuantite(l.cle, l.qte - 1);
    else {
      WM.reglerQuantite(l.cle, 0);
      toast(`${nomLigne(l)} : retiré du panier.`, { action: { libelle: 'Annuler', fn: () => { try { WM.ajouterAuPanier(l.id, l.qte, l.parfum); } catch (err) { toast(err.message, { erreur: true }); } } } });
    }
  });

  /* ---------- Commande ---------- */
  let enCours = false, brouillon = {};
  const lireBrouillon = () => { try { return JSON.parse(sessionStorage.getItem(BROUILLON)) || {}; } catch { return {}; } };
  const garderBrouillon = () => { try { sessionStorage.setItem(BROUILLON, JSON.stringify(brouillon)); } catch {} };

  const fmtCarte = v => v.replace(/\D/g, '').slice(0, 19).replace(/(.{4})(?=.)/g, '$1 ');
  const fmtExp = v => { const d = v.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; };
  const fmtTel = v => v.replace(/^\s*(\+|00)33\s*0?/, '0').replace(/\D/g, '').slice(0, 10).replace(/(.{2})(?=.)/g, '$1 ');
  const luhn = n => { let s = 0; [...n].reverse().forEach((c, i) => { let v = +c; if (i % 2) { v *= 2; if (v > 9) v -= 9; } s += v; }); return s % 10 === 0; };
  const REGLES = {
    nom: v => (v.trim() ? '' : 'Il nous faut un nom pour vous remettre la commande.'),
    email: v => (/^\S+@\S+\.\S+$/.test(v.trim()) ? '' : `Cette adresse semble incomplète. Exemple${NB}: prenom@exemple.fr`),
    tel: v => (v.replace(/\D/g, '').length === 10 ? '' : `Le numéro doit compter 10 chiffres, par exemple 06${NB}12${NB}34${NB}56${NB}78.`),
    carteNum: v => { const n = v.replace(/\D/g, ''); return n.length >= 13 && n.length <= 19 && luhn(n) ? '' : 'Ce numéro de carte semble incomplet ou mal recopié. Vérifiez les chiffres.'; },
    carteExp: v => {
      const m = /^(\d{2})\/(\d{2})$/.exec(v.trim()); if (!m || +m[1] < 1 || +m[1] > 12) return 'Date attendue au format MM/AA, par exemple 08/29.';
      return new Date(2000 + +m[2], +m[1], 1) > new Date() ? '' : 'Cette carte semble expirée. Essayez-en une autre ou payez sur place.';
    },
    carteCvc: v => (/^\d{3,4}$/.test(v.trim()) ? '' : 'Le cryptogramme comporte 3 ou 4 chiffres, au dos de la carte.'),
    carteNom: v => (v.trim() ? '' : 'Indiquez le nom inscrit sur la carte.'),
    adresse: v => (v.trim().length > 4 ? '' : 'Indiquez le numéro et la rue, par exemple 12 rue de la Montagne.'),
    cp: v => (!/^\d{5}$/.test(v.trim()) ? 'Le code postal compte 5 chiffres.' : WM.livrable(v) ? '' : `Nous ne livrons pas encore ce code postal. Codes desservis${NB}: ${WM.livraison().codesPostaux.join(', ')}. Le retrait en boutique reste possible.`),
    ville: v => (v.trim() ? '' : 'Indiquez la ville.'),
  };
  const livre = () => brouillon.livr === 'livraison';
  const champ = (id, libelle, attrs, aide = '') => `<div class="champ" data-champ="${id}">
      <label for="${id}">${libelle}</label>
      <input id="${id}" name="${id}" ${attrs} aria-describedby="${aide ? id + '-aide ' : ''}${id}-err">
      ${aide ? `<p class="aide" id="${id}-aide">${aide}</p>` : ''}
      <p class="erreur" id="${id}-err" hidden></p>
    </div>`;
  function erreurChamp(id, message) {
    const boite = $(`[data-champ="${id}"]`); if (!boite) return;
    const p = $('.erreur', boite), input = $('input', boite);
    boite.classList.toggle('invalide', !!message);
    p.hidden = !message; p.textContent = message || '';
    if (input) message ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid');
  }
  const validerChamp = id => { const m = REGLES[id]($('#' + id).value); erreurChamp(id, m); return !m; };

  function jourCourt(j, i) {
    const auj = WM.dateISO(new Date()), dem = new Date(); dem.setDate(dem.getDate() + 1);
    const [semaine, ...reste] = j.libelle.split(' ');
    return { haut: j.date === auj ? 'Aujourd’hui' : j.date === WM.dateISO(dem) ? 'Demain' : semaine, bas: (j.date === auj || j.date === WM.dateISO(dem) ? semaine + ' ' : '') + reste.join(' ') };
  }
  function rendreCreneaux() {
    const zone = $('#creneaux'); if (!zone) return;
    const liste = WM.creneaux(brouillon.date, livre() ? 'livraison' : 'retrait');
    if (!liste.some(c => c.heure === brouillon.heure && c.restant > 0)) brouillon.heure = '';
    zone.innerHTML = liste.map(c => `<label class="tuile"><input type="radio" name="heure" value="${c.heure}"${c.restant < 1 ? ' disabled' : ''}${c.heure === brouillon.heure ? ' checked' : ''}><span>${heureFr(c.heure)}${c.restant < 1 ? '<small>complet</small>' : ''}</span></label>`).join('');
  }
  function majRecap() {
    const zone = $('#recap'); if (!zone) return;
    const lignes = WM.panier(), sousTotal = WM.totalPanier().total, frais = livre() ? WM.fraisLivraison(sousTotal) : 0, total = Math.round((sousTotal + frais) * 100) / 100, lv = WM.livraison();
    const quand = brouillon.date && brouillon.heure ? `${esc(WM.dateLongue(brouillon.date))} à ${heureFr(brouillon.heure)}` : '';
    zone.innerHTML = `<h2 class="t3" id="recapTitre">Votre commande</h2>
      <ul class="recap-lignes">${lignes.map(l => `<li><img src="${esc(l.img)}" alt="" width="472" height="834"><span>${l.qte} × ${esc(l.nom)}${l.parfum ? `<small>${esc(l.parfum)}</small>` : ''}</span><span class="prix">${WM.euro(l.total)}</span></li>`).join('')}</ul>
      ${livre() ? `<p class="recap-sous"><span>Sous-total</span><span class="prix">${WM.euro(sousTotal)}</span></p>
      <p class="recap-sous"><span>Livraison</span><span class="prix">${frais ? WM.euro(frais) : 'Offerte'}</span></p>
      ${frais ? `<p class="recap-offerte">Livraison offerte dès ${WM.euro(lv.gratuitDes)}, plus que ${WM.euro(lv.gratuitDes - sousTotal)}.</p>` : ''}` : ''}
      <p class="recap-total"><span>Total</span><span class="prix">${WM.euro(total)}</span></p>
      <p class="recap-retrait">${livre()
        ? (quand ? `Livraison ${quand}${brouillon.adresse ? `, ${esc(brouillon.adresse)}${brouillon.ville ? ', ' + esc(brouillon.ville) : ''}` : ''}.` : 'Livraison à domicile. Choisissez un jour et une heure.')
        : (quand ? `Retrait ${quand}, 1 rue de Sainte-Geneviève.` : 'Retrait en boutique, 1 rue de Sainte-Geneviève. Choisissez un jour et une heure.')}</p>
      <button type="button" class="lien" data-ouvrir-panier>Modifier le panier</button>`;
    const b = $('#valider');
    if (b && !enCours) b.textContent = brouillon.mode === 'carte' ? `Payer ${WM.euro(total)}` : 'Confirmer la commande';
  }
  function alerteCommande(message) {
    const a = $('#alerteCommande'); if (!a) return;
    a.hidden = !message; a.textContent = message || '';
    if (message) a.scrollIntoView({ block: 'center', behavior: reduit.matches ? 'auto' : 'smooth' });
  }
  function vueCommande() {
    etat.vue = 'commande';
    document.title = 'Commande — Boulangerie W&M';
    const lignes = WM.panier(), u = WM.utilisateur(), ouverte = WM.reglages().boutiqueOuverte;
    if (!lignes.length) {
      vue.innerHTML = `<section class="page-simple"><div class="vide"><p class="repere">Commande</p><h1 class="t2" tabindex="-1">Votre panier est vide</h1><p>Ajoutez au moins un produit pour choisir un créneau de retrait.</p><a class="bouton plein" href="#/">Parcourir la boutique</a></div></section>`;
      return;
    }
    const jours = WM.joursDisponibles(6);
    if (!ouverte || !jours.length) {
      vue.innerHTML = `<section class="page-simple"><div class="vide"><p class="repere">Commande</p><h1 class="t2" tabindex="-1">${ouverte ? 'Aucun créneau libre pour le moment' : 'La commande en ligne est fermée pour le moment'}</h1><p>Votre panier est conservé. Vous pouvez aussi passer directement en boutique, du lundi au samedi, 6${NB}h – 21${NB}h.</p><a class="bouton plein" href="#/">Revenir à la boutique</a></div></section>`;
      return;
    }
    brouillon = { mode: 'carte', note: '', livr: 'retrait', ...lireBrouillon() };
    const lv = WM.livraison(); if (!lv.active) brouillon.livr = 'retrait';
    if (u) { brouillon.nom = brouillon.nom || u.nom; brouillon.email = brouillon.email || u.email; brouillon.tel = brouillon.tel || fmtTel(u.tel || ''); }
    if (!jours.some(j => j.date === brouillon.date)) { brouillon.date = jours[0].date; brouillon.heure = ''; }
    vue.innerHTML = `
      <section class="commande">
        <header class="commande-tete">
          <a class="lien" href="#/"><span aria-hidden="true">←</span> Revenir à la boutique</a>
          <h1 class="t1" tabindex="-1">Votre commande</h1>
        </header>
        <form class="commande-form" id="formCommande" novalidate>
          ${lv.active ? `<fieldset class="etape" id="etapeMode">
            <legend><span class="repere">Réception</span><span class="t2">Retrait ou livraison${FINE}?</span></legend>
            <div class="etape-corps">
              <div class="tuiles modes" role="radiogroup" aria-label="Mode de réception">
                <label class="tuile mode"><input type="radio" name="livr" value="retrait"${!livre() ? ' checked' : ''}><span><b>Retrait en boutique</b><i>Gratuit. 1 rue de Sainte-Geneviève, Saint-Michel-sur-Orge.</i></span></label>
                <label class="tuile mode"><input type="radio" name="livr" value="livraison"${livre() ? ' checked' : ''}><span><b>Livraison à domicile</b><i>${WM.euro(lv.frais)}, offerte dès ${WM.euro(lv.gratuitDes)}. De ${lv.debut}${NB}h à ${lv.fin}${NB}h, autour de Saint-Michel.</i></span></label>
              </div>
              <div class="adresse-champs" id="adresseChamps"${livre() ? '' : ' hidden'}>
                ${champ('adresse', 'Adresse', `type="text" autocomplete="street-address" value="${esc(brouillon.adresse || '')}"`)}
                <div class="grille-2">
                  ${champ('cp', 'Code postal', `type="text" inputmode="numeric" autocomplete="postal-code" maxlength="5" value="${esc(brouillon.cp || '')}"`, `Livré${NB}: ${lv.codesPostaux.join(', ')}.`)}
                  ${champ('ville', 'Ville', `type="text" autocomplete="address-level2" value="${esc(brouillon.ville || '')}"`)}
                </div>
                <div class="champ"><label for="instr">Étage, code, interphone <span class="facultatif">(facultatif)</span></label><input id="instr" name="instr" type="text" maxlength="120" value="${esc(brouillon.instr || '')}"></div>
              </div>
            </div>
          </fieldset>` : ''}

          <fieldset class="etape" id="etapeRetrait">
            <legend><span class="repere" id="etapeQuandRepere">${livre() ? 'Livraison' : 'Retrait'}</span><span class="t2" id="etapeQuandTitre">${livre() ? `Quand vous livre-t-on${FINE}?` : `Quand passez-vous${FINE}?`}</span></legend>
            <div class="etape-corps">
              <div class="groupe" role="radiogroup" aria-labelledby="jourLib">
                <p class="libelle" id="jourLib">Jour</p>
                <div class="tuiles jours">${jours.map((j, i) => { const c = jourCourt(j, i); return `<label class="tuile jour"><input type="radio" name="jour" value="${j.date}"${j.date === brouillon.date ? ' checked' : ''}><span><b>${esc(c.haut)}</b><i>${esc(c.bas)}</i></span></label>`; }).join('')}</div>
              </div>
              <div class="groupe" role="radiogroup" aria-labelledby="heureLib" aria-describedby="heure-err" data-champ="heure">
                <p class="libelle" id="heureLib">Heure</p>
                <div class="tuiles heures" id="creneaux"></div>
                <p class="erreur" id="heure-err" hidden></p>
              </div>
              <p class="sourd" id="etapeQuandAide">${livre() ? 'Le livreur vous appelle quelques minutes avant d’arriver.' : 'Votre boîte vous attend à la boutique, 1 rue de Sainte-Geneviève, 91240 Saint-Michel-sur-Orge.'}</p>
            </div>
          </fieldset>

          <fieldset class="etape">
            <legend><span class="repere">Coordonnées</span><span class="t2">À quel nom${FINE}?</span></legend>
            <div class="etape-corps">
              <p class="compte-info">${u ? `Vous êtes connecté${NB}: ${esc(u.email)}. La commande sera rangée dans <a class="lien" href="compte.html">votre compte</a>.` : `Vous avez déjà un compte${FINE}? <a class="lien" href="compte.html">Me connecter</a> pour retrouver vos coordonnées. Sinon, commandez sans compte.`}</p>
              ${champ('nom', 'Nom et prénom', `type="text" autocomplete="name" required value="${esc(brouillon.nom || '')}"`)}
              <div class="grille-2">
                ${champ('email', 'E-mail', `type="email" autocomplete="email" inputmode="email" required value="${esc(brouillon.email || '')}"`)}
                ${champ('tel', 'Téléphone', `type="tel" autocomplete="tel" inputmode="tel" required value="${esc(brouillon.tel || '')}"`, 'Pour vous joindre si un produit vient à manquer.')}
              </div>
              <div class="champ"><label for="note">Un mot pour l’équipe <span class="facultatif">(facultatif)</span></label><textarea id="note" name="note" rows="3" maxlength="300">${esc(brouillon.note || '')}</textarea></div>
            </div>
          </fieldset>

          <fieldset class="etape">
            <legend><span class="repere">Paiement</span><span class="t2">Comment réglez-vous${FINE}?</span></legend>
            <div class="etape-corps">
              <div class="tuiles modes" role="radiogroup" aria-label="Mode de paiement">
                <label class="tuile mode"><input type="radio" name="mode" value="carte"${brouillon.mode === 'carte' ? ' checked' : ''}><span><b>Carte bancaire</b><i>Réglé maintenant, il ne reste qu’à passer.</i></span></label>
                <label class="tuile mode"><input type="radio" name="mode" value="surplace"${brouillon.mode !== 'carte' ? ' checked' : ''}><span><b id="surplaceTitre">${livre() ? 'Payer à la livraison' : 'Payer sur place au retrait'}</b><i id="surplaceAide">${livre() ? 'Carte ou espèces, au livreur.' : 'Carte ou espèces, en boutique.'}</i></span></label>
              </div>
              <div class="carte-champs" id="carteChamps"${brouillon.mode === 'carte' ? '' : ' hidden'}>
                ${champ('carteNum', 'Numéro de carte', 'type="text" inputmode="numeric" autocomplete="cc-number" placeholder="1234 5678 9012 3456" maxlength="23"')}
                <div class="grille-2">
                  ${champ('carteExp', 'Expiration', 'type="text" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/AA" maxlength="5"')}
                  ${champ('carteCvc', 'Cryptogramme', 'type="text" inputmode="numeric" autocomplete="cc-csc" placeholder="123" maxlength="4"')}
                </div>
                ${champ('carteNom', 'Nom inscrit sur la carte', 'type="text" autocomplete="cc-name"')}
                <p class="cartes-test">Cartes de test${NB}: <button type="button" class="lien" data-carte="4242 4242 4242 4242">4242 4242 4242 4242</button> est acceptée, <button type="button" class="lien" data-carte="4000 0000 0000 0002">4000 0000 0000 0002</button> est refusée. Aucune donnée de carte n’est enregistrée.</p>
              </div>
            </div>
          </fieldset>

          <div class="commande-fin">
            <p class="alerte" id="alerteCommande" role="alert" hidden></p>
            <button type="submit" class="bouton plein grand" id="valider"></button>
            <p class="sourd" id="finAide"></p>
          </div>
        </form>
        <aside class="recap" id="recap" aria-labelledby="recapTitre"></aside>
      </section>`;
    rendreCreneaux(); majRecap(); majModePaiement();
    const form = $('#formCommande');
    $('#tel').addEventListener('input', e => { e.target.value = fmtTel(e.target.value); });
    $('#carteNum').addEventListener('input', e => { e.target.value = fmtCarte(e.target.value); });
    $('#carteExp').addEventListener('input', e => { if (e.inputType !== 'deleteContentBackward') e.target.value = fmtExp(e.target.value); });
    $('#carteCvc').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); });
    form.addEventListener('input', e => {
      const t = e.target;
      if (t.name === 'jour') { brouillon.date = t.value; rendreCreneaux(); erreurChamp('heure', ''); }
      else if (t.name === 'heure') { brouillon.heure = t.value; erreurChamp('heure', ''); }
      else if (t.name === 'mode') { brouillon.mode = t.value; majModePaiement(); }
      else if (t.name === 'livr') { brouillon.livr = t.value; majModeLivraison(); }
      else if (['nom', 'email', 'tel', 'note', 'adresse', 'cp', 'ville', 'instr'].includes(t.name)) brouillon[t.name] = t.value;
      if (REGLES[t.name] && $(`[data-champ="${t.name}"]`).classList.contains('invalide')) erreurChamp(t.name, '');
      garderBrouillon(); majRecap(); alerteCommande('');
    });
    form.addEventListener('focusout', e => { const t = e.target; if (REGLES[t.name] && t.value.trim()) validerChamp(t.name); });
    form.addEventListener('click', e => {
      const b = e.target.closest('[data-carte]'); if (!b) return;
      $('#carteNum').value = b.dataset.carte; erreurChamp('carteNum', '');
      if (!$('#carteExp').value) { const d = new Date(); $('#carteExp').value = `12/${String(d.getFullYear() + 2).slice(-2)}`; }
      if (!$('#carteCvc').value) $('#carteCvc').value = '123';
      if (!$('#carteNom').value) $('#carteNom').value = $('#nom').value;
      ['carteExp', 'carteCvc', 'carteNom'].forEach(id => $('#' + id).value && erreurChamp(id, ''));
      $('#carteNum').focus();
    });
    form.addEventListener('submit', soumettre);
  }
  // retrait ou livraison : adresse, libellés et créneaux suivent le choix
  function majModeLivraison() {
    const l = livre();
    $('#adresseChamps').hidden = !l;
    $('#etapeQuandRepere').textContent = l ? 'Livraison' : 'Retrait';
    $('#etapeQuandTitre').textContent = l ? `Quand vous livre-t-on${FINE}?` : `Quand passez-vous${FINE}?`;
    $('#etapeQuandAide').textContent = l ? 'Le livreur vous appelle quelques minutes avant d’arriver.' : 'Votre boîte vous attend à la boutique, 1 rue de Sainte-Geneviève, 91240 Saint-Michel-sur-Orge.';
    $('#surplaceTitre').textContent = l ? 'Payer à la livraison' : 'Payer sur place au retrait';
    $('#surplaceAide').textContent = l ? 'Carte ou espèces, au livreur.' : 'Carte ou espèces, en boutique.';
    if (!l) ['adresse', 'cp', 'ville'].forEach(id => erreurChamp(id, ''));
    rendreCreneaux(); majModePaiement();
  }
  function majModePaiement() {
    const carteMode = brouillon.mode === 'carte';
    $('#carteChamps').hidden = !carteMode;
    $('#finAide').textContent = carteMode ? 'Paiement simulé : rien n’est débité.' : livre() ? 'Vous réglerez au livreur.' : 'Vous réglerez en boutique au moment du retrait.';
    majRecap();
  }
  function attente(oui) {
    enCours = oui;
    const b = $('#valider'); if (!b) return;
    b.disabled = oui; b.classList.toggle('attend', oui);
    oui ? b.setAttribute('aria-busy', 'true') : b.removeAttribute('aria-busy');
    if (oui) b.innerHTML = '<span class="roue" aria-hidden="true"></span>Paiement en cours…';
    $$('#formCommande fieldset').forEach(f => { f.disabled = oui; });
    if (!oui) majRecap();
  }
  async function soumettre(ev) {
    ev.preventDefault();
    if (enCours) return;
    alerteCommande('');
    const carteMode = brouillon.mode === 'carte';
    const ids = [...(livre() ? ['adresse', 'cp', 'ville'] : []), 'nom', 'email', 'tel', ...(carteMode ? ['carteNum', 'carteExp', 'carteCvc', 'carteNom'] : [])];
    const rates = ids.filter(id => !validerChamp(id));
    const sansHeure = !brouillon.heure;
    erreurChamp('heure', sansHeure ? (livre() ? 'Choisissez l’heure de livraison.' : 'Choisissez l’heure à laquelle vous passerez.') : '');
    if (sansHeure) { $('#etapeRetrait').scrollIntoView({ block: 'start', behavior: reduit.matches ? 'auto' : 'smooth' }); ($('#creneaux input:not(:disabled)') || $('#valider')).focus({ preventScroll: true }); return; }
    if (rates.length) { $('#' + rates[0]).focus(); return; }
    const c = WM.creneaux(brouillon.date, livre() ? 'livraison' : 'retrait').find(x => x.heure === brouillon.heure);
    if (!c || c.restant < 1) { rendreCreneaux(); majRecap(); erreurChamp('heure', 'Ce créneau vient d’être pris. Choisissez-en un autre.'); $('#etapeRetrait').scrollIntoView({ block: 'start' }); return; }
    const court = WM.panier().find(l => dansPanier(l.id) > l.stock);
    if (court) { alerteCommande(`Il ne reste que ${court.stock} × ${court.nom} en vitrine. Ajustez votre panier, le reste de la commande est conservé.`); return; }

    let paiement = { mode: 'surplace' };
    if (carteMode) {
      const carte = { numero: $('#carteNum').value, exp: $('#carteExp').value, cvc: $('#carteCvc').value, nom: $('#carteNom').value };
      attente(true);
      let r;
      try { r = await WM.payer(carte); } catch { r = { ok: false, message: 'Le paiement n’a pas pu aboutir. Réessayez dans un instant.' }; }
      if (etat.vue !== 'commande' || !$('#formCommande')) { enCours = false; return; }
      attente(false);
      if (!r.ok) {
        const id = /expiration/i.test(r.message) ? 'carteExp' : /cryptogramme/i.test(r.message) ? 'carteCvc' : /nom/i.test(r.message) ? 'carteNom' : 'carteNum';
        erreurChamp(id, r.message + (id === 'carteNum' && /refus/i.test(r.message) ? ' Votre commande et vos coordonnées sont conservées.' : ''));
        $('#' + id).focus();
        return;
      }
      paiement = { mode: 'carte', ref: r.ref, carte4: r.carte4 };
    }
    enCours = true;
    try {
      const cmd = WM.passerCommande({ client: { nom: brouillon.nom, email: brouillon.email, tel: brouillon.tel }, retrait: { date: brouillon.date, heure: brouillon.heure }, paiement, note: brouillon.note || '',
        mode: livre() ? 'livraison' : 'retrait', livraison: livre() ? { adresse: brouillon.adresse, cp: brouillon.cp, ville: brouillon.ville, instructions: brouillon.instr || '' } : null });
      try { sessionStorage.removeItem(BROUILLON); } catch {}
      enCours = false;
      location.hash = '#/merci/' + encodeURIComponent(cmd.id);
    } catch (err) {
      enCours = false;
      rendreCreneaux(); majRecap();
      alerteCommande(err.message + (carteMode ? ' Le paiement n’a pas été encaissé.' : ''));
    }
  }

  /* ---------- Confirmation ---------- */
  function vueMerci(id) {
    etat.vue = 'merci';
    const c = WM.commande(id);
    if (!c) {
      document.title = 'Commande introuvable — Boulangerie W&M';
      vue.innerHTML = `<section class="page-simple"><div class="vide"><p class="repere">Confirmation</p><h1 class="t2" tabindex="-1">Cette commande est introuvable</h1><p>Le numéro « ${esc(id || '')} » ne correspond à aucune commande enregistrée sur cet appareil.</p><a class="bouton plein" href="compte.html">Voir mes commandes</a><a class="lien" href="#/">Revenir à la boutique</a></div></section>`;
      return;
    }
    document.title = `Commande ${c.id} confirmée — Boulangerie W&M`;
    const premier = c.lignes.map(l => WM.produit(l.id)).find(p => p && colore(p)) || WM.produit(c.lignes[0].id);
    const t = premier ? teinte(premier) : { c: '#14120f', e: '#f2eee5' };
    const p = c.paiement, prenom = c.client.nom.trim().split(/\s+/)[0];
    const paie = p.mode === 'carte'
      ? `Payée par carte${p.carte4 ? ` se terminant par ${esc(p.carte4)}` : ''}.${p.ref ? ` Référence ${esc(p.ref)}.` : ''}`
      : `À régler ${c.mode === 'livraison' ? 'au livreur' : 'en boutique au retrait'}${NB}: ${WM.euro(c.total)}.`;
    const livree = c.mode === 'livraison', adr = c.livraison;
    vue.innerHTML = `
      <section class="merci" style="--fond:${t.c};--encre:${t.e}">
        <div class="merci-haut">
          <p class="repere">Commande reçue</p>
          <h1 class="merci-num" tabindex="-1"><span class="sr">Commande numéro </span>${esc(c.id)}</h1>
          <p class="merci-phrase">Merci ${esc(prenom)}. ${livree ? `On vous livre ${esc(WM.dateLongue(c.retrait.date))} vers ${heureFr(c.retrait.heure)}.` : `On vous attend ${esc(WM.dateLongue(c.retrait.date))} à ${heureFr(c.retrait.heure)}.`}</p>
          <p class="note-main merci-note" aria-hidden="true">${livree ? 'le livreur vous appelle avant d’arriver' : 'donnez ce numéro au comptoir'}</p>
          ${premier ? `<figure class="merci-photo${premier.petite ? ' petite' : ''}"><img src="${esc(premier.img)}" alt="" width="472" height="834"></figure>` : ''}
        </div>
        <div class="merci-bas">
          <dl class="merci-infos">
            ${livree ? `<div><dt>Livraison</dt><dd>${esc(WM.dateLongue(c.retrait.date))}, vers ${heureFr(c.retrait.heure)}<br>${esc(adr.adresse)}, ${esc(adr.cp)} ${esc(adr.ville)}${adr.instructions ? `<br>${esc(adr.instructions)}` : ''}</dd></div>`
              : `<div><dt>Retrait</dt><dd>${esc(WM.dateLongue(c.retrait.date))}, ${heureFr(c.retrait.heure)}<br>1 rue de Sainte-Geneviève, 91240 Saint-Michel-sur-Orge</dd></div>`}
            <div><dt>Paiement</dt><dd>${paie}</dd></div>
            <div><dt>Au nom de</dt><dd>${esc(c.client.nom)}<br>${esc(c.client.tel)}</dd></div>
            ${c.note ? `<div><dt>Votre mot</dt><dd>${esc(c.note)}</dd></div>` : ''}
          </dl>
          <div class="merci-recap">
            <h2 class="t3">Dans votre boîte</h2>
            <ul>${c.lignes.map(l => `<li><span>${l.qte} × ${esc(l.nom)}${l.parfum ? `<small>${esc(l.parfum)}</small>` : ''}</span><span class="prix">${WM.euro(l.prix * l.qte)}</span></li>`).join('')}</ul>
            ${c.frais ? `<p class="recap-sous"><span>Livraison</span><span class="prix">${WM.euro(c.frais)}</span></p>` : ''}
            <p class="recap-total"><span>Total</span><span class="prix">${WM.euro(c.total)}</span></p>
          </div>
          <p class="merci-actions"><a class="bouton plein" href="compte.html#/commande/${encodeURIComponent(c.id)}">Suivre ma commande</a><a class="bouton" href="#/">Retourner à la boutique</a></p>
        </div>
      </section>`;
  }

  /* ---------- Clics délégués dans la vue ---------- */
  vue.addEventListener('click', e => {
    const a = e.target.closest('[data-ajout]');
    if (a) { ajouter(a.dataset.ajout, 1, a); return; }
    if (e.target.closest('[data-ouvrir-panier]')) { ouvrirPanier(); return; }
    if (e.target.closest('[data-effacer]')) { fermerRecherche(); etat.tri = ''; etat.dispo = false; $('#tri').value = ''; $('#dispo').checked = false; grille(); $('#etal').scrollIntoView({ block: 'nearest' }); return; }
    /* Choisir un rayon pendant une recherche : on quitte la recherche. */
    const rayon = e.target.closest('#rayons ul a');
    if (rayon && etat.q) { fermerRecherche(); if (rayon.getAttribute('href') === (location.hash || '#/')) grille(); }
    const q = e.target.closest('[data-qte]');
    if (q) { qteFiche += +q.dataset.qte; majFiche(); return; }
    const pq = e.target.closest('[data-pq]');
    if (pq) {
      const li = pq.closest('li'), i = +li.dataset.parfum;
      qteParfums[i] = Math.max(0, (qteParfums[i] || 0) + +pq.dataset.pq);
      const err = $('#parfum-err'); err.hidden = true; $('#parfums').classList.remove('invalide');
      majFiche(); return;
    }
    if (e.target.closest('#ajoutFiche')) {
      const pf = $('#parfums'), bouton = e.target.closest('#ajoutFiche');
      if (!pf) { if (ajouter(etat.produit, qteFiche, bouton)) { qteFiche = 1; majFiche(); } return; }
      const p = WM.produit(etat.produit);
      const choix = p.parfums.map((nom, i) => ({ nom, q: qteParfums[i] || 0 })).filter(c => c.q > 0);
      if (!choix.length) {
        const err = $('#parfum-err'); err.textContent = 'Choisissez au moins un parfum avec le bouton +.'; err.hidden = false;
        pf.classList.add('invalide'); $('[data-pq="1"]', pf).focus();
        return;
      }
      try { choix.forEach(c => WM.ajouterAuPanier(p.id, c.q, c.nom)); }
      catch (err) { toast(err.message, { erreur: true }); majFiche(); return; }
      const total = choix.reduce((n, c) => n + c.q, 0);
      toast(`${total} × ${p.nom} dans votre panier : ${choix.map(c => `${c.q} ${c.nom}`).join(', ')}.`, { action: { libelle: 'Voir le panier', fn: () => ouvrirPanier() } });
      bouton.classList.remove('fait'); void bouton.offsetWidth; bouton.classList.add('fait');
      setTimeout(() => bouton.classList.remove('fait'), 900);
      qteParfums = []; majFiche();
    }
  });

  /* ---------- Routage ---------- */
  function lireRoute() {
    const [nom = '', arg = ''] = location.hash.replace(/^#\/?/, '').split('/').map(s => { try { return decodeURIComponent(s); } catch { return s; } });
    if (nom === 'p' && arg) return { vue: 'fiche', arg };
    if (nom === 'panier') return { vue: 'panier' };
    if (nom === 'commande') return { vue: 'commande' };
    if (nom === 'merci') return { vue: 'merci', arg };
    return { vue: 'catalogue', arg: nom === 'c' && WM.categories().some(c => c.id === arg) ? arg : null };
  }
  let nomsVT = [];
  const nommer = el => { if (el) { el.style.viewTransitionName = 'photo'; nomsVT.push(el); } };
  const denommer = () => { nomsVT.forEach(el => { el.style.viewTransitionName = ''; }); nomsVT = []; };
  function route(premiere = false) {
    const r = lireRoute(), avant = { vue: etat.vue, produit: etat.produit };
    if (r.vue === 'panier') {
      /* Le panneau s'ouvre par-dessus la vue en cours (le catalogue à l'arrivée directe) et la route reste #/panier
         tant qu'il est ouvert ; à la fermeture, fermerPanier() remet la route précédente. */
      if (!etat.vue) { etat.cat = null; vueCatalogue(); }
      ouvrirPanier();
      return;
    }
    if (panierOuvert() && etat.vue && (location.hash || '#/') === etat.dernierHash) { fermerPanier(); return; }
    etat.dernierHash = location.hash || '#/';
    fermerPanier(false);
    if (!premiere) { clearTimeout(toastT); cacherToast(); }
    if (r.vue === 'catalogue' && avant.vue === 'catalogue' && $('#rayons')) {
      if (etat.cat !== r.arg) { if (etat.q) fermerRecherche(); etat.cat = r.arg; document.title = (etat.cat ? nomCategorie(etat.cat) + ' — ' : '') + 'Boutique — Boulangerie W&M'; majOnglets(); changerGrille(); }
      return;
    }
    if (avant.vue === 'catalogue') etat.defil = scrollY;
    const maj = () => {
      denommer();
      if (r.vue === 'catalogue') { etat.cat = r.arg; vueCatalogue(); }
      else if (r.vue === 'fiche') vueFiche(r.arg);
      else if (r.vue === 'commande') vueCommande();
      else vueMerci(r.arg);
      const retour = r.vue === 'catalogue' && avant.vue === 'fiche';
      scrollTo({ top: retour ? etat.defil : 0, behavior: 'instant' });
      if (retour) {
        const c = $(`.pp[data-id="${CSS.escape(avant.produit || '')}"]`);
        if (c) { c.closest('.case').classList.add('vu'); nommer($('.pp-photo', c)); }
      }
      if (!premiere) { const h = $('h1', vue); if (h) h.focus({ preventScroll: true }); }
    };
    if (premiere || reduit.matches || !document.startViewTransition) {
      maj(); denommer();
      if (!premiere && !reduit.matches) { vue.classList.remove('entre'); void vue.offsetWidth; vue.classList.add('entre'); }
      return;
    }
    if (avant.vue === 'catalogue' && r.vue === 'fiche') nommer($(`#etal .pp[data-id="${CSS.escape(r.arg)}"] .pp-photo`));
    const t = document.startViewTransition(maj);
    t.finished.finally(denommer);
  }
  addEventListener('hashchange', () => route());

  /* ---------- Changements du magasin ---------- */
  WM.on(() => {
    majCompteur();
    if (panierOuvert()) rendrePanier();
    majStocks();
    if (etat.vue === 'fiche') majFiche();
    if (etat.vue === 'commande' && !enCours) { if (!WM.panier().length || !$('#recap')) vueCommande(); else majRecap(); }
  });

  majCompteur();
  rendrePanier();
  route(true);
})();
