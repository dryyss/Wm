/* Boulangerie W&M — espace client.
   Routes : #/ (tableau de bord ou connexion), #/commandes, #/commande/<id>, #/profil.
   Toutes les données viennent de window.WM (store.js). */
(() => {
  'use strict';
  const WM = window.WM;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const vue = $('#vue');
  const NB = ' ', FINE = ' ';
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const a = i => `data-a style="--i:${i}"`;

  const ADRESSE_CARTE = 'https://www.google.com/maps/search/?api=1&query=Boulangerie+W%26M+1+rue+de+Sainte-Genevi%C3%A8ve+91240+Saint-Michel-sur-Orge';
  const EN_COURS = ['recue', 'preparation', 'prete', 'en_livraison'];
  const ETAPES_R = [
    ['recue', 'Reçue', 'Commande enregistrée'],
    ['preparation', 'En préparation', 'La boutique s’en occupe'],
    ['prete', 'Prête', 'À retirer à la boutique'],
    ['retiree', 'Retirée', 'Bonne dégustation'],
  ];
  const ETAPES_L = [
    ['recue', 'Reçue', 'Commande enregistrée'],
    ['preparation', 'En préparation', 'La boutique s’en occupe'],
    ['prete', 'Prête', 'Le livreur la récupère'],
    ['en_livraison', 'En route', 'Le livreur arrive'],
    ['livree', 'Livrée', 'Bonne dégustation'],
  ];
  const etapesDe = c => (WM.modeDe(c) === 'livraison' ? ETAPES_L : ETAPES_R);
  const livree = c => WM.modeDe(c) === 'livraison';
  const TITRES_ETAT = { recue: 'Bien reçue.', preparation: 'En préparation.', prete: 'C’est prêt.', en_livraison: 'En route.', retiree: 'Retirée.', livree: 'Livrée.', annulee: 'Annulée.' };
  // Les dix cases de la carte de fidélité : les trompe-l'œil du catalogue d'abord, complétés par le reste si besoin.
  const etal = () => { const tous = WM.produits({ tous: true }); return [...tous.filter(p => p.cat === 'trompe'), ...tous.filter(p => p.cat !== 'trompe')].slice(0, 10); };

  /* ---------- Formats ---------- */
  const heure = h => { const [hh, mm] = String(h).split(':'); return `${+hh}${NB}h${mm === '00' ? '' : NB + mm}`; };
  function jour(dateISO) {
    const d = new Date(); const auj = WM.dateISO(d);
    d.setDate(d.getDate() + 1); const demain = WM.dateISO(d);
    d.setDate(d.getDate() - 2); const hier = WM.dateISO(d);
    return dateISO === auj ? 'aujourd’hui' : dateISO === demain ? 'demain' : dateISO === hier ? 'hier' : WM.dateLongue(dateISO);
  }
  const quand = c => `${jour(c.retrait.date)} à ${heure(c.retrait.heure)}`;
  const nbArticles = c => c.lignes.reduce((s, l) => s + l.qte, 0);
  const pluriel = (n, mot) => `${n}${NB}${mot}${n > 1 ? 's' : ''}`;
  const resume = c => c.lignes.map(l => `${l.qte}${NB}×${NB}${l.nom}${l.parfum ? ` (${l.parfum})` : ''}`).join(', ');
  const prenom = u => (u.nom || '').trim().split(/\s+/)[0] || '';
  const enCours = c => EN_COURS.includes(c.etat);
  const echeance = c => `${c.retrait.date}T${c.retrait.heure}`;
  const photo = id => { const p = WM.produit(id); return p ? p.img : null; };

  function paiement(c) {
    const p = c.paiement, carte = `Carte${p.carte4 ? ` •••• ${p.carte4}` : ' bancaire'}`;
    const ref = p.ref ? `Référence ${p.ref}` : '';
    if (p.statut === 'remboursee') return { titre: `${p.mode === 'carte' ? carte : 'Paiement'}, remboursée`, detail: ref };
    if (p.statut === 'annulee') return { titre: 'Rien à payer', detail: 'La commande a été annulée avant le règlement.' };
    if (p.mode === 'carte') return { titre: `${carte}, payée`, detail: ref };
    if (p.statut === 'payee') return { titre: 'Payée sur place', detail: '' };
    return livree(c) ? { titre: 'À payer au livreur', detail: `${WM.euro(c.total)} à régler à la livraison.` } : { titre: 'À payer sur place', detail: `${WM.euro(c.total)} à régler au retrait.` };
  }

  /* ---------- Route ---------- */
  let onglet = 'connexion';   // onglet de l'écran d'accès
  let filtre = null;          // 'cours' | 'passees' — null : choisi selon les commandes
  function resoudre() {
    const [, nom = '', id = ''] = (location.hash || '#/').split('/');
    const u = WM.utilisateur();
    if (nom === 'commande' && id) {
      const c = WM.commande(decodeURIComponent(id));
      if (!c) return { vue: 'introuvable', id: decodeURIComponent(id), u };
      if (c.clientId && !u) return { vue: 'acces', motif: 'Connectez-vous pour suivre cette commande.', u };
      if (c.clientId && u.id !== c.clientId) return { vue: 'introuvable', id: c.id, u };
      return { vue: 'commande', id: c.id, c, u };
    }
    if (!u) return { vue: 'acces', motif: nom === 'commandes' ? 'Connectez-vous pour retrouver vos commandes.' : nom === 'profil' ? 'Connectez-vous pour modifier votre profil.' : '', u };
    if (nom === 'commandes') return { vue: 'commandes', u };
    if (nom === 'profil') return { vue: 'profil', u };
    return { vue: 'bord', u };
  }
  function signature(r) {
    const liste = () => WM.commandes({ clientId: r.u.id }).map(c => [c.id, c.etat, c.paiement.statut]);
    switch (r.vue) {
      case 'acces': return r.motif;
      case 'bord': return JSON.stringify([r.u.id, r.u.nom, r.u.points, liste()]);
      case 'commandes': return JSON.stringify([r.u.id, liste()]);
      case 'commande': return JSON.stringify([r.u && r.u.id, r.c]);
      case 'profil': return r.u.id;
      default: return r.id;
    }
  }

  /* ---------- Briques ---------- */
  const lignes = (...l) => l.map(t => `<span class="ligne"><span>${t}</span></span>`).join('');
  function navCompte(actif) {
    const lien = (href, cle, nom) => `<a href="${href}"${actif === cle ? ' aria-current="page"' : ''}>${nom}</a>`;
    return `<nav class="sous-menu" aria-label="Mon compte" ${a(3)}>${lien('#/', 'bord', 'Tableau de bord')}${lien('#/commandes', 'commandes', 'Mes commandes')}${lien('#/profil', 'profil', 'Profil')}<button type="button" data-action="deconnecter">Se déconnecter</button></nav>`;
  }
  function frise(c, compacte) {
    return `<ol class="frise${compacte ? ' compacte' : ''}" data-frise="${esc(c.id)}" aria-label="Suivi de la commande ${esc(c.id)}">${etapesDe(c).map(([, nom, aide]) =>
      `<li><span class="frise-pt" aria-hidden="true"></span><span class="frise-nom">${nom}<span class="sr" data-sr></span></span>${compacte ? '' : `<span class="frise-aide">${aide}</span>`}</li>`).join('')}</ol>`;
  }
  function ligneCommande(c, i) {
    const photos = c.lignes.map(l => photo(l.id)).filter(Boolean).slice(0, 3);
    return `<li ${a(i)}><a class="cmd" href="#/commande/${encodeURIComponent(c.id)}">
      <span class="cmd-photos" aria-hidden="true">${photos.map((p, k) => `<img src="${esc(p)}" alt="" width="60" height="76" loading="lazy" style="--k:${k}">`).join('')}</span>
      <span class="cmd-qui"><b>${esc(c.id)}</b><span>${esc(resume(c))}</span></span>
      <span class="cmd-retrait"><span class="repere">${livree(c) ? 'Livraison' : 'Retrait'}</span><span>${quand(c)}</span></span>
      <span class="prix">${WM.euro(c.total)}</span>
      <span class="etiquette ${c.etat}">${WM.ETATS_NOMS[c.etat]}</span>
      <span class="cmd-va" aria-hidden="true">→</span>
    </a></li>`;
  }

  /* ---------- Vue : accès (connexion / création) ---------- */
  function champMdp(id, label, auto, aide) {
    return `<div class="champ"><label for="${id}">${label}</label>
      <div class="mdp"><input id="${id}" name="mdp" type="password" autocomplete="${auto}" required data-regle="${auto === 'new-password' ? 'mdp-neuf' : 'mdp'}" aria-describedby="${id}-e${aide ? ` ${id}-a` : ''}">
      <button type="button" class="mdp-voir" data-action="voir-mdp" aria-controls="${id}" aria-pressed="false">Afficher</button></div>
      ${aide ? `<p class="aide" id="${id}-a">${aide}</p>` : ''}<p class="erreur" id="${id}-e" hidden></p></div>`;
  }
  function vueAcces(r) {
    const co = onglet === 'connexion';
    return `<div class="acces">
      <section class="affiche acces-affiche" style="--a-fond:var(--rouge);--a-encre:var(--ivoire)">
        <p class="repere" ${a(0)}>Mon compte</p>
        <h1 class="t1" id="titre" tabindex="-1">${lignes('On se', `connaît${FINE}?`)}</h1>
        ${r.motif ? `<p class="acces-motif" ${a(2)}>${r.motif}</p>` : ''}
        <ol class="acces-plus" ${a(3)}>
          <li><span>01</span>Suivez votre commande jusqu’au retrait.</li>
          <li><span>02</span>Recommandez vos pièces préférées en un geste.</li>
          <li><span>03</span>Votre carte de fidélité se remplit toute seule.</li>
        </ol>
        <div class="acces-eventail" aria-hidden="true" ${a(4)}>
          <figure><img src="../assets/photos/mangue.jpg" alt="" width="472" height="834"></figure>
          <figure><img src="../assets/photos/pistache.jpg" alt="" width="472" height="834"></figure>
          <figure><img src="../assets/photos/pomme.jpg" alt="" width="472" height="834"></figure>
          <p class="note-main acces-note">ceci n’est pas une pomme</p>
        </div>
      </section>
      <section class="acces-formes" aria-label="Connexion ou création de compte">
        <div class="acces-carte">
        <div class="onglets" role="tablist" aria-label="Accès au compte" data-actif="${co ? 'connexion' : 'inscription'}" ${a(2)}>
          <button type="button" role="tab" id="ongConnexion" aria-controls="panConnexion" aria-selected="${co}" ${co ? '' : 'tabindex="-1"'} data-action="onglet" data-onglet="connexion">Se connecter</button>
          <button type="button" role="tab" id="ongInscription" aria-controls="panInscription" aria-selected="${!co}" ${co ? 'tabindex="-1"' : ''} data-action="onglet" data-onglet="inscription">Créer un compte</button>
        </div>
        <div role="tabpanel" id="panConnexion" aria-labelledby="ongConnexion" ${co ? '' : 'hidden'}>
          <div class="acces-accueil"><h2 class="t3">Bon retour parmi nous</h2><p class="sourd">Connectez-vous pour retrouver vos commandes et vos points.</p></div>
          <form id="formConnexion" class="forme" novalidate>
            <p class="forme-erreur" role="alert" hidden></p>
            <div class="champ"><label for="coEmail">Adresse e-mail</label>
              <input id="coEmail" name="email" type="email" autocomplete="username" inputmode="email" autocapitalize="none" spellcheck="false" required data-regle="email" aria-describedby="coEmail-e" placeholder="vous@exemple.fr"><p class="erreur" id="coEmail-e" hidden></p></div>
            ${champMdp('coMdp', 'Mot de passe', 'current-password')}
            <button class="bouton plein" type="submit">Se connecter <span aria-hidden="true">→</span></button>
          </form>
          <p class="bascule">Pas encore de compte ? <button type="button" class="lien" data-action="onglet" data-onglet="inscription" data-focus>Créer un compte</button></p>
          <aside class="essai">
            <div><p class="repere">Compte de démonstration</p>
            <p><b>demo@wm.test</b> · <b>demo1234</b></p></div>
            <button class="bouton petit" type="button" data-action="remplir-demo">Remplir</button>
          </aside>
        </div>
        <div role="tabpanel" id="panInscription" aria-labelledby="ongInscription" ${co ? 'hidden' : ''}>
          <div class="acces-accueil"><h2 class="t3">Bienvenue chez W&amp;M</h2><p class="sourd">Une minute suffit, et votre premier fruit se pose dès la première commande.</p></div>
          <form id="formInscription" class="forme" novalidate>
            <p class="forme-erreur" role="alert" hidden></p>
            <div class="champ"><label for="inNom">Prénom et nom</label>
              <input id="inNom" name="nom" type="text" autocomplete="name" required data-regle="nom" aria-describedby="inNom-e"><p class="erreur" id="inNom-e" hidden></p></div>
            <div class="champ"><label for="inEmail">Adresse e-mail</label>
              <input id="inEmail" name="email" type="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false" required data-regle="email" aria-describedby="inEmail-e"><p class="erreur" id="inEmail-e" hidden></p></div>
            <div class="champ"><label for="inTel">Téléphone <span class="facultatif">(facultatif)</span></label>
              <input id="inTel" name="tel" type="tel" autocomplete="tel" inputmode="tel" data-regle="tel" aria-describedby="inTel-e inTel-a">
              <p class="aide" id="inTel-a">Il vous sera demandé à chaque commande à retirer&nbsp;: autant le noter une fois.</p><p class="erreur" id="inTel-e" hidden></p></div>
            ${champMdp('inMdp', 'Mot de passe', 'new-password', '8 caractères au minimum.')}
            <button class="bouton plein" type="submit">Créer mon compte <span aria-hidden="true">→</span></button>
          </form>
          <p class="bascule">Déjà un compte ? <button type="button" class="lien" data-action="onglet" data-onglet="connexion" data-focus>Se connecter</button></p>
        </div>
        </div>
      </section>
    </div>`;
  }

  /* ---------- Vue : tableau de bord ---------- */
  function carteFidelite() {
    const f = WM.fidelite(), surCarte = f.points % f.palier, poses = Math.floor(surCarte / 10), part = (surCarte % 10) / 10;
    const fruits = etal(), cases = Array.from({ length: 10 }, (_, i) => {
      const img = fruits[i] ? fruits[i].img : '../assets/photos/etal.jpg';
      const etat = i < poses ? 'pose' : i === poses && part > 0 ? 'commence' : 'libre';
      return `<li class="${etat}" style="--i:${i};--reste:${etat === 'commence' ? (1 - part).toFixed(2) : 1}">${etat === 'libre' ? '' : `<img src="${esc(img)}" alt="" width="120" height="120" loading="lazy">`}<span class="voile"></span></li>`;
    }).join('');
    const dit = `${pluriel(poses, 'fruit')} posé${poses > 1 ? 's' : ''} sur 10${part > 0 ? ', le suivant est commencé' : ''}`;
    const suite = f.points === 0
      ? `L’étal est vide pour l’instant. Le premier fruit se pose à 10${NB}points.`
      : `Encore <b>${pluriel(f.reste, 'point')}</b> et l’étal est complet${FINE}: une pièce vous est offerte.`;
    return `<section class="fid" aria-labelledby="fidTitre" ${a(5)}>
      <header class="fid-tete"><div><p class="repere">Carte de fidélité</p><h2 class="t3" id="fidTitre">Votre étal</h2></div>
        <p class="fid-points"><b>${f.points}</b> ${f.points > 1 ? 'points' : 'point'}</p></header>
      <ol class="fid-etal" role="img" aria-label="${dit}">${cases}</ol>
      <p class="fid-suite">${suite}${f.offertes ? ` Vous avez déjà rempli ${f.offertes === 1 ? 'un étal' : f.offertes + NB + 'étals'}.` : ''}</p>
      <p class="fid-regle">Règle de démonstration&nbsp;: 1&nbsp;point par euro dépensé, un fruit posé tous les 10&nbsp;points, 100&nbsp;points =&nbsp;une pièce offerte.</p>
      <p class="note-main fid-note" aria-hidden="true">un fruit tous les dix points</p>
    </section>`;
  }
  function vueBord(r) {
    const toutes = WM.commandes({ clientId: r.u.id });
    const cours = toutes.filter(enCours).sort((x, y) => echeance(x).localeCompare(echeance(y)));
    const une = cours[0], autres = toutes.filter(c => !une || c.id !== une.id).slice(0, 3);
    const derniere = toutes.find(c => c.etat !== 'annulee') || toutes[0];
    const vignette = derniere ? photo(derniere.lignes[0].id) : null;
    const bloc = une ? (() => {
      const photos = une.lignes.map(l => photo(l.id)).filter(Boolean).slice(0, 2);
      const p = WM.produit(une.lignes[0].id);
      return `<section class="encours" aria-labelledby="encoursTitre" data-a style="--i:4;--c-fond:${p ? p.couleur : 'var(--pistache)'};--c-encre:${p ? p.encre : 'var(--nuit)'}">
        <div class="encours-photos" aria-hidden="true">${photos.map((s, k) => `<img src="${esc(s)}" alt="" width="200" height="250" style="--k:${k}">`).join('')}</div>
        <div class="encours-texte">
          <p class="repere">Commande en cours · ${esc(une.id)}</p>
          <h2 class="t2" id="encoursTitre">${TITRES_ETAT[une.etat]}</h2>
          <p class="encours-quoi">À retirer <b>${quand(une)}</b>. ${esc(resume(une))}, ${WM.euro(une.total)}.</p>
          ${frise(une, true)}
          <div class="rang"><a class="bouton plein" href="#/commande/${encodeURIComponent(une.id)}">Suivre la commande</a>
          ${cours.length > 1 ? `<a class="lien" href="#/commandes">Voir ${cours.length - 1 === 1 ? 'l’autre commande' : `les ${cours.length - 1} autres commandes`} en cours</a>` : ''}</div>
        </div>
      </section>`;
    })() : `<section class="encours rien" aria-labelledby="encoursTitre" data-a style="--i:4;--c-fond:var(--pistache);--c-encre:var(--nuit)">
        <div class="encours-photos" aria-hidden="true"><img src="../assets/photos/etal.jpg" alt="" width="200" height="250" style="--k:0"></div>
        <div class="encours-texte">
          <p class="repere">Commande en cours</p>
          <h2 class="t2" id="encoursTitre">Rien à retirer pour l’instant.</h2>
          <p class="encours-quoi">Choisissez vos pâtisseries en ligne, réservez un créneau, et passez les prendre à la boutique.</p>
          <div class="rang"><a class="bouton plein" href="boutique.html">Choisir des pâtisseries</a></div>
        </div>
      </section>`;
    return `<section class="affiche" style="--a-fond:var(--rouge);--a-encre:var(--ivoire)">
        <p class="repere" ${a(0)}>Mon compte</p>
        <h1 class="t1" id="titre" tabindex="-1">${lignes('Bonjour,', esc(prenom(r.u)) + '.')}</h1>
        ${navCompte('bord')}
        <figure class="affiche-photo" ${a(4)}><img src="${esc(vignette || '../assets/photos/pomme.jpg')}" alt="" width="472" height="834"></figure>
        <p class="note-main affiche-note" aria-hidden="true" ${a(6)}>${derniere && vignette ? `la dernière fois${FINE}: ${esc(derniere.lignes[0].nom)}` : 'ceci n’est pas une pomme'}</p>
      </section>
      <div class="bord">
        ${bloc}
        ${carteFidelite()}
        <section class="dernieres" aria-labelledby="dernTitre">
          <header class="section-tete" ${a(6)}><h2 class="t2" id="dernTitre">${une ? 'Vos autres commandes' : 'Vos dernières commandes'}</h2>
            ${toutes.length ? '<a class="lien" href="#/commandes">Voir toutes mes commandes</a>' : ''}</header>
          ${autres.length ? `<ul class="cmds">${autres.map((c, i) => ligneCommande(c, 7 + i)).join('')}</ul>`
            : `<p class="sourd" ${a(7)}>${toutes.length ? 'Pas d’autre commande pour l’instant.' : 'Votre première commande apparaîtra ici, avec son suivi jusqu’au retrait.'}</p>`}
          <p class="rang" ${a(10)}><a class="bouton" href="boutique.html">Ouvrir la boutique</a></p>
        </section>
      </div>`;
  }

  /* ---------- Vue : mes commandes ---------- */
  function listeCommandes(toutes) {
    const cours = toutes.filter(enCours), passees = toutes.filter(c => !enCours(c));
    const f = filtre || (cours.length || !passees.length ? 'cours' : 'passees');
    const liste = f === 'cours' ? cours : passees;
    const bouton = (cle, nom, n) => `<button type="button" class="filtre" data-action="filtrer" data-filtre="${cle}" aria-pressed="${f === cle}">${nom} <span>${n}</span></button>`;
    const vide = f === 'cours'
      ? `<div class="vide"><h3 class="t3">Aucune commande en cours.</h3><p>Dès que vous commandez, le suivi s’affiche ici${FINE}: reçue, en préparation, prête.</p>
          <div class="rang"><a class="bouton plein" href="boutique.html">Choisir des pâtisseries</a>${passees.length ? '<button class="bouton" type="button" data-action="filtrer" data-filtre="passees">Voir les commandes passées</button>' : ''}</div></div>`
      : `<div class="vide"><h3 class="t3">Aucune commande passée.</h3><p>Les commandes retirées ou annulées se rangent ici. Vous pourrez les recommander d’un geste.</p>
          <div class="rang">${cours.length ? '<button class="bouton" type="button" data-action="filtrer" data-filtre="cours">Voir les commandes en cours</button>' : '<a class="bouton plein" href="boutique.html">Choisir des pâtisseries</a>'}</div></div>`;
    return `<div class="filtres" role="group" aria-label="Filtrer les commandes" ${a(4)}>${bouton('cours', 'En cours', cours.length)}${bouton('passees', 'Passées', passees.length)}</div>
      <div id="liste" aria-live="polite">${liste.length ? `<ul class="cmds">${liste.map((c, i) => ligneCommande(c, 5 + Math.min(i, 8))).join('')}</ul>` : `<div ${a(5)}>${vide}</div>`}</div>`;
  }
  function vueCommandes(r) {
    const toutes = WM.commandes({ clientId: r.u.id });
    const corps = toutes.length ? listeCommandes(toutes)
      : `<div class="vide-grand" ${a(4)}>
          <figure class="vide-photo"><img src="../assets/photos/vitrine.jpg" alt="" width="478" height="806"></figure>
          <div class="vide"><h2 class="t2">Pas encore de commande.</h2>
            <p>Choisissez vos pâtisseries, réservez un créneau de retrait, et suivez ici la préparation jusqu’au moment de passer à la boutique.</p>
            <a class="bouton plein" href="boutique.html">Choisir des pâtisseries</a></div>
          <p class="note-main vide-note" aria-hidden="true">elles n’attendent que vous</p>
        </div>`;
    return `<section class="affiche" style="--a-fond:var(--mangue);--a-encre:var(--nuit)">
        <p class="repere" ${a(0)}>Mon compte</p>
        <h1 class="t1" id="titre" tabindex="-1">${lignes('Mes', 'commandes.')}</h1>
        ${navCompte('commandes')}
      </section>
      <div class="page" id="commandesCorps">${corps}</div>`;
  }

  /* ---------- Vue : détail d'une commande ---------- */
  function vueCommande(r) {
    const c = r.c, annulee = c.etat === 'annulee', p = WM.produit(c.lignes[0].id), pay = paiement(c);
    const fond = annulee ? '#e4ddcf' : p ? p.couleur : 'var(--ivoire)', encre = annulee ? 'var(--nuit)' : p ? p.encre : 'var(--nuit)';
    const phrase = {
      recue: 'Votre commande est enregistrée. Tant que la préparation n’a pas commencé, vous pouvez encore l’annuler.',
      preparation: 'La boutique prépare votre commande. Elle ne peut plus être annulée en ligne.',
      prete: livree(c) ? 'Votre commande est prête. Le livreur la prend en charge et vous appellera avant d’arriver.' : `Votre commande vous attend à la boutique. Donnez simplement le numéro ${c.id} ou votre nom.`,
      en_livraison: 'Le livreur est en route. Gardez votre téléphone à portée de main, il vous appelle quelques minutes avant d’arriver.',
      retiree: 'Vous avez retiré cette commande. Bonne dégustation.',
      livree: 'Votre commande a été livrée. Bonne dégustation.',
      annulee: c.paiement.statut === 'remboursee' ? 'Cette commande est annulée et son paiement est remboursé. Les articles ont été remis en vitrine.' : 'Cette commande est annulée. Les articles ont été remis en vitrine et rien n’est à payer.',
    }[c.etat];
    const vignettes = c.lignes.map(l => photo(l.id)).filter(Boolean).slice(0, 2);
    return `<section class="affiche affiche-cmd${annulee ? ' est-annulee' : ''}" style="--a-fond:${fond};--a-encre:${encre}">
        <p class="repere" ${a(0)}>${r.u && c.clientId ? '<a class="retour" href="#/commandes">← Mes commandes</a>' : '<span>Commande passée sans compte</span>'}</p>
        <p class="cmd-id" ${a(1)}><span>Commande ${esc(c.id)}</span><span class="etiquette ${c.etat}">${WM.ETATS_NOMS[c.etat]}</span></p>
        <h1 class="t1" id="titre" tabindex="-1"><span class="sr">Commande ${esc(c.id)}${FINE}: </span>${lignes(TITRES_ETAT[c.etat])}</h1>
        <p class="affiche-phrase" ${a(3)}>${esc(phrase)}</p>
        <div class="affiche-photos" aria-hidden="true">${vignettes.map((s, k) => `<figure ${a(4 + k)}><img src="${esc(s)}" alt="" width="472" height="834" style="--k:${k}"></figure>`).join('')}</div>
      </section>
      <div class="page detail">
        ${annulee ? '' : `<section class="suivi" aria-labelledby="suiviTitre" ${a(4)}><h2 class="repere" id="suiviTitre">Suivi</h2>${frise(c)}</section>`}
        <section class="retrait" aria-labelledby="retraitTitre" ${a(5)}>
          <h2 class="t3" id="retraitTitre">${annulee ? 'Ce qui était prévu' : livree(c) ? 'La livraison' : 'Le retrait'}</h2>
          <dl class="fiche">
            <div><dt>Jour</dt><dd class="fiche-fort">${jour(c.retrait.date) === WM.dateLongue(c.retrait.date) ? WM.dateLongue(c.retrait.date) : `${jour(c.retrait.date)}, ${WM.dateLongue(c.retrait.date)}`}</dd></div>
            <div><dt>Heure</dt><dd class="fiche-fort">${livree(c) ? 'vers ' : ''}${heure(c.retrait.heure)}</dd></div>
            ${livree(c) && c.livraison ? `<div><dt>Livrée à</dt><dd>${esc(c.livraison.adresse)}<br>${esc(c.livraison.cp)} ${esc(c.livraison.ville)}${c.livraison.instructions ? `<br><span class="sourd">${esc(c.livraison.instructions)}</span>` : ''}</dd></div>`
            : `<div><dt>Adresse</dt><dd>Boulangerie W&amp;M<br>1 rue de Sainte-Geneviève<br>91240 Saint-Michel-sur-Orge<br><a class="lien" href="${ADRESSE_CARTE}" target="_blank" rel="noopener">Ouvrir l’itinéraire<span class="sr"> (nouvel onglet)</span></a></dd></div>`}
            <div><dt>Au nom de</dt><dd>${esc(c.client.nom)}<br><span class="sourd">${esc(c.client.tel)}</span></dd></div>
            <div><dt>Paiement</dt><dd>${esc(pay.titre)}${pay.detail ? `<br><span class="sourd">${esc(pay.detail)}</span>` : ''}</dd></div>
            ${c.note ? `<div><dt>Votre mot</dt><dd>${esc(c.note)}</dd></div>` : ''}
          </dl>
        </section>
        <section class="ticket" aria-labelledby="ticketTitre" ${a(6)}>
          <h2 class="t3" id="ticketTitre">${pluriel(nbArticles(c), 'article')}</h2>
          <ul class="ticket-lignes">${c.lignes.map(l => { const s = photo(l.id); return `<li>${s ? `<img src="${esc(s)}" alt="" width="56" height="70" loading="lazy">` : '<span class="sans-photo"></span>'}<span class="ticket-nom"><b>${esc(l.nom)}</b>${l.parfum ? `<span class="ticket-parfum">${esc(l.parfum)}</span>` : ''}<span class="sourd">${l.qte}${NB}×${NB}${WM.euro(l.prix)}</span></span><span class="prix">${WM.euro(l.prix * l.qte)}</span></li>`; }).join('')}</ul>
          ${c.frais ? `<p class="ticket-total frais"><span>Livraison</span><b>${WM.euro(c.frais)}</b></p>` : ''}
          <p class="ticket-total"><span>Total</span><b>${WM.euro(c.total)}</b></p>
          <div class="rang actions">
            <button class="bouton plein" type="button" data-action="recommander" data-id="${esc(c.id)}">Commander à nouveau</button>
            ${WM.annulable(c) ? `<button class="bouton danger" type="button" id="btnAnnuler" data-action="annuler" data-id="${esc(c.id)}">Annuler la commande</button>` : ''}
          </div>
          ${!r.u && !c.clientId ? `<p class="sourd ticket-pied">Gardez ce lien${FINE}: sans compte, c’est le seul moyen de retrouver cette commande. <a class="lien" href="#/">Créer un compte</a></p>` : ''}
        </section>
      </div>`;
  }
  function vueIntrouvable(r) {
    return `<section class="affiche" style="--a-fond:var(--nuit);--a-encre:var(--ivoire)">
        <p class="repere" ${a(0)}>Commande ${esc(r.id)}</p>
        <h1 class="t1" id="titre" tabindex="-1">${lignes('Introuvable.')}</h1>
        <p class="affiche-phrase" ${a(3)}>Ce numéro ne correspond à aucune commande ${r.u ? 'de votre compte' : 'enregistrée dans ce navigateur'}. Vérifiez le lien reçu, ou retrouvez vos commandes depuis votre compte.</p>
        <p class="rang" ${a(4)}><a class="bouton plein" href="${r.u ? '#/commandes' : '#/'}">${r.u ? 'Voir mes commandes' : 'Ouvrir mon compte'}</a><a class="bouton" href="boutique.html">Ouvrir la boutique</a></p>
      </section>`;
  }

  /* ---------- Vue : profil ---------- */
  function vueProfil(r) {
    const u = r.u;
    return `<section class="affiche" style="--a-fond:var(--pistache);--a-encre:var(--nuit)">
        <p class="repere" ${a(0)}>Mon compte</p>
        <h1 class="t1" id="titre" tabindex="-1">${lignes('Profil.')}</h1>
        ${navCompte('profil')}
      </section>
      <div class="page profil">
        <section class="bloc" aria-labelledby="pCoord" ${a(4)}>
          <div class="bloc-tete"><h2 class="t3" id="pCoord">Coordonnées</h2><p class="sourd">Elles préremplissent vos commandes à retirer.</p></div>
          <form id="formProfil" class="forme" novalidate>
            <p class="forme-erreur" role="alert" hidden></p>
            <div class="champ"><label for="prNom">Prénom et nom</label>
              <input id="prNom" name="nom" type="text" autocomplete="name" required data-regle="nom" value="${esc(u.nom)}" aria-describedby="prNom-e"><p class="erreur" id="prNom-e" hidden></p></div>
            <div class="champ"><label for="prTel">Téléphone</label>
              <input id="prTel" name="tel" type="tel" autocomplete="tel" inputmode="tel" data-regle="tel" value="${esc(u.tel)}" aria-describedby="prTel-e"><p class="erreur" id="prTel-e" hidden></p></div>
            <div class="champ"><span class="libelle">Adresse e-mail</span>
              <p class="fige">${esc(u.email)}</p><p class="aide">C’est votre identifiant. Elle ne se modifie pas dans cette démonstration.</p></div>
            <button class="bouton plein" type="submit">Enregistrer mes coordonnées</button>
          </form>
        </section>
        <section class="bloc" aria-labelledby="pMdp" ${a(5)}>
          <div class="bloc-tete"><h2 class="t3" id="pMdp">Mot de passe</h2><p class="sourd">8 caractères au minimum.</p></div>
          <form id="formMdp" class="forme" novalidate>
            <p class="forme-erreur" role="alert" hidden></p>
            <input type="text" name="email" autocomplete="username" value="${esc(u.email)}" hidden>
            ${champMdp('mdpActuel', 'Mot de passe actuel', 'current-password')}
            ${champMdp('mdpNeuf', 'Nouveau mot de passe', 'new-password')}
            <button class="bouton plein" type="submit">Changer le mot de passe</button>
          </form>
        </section>
        <section class="bloc" aria-labelledby="pSession" ${a(6)}>
          <div class="bloc-tete"><h2 class="t3" id="pSession">Session</h2><p class="sourd">Compte créé le ${new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(u.creeLe))}.</p></div>
          <div class="forme"><p>Vous êtes connecté sur ce navigateur. Votre panier est conservé si vous vous déconnectez.</p>
            <div class="rang"><button class="bouton" type="button" data-action="deconnecter">Se déconnecter</button></div></div>
        </section>
        <section class="bloc" aria-labelledby="pSuppr" ${a(7)}>
          <div class="bloc-tete"><h2 class="t3" id="pSuppr">Supprimer le compte</h2></div>
          <div class="forme"><p>Votre nom, votre téléphone et vos ${pluriel(u.points, 'point')} de fidélité seront effacés. Vos commandes ne seront plus consultables ici. C’est définitif.</p>
            <div class="rang"><button class="bouton danger" type="button" id="btnSupprimer" data-action="supprimer">Supprimer mon compte…</button></div></div>
        </section>
      </div>`;
  }

  /* ---------- Rendu ---------- */
  const VUES = { acces: vueAcces, bord: vueBord, commandes: vueCommandes, commande: vueCommande, profil: vueProfil, introuvable: vueIntrouvable };
  const TITRES = { acces: 'Connexion', bord: 'Mon compte', commandes: 'Mes commandes', profil: 'Profil', introuvable: 'Commande introuvable' };
  let actuel = { cle: null, sig: null }, jeton = 0;
  const friseVue = {};   // dernière étape dessinée par commande, pour animer depuis l'état précédent
  const etatsVus = {};   // dernier état connu des commandes affichées, pour annoncer les changements

  function poserFrises(animer) {
    $$('[data-frise]', vue).forEach(ol => {
      const c = WM.commande(ol.dataset.frise); if (!c) return;
      const idx = etapesDe(c).findIndex(e => e[0] === c.etat), cle = ol.dataset.frise + (ol.classList.contains('compacte') ? ':c' : '');
      const depuis = animer ? -1 : (friseVue[cle] ?? idx);
      const poser = (n, d) => $$('li', ol).forEach((li, i) => {
        li.style.setProperty('--d', (Math.max(0, i - Math.max(d, 0)) * .28 + (animer ? .5 : 0)).toFixed(2) + 's');
        li.classList.toggle('fait', i < n); li.classList.toggle('ici', i === n);
        if (i === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
        $('[data-sr]', li).textContent = i < n ? ' (terminée)' : i === n ? ' (étape actuelle)' : ' (à venir)';
      });
      ol.classList.toggle('finie', WM.TERMINE.includes(c.etat));
      if (depuis !== idx) { poser(depuis, depuis); void ol.offsetWidth; requestAnimationFrame(() => requestAnimationFrame(() => poser(idx, depuis))); }
      else poser(idx, idx);
      friseVue[cle] = idx;
    });
  }

  function monter(anime) {
    const r = resoudre();
    actuel = { cle: r.vue + (r.id || ''), sig: signature(r) };
    const dedans = vue.contains(document.activeElement) ? document.activeElement : null, idFocus = dedans && dedans.id;
    vue.className = `vue vue-${r.vue}${anime ? ' entre' : ''}`;
    vue.innerHTML = VUES[r.vue](r);
    document.title = `${r.vue === 'commande' ? `Commande ${r.id}` : TITRES[r.vue]} — Boulangerie W&M`;
    poserFrises(anime);
    // suivi des états pour les annonces en direct
    const visibles = r.vue === 'commande' ? [r.c] : r.u && (r.vue === 'bord' || r.vue === 'commandes') ? WM.commandes({ clientId: r.u.id }) : [];
    visibles.forEach(c => {
      const avant = etatsVus[c.id];
      if (avant && avant !== c.etat && !anime) annoncer(c);
      etatsVus[c.id] = c.etat;
    });
    if (anime) { scrollTo({ top: 0, behavior: 'instant' }); const t = $('#titre', vue); if (t && premierRendu) t.focus({ preventScroll: true }); }
    else if (dedans && !$('dialog[open]')) { const cible = (idFocus && document.getElementById(idFocus)) || $('#titre', vue); if (cible) cible.focus({ preventScroll: true }); }
    premierRendu = true;
  }
  let premierRendu = false;  // au tout premier affichage, on laisse le focus au document

  function rendre(force) {
    const r = resoudre(), cle = r.vue + (r.id || ''), sig = signature(r);
    if (!force && cle === actuel.cle && sig === actuel.sig) return;
    const nouvelle = cle !== actuel.cle, moi = ++jeton;
    if (!nouvelle) return monter(false);
    actuel = { cle, sig };
    if (!vue.firstElementChild || vue.firstElementChild.tagName === 'NOSCRIPT' || calme.matches) return monter(true);
    vue.classList.add('sort');
    setTimeout(() => { if (moi === jeton) monter(true); }, 170);
  }

  function annoncer(c) {
    const m = { recue: `La commande ${c.id} est reçue.`, preparation: `La commande ${c.id} est maintenant en préparation.`, prete: livree(c) ? `La commande ${c.id} est prête, le livreur la prend en charge.` : `La commande ${c.id} est prête${FINE}: elle vous attend à la boutique.`, en_livraison: `La commande ${c.id} est en route.`, livree: `La commande ${c.id} est livrée.`, retiree: `La commande ${c.id} est retirée.`, annulee: `La commande ${c.id} est annulée.` }[c.etat];
    toast(m);
  }

  /* ---------- Toast ---------- */
  const elToast = $('#toast'); let minuterie;
  function toast(message, erreur) {
    elToast.textContent = message; elToast.classList.toggle('erreur', !!erreur);
    requestAnimationFrame(() => elToast.classList.add('vu'));
    clearTimeout(minuterie); minuterie = setTimeout(() => elToast.classList.remove('vu'), 5200);
  }

  /* ---------- Formulaires ---------- */
  const REGLES = {
    nom: (v, envoi) => !v.trim() ? (envoi ? 'Indiquez votre prénom et votre nom.' : '') : '',
    email: (v, envoi) => !v.trim() ? (envoi ? 'Indiquez votre adresse e-mail.' : '') : /^\S+@\S+\.\S+$/.test(v.trim()) ? '' : 'Cette adresse semble incomplète. Exemple : prenom@exemple.fr',
    tel: v => !v.trim() || v.replace(/\D/g, '').length === 10 ? '' : 'Un numéro compte 10 chiffres, par exemple 06 12 34 56 78.',
    mdp: (v, envoi) => !v ? (envoi ? 'Saisissez votre mot de passe.' : '') : '',
    'mdp-neuf': (v, envoi) => !v ? (envoi ? 'Choisissez un mot de passe d’au moins 8 caractères.' : '') : v.length < 8 ? `Encore ${8 - v.length} caractère${8 - v.length > 1 ? 's' : ''} : il en faut au moins 8.` : '',
  };
  function marquer(input, message) {
    const champ = input.closest('.champ'), e = champ && $('.erreur', champ); if (!e) return;
    champ.classList.toggle('invalide', !!message);
    e.textContent = message || ''; e.hidden = !message;
    if (message) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  }
  function verifier(input, envoi) {
    const regle = REGLES[input.dataset.regle]; if (!regle) return true;
    const m = regle(input.value, envoi); marquer(input, m); return !m;
  }
  function verifierTout(form) {
    const faux = $$('[data-regle]', form).filter(i => !verifier(i, true));
    if (faux[0]) faux[0].focus();
    return !faux.length;
  }
  function erreurForme(form, message) {
    const p = $('.forme-erreur', form); p.textContent = message || ''; p.hidden = !message;
  }
  /* Range le message de WM sous le champ qu'il concerne, sinon en tête de formulaire. */
  function placerErreur(form, err) {
    const m = err.message || 'Quelque chose n’a pas fonctionné. Réessayez dans un instant.';
    const cible = /mot de passe/i.test(m) ? $('[name="mdp"]', form) : /e-mail|adresse|compte existe/i.test(m) ? $('[name="email"]:not([hidden])', form) : /nom/i.test(m) ? $('[name="nom"]', form) : null;
    if (cible) { marquer(cible, m); cible.focus(); } else erreurForme(form, m);
  }

  vue.addEventListener('focusout', e => { if (e.target.matches && e.target.matches('[data-regle]')) verifier(e.target, false); });
  vue.addEventListener('input', e => {
    if (!e.target.matches('input')) return;
    if (e.target.closest('.champ.invalide')) marquer(e.target, '');
    const f = e.target.closest('form'); if (f && $('.forme-erreur', f)) erreurForme(f, '');
  });

  vue.addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target; erreurForme(f, '');
    if (!verifierTout(f)) return;
    const v = Object.fromEntries(new FormData(f));
    try {
      if (f.id === 'formConnexion') {
        try { const u = WM.connecter(v.email, v.mdp); toast(`Bonjour ${prenom(u)}, vous êtes connecté.`); }
        catch (err) { erreurForme(f, `${err.message} Vérifiez les deux champs, puis réessayez.`); $('#coMdp').focus(); }
      } else if (f.id === 'formInscription') {
        const u = WM.inscrire({ nom: v.nom, email: v.email, tel: v.tel, motdepasse: v.mdp });
        onglet = 'connexion'; toast(`Bienvenue ${prenom(u)}. Votre compte est créé.`);
      } else if (f.id === 'formProfil') {
        WM.majProfil({ nom: v.nom, tel: v.tel }); toast('Vos coordonnées sont enregistrées.');
      } else if (f.id === 'formMdp') {
        const actuelMdp = $('#mdpActuel'), neuf = $('#mdpNeuf');
        try { WM.connecter(WM.utilisateur().email, actuelMdp.value); }
        catch { marquer(actuelMdp, 'Ce n’est pas le mot de passe actuel de ce compte. Réessayez.'); actuelMdp.focus(); return; }
        WM.majProfil({ motdepasse: neuf.value });
        f.reset(); $$('.mdp-voir', f).forEach(b => basculerMdp(b, false));
        toast('Votre mot de passe est changé.');
      }
    } catch (err) { placerErreur(f, err); }
  });

  function basculerMdp(b, voir) {
    const i = document.getElementById(b.getAttribute('aria-controls'));
    i.type = voir ? 'text' : 'password'; b.setAttribute('aria-pressed', String(voir)); b.textContent = voir ? 'Masquer' : 'Afficher';
  }
  function choisirOnglet(nom, focus) {
    onglet = nom;
    const liste = $('.onglets', vue); if (liste) liste.dataset.actif = nom;
    $$('[role="tab"]', vue).forEach(t => {
      const oui = t.dataset.onglet === nom;
      t.setAttribute('aria-selected', String(oui)); t.tabIndex = oui ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !oui;
      if (oui && focus) t.focus();
    });
  }
  vue.addEventListener('keydown', e => {
    if (!e.target.matches('[role="tab"]') || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    choisirOnglet(e.key === 'Home' ? 'connexion' : e.key === 'End' ? 'inscription' : onglet === 'connexion' ? 'inscription' : 'connexion', true);
  });

  /* ---------- Dialogues ---------- */
  const dlgAnnuler = $('#dlgAnnuler'), dlgSupprimer = $('#dlgSupprimer');
  let aAnnuler = null;
  function ouvrir(d) { d.showModal(); }
  function fermer(d) {
    if (calme.matches) return d.close();
    d.classList.add('part'); setTimeout(() => { d.classList.remove('part'); d.close(); }, 180);
  }
  $$('.dialogue').forEach(d => {
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-fermer]')) fermer(d); });   // clic sur le fond ou « Garder »
    d.addEventListener('cancel', e => { e.preventDefault(); fermer(d); });
  });
  $('#dlgAnnulerOui').addEventListener('click', () => {
    const id = aAnnuler; dlgAnnuler.close();
    try { WM.annulerCommande(id); } catch (err) { toast(err.message, true); }
    const t = $('#titre', vue); if (t) t.focus({ preventScroll: true });
  });
  $('#formSupprimer').addEventListener('submit', e => {
    e.preventDefault();
    const u = WM.utilisateur(), champ = $('#supprEmail');
    if (!u) return dlgSupprimer.close();
    if (champ.value.trim().toLowerCase() !== u.email) { marquer(champ, `Ce n’est pas l’adresse de ce compte. Saisissez ${u.email} pour confirmer.`); champ.focus(); return; }
    dlgSupprimer.close();
    if (location.hash !== '#/') history.replaceState(null, '', '#/');
    WM.supprimerCompte(); toast('Votre compte est supprimé.');
    const t = $('#titre', vue); if (t) t.focus({ preventScroll: true });
  });
  $('#supprEmail').addEventListener('input', e => marquer(e.target, ''));

  /* ---------- Actions ---------- */
  vue.addEventListener('click', e => {
    const b = e.target.closest('[data-action]'); if (!b) return;
    const action = b.dataset.action;
    if (action === 'voir-mdp') basculerMdp(b, b.getAttribute('aria-pressed') !== 'true');
    else if (action === 'onglet') choisirOnglet(b.dataset.onglet, b.hasAttribute('data-focus'));
    else if (action === 'remplir-demo') {
      $('#coEmail').value = 'demo@wm.test'; $('#coMdp').value = 'demo1234';
      marquer($('#coEmail'), ''); marquer($('#coMdp'), ''); erreurForme($('#formConnexion'), '');
      $('#formConnexion button[type="submit"]').focus();
    } else if (action === 'deconnecter') {
      if (location.hash !== '#/' && location.hash !== '') history.replaceState(null, '', '#/');
      onglet = 'connexion'; filtre = null;
      WM.deconnecter(); toast('Vous êtes déconnecté. À bientôt.');
    } else if (action === 'filtrer') {
      filtre = b.dataset.filtre;
      const u = WM.utilisateur(), corps = $('#commandesCorps'); if (!u || !corps) return;
      corps.innerHTML = listeCommandes(WM.commandes({ clientId: u.id }));
      corps.classList.remove('rejoue'); void corps.offsetWidth; corps.classList.add('rejoue');
      $(`.filtre[data-filtre="${filtre}"]`, corps).focus();
    } else if (action === 'recommander') {
      const c = WM.commande(b.dataset.id); if (!c) return;
      let n = 0; try { n = WM.recommander(c.id); } catch (err) { return toast(err.message, true); }
      if (!n) return toast('Ces articles sont épuisés ou déjà au maximum dans votre panier : rien n’a été ajouté.', true);
      if (n < c.lignes.length) { toast(`${n} article${n > 1 ? 's' : ''} sur ${c.lignes.length} ajouté${n > 1 ? 's' : ''} au panier, le reste est épuisé. Ouverture du panier…`); setTimeout(() => { location.href = 'boutique.html#/panier'; }, 2200); }
      else location.href = 'boutique.html#/panier';
    } else if (action === 'annuler') {
      const c = WM.commande(b.dataset.id); if (!c) return;
      aAnnuler = c.id;
      $('#dlgAnnulerTitre').textContent = `Annuler la commande ${c.id} ?`;
      $('#dlgAnnulerTexte').textContent = `${resume(c)}, à retirer ${quand(c)}. Les articles seront remis en vitrine${c.paiement.statut === 'payee' ? ' et votre paiement par carte sera remboursé' : ''}. Une commande annulée ne peut pas être rétablie.`;
      ouvrir(dlgAnnuler);
    } else if (action === 'supprimer') {
      const u = WM.utilisateur(); if (!u) return;
      $('#dlgSupprimerTitre').textContent = `Supprimer le compte ${u.email} ?`;
      $('#supprEmail').value = ''; marquer($('#supprEmail'), '');
      ouvrir(dlgSupprimer);
    }
  });

  /* ---------- Démarrage ---------- */
  const panierNb = $('#panierNb');
  const majPanier = () => { const n = WM.totalPanier().articles; if (panierNb.textContent !== String(n)) panierNb.textContent = n; };
  WM.on(() => { majPanier(); rendre(false); });
  addEventListener('hashchange', () => rendre(false));
  majPanier(); rendre(true);
})();
