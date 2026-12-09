/* Boulangerie W&M — gestion (commandes, produits, créneaux, clients, chiffres).
   Ne parle qu'à `window.WM` (store.js). Chaque vue est une fonction qui renvoie du HTML ;
   `rendre()` le fusionne dans la page (éléments repérés par data-cle) pour garder le focus,
   les saisies en cours et permettre aux tickets de glisser d'une colonne à l'autre. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sansAccent = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const NB = ' ', FINE = ' ';
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const DOUX = 'cubic-bezier(.16,1,.3,1)';

  const vue = $('#vue'), dlg = $('#dialogue'), pan = $('#panneau'), toastEl = $('#toast');
  const VUES_NOMS = ['commandes', 'produits', 'creneaux', 'clients', 'chiffres'];
  const COURS = ['recue', 'preparation', 'prete', 'en_livraison'];
  const verbe = c => ({ recue: 'Lancer la préparation', preparation: 'Marquer prête', prete: WM.modeDe(c) === 'livraison' ? 'Confier au livreur' : 'Remettre au client', en_livraison: 'Marquer livrée' }[c.etat]);
  const FAIT = { preparation: 'passe en préparation', prete: 'est prête', retiree: 'est remise au client', en_livraison: 'part en livraison', livree: 'est livrée' };
  const VIDE = { recue: 'Rien à lancer pour l’instant.', preparation: 'Aucune préparation en cours.', prete: 'Rien n’attend le client ni le livreur.', en_livraison: 'Aucun livreur sur la route.' };
  const TYPES = [['', 'Tout'], ['retrait', 'Retraits'], ['livraison', 'Livraisons']];
  /* Ce qu'il y a à faire dans chaque colonne, dit simplement. */
  const AIDE = { recue: 'Nouvelles commandes, à lancer', preparation: 'En cours de préparation', prete: 'Attendent le client ou le livreur', en_livraison: 'En route chez le client' };
  /* Le mode d'emploi s'affiche tant qu'on n'a pas répondu « J'ai compris ». */
  const guideVu = () => { try { return localStorage.getItem('wm-gestion-guide') === '1'; } catch { return false; } };
  const JOURS = [[1, 'Lun', 'lundi'], [2, 'Mar', 'mardi'], [3, 'Mer', 'mercredi'], [4, 'Jeu', 'jeudi'], [5, 'Ven', 'vendredi'], [6, 'Sam', 'samedi'], [0, 'Dim', 'dimanche']];

  /* ---------- Dates, nombres ---------- */
  const auj = () => WM.dateISO(new Date());
  const decale = n => { const d = new Date(); d.setDate(d.getDate() + n); return WM.dateISO(d); };
  const midi = iso => new Date(iso + 'T12:00');
  const fmtCourt = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  const jourCourt = iso => iso === auj() ? 'Aujourd’hui' : iso === decale(1) ? 'Demain' : iso === decale(-1) ? 'Hier' : fmtCourt.format(midi(iso));
  const heureFr = h => h.replace(':', `${FINE}h${FINE}`);
  const quand = c => new Date(`${c.retrait.date}T${c.retrait.heure}`).getTime();
  const parRetrait = (a, b) => (a.retrait.date + a.retrait.heure).localeCompare(b.retrait.date + b.retrait.heure) || a.creeLe - b.creeLe;
  const nombre = v => { const n = parseFloat(String(v).replace(/[\s  €]/g, '').replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
  const prixSaisi = n => Number(n).toFixed(2).replace('.', ',');
  const pluriel = (n, un, des) => `${n}${NB}${n > 1 ? des : un}`;

  /* ---------- État de l'interface ---------- */
  const ui = {
    vue: 'commandes',
    cmd: { mode: 'cours', onglet: 'recue', q: '', hDate: '', hEtat: '', type: '' },
    prod: { q: '', filtre: 'tout' },
    cren: { date: auj() },
    cli: { q: '', tri: 'depense', sens: -1 },
    acces: '',
    nouvelles: new Set(),
  };
  let connues = new Set(WM.commandes().map(c => c.id));
  let focusApres = null, premiere = true;

  /* ---------- Fusion du DOM (éléments repérés par data-cle) ---------- */
  function fusion(de, vers) {
    for (const a of [...de.attributes]) if (!vers.hasAttribute(a.name)) de.removeAttribute(a.name);
    for (const a of [...vers.attributes]) if (de.getAttribute(a.name) !== a.value) de.setAttribute(a.name, a.value);
    const t = de.tagName;
    if (t === 'INPUT') { if (de.type === 'checkbox' || de.type === 'radio') de.checked = vers.checked; else if (de !== document.activeElement && !de.hasAttribute('data-libre') && de.value !== vers.value) de.value = vers.value; return; }
    if (t === 'TEXTAREA') { if (de !== document.activeElement) de.value = vers.value; return; }
    fusionEnfants(de, vers);
    if (t === 'SELECT') de.value = vers.value;
  }
  function fusionEnfants(de, vers) {
    const anciens = new Map();
    for (const c of de.children) if (c.dataset.cle) anciens.set(c.dataset.cle, c);
    let cur = de.firstChild;
    for (const n of [...vers.childNodes]) {
      let cible = null;
      if (n.nodeType === 1 && n.dataset.cle) { cible = anciens.get(n.dataset.cle) || null; if (cible && cible.tagName !== n.tagName) cible = null; }
      else if (cur && cur.nodeType === n.nodeType && (n.nodeType !== 1 || (cur.tagName === n.tagName && !cur.dataset.cle))) cible = cur;
      if (cible) {
        if (cible === cur) cur = cur.nextSibling; else de.insertBefore(cible, cur);
        if (n.nodeType === 1) fusion(cible, n); else if (cible.nodeValue !== n.nodeValue) cible.nodeValue = n.nodeValue;
      } else de.insertBefore(n, cur);
    }
    while (cur) { const s = cur.nextSibling; de.removeChild(cur); cur = s; }
  }

  /* ---------- Rendu ---------- */
  function rendre() {
    const admin = WM.estAdmin();
    document.body.classList.toggle('ferme', !admin);
    const html = admin ? VUES[ui.vue]() : vueAcces();
    const places = new Map(), comptes = new Map();
    if (!calme.matches) $$('[data-flip]', vue).forEach(el => { if (el.offsetParent) places.set(el.dataset.flip, el.getBoundingClientRect()); });
    $$('[data-compte]').forEach(el => comptes.set(el.dataset.compte, el.textContent));

    const gabarit = document.createElement('main');
    gabarit.innerHTML = html;
    fusionEnfants(vue, gabarit);
    majNav(admin);

    if (!calme.matches) {
      $$('[data-flip]', vue).forEach(el => {
        if (!el.offsetParent) return;
        const a = places.get(el.dataset.flip), b = el.getBoundingClientRect();
        if (a) { const dx = a.left - b.left, dy = a.top - b.top; if (Math.abs(dx) + Math.abs(dy) > 2) el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 460, easing: DOUX }); }
        else if (!premiere) el.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: DOUX });
      });
      $$('[data-compte]').forEach(el => { const av = comptes.get(el.dataset.compte); if (av != null && av !== el.textContent) el.animate([{ transform: 'scale(1.45)' }, { transform: 'none' }], { duration: 420, easing: DOUX }); });
    }
    premiere = false;
    if (focusApres) { const f = focusApres; focusApres = null; const el = typeof f === 'string' ? $(f) : f; (el && el.isConnected && el.offsetParent ? el : $('h1', vue) || vue).focus({ preventScroll: true }); }
  }
  let attente = 0;
  const rendreBientot = () => { cancelAnimationFrame(attente); attente = requestAnimationFrame(rendre); };

  function majNav(admin) {
    const n = admin ? WM.commandes({ etat: 'recue' }).length : 0, nb = $('#nav-nb');
    if (nb.dataset.n !== String(n)) { nb.dataset.n = n; nb.innerHTML = `${n}<span class="sr"> à lancer</span>`; }
    nb.hidden = !n;
    $$('#nav a').forEach(a => a.dataset.vue === ui.vue ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    document.title = (n ? `(${n}) ` : '') + 'Gestion — Boulangerie W&M';
  }

  /* ---------- Message bref, avec action éventuelle (« Défaire ») ---------- */
  let minuterieToast = 0, actionToast = null;
  function toast(msg, o = {}) {
    clearTimeout(minuterieToast); actionToast = o.action || null;
    toastEl.className = 'toast' + (o.erreur ? ' erreur' : '');
    toastEl.innerHTML = `<span>${e(msg)}</span>` + (o.action ? `<button type="button" class="toast-act">${e(o.libelle)}</button>` : '');
    requestAnimationFrame(() => toastEl.classList.add('vu'));
    minuterieToast = setTimeout(() => { toastEl.classList.remove('vu'); setTimeout(() => { if (!toastEl.classList.contains('vu')) toastEl.innerHTML = ''; }, 600); actionToast = null; }, o.action ? 8000 : 3600);
  }
  toastEl.addEventListener('click', ev => { if (ev.target.closest('.toast-act') && actionToast) { const f = actionToast; actionToast = null; clearTimeout(minuterieToast); toastEl.classList.remove('vu'); toastEl.innerHTML = ''; f(); } });
  const annoncer = m => { const a = $('#annonce'); a.textContent = ''; setTimeout(() => { a.textContent = m; }, 60); };
  const oups = err => toast(err.message || 'Une erreur est survenue. Rechargez la page puis réessayez.', { erreur: true });

  /* ---------- Dialogue de confirmation ---------- */
  function confirmer({ titre, corps, oui, non }) {
    return new Promise(res => {
      const retour = document.activeElement;
      $('#dlg-titre').textContent = titre; $('#dlg-corps').innerHTML = corps;
      $('#dlg-oui').textContent = oui; $('#dlg-non').textContent = non;
      dlg.returnValue = ''; dlg.showModal(); $('#dlg-non').focus();
      dlg.addEventListener('close', () => { const ok = dlg.returnValue === 'oui'; if (!ok && retour && retour.isConnected) retour.focus(); res(ok); }, { once: true });
    });
  }
  $('#dlg-oui').addEventListener('click', () => dlg.close('oui'));
  $('#dlg-non').addEventListener('click', () => dlg.close('non'));
  [dlg, pan].forEach(d => d.addEventListener('click', ev => { if (ev.target === d) d.close('non'); }));

  [dlg, pan].forEach(d => d.addEventListener('keydown', ev => {
    if (ev.key !== 'Tab') return;
    const l = $$('a[href],button:not(:disabled),input:not(:disabled),select,textarea,summary', d).filter(el => !(el.type === 'radio' && !el.checked) && (el.offsetParent || el.classList.contains('sr')));
    if (!l.length) return;
    const a = document.activeElement, premier = l[0], dernier = l[l.length - 1];
    if (ev.shiftKey && (a === premier || !d.contains(a))) { ev.preventDefault(); dernier.focus(); }
    else if (!ev.shiftKey && (a === dernier || !d.contains(a))) { ev.preventDefault(); premier.focus(); }
  }));

  /* =====================================================================
     Accès
     ===================================================================== */
  function vueAcces() {
    return `<section class="acces" data-cle="acces">
      <div class="acces-affiche">
        <p class="repere">Boulangerie W&amp;M · Gestion</p>
        <h1 class="t1" tabindex="-1">L’envers<br>du décor.</h1>
        <p class="note-main" aria-hidden="true">réservé à l’équipe</p>
      </div>
      <div class="acces-forme">
        <form data-form="acces" novalidate>
          <h2 class="t3">Entrer dans la gestion</h2>
          <div class="champ${ui.acces ? ' invalide' : ''}">
            <label for="code">Code d’accès</label>
            <input id="code" name="code" type="password" data-libre autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="code-err"${ui.acces ? ' aria-invalid="true"' : ''}>
            <p class="erreur" id="code-err" role="alert">${e(ui.acces)}</p>
          </div>
          <button class="bouton plein grand" type="submit">Ouvrir la gestion</button>
        </form>
        <p class="acces-demo"><b>Démonstration.</b> Le code est <code>wm2026</code>. Cet écran n’offre aucune vraie sécurité${NB}: les données restent dans ce navigateur et le code est lisible par tous.</p>
        <p><a class="lien" href="boutique.html">Retourner à la boutique</a></p>
      </div>
    </section>`;
  }

  /* =====================================================================
     1. Commandes — le passe
     ===================================================================== */
  const correspond = (c, q) => {
    const n = sansAccent(q).trim(); if (!n) return true;
    return sansAccent(c.id).includes(n.replace(/\s+/g, '')) || sansAccent(c.client.nom).includes(n);
  };
  function paiement(c) {
    const p = c.paiement, m = `<b>${WM.euro(c.total)}</b>`;
    if (p.statut === 'a_payer') return `<p class="paiement du"><span>À encaisser${NB}:</span> ${m}</p>`;
    if (p.statut === 'payee') return `<p class="paiement ok"><span>${p.mode === 'carte' ? 'Payée par carte' : 'Payée sur place'}</span> ${m}</p>`;
    if (p.statut === 'remboursee') return `<p class="paiement neutre"><span>Carte remboursée</span> ${m}</p>`;
    return `<p class="paiement neutre"><span>Rien encaissé</span> ${m}</p>`;
  }
  const parfum = l => l.parfum ? ` <em class="parfum">${e(l.parfum)}</em>` : '';
  const ligneTexte = l => `${l.qte}${NB}×${NB}${e(l.nom)}${l.parfum ? ` (${e(l.parfum)})` : ''}`;
  const telLien = t => t ? `<a class="tel" href="tel:${e(t.replace(/[^\d+]/g, ''))}">${e(t)}</a>` : '';

  function ticket(c) {
    const neuve = ui.nouvelles.has(c.id), tard = quand(c) < Date.now();
    const livre = WM.modeDe(c) === 'livraison', a = c.livraison;
    const drapeau = neuve ? '<span class="drapeau neuf">Nouvelle</span>' : tard ? `<span class="drapeau tard">${c.etat === 'prete' ? (livre ? 'À faire partir' : 'Client attendu') : c.etat === 'en_livraison' ? 'Livraison attendue' : 'En retard'}</span>` : '';
    const lieu = livre && a ? `<div class="ticket-adresse"><span class="mode-badge livraison">Livraison</span><p>${e(a.adresse)}<br>${e(a.cp)} ${e(a.ville)}${a.instructions ? `<i>${e(a.instructions)}</i>` : ''}</p><a class="lien" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(`${a.adresse}, ${a.cp} ${a.ville}`)}" target="_blank" rel="noopener">Itinéraire<span class="sr"> vers ${e(a.adresse)} (nouvel onglet)</span></a></div>` : '<p class="ticket-mode"><span class="mode-badge">Retrait en boutique</span></p>';
    return `<li class="ticket${neuve ? ' nouvelle' : ''}" data-cle="${e(c.id)}" data-flip="${e(c.id)}" data-etat="${c.etat}">
      <article aria-label="Commande ${e(c.id)}, ${livre ? 'livraison' : 'retrait'} ${e(jourCourt(c.retrait.date).toLowerCase())} à ${e(heureFr(c.retrait.heure))}">
        <header class="ticket-tete">
          <p class="ticket-heure">${e(heureFr(c.retrait.heure))}</p>
          <p class="ticket-num"><b>${e(c.id)}</b><span>${e(jourCourt(c.retrait.date))}</span>${drapeau}</p>
        </header>
        <p class="ticket-client"><b>${e(c.client.nom)}</b>${telLien(c.client.tel)}</p>
        ${lieu}
        <ul class="ticket-lignes">${c.lignes.map(l => `<li><b>${l.qte}</b><i aria-hidden="true">×</i><span>${e(l.nom)}${parfum(l)}</span></li>`).join('')}</ul>
        ${c.note ? `<p class="ticket-note"><span>Note du client</span>${e(c.note)}</p>` : ''}
        ${paiement(c)}
        <div class="ticket-actions">
          <button type="button" class="bouton plein grand" data-act="avancer" data-id="${e(c.id)}">${verbe(c)}<span class="sr"> la commande ${e(c.id)}</span></button>
          ${c.etat === 'en_livraison' ? '' : `<button type="button" class="discret" data-act="annuler" data-id="${e(c.id)}">Annuler<span class="sr"> la commande ${e(c.id)}</span></button>`}
        </div>
      </article>
    </li>`;
  }

  function vueCommandes() {
    const u = ui.cmd, tout = WM.commandes(), q = u.q, toutes = u.type ? tout.filter(c => WM.modeDe(c) === u.type) : tout;
    const nbType = t => tout.filter(c => COURS.includes(c.etat) && (!t || WM.modeDe(c) === t)).length;
    const actives = toutes.filter(c => COURS.includes(c.etat)).sort(parRetrait);
    const passees = toutes.filter(c => !COURS.includes(c.etat));
    const prochaine = actives.find(c => c.etat !== 'prete');
    const resume = actives.length
      ? `${pluriel(actives.length, 'commande en cours', 'commandes en cours')}${prochaine ? ` · prochaine à sortir${NB}: <b>${e(heureFr(prochaine.retrait.heure))}</b>${prochaine.retrait.date !== auj() ? ` (${e(jourCourt(prochaine.retrait.date).toLowerCase())})` : ''}` : ' · tout est prêt'}`
      : 'Aucune commande en cours.';
    const tete = `<header class="vue-tete">
        <div><p class="repere">${e(WM.dateLongue(new Date()))}</p><h1 class="t2" tabindex="-1">${u.mode === 'histo' ? 'Commandes terminées' : 'Commandes en cours'}</h1><p class="resume">${resume}</p></div>
        <div class="vue-outils">
          <div class="champ recherche"><label for="q-cmd">Chercher une commande</label><input id="q-cmd" type="search" data-q="cmd" value="${e(q)}" placeholder="Chercher : numéro ou nom" autocomplete="off" enterkeyhint="search"></div>
          <div class="segments" role="group" aria-label="Type de commande">${TYPES.map(([t, l]) => `<button type="button" data-act="type" data-type="${t}" aria-pressed="${u.type === t}">${l} <span>${nbType(t)}</span></button>`).join('')}</div>
          <div class="segments" role="group" aria-label="Commandes affichées">
            <button type="button" data-act="mode" data-mode="cours" aria-pressed="${u.mode === 'cours'}">En cours <span data-compte="cours">${actives.length}</span></button>
            <button type="button" data-act="mode" data-mode="histo" aria-pressed="${u.mode === 'histo'}">Historique <span>${passees.length}</span></button>
          </div>
        </div>
      </header>`;

    if (u.mode === 'histo') {
      const liste = passees.filter(c => correspond(c, q) && (!u.hDate || c.retrait.date === u.hDate) && (!u.hEtat || c.etat === u.hEtat)).sort((a, b) => parRetrait(b, a));
      const filtre = q || u.hDate || u.hEtat;
      return `<section class="vue v-commandes" data-cle="commandes">${tete}
        <div class="filtres" data-cle="hf">
          <div class="champ"><label for="h-date">Jour de retrait</label><input id="h-date" type="date" data-h="date" value="${e(u.hDate)}"></div>
          <div class="champ"><label for="h-etat">État</label><select id="h-etat" data-h="etat">
            <option value=""${!u.hEtat ? ' selected' : ''}>Terminées et annulées</option><option value="retiree"${u.hEtat === 'retiree' ? ' selected' : ''}>Retirées</option><option value="livree"${u.hEtat === 'livree' ? ' selected' : ''}>Livrées</option><option value="annulee"${u.hEtat === 'annulee' ? ' selected' : ''}>Annulées</option></select></div>
          <button type="button" class="bouton petit" data-act="h-jour" data-date="${auj()}">Voir aujourd’hui</button>
          <button type="button" class="bouton petit" data-act="h-jour" data-date=""${u.hDate ? '' : ' disabled'}>Voir toutes les dates</button>
        </div>
        ${liste.length ? `<p class="compte-liste">${pluriel(liste.length, 'commande', 'commandes')} · ${WM.euro(liste.filter(c => WM.TERMINE.includes(c.etat)).reduce((s, c) => s + c.total, 0))} encaissés</p>
        <div class="defile"><table class="table" data-cle="ht">
          <caption class="sr">Historique des commandes terminées et annulées</caption>
          <thead><tr><th scope="col">Commande</th><th scope="col">Jour</th><th scope="col">Client</th><th scope="col">Contenu</th><th scope="col" class="num">Total</th><th scope="col">État</th><th scope="col">Paiement</th></tr></thead>
          <tbody>${liste.map(c => `<tr data-cle="${e(c.id)}">
            <th scope="row" data-l="Commande">${e(c.id)}</th>
            <td data-l="Jour">${e(jourCourt(c.retrait.date))}, ${e(heureFr(c.retrait.heure))}<br><small class="sourd">${c.mode === 'livraison' ? `Livraison · ${e(c.livraison.ville)}` : 'Retrait'}</small></td>
            <td data-l="Client"><span>${e(c.client.nom)}<br>${telLien(c.client.tel)}</span></td>
            <td data-l="Contenu"><ul class="contenu">${c.lignes.map(l => `<li>${l.qte}${NB}×${NB}${e(l.nom)}${parfum(l)}</li>`).join('')}</ul></td>
            <td data-l="Total" class="num">${WM.euro(c.total)}</td>
            <td data-l="État"><span class="etiquette ${c.etat}">${WM.ETATS_NOMS[c.etat]}</span></td>
            <td data-l="Paiement">${{ payee: c.paiement.mode === 'carte' ? 'Carte' : 'Sur place', remboursee: 'Carte remboursée', annulee: 'Rien encaissé', a_payer: 'À encaisser' }[c.paiement.statut] || ''}</td>
          </tr>`).join('')}</tbody></table></div>`
        : `<div class="vide"><h2 class="t3">${filtre ? 'Aucune commande ne correspond.' : 'L’historique est vide.'}</h2><p class="sourd">${filtre ? 'Élargissez la recherche, changez de jour ou revenez à toutes les dates.' : 'Les commandes retirées, livrées ou annulées seront rangées ici.'}</p>${filtre ? '<button type="button" class="bouton" data-act="h-raz">Effacer les filtres</button>' : ''}</div>`}
      </section>`;
    }

    const vues = actives.filter(c => correspond(c, q));
    const ailleurs = q ? passees.filter(c => correspond(c, q)).length : 0;
    const col = etat => { const l = vues.filter(c => c.etat === etat); return { etat, l }; };
    const cols = COURS.map(col);
    const guide = guideVu() ? '' : `<aside class="guide" data-cle="guide" aria-label="Mode d’emploi">
        <p><b>Comment ça marche.</b> Chaque commande a un seul bouton noir. Un appui la fait passer à l’étape suivante. Une fois remise ou livrée, elle part dans l’historique.</p>
        <ol class="guide-etapes"><li>Reçue</li><li>En préparation</li><li>Prête</li><li>En livraison, si besoin</li></ol>
        <button type="button" class="guide-ok" data-act="guide-ok">J’ai compris</button>
      </aside>`;
    return `<section class="vue v-commandes" data-cle="commandes">${tete}${guide}
      <div class="etats" role="group" aria-label="État affiché" data-cle="etats">${cols.map(c => `<button type="button" data-act="onglet" data-etat="${c.etat}" aria-pressed="${u.onglet === c.etat}"><span>${WM.ETATS_NOMS[c.etat]}</span><b data-compte="o-${c.etat}">${c.l.length}</b></button>`).join('')}</div>
      ${q && !vues.length ? `<div class="vide" data-cle="rien"><h2 class="t3">Aucune commande en cours pour «${NB}${e(q)}${NB}».</h2><p class="sourd">Vérifiez le numéro ou le nom${ailleurs ? `, ou regardez dans l’historique${NB}: ${pluriel(ailleurs, 'commande y correspond', 'commandes y correspondent')}.` : '.'}</p><p class="vide-actions"><button type="button" class="bouton" data-act="q-raz">Effacer la recherche</button>${ailleurs ? '<button type="button" class="bouton plein" data-act="mode" data-mode="histo">Ouvrir l’historique</button>' : ''}</p></div>` : ''}
      <div class="passe" data-onglet="${u.onglet}" data-cle="passe"${q && !vues.length ? ' hidden' : ''}>
        ${cols.map((c, i) => `<section class="colonne" data-etat="${c.etat}" data-cle="col-${c.etat}" aria-label="${WM.ETATS_NOMS[c.etat]}${NB}: ${pluriel(c.l.length, 'commande', 'commandes')}">
          <header class="colonne-tete"><h2><i aria-hidden="true">${i + 1}</i>${WM.ETATS_NOMS[c.etat]}</h2><b data-compte="c-${c.etat}">${c.l.length}</b></header>
          <p class="colonne-aide" data-cle="aide">${AIDE[c.etat]}</p>
          <ul class="tickets">${c.l.map(ticket).join('')}</ul>
          ${c.l.length ? '' : `<p class="colonne-vide" data-cle="vide">${VIDE[c.etat]}</p>`}
        </section>`).join('')}
      </div>
      ${!actives.length ? `<p class="passe-note">Les nouvelles commandes apparaissent ici toutes seules, sans recharger la page.</p>` : ''}
      <p class="passe-demo" data-cle="demo">Démonstration${NB}: <button type="button" class="lien" data-act="simuler">faire arriver une commande d’essai</button></p>
    </section>`;
  }

  function avancer(id) {
    const c = WM.commande(id), apres = c && WM.suivant(c); if (!apres) return;
    const avant = c.etat, duAvant = c.paiement.statut === 'a_payer', fini = WM.TERMINE.includes(apres);
    ui.nouvelles.delete(id);
    focusApres = `[data-act="avancer"][data-id="${id}"]`;
    try { WM.changerEtat(id, apres); } catch (err) { return oups(err); }
    // Défaire : impossible proprement après un encaissement (le magasin ne sait pas « dés-encaisser »).
    const defaire = fini && duAvant ? null : () => { try { focusApres = `[data-act="avancer"][data-id="${id}"]`; WM.changerEtat(id, avant); toast(`${id} revient à l’état « ${WM.ETATS_NOMS[avant]} ».`); } catch (err) { oups(err); } };
    toast(`${id} ${FAIT[apres]}${fini && duAvant ? ` · ${WM.euro(c.total)} encaissés` : ''}.`, defaire ? { action: defaire, libelle: 'Défaire' } : {});
  }
  async function annuler(id) {
    const c = WM.commande(id); if (!c) return;
    const carte = c.paiement.statut === 'payee';
    const ok = await confirmer({
      titre: `Annuler la commande ${id}${NB}?`,
      corps: `<p>Commande de <b>${e(c.client.nom)}</b>, retrait ${e(jourCourt(c.retrait.date).toLowerCase())} à ${e(heureFr(c.retrait.heure))}.</p>
        <ul class="dlg-liste"><li>Le stock est remis en vitrine${NB}: ${c.lignes.map(ligneTexte).join(', ')}.</li>
        <li>${carte ? `Le paiement de <b>${WM.euro(c.total)}</b> est marqué comme remboursé.` : 'Rien n’a été encaissé, il n’y a rien à rembourser.'}</li>
        <li>Pensez à prévenir le client${c.client.tel ? ` au ${e(c.client.tel)}` : ''}.</li></ul>
        <p class="sourd">Une commande annulée ne peut pas être rétablie.</p>`,
      oui: 'Annuler la commande', non: 'Garder la commande',
    });
    if (!ok) return;
    ui.nouvelles.delete(id); focusApres = 'h1';
    try { WM.annulerCommande(id); toast(`${id} est annulée. Le stock est remis${carte ? ', le paiement est marqué remboursé' : ''}.`); } catch (err) { oups(err); }
  }

  /* =====================================================================
     2. Produits
     ===================================================================== */
  function ligneProduit(p) {
    const rupture = p.stock === 0, n = e(p.nom);
    return `<li class="prod${rupture ? ' rupture' : ''}${p.actif ? '' : ' masque'}" data-cle="p-${e(p.id)}">
      <img src="${e(p.img)}" alt="" width="64" height="64" loading="lazy" style="background:${e(p.couleur || '#f2eee5')}">
      <div class="prod-nom"><h3>${n}</h3><p>${e(p.desc)}${(p.parfums || []).length ? ` · ${pluriel(p.parfums.length, 'parfum', 'parfums')}` : ''}</p>${rupture ? '<span class="etiquette annulee">Rupture</span>' : p.stock <= 3 ? `<span class="etiquette recue">Plus que ${p.stock}</span>` : ''}${p.actif ? '' : '<span class="etiquette retiree">Masqué</span>'}</div>
      <div class="prod-reglages">
        <label class="mini c-prix"><span>Prix</span><span class="saisie-prix"><input type="text" inputmode="decimal" data-champ="prix" data-id="${e(p.id)}" value="${prixSaisi(p.prix)}" aria-label="Prix de ${n}, en euros" autocomplete="off"><i aria-hidden="true">€</i></span></label>
        <div class="mini c-stock"><span>Stock</span><div class="pas" role="group" aria-label="Stock de ${n}">
          <button type="button" data-act="stock" data-pas="-1" data-id="${e(p.id)}" aria-label="Retirer 1 au stock de ${n}"${rupture ? ' disabled' : ''}>−</button>
          <input type="text" inputmode="numeric" data-champ="stock" data-id="${e(p.id)}" value="${p.stock}" aria-label="Stock de ${n}" autocomplete="off">
          <button type="button" data-act="stock" data-pas="1" data-id="${e(p.id)}" aria-label="Ajouter 1 au stock de ${n}">+</button>
        </div></div>
        <button type="button" class="bouton petit c-epuise" data-act="epuise" data-id="${e(p.id)}"${rupture ? ' disabled' : ''}>${rupture ? 'Épuisé' : 'Marquer épuisé'}<span class="sr">${NB}: ${n}</span></button>
        <button type="button" class="bascule c-vente" role="switch" aria-checked="${p.actif}" data-act="vente" data-id="${e(p.id)}" aria-label="${n} en vente"><span class="bascule-piste" aria-hidden="true"><i></i></span><span class="bascule-mot" aria-hidden="true">${p.actif ? 'En vente' : 'Masqué'}</span></button>
        <button type="button" class="bouton petit c-modif" data-act="modifier" data-id="${e(p.id)}">Modifier<span class="sr"> ${n}</span></button>
      </div>
    </li>`;
  }
  function vueProduits() {
    const u = ui.prod, tous = WM.produits({ tous: true }), cats = WM.categories();
    const ruptures = tous.filter(p => p.stock === 0).length, masques = tous.filter(p => !p.actif).length;
    const q = sansAccent(u.q).trim();
    const vus = tous.filter(p => (!q || sansAccent(p.nom).includes(q)) && (u.filtre === 'tout' || (u.filtre === 'ruptures' ? p.stock === 0 : u.filtre === 'masques' ? !p.actif : p.cat === u.filtre)));
    const groupes = [...cats, { id: '', nom: 'Autres' }].map(c => ({ ...c, l: vus.filter(p => c.id ? p.cat === c.id : !cats.some(x => x.id === p.cat)) })).filter(g => g.l.length);
    const puce = (id, nom, nb, cl = '') => `<button type="button" class="puce ${cl}" data-act="filtre" data-filtre="${id}" aria-pressed="${u.filtre === id}">${nom}${nb != null ? ` <b>${nb}</b>` : ''}</button>`;
    return `<section class="vue v-produits" data-cle="produits">
      <header class="vue-tete">
        <div><p class="repere">La vitrine</p><h1 class="t2" tabindex="-1">Produits</h1>
          <p class="resume">${pluriel(tous.length, 'produit', 'produits')} · <b class="${ruptures ? 'alerte' : ''}" data-compte="rupt">${pluriel(ruptures, 'rupture', 'ruptures')}</b> · ${pluriel(masques, 'masqué', 'masqués')}</p></div>
        <div class="vue-outils">
          <div class="champ recherche"><label for="q-prod">Chercher un produit</label><input id="q-prod" type="search" data-q="prod" value="${e(u.q)}" placeholder="Nom du produit" autocomplete="off"></div>
          <button type="button" class="bouton plein" data-act="creer">Ajouter un produit</button>
        </div>
      </header>
      <div class="puces" role="group" aria-label="Filtrer les produits" data-cle="puces">
        ${puce('tout', 'Tout', tous.length)}${puce('ruptures', 'Ruptures', ruptures, ruptures ? 'alerte' : '')}${puce('masques', 'Masqués', masques)}${cats.map(c => puce(c.id, e(c.nom), null)).join('')}
      </div>
      ${groupes.length ? groupes.map(g => `<section class="groupe" data-cle="g-${g.id}" aria-labelledby="g-${g.id}">
        <header class="groupe-tete"><h2 class="t3" id="g-${g.id}">${e(g.nom)}</h2><span class="sourd">${pluriel(g.l.length, 'produit', 'produits')}</span>
          <p class="colonnes" aria-hidden="true"><span>Prix</span><span>Stock</span><span></span><span>En vente</span><span></span></p></header>
        <ul class="prods">${g.l.map(ligneProduit).join('')}</ul>
      </section>`).join('')
      : `<div class="vide" data-cle="rien"><h2 class="t3">${u.filtre === 'ruptures' && !q ? 'Aucune rupture.' : 'Aucun produit ne correspond.'}</h2><p class="sourd">${u.filtre === 'ruptures' && !q ? 'Toute la vitrine est en stock.' : 'Essayez un autre nom ou revenez à toute la vitrine.'}</p><button type="button" class="bouton" data-act="prod-raz">Afficher tous les produits</button></div>`}
    </section>`;
  }
  function majStock(id, valeur, champ) {
    const p = WM.produit(id); if (!p) return;
    const n = Math.round(nombre(valeur));
    if (!Number.isFinite(n) || n < 0) { if (champ) champ.value = p.stock; return toast('Stock illisible. Saisissez un nombre entier, par exemple 12.', { erreur: true }); }
    const r = WM.majProduit(id, { stock: n }); if (champ) champ.value = r.stock;
  }

  /* Fiche produit : création et édition complète */
  let panRetour = null, panId = null, panApres = null;
  function ouvrirFiche(id) {
    const p = id ? WM.produit(id) : { nom: '', cat: WM.categories().some(c => c.id === ui.prod.filtre) ? ui.prod.filtre : (WM.categories()[0] || {}).id, prix: '', desc: '', infos: '', parfums: [], stock: 0, img: '../assets/photos/vitrine.jpg', actif: true };
    if (!p) return;
    panId = id || null; panRetour = document.activeElement; panApres = null;
    const photos = WM.photosDisponibles(); if (!photos.includes(p.img)) photos.unshift(p.img);
    const nomPhoto = s => s.split('/').pop().replace(/\.\w+$/, '').replace(/-/g, ' ');
    pan.innerHTML = `<form class="fiche" data-form="produit" novalidate>
      <header class="fiche-tete"><div><p class="repere">${id ? 'Modifier le produit' : 'Nouveau produit'}</p><h2 class="t3" id="pan-titre">${id ? e(p.nom) : 'Ajouter à la vitrine'}</h2></div>
        <button type="button" class="discret sombre" data-act="fiche-fermer">Fermer</button></header>
      <div class="fiche-corps">
        <div class="champ" data-champ-nom><label for="f-nom">Nom</label><input id="f-nom" name="nom" value="${e(p.nom)}" required autocomplete="off" aria-describedby="f-nom-err"><p class="erreur" id="f-nom-err" role="alert"></p></div>
        <div class="grille-2">
          <div class="champ"><label for="f-cat">Catégorie</label><select id="f-cat" name="cat">${WM.categories().map(c => `<option value="${c.id}"${c.id === p.cat ? ' selected' : ''}>${e(c.nom)}</option>`).join('')}</select></div>
          <div class="champ" data-champ-prix><label for="f-prix">Prix en euros</label><input id="f-prix" name="prix" inputmode="decimal" value="${p.prix === '' ? '' : prixSaisi(p.prix)}" placeholder="6,90" autocomplete="off" aria-describedby="f-prix-err"><p class="erreur" id="f-prix-err" role="alert"></p></div>
        </div>
        <div class="grille-2">
          <div class="champ"><label for="f-stock">Stock du jour</label><input id="f-stock" name="stock" inputmode="numeric" value="${p.stock}" autocomplete="off"></div>
          <label class="coche"><input type="checkbox" name="actif"${p.actif ? ' checked' : ''}><span>En vente dans la boutique</span></label>
        </div>
        <div class="champ"><label for="f-desc">Description</label><textarea id="f-desc" name="desc" rows="2">${e(p.desc)}</textarea><p class="aide">Une phrase courte, affichée sous le nom dans la boutique.</p></div>
        <div class="champ"><label for="f-infos">Formats et précisions</label><input id="f-infos" name="infos" value="${e(p.infos || '')}" autocomplete="off" placeholder="Individuel. Existe aussi en grand format."><p class="aide">Facultatif. Tailles, saison, nouveauté…</p></div>
        <div class="champ"><label for="f-parfums">Parfums</label><textarea id="f-parfums" name="parfums" rows="${Math.min(10, Math.max(3, (p.parfums || []).length + 1))}" aria-describedby="f-parfums-aide f-stock-aide">${e((p.parfums || []).join('\n'))}</textarea>
          <p class="aide" id="f-parfums-aide">Un parfum par ligne. Effacez une ligne pour retirer un parfum. Laissez vide si le produit n’en a pas${NB}; sinon le client devra en choisir un pour commander.</p>
          <p class="aide fort" id="f-stock-aide">Le stock est commun à tous les parfums du produit${NB}: il n’est pas compté parfum par parfum.</p></div>
        <fieldset class="photos"><legend>Photo</legend>
          <div class="photos-grille">${photos.map(s => `<label class="photo-choix"><input class="sr" type="radio" name="img" value="${e(s)}"${s === p.img ? ' checked' : ''}><img src="${e(s)}" alt="${e(nomPhoto(s))}" width="80" height="80" loading="lazy"><span aria-hidden="true">${e(nomPhoto(s))}</span></label>`).join('')}</div>
        </fieldset>
        ${id ? `<div class="fiche-danger"><p class="sourd">Le produit disparaît de la boutique et des paniers. Les commandes déjà passées restent dans l’historique.</p><button type="button" class="bouton danger petit" data-act="supprimer">Supprimer ce produit</button></div>` : ''}
      </div>
      <footer class="fiche-pied"><button type="button" class="bouton" data-act="fiche-fermer">Fermer sans enregistrer</button><button type="submit" class="bouton plein">${id ? 'Enregistrer le produit' : 'Créer le produit'}</button></footer>
    </form>`;
    pan.showModal();
    $('#f-nom').focus();
  }
  pan.addEventListener('close', () => { pan.innerHTML = ''; const el = panApres ? $(panApres, vue) : panRetour; (el && el.isConnected ? el : $('h1', vue) || vue).focus({ preventScroll: !!panApres }); panRetour = panApres = null; });
  const erreurChamp = (sel, msg) => { const c = $(sel, pan); c.classList.toggle('invalide', !!msg); $('.erreur', c).textContent = msg; const i = $('input', c); msg ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'); return i; };
  function enregistrerFiche(form) {
    const f = new FormData(form), nom = String(f.get('nom')).trim(), prix = nombre(f.get('prix')), stock = Math.round(nombre(f.get('stock')));
    erreurChamp('[data-champ-nom]', ''); erreurChamp('[data-champ-prix]', '');
    if (!nom) return erreurChamp('[data-champ-nom]', 'Donnez un nom au produit, par exemple « Tarte au citron ».').focus();
    if (!Number.isFinite(prix) || prix < 0) return erreurChamp('[data-champ-prix]', 'Saisissez le prix en chiffres, par exemple 6,90.').focus();
    const parfums = [...new Map(String(f.get('parfums')).split(/\r?\n/).map(x => x.trim().replace(/\s+/g, ' ')).filter(Boolean).map(x => [sansAccent(x), x]).reverse()).values()].reverse();
    const d = { nom, cat: f.get('cat'), prix, desc: String(f.get('desc')).trim(), infos: String(f.get('infos')).trim(), parfums, stock: Number.isFinite(stock) ? Math.max(0, stock) : 0, img: f.get('img') || '../assets/photos/vitrine.jpg', actif: f.get('actif') === 'on' };
    let nouveau = null;
    try {
      if (panId) { WM.majProduit(panId, d); toast(`${nom} est enregistré.`); }
      else { const p = WM.ajouterProduit(d); ui.prod.q = ''; ui.prod.filtre = 'tout'; nouveau = p.id; panApres = `[data-act="modifier"][data-id="${p.id}"]`; toast(`${nom} est ajouté à la vitrine.`); }
      pan.close(); rendre();
      if (nouveau) { const el = $(`[data-cle="p-${CSS.escape(nouveau)}"]`, vue); if (el) el.scrollIntoView({ block: 'center', behavior: calme.matches ? 'auto' : 'smooth' }); }
    } catch (err) {
      erreurChamp('[data-champ-nom]', /déjà/.test(err.message) ? `${err.message} Choisissez un autre nom, ou modifiez le produit existant.` : err.message).focus();
    }
  }
  async function supprimerProduit() {
    const p = WM.produit(panId); if (!p) return;
    const ok = await confirmer({ titre: `Supprimer «${NB}${p.nom}${NB}»${NB}?`, corps: `<p><b>${e(p.nom)}</b> sera retiré de la boutique et des paniers en cours. Les commandes déjà passées gardent leur ligne.</p><p class="sourd">Pour le retirer seulement aujourd’hui, fermez ce dialogue et utilisez plutôt «${NB}Marquer épuisé${NB}» ou la bascule «${NB}En vente${NB}».</p>`, oui: `Supprimer ${p.nom}`, non: 'Garder le produit' });
    if (!ok) return;
    WM.supprimerProduit(p.id); panApres = 'h1'; pan.close(); rendre(); toast(`${p.nom} est supprimé.`);
  }

  /* =====================================================================
     3. Créneaux et réglages
     ===================================================================== */
  function vueCreneaux() {
    const r = WM.reglages(), u = ui.cren, date = u.date || auj();
    const opt = (v, lib, sel) => `<option value="${v}"${v === sel ? ' selected' : ''}>${lib}</option>`;
    const heures = (de, a, sel) => { let s = ''; for (let h = de; h <= a; h++) s += opt(h, `${h}${NB}h`, sel); return s; };
    const liste = (vals, sel, suff) => [...new Set([...vals, sel])].sort((a, b) => a - b).map(v => opt(v, v === 0 ? 'Aucun' : `${v}${NB}${suff}`, sel)).join('');
    const cren = WM.creneaux(date), jour = midi(date), ferme = r.joursFermes.includes(jour.getDay());
    const libres = cren.reduce((s, c) => s + c.restant, 0), pleins = cren.filter(c => !c.restant).length;
    const prochains = Array.from({ length: 7 }, (_, i) => decale(i));
    return `<section class="vue v-creneaux" data-cle="creneaux">
      <header class="vue-tete"><div><p class="repere">Click &amp; collect</p><h1 class="t2" tabindex="-1">Horaires et réglages</h1><p class="resume">Chaque changement est enregistré tout de suite et s’applique à la boutique.</p></div></header>

      <div class="ouverture ${r.boutiqueOuverte ? 'oui' : 'non'}" data-cle="ouv">
        <div><p class="t3">${r.boutiqueOuverte ? 'La commande en ligne est ouverte.' : 'La commande en ligne est fermée.'}</p><p>${r.boutiqueOuverte ? 'Les clients peuvent commander et choisir un créneau de retrait.' : 'Les clients voient la vitrine mais ne peuvent plus valider de commande.'}</p></div>
        <button type="button" class="bascule grande" role="switch" aria-checked="${r.boutiqueOuverte}" data-act="boutique"><span class="bascule-piste" aria-hidden="true"><i></i></span><span class="bascule-mot">Commande en ligne ouverte</span></button>
      </div>

      <div class="cren-grille">
        <form class="reglages" data-form="reglages" novalidate data-cle="regl">
          <h2 class="t3">Horaires de retrait</h2>
          <div class="grille-2">
            <div class="champ"><label for="r-ouv">Premier créneau</label><select id="r-ouv" data-reglage="ouverture">${heures(0, r.fermeture - 1, r.ouverture)}</select></div>
            <div class="champ"><label for="r-fer">Fermeture</label><select id="r-fer" data-reglage="fermeture">${heures(r.ouverture + 1, 24, r.fermeture)}</select></div>
          </div>
          <div class="grille-2">
            <div class="champ"><label for="r-pas">Un créneau toutes les</label><select id="r-pas" data-reglage="pasMinutes">${liste([10, 15, 20, 30, 60], r.pasMinutes, 'min')}</select></div>
            <div class="champ"><label for="r-delai">Délai de préparation</label><select id="r-delai" data-reglage="delaiMinutes" aria-describedby="r-delai-aide">${liste([0, 15, 30, 45, 60, 90, 120], r.delaiMinutes, 'min')}</select></div>
          </div>
          <p class="aide" id="r-delai-aide">Délai de préparation${NB}: temps minimal entre la commande et le premier créneau proposé.</p>
          <div class="champ"><span class="libelle" id="r-cap-l">Commandes par créneau</span>
            <div class="pas large" role="group" aria-labelledby="r-cap-l">
              <button type="button" data-act="capacite" data-pas="-1" aria-label="Retirer une commande par créneau"${r.capaciteParCreneau <= 1 ? ' disabled' : ''}>−</button>
              <input type="text" inputmode="numeric" data-reglage="capaciteParCreneau" value="${r.capaciteParCreneau}" aria-labelledby="r-cap-l" autocomplete="off">
              <button type="button" data-act="capacite" data-pas="1" aria-label="Ajouter une commande par créneau">+</button>
            </div></div>
          <fieldset class="jours"><legend>Jours de fermeture</legend>
            <div class="jours-grille">${JOURS.map(([n, court, long]) => `<label class="jour"><input class="sr" type="checkbox" data-jour="${n}"${r.joursFermes.includes(n) ? ' checked' : ''}><b><abbr title="${long}">${court}</abbr></b><span>${r.joursFermes.includes(n) ? 'Fermé' : 'Ouvert'}</span></label>`).join('')}</div>
            <p class="aide">Cochez un jour pour le fermer${NB}: aucun créneau n’y sera proposé.</p>
          </fieldset>
        </form>

        <section class="apercu" aria-labelledby="ap-titre" data-cle="apercu">
          <h2 class="t3" id="ap-titre">Remplissage des créneaux</h2>
          <div class="jours-choix" role="group" aria-label="Jour affiché">${prochains.map(d => `<button type="button" data-act="cren-jour" data-date="${d}" aria-pressed="${d === date}"${r.joursFermes.includes(midi(d).getDay()) ? ' class="clos"' : ''}><span>${d === auj() ? 'Auj.' : new Intl.DateTimeFormat('fr-FR', { weekday: 'short' }).format(midi(d))}</span><b>${midi(d).getDate()}</b></button>`).join('')}</div>
          <div class="champ autre-jour"><label for="c-date">Autre jour</label><input id="c-date" type="date" data-cren-date value="${e(date)}"></div>
          <p class="apercu-resume" aria-live="polite"><b>${e(WM.dateLongue(date))}</b>${cren.length ? ` · ${pluriel(cren.length, 'créneau', 'créneaux')} · ${pluriel(libres, 'place libre', 'places libres')}${pleins ? ` · ${pluriel(pleins, 'complet', 'complets')}` : ''}` : ''}</p>
          ${cren.length ? `<ul class="creneaux">${cren.map(c => { const pris = Math.max(0, r.capaciteParCreneau - c.restant); return `<li class="${c.restant ? (pris ? 'entame' : '') : 'complet'}" data-cle="${c.heure}"><b>${e(heureFr(c.heure))}</b><span>${c.restant ? `${pris}${NB}/${NB}${r.capaciteParCreneau} pris` : 'Complet'}</span><i aria-hidden="true" style="--p:${Math.min(1, pris / r.capaciteParCreneau)}"></i></li>`; }).join('')}</ul>`
          : `<div class="vide petit" data-cle="rien"><p class="t3">${ferme ? `Fermé le ${new Intl.DateTimeFormat('fr-FR', { weekday: 'long' }).format(jour)}.` : 'Plus aucun créneau ce jour-là.'}</p><p class="sourd">${ferme ? 'Aucun retrait n’est proposé. Décochez ce jour dans « Jours de fermeture » pour l’ouvrir.' : date < auj() ? 'Ce jour est passé. Choisissez une date à venir.' : 'Les créneaux restants sont passés ou trop proches. Réduisez le délai de préparation ou repoussez la fermeture.'}</p></div>`}
          ${date === auj() && cren.length ? `<p class="aide">Aujourd’hui, les créneaux passés ou à moins de ${r.delaiMinutes}${NB}min ne sont plus proposés.</p>` : ''}
        </section>
      </div>
      ${blocLivraison()}
    </section>`;
  }
  function blocLivraison() {
    const lv = WM.livraison(), r = WM.reglages();
    const h = (de, a, sel) => { let s = ''; for (let i = de; i <= a; i++) s += `<option value="${i}"${i === sel ? ' selected' : ''}>${i}${NB}h</option>`; return s; };
    const auj = WM.commandes().filter(c => WM.modeDe(c) === 'livraison' && c.retrait.date === WM.dateISO(new Date()) && c.etat !== 'annulee');
    return `<section class="livr-reglages" data-cle="livr" aria-labelledby="livr-titre">
        <div class="ouverture ${lv.active ? 'oui' : 'non'}">
          <div><h2 class="t3" id="livr-titre">Livraison à domicile</h2><p>${lv.active ? `Proposée aux clients de ${lv.codesPostaux.length} codes postaux. ${pluriel(auj.length, 'livraison prévue', 'livraisons prévues')} aujourd’hui.` : 'Désactivée : les clients ne voient que le retrait en boutique.'}</p></div>
          <button type="button" class="bascule grande" role="switch" aria-checked="${lv.active}" data-act="livr-active"><span class="bascule-piste" aria-hidden="true"><i></i></span><span class="bascule-mot">Livraison proposée</span></button>
        </div>
        <form class="reglages livr-grille" novalidate>
          <div class="champ"><label for="l-frais">Frais de livraison (€)</label><input id="l-frais" type="text" inputmode="decimal" data-livr="frais" value="${prixSaisi(lv.frais)}" autocomplete="off"></div>
          <div class="champ"><label for="l-gratuit">Offerte dès (€)</label><input id="l-gratuit" type="text" inputmode="decimal" data-livr="gratuitDes" value="${prixSaisi(lv.gratuitDes)}" autocomplete="off"></div>
          <div class="champ"><label for="l-debut">Première livraison</label><select id="l-debut" data-livr="debut">${h(r.ouverture, lv.fin - 1, lv.debut)}</select></div>
          <div class="champ"><label for="l-fin">Dernière livraison avant</label><select id="l-fin" data-livr="fin">${h(lv.debut + 1, r.fermeture, lv.fin)}</select></div>
          <div class="champ livr-cp"><label for="l-cp">Codes postaux livrés</label><input id="l-cp" type="text" data-livr="codesPostaux" value="${e(lv.codesPostaux.join(', '))}" aria-describedby="l-cp-aide" autocomplete="off"><p class="aide" id="l-cp-aide">Séparés par des virgules. Les autres clients ne peuvent que retirer en boutique.</p></div>
        </form>
      </section>`;
  }
  function majLivr(t) {
    const k = t.dataset.livr, lv = WM.livraison();
    let v;
    if (k === 'codesPostaux') { v = [...new Set(t.value.split(/[\s,;]+/).filter(x => /^\d{5}$/.test(x)))]; if (!v.length) { t.value = lv.codesPostaux.join(', '); return toast('Indiquez au moins un code postal à 5 chiffres.', { erreur: true }); } }
    else if (k === 'debut' || k === 'fin') v = +t.value;
    else { v = Math.round(nombre(t.value) * 100) / 100; if (!Number.isFinite(v) || v < 0) { t.value = prixSaisi(lv[k]); return toast('Montant illisible. Saisissez par exemple 4,90.', { erreur: true }); } }
    WM.majLivraison({ [k]: v }); toast('Réglage de livraison enregistré.');
  }
  function majReglage(cle, valeur) {
    let n = Math.round(nombre(valeur));
    if (!Number.isFinite(n)) return toast('Valeur illisible. Saisissez un nombre entier.', { erreur: true }), rendre();
    if (cle === 'capaciteParCreneau') n = Math.min(99, Math.max(1, n));
    WM.majReglages({ [cle]: n }); toast('Réglage enregistré.');
  }

  /* =====================================================================
     4. Clients
     ===================================================================== */
  const COLS_CLI = [['nom', 'Nom'], ['email', 'E-mail'], ['tel', 'Téléphone'], ['commandes', 'Commandes', 1], ['depense', 'Dépense', 1], ['points', 'Points', 1]];
  function vueClients() {
    const u = ui.cli, q = sansAccent(u.q).trim(), tous = WM.clients();
    const liste = tous.filter(c => !q || sansAccent(`${c.nom} ${c.email} ${c.tel}`).includes(q))
      .sort((a, b) => (typeof a[u.tri] === 'number' ? a[u.tri] - b[u.tri] : String(a[u.tri]).localeCompare(String(b[u.tri]), 'fr')) * u.sens);
    return `<section class="vue v-clients" data-cle="clients">
      <header class="vue-tete">
        <div><p class="repere">Comptes de la boutique</p><h1 class="t2" tabindex="-1">Clients</h1><p class="resume">${pluriel(tous.length, 'compte client', 'comptes clients')} · ${WM.euro(tous.reduce((s, c) => s + c.depense, 0))} dépensés en tout</p></div>
        <div class="vue-outils">
          <div class="champ recherche"><label for="q-cli">Chercher un client</label><input id="q-cli" type="search" data-q="cli" value="${e(u.q)}" placeholder="Nom, e-mail ou téléphone" autocomplete="off"></div>
          <div class="champ tri-mobile"><label for="tri-cli">Trier par</label><select id="tri-cli" data-tri-cli>${COLS_CLI.map(([k, l]) => `<option value="${k}"${u.tri === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
        </div>
      </header>
      ${liste.length ? `<div class="defile"><table class="table" data-cle="tc">
        <caption class="sr">Clients inscrits, triés par ${COLS_CLI.find(c => c[0] === u.tri)[1].toLowerCase()}</caption>
        <thead><tr>${COLS_CLI.map(([k, l, num]) => `<th scope="col"${num ? ' class="num"' : ''} aria-sort="${u.tri === k ? (u.sens > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-act="tri" data-col="${k}">${l}<i aria-hidden="true">${u.tri === k ? (u.sens > 0 ? '↑' : '↓') : ''}</i></button></th>`).join('')}</tr></thead>
        <tbody>${liste.map(c => `<tr data-cle="${e(c.id)}">
          <th scope="row" data-l="Nom">${e(c.nom)}</th>
          <td data-l="E-mail"><a class="lien" href="mailto:${e(c.email)}">${e(c.email)}</a></td>
          <td data-l="Téléphone">${telLien(c.tel) || '<span class="sourd">Non renseigné</span>'}</td>
          <td data-l="Commandes" class="num">${c.commandes}</td>
          <td data-l="Dépense" class="num">${WM.euro(c.depense)}</td>
          <td data-l="Points" class="num">${c.points}</td>
        </tr>`).join('')}</tbody></table></div>
        <p class="aide note-bas">Les commandes passées sans compte n’apparaissent pas ici. 1${NB}point par euro dépensé, 100${NB}points = une pièce offerte.</p>`
      : `<div class="vide"><h2 class="t3">${q ? 'Aucun client ne correspond.' : 'Aucun compte client pour l’instant.'}</h2><p class="sourd">${q ? 'Vérifiez l’orthographe ou cherchez par téléphone.' : 'Les clients qui créent un compte dans la boutique apparaîtront ici.'}</p>${q ? '<button type="button" class="bouton" data-act="cli-raz">Effacer la recherche</button>' : ''}</div>`}
    </section>`;
  }

  /* =====================================================================
     5. Chiffres
     ===================================================================== */
  function vueChiffres() {
    const s = WM.stats(), exemples = WM.commandes().filter(c => c.exemple).length;
    const max = Math.max(...s.parJour.map(j => j.total), 1), ordre = 10 ** Math.floor(Math.log10(max)), haut = Math.ceil(max / ordre) * ordre;
    const jl = d => new Intl.DateTimeFormat('fr-FR', { weekday: 'short' }).format(midi(d));
    const topMax = Math.max(...s.top.map(t => t.qte), 1);
    return `<section class="vue v-chiffres" data-cle="chiffres">
      <header class="vue-tete"><div><p class="repere">${e(WM.dateLongue(new Date()))}</p><h1 class="t2" tabindex="-1">Ventes</h1></div></header>

      <div class="bilan">
        <div class="bilan-jour">
          <p class="repere">Encaissé ou à encaisser aujourd’hui</p>
          <p class="bilan-grand" data-compte="ca">${WM.euro(s.caJour)}</p>
          <p>${pluriel(s.commandesJour, 'commande passée', 'commandes passées')} aujourd’hui · ${pluriel(s.retraitsDuJour, 'retrait prévu', 'retraits prévus')}</p>
        </div>
        <dl class="registre">
          <div><dt>7 derniers jours</dt><dd>${WM.euro(s.caSemaine)}</dd></div>
          <div><dt>Commandes sur 7 jours</dt><dd>${s.commandesSemaine}</dd></div>
          <div><dt>Panier moyen</dt><dd>${WM.euro(s.panierMoyen)}</dd></div>
          <div class="${s.aPreparer ? 'a-faire' : ''}"><dt><a class="lien" href="#/commandes">À préparer</a></dt><dd>${s.aPreparer}</dd></div>
          <div class="${s.ruptures ? 'manque' : ''}"><dt><a class="lien" href="#/produits" data-act="voir-ruptures">Ruptures en vitrine</a></dt><dd>${s.ruptures}</dd></div>
        </dl>
      </div>

      <div class="chiffres-bas">
        <figure class="graphe">
          <figcaption><h2 class="t3">Chiffre d’affaires, 7 derniers jours</h2><p class="sourd">Par jour de commande, annulations exclues.</p></figcaption>
          <div class="trace" role="img" aria-label="Chiffre d’affaires par jour. ${s.parJour.map(j => `${WM.dateLongue(j.date)} : ${WM.euro(j.total)}`).join(' ; ')}.">
            ${[1, .5, 0].map(f => `<span class="echelle" style="bottom:${f * 100}%" aria-hidden="true"><i>${WM.euro(haut * f)}</i></span>`).join('')}
            <ol class="barres" aria-hidden="true">${s.parJour.map((j, i) => `<li class="${i === 6 ? 'auj' : ''}${j.total ? '' : ' nul'}" data-cle="${j.date}" data-jour="${e(WM.dateLongue(j.date))}" style="--v:${(j.total / haut).toFixed(4)}"><span>${j.total ? WM.euro(j.total) : '—'}</span><i style="height:${(j.total / haut * 100).toFixed(2)}%"></i></li>`).join('')}</ol>
          </div>
          <ol class="barres-jours" aria-hidden="true">${s.parJour.map((j, i) => `<li class="${i === 6 ? 'auj' : ''}">${i === 6 ? 'auj.' : jl(j.date)}<b>${midi(j.date).getDate()}</b></li>`).join('')}</ol>
          <details class="equiv"><summary>Lire ces chiffres en tableau</summary>
            <div class="defile"><table class="table simple"><caption class="sr">Chiffre d’affaires et commandes par jour</caption><thead><tr><th scope="col">Jour</th><th scope="col" class="num">Commandes</th><th scope="col" class="num">Chiffre d’affaires</th></tr></thead>
            <tbody>${s.parJour.map(j => `<tr><th scope="row">${e(WM.dateLongue(j.date))}</th><td class="num">${j.commandes}</td><td class="num">${WM.euro(j.total)}</td></tr>`).join('')}</tbody></table></div>
          </details>
        </figure>

        <section class="top" aria-labelledby="top-titre">
          <h2 class="t3" id="top-titre">Les 5 meilleures ventes</h2>
          ${s.top.length ? `<ol>${s.top.map((t, i) => { const p = WM.produit(t.id); return `<li data-cle="${e(t.id)}"><b class="rang">${i + 1}</b><img src="${e(p ? p.img : '../assets/photos/vitrine.jpg')}" alt="" width="56" height="56" loading="lazy"><div><p class="top-nom">${e(t.nom)}</p><i class="top-barre" aria-hidden="true" style="--p:${t.qte / topMax}"></i></div><p class="top-nb"><b>${t.qte}</b> ${t.qte > 1 ? 'vendus' : 'vendu'}<span>${WM.euro(t.total)}</span></p></li>`; }).join('')}</ol>`
          : '<p class="sourd">Aucune vente enregistrée pour l’instant.</p>'}
        </section>
      </div>

      <aside class="demo-note">
        <div><h2 class="t3">Données de démonstration</h2>
        <p>${exemples ? `${pluriel(exemples, 'commande d’exemple est comptée', 'commandes d’exemple sont comptées')} dans ces chiffres${NB}: ce ne sont pas de vraies ventes.` : 'Il ne reste aucune commande d’exemple dans ces chiffres.'} Prix, stocks et paiements sont fictifs et restent dans ce navigateur.</p></div>
        <button type="button" class="bouton danger" data-act="reinit">Remettre les données de démonstration à zéro</button>
      </aside>
    </section>`;
  }
  async function reinitialiser() {
    const ok = await confirmer({ titre: `Remettre la démonstration à zéro${NB}?`, corps: `<p>Produits, stocks, réglages et commandes reviennent à leur état d’origine.</p><ul class="dlg-liste"><li>Les commandes passées pendant la démonstration sont effacées.</li><li>Les comptes clients créés sont supprimés et le panier est vidé.</li><li>Il faudra saisir à nouveau le code d’accès.</li></ul>`, oui: 'Tout remettre à zéro', non: 'Garder les données' });
    if (!ok) return;
    WM.reinitialiser(); connues = new Set(WM.commandes().map(c => c.id)); ui.nouvelles.clear(); ui.acces = '';
    focusApres = '#code'; rendre(); toast('Les données de démonstration sont remises à zéro.');
  }

  const VUES = { commandes: vueCommandes, produits: vueProduits, creneaux: vueCreneaux, clients: vueClients, chiffres: vueChiffres };

  /* =====================================================================
     Événements
     ===================================================================== */
  const ACTIONS = {
    avancer: b => avancer(b.dataset.id),
    annuler: b => annuler(b.dataset.id),
    mode: b => { ui.cmd.mode = b.dataset.mode; focusApres = `[data-act="mode"][data-mode="${b.dataset.mode}"]`; rendre(); },
    onglet: b => { ui.cmd.onglet = b.dataset.etat; rendre(); },
    'q-raz': () => { ui.cmd.q = ''; focusApres = '#q-cmd'; rendre(); $('#q-cmd').value = ''; },
    'h-jour': b => { ui.cmd.hDate = b.dataset.date; focusApres = '#h-date'; rendre(); },
    'h-raz': () => { Object.assign(ui.cmd, { q: '', hDate: '', hEtat: '' }); focusApres = '#q-cmd'; rendre(); $('#q-cmd').value = ''; },
    filtre: b => { ui.prod.filtre = b.dataset.filtre; rendre(); },
    'prod-raz': () => { ui.prod.q = ''; ui.prod.filtre = 'tout'; focusApres = '#q-prod'; rendre(); $('#q-prod').value = ''; },
    stock: b => { const p = WM.produit(b.dataset.id); if (p) WM.majProduit(p.id, { stock: Math.max(0, p.stock + +b.dataset.pas) }); },
    epuise: b => {
      const p = WM.produit(b.dataset.id); if (!p || !p.stock) return;
      WM.majProduit(p.id, { stock: 0 });
      toast(`${p.nom} est marqué épuisé.`, { action: () => { WM.majProduit(p.id, { stock: p.stock }); toast(`${p.nom} : stock remis à ${p.stock}.`); }, libelle: `Remettre ${p.stock}` });
    },
    vente: b => { const p = WM.produit(b.dataset.id); if (!p) return; WM.majProduit(p.id, { actif: !p.actif }); toast(p.actif ? `${p.nom} est masqué de la boutique.` : `${p.nom} est en vente.`); },
    modifier: b => ouvrirFiche(b.dataset.id),
    creer: () => ouvrirFiche(null),
    'fiche-fermer': () => pan.close(),
    supprimer: () => supprimerProduit(),
    boutique: () => { const o = !WM.reglages().boutiqueOuverte; WM.majReglages({ boutiqueOuverte: o }); toast(o ? 'La commande en ligne est ouverte.' : 'La commande en ligne est fermée.'); },
    capacite: b => majReglage('capaciteParCreneau', WM.reglages().capaciteParCreneau + +b.dataset.pas),
    'cren-jour': b => { ui.cren.date = b.dataset.date; rendre(); const d = $('#c-date'); if (d) d.value = ui.cren.date; },
    tri: b => { const u = ui.cli, k = b.dataset.col; if (u.tri === k) u.sens *= -1; else { u.tri = k; u.sens = COLS_CLI.find(c => c[0] === k)[2] ? -1 : 1; } rendre(); },
    'cli-raz': () => { ui.cli.q = ''; focusApres = '#q-cli'; rendre(); $('#q-cli').value = ''; },
    'voir-ruptures': () => { ui.prod.filtre = 'ruptures'; ui.prod.q = ''; },
    reinit: () => reinitialiser(),
    type: b => { ui.cmd.type = b.dataset.type; rendre(); },
    'guide-ok': () => { try { localStorage.setItem('wm-gestion-guide', '1'); } catch { /* stockage indisponible : le mode d'emploi reste affiché */ } rendre(); },
    simuler: () => { WM.simulerCommande(); Object.assign(ui.cmd, { mode: 'cours', onglet: 'recue', q: '' }); rendre(); },
    'livr-active': () => { const a = !WM.livraison().active; WM.majLivraison({ active: a }); toast(a ? 'La livraison à domicile est proposée.' : 'La livraison à domicile est désactivée.'); },
  };
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-act]'); if (!b || b.disabled) return;
    const f = ACTIONS[b.dataset.act]; if (!f) return;
    try { f(b); } catch (err) { oups(err); }
  });
  // Toucher un ticket « nouveau » suffit à l'acquitter.
  vue.addEventListener('pointerdown', ev => { const t = ev.target.closest('.ticket.nouvelle'); if (t && ui.nouvelles.delete(t.dataset.cle)) rendreBientot(); });

  document.addEventListener('input', ev => {
    const t = ev.target;
    if (t.dataset.q) { ({ cmd: ui.cmd, prod: ui.prod, cli: ui.cli })[t.dataset.q].q = t.value; rendre(); }
    else if (t.closest('.champ.invalide') && pan.contains(t)) { const c = t.closest('.champ'); c.classList.remove('invalide'); $('.erreur', c).textContent = ''; t.removeAttribute('aria-invalid'); }
    else if (t.id === 'code' && ui.acces) { ui.acces = ''; rendre(); }
  });
  document.addEventListener('change', ev => {
    const t = ev.target;
    try {
      if (t.dataset.champ === 'stock') majStock(t.dataset.id, t.value, t);
      else if (t.dataset.champ === 'prix') {
        const p = WM.produit(t.dataset.id), n = nombre(t.value); if (!p) return;
        if (!Number.isFinite(n) || n < 0) { t.value = prixSaisi(p.prix); return toast('Prix illisible. Saisissez un montant en chiffres, par exemple 6,90.', { erreur: true }); }
        const r = WM.majProduit(p.id, { prix: n }); t.value = prixSaisi(r.prix);
        if (r.prix !== p.prix) toast(`${p.nom} : ${WM.euro(r.prix)}.`, { action: () => WM.majProduit(p.id, { prix: p.prix }), libelle: `Revenir à ${WM.euro(p.prix)}` });
      }
      else if (t.dataset.livr) majLivr(t);
      else if (t.dataset.reglage) { majReglage(t.dataset.reglage, t.value); if (t.tagName === 'INPUT') t.value = WM.reglages()[t.dataset.reglage]; }
      else if (t.dataset.jour != null) { const n = +t.dataset.jour, s = new Set(WM.reglages().joursFermes); t.checked ? s.add(n) : s.delete(n); WM.majReglages({ joursFermes: [...s].sort() }); toast(`${JOURS.find(j => j[0] === n)[2]} : ${t.checked ? 'fermé' : 'ouvert'}.`.replace(/^./, c => c.toUpperCase())); }
      else if (t.dataset.h === 'date') { ui.cmd.hDate = t.value; rendre(); }
      else if (t.dataset.h === 'etat') { ui.cmd.hEtat = t.value; rendre(); }
      else if ('crenDate' in t.dataset) { if (t.value) { ui.cren.date = t.value; rendre(); } }
      else if ('triCli' in t.dataset) { ui.cli.tri = t.value; ui.cli.sens = COLS_CLI.find(c => c[0] === t.value)[2] ? -1 : 1; rendre(); }
    } catch (err) { oups(err); }
  });
  document.addEventListener('submit', ev => {
    const f = ev.target.dataset.form; if (!f) return;
    ev.preventDefault();
    if (f === 'acces') {
      const champ = $('#code');
      try { WM.adminConnecter(champ.value.trim()); ui.acces = ''; champ.value = ''; focusApres = 'h1'; rendre(); }
      catch (err) { ui.acces = champ.value ? `${err.message} Vérifiez la saisie (minuscules, sans espace) ou utilisez le code de démonstration wm2026.` : 'Saisissez le code d’accès pour continuer. En démonstration, c’est wm2026.'; rendre(); champ.focus(); champ.select(); }
    } else if (f === 'produit') enregistrerFiche(ev.target);
  });
  $('#quitter').addEventListener('click', () => { focusApres = '#code'; WM.adminDeconnecter(); toast('Vous avez quitté la gestion.'); });

  /* ---------- Routage ---------- */
  function route(premier) {
    const v = location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];
    ui.vue = VUES_NOMS.includes(v) ? v : 'commandes';
    if (!premier) { focusApres = 'h1'; scrollTo(0, 0); }
    premiere = true; rendre();
  }
  addEventListener('hashchange', () => route(false));

  /* ---------- Données vivantes : une commande arrivée d'un autre onglet s'annonce ---------- */
  WM.on(() => {
    if (WM.estAdmin()) {
      const neuves = WM.commandes().filter(c => !connues.has(c.id));
      neuves.forEach(c => {
        connues.add(c.id);
        if (c.etat !== 'recue') return;
        ui.nouvelles.add(c.id);
        setTimeout(() => { if (ui.nouvelles.delete(c.id)) rendreBientot(); }, 90000);
      });
      const n = neuves.filter(c => c.etat === 'recue');
      if (n.length) {
        const c = n[n.length - 1], msg = n.length > 1 ? `${n.length} nouvelles commandes à lancer.` : `Nouvelle commande ${c.id} : ${WM.modeDe(c) === 'livraison' ? 'livraison' : 'retrait'} ${jourCourt(c.retrait.date).toLowerCase()} à ${heureFr(c.retrait.heure)}.`;
        const ici = ui.vue === 'commandes' && ui.cmd.mode === 'cours' && (ui.cmd.onglet === 'recue' || innerWidth >= 900) && !ui.cmd.q;
        toast(msg, ici ? {} : { libelle: 'Voir', action: () => { Object.assign(ui.cmd, { mode: 'cours', onglet: 'recue', q: '' }); if (ui.vue !== 'commandes') location.hash = '#/commandes'; else rendre(); } });
        annoncer(msg);
      }
    } else connues = new Set(WM.commandes().map(c => c.id));
    rendreBientot();
  });
  // Les mentions « En retard » et les créneaux du jour dépendent de l'heure.
  setInterval(() => { if (WM.estAdmin() && !document.hidden && (ui.vue === 'commandes' || ui.vue === 'creneaux')) rendreBientot(); }, 30000);

  route(true);
})();
