/* Maquette Boulangerie W&M : catalogue, click & collect simulé, espace boutique, panneau Devis.
   Aucune donnée n'est envoyée : tout reste dans le navigateur (localStorage). */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const E = n => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n);
const E0 = n => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- formules du devis DEV-2026-BWM-001 ---------- */
const PLANS = { essentiel: { l: 'Essentiel', p: 1400 }, pro: { l: 'Pro', p: 2500 }, premium: { l: 'Premium', p: 3200 } };
const RANK = { essentiel: 0, pro: 1, premium: 2 };
const FEAT = {
  ordering: { l: 'Commande en ligne à retirer en boutique, au créneau choisi', from: 'pro' },
  onlinePay: { l: 'Paiement par carte en ligne', from: 'pro', needs: 'ordering' },
  preorder: { l: 'Précommande des gâteaux et des pièces sur commande', from: 'pro' },
  screen: { l: 'Écran de réception des commandes en boutique', from: 'pro', needs: 'ordering' },
  stock: { l: 'Quantités limitées par jour et mise en rupture', from: 'pro', needs: 'ordering' },
  editor: { l: 'Espace pour modifier vous-même produits, prix et photos', from: 'premium' },
  drops: { l: 'Mise en avant des nouveautés et des éditions limitées', from: 'premium' },
  promo: { l: 'Codes promo et offres', from: 'premium', needs: 'ordering' },
  stats: { l: 'Statistiques de vente', from: 'premium', needs: 'ordering' },
  google: { l: 'Optimisation de votre fiche Google', from: 'premium', ghost: true },
};
const MONTHLY = { maint: { l: 'Maintenance du site', p: 49 }, ads: { l: 'Gestion Google Ads et référencement (hors budget publicitaire)', p: 290 } };
const PROMO = 'WM10';
const STEPS = ['Nouvelle', 'En préparation', 'Prête', 'Retirée'];

/* ---------- état ---------- */
const KEY = 'wm-maquette-v1';
const SAMPLE = () => [
  { no: 101, name: 'Exemple : Sarah B.', items: [['pomme', 2], ['flan-vanille', 1]], total: 18.3, day: 'Aujourd’hui', slot: '12\u00a0h\u00a030', pay: 'Payée en ligne', st: 0 },
  { no: 102, name: 'Exemple : Karim D.', items: [['coupe-mangue', 1], ['rolls', 3]], total: 22.2, day: 'Aujourd’hui', slot: '16\u00a0h\u00a000', pay: 'À régler en boutique', st: 1 },
];
const DEF = () => ({ plan: 'premium', on: {}, opt: {}, cart: [], orders: SAMPLE(), asks: [], out: Object.values(ITEMS).filter(i => i.left === 0).map(i => i.id), left: {}, prices: {}, no: 103 });
function load() { try { return { ...DEF(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return DEF(); } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* stockage indisponible : la démo reste utilisable */ } }
let st = load();
const Q = new URLSearchParams(location.search);
if (PLANS[Q.get('formule')]) { st.plan = Q.get('formule'); st.on = {}; save(); }
const base = k => RANK[st.plan] >= RANK[FEAT[k].from];
const on = k => { const d = FEAT[k]; if (!d) return false; const v = k in st.on ? st.on[k] : base(k); return v && (!d.needs || on(d.needs)); };
const price = i => st.prices[i.id] ?? i.p;
const left = i => st.left[i.id] ?? i.left;
const isOut = i => st.out.includes(i.id) || (on('stock') && left(i) <= 0);
let pick = { day: 0, slot: null, pay: null, code: '' }, tab = 'cmd', done = null;

/* ---------- outils ---------- */
let tt;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2600); }
function openO(el) { $$('.drawer.on').forEach(d => d.classList.remove('on')); el.classList.add('on'); $('#scrim').hidden = false; el.querySelector('.x').focus(); }
function closeO() { $$('.drawer.on').forEach(d => d.classList.remove('on')); $('#scrim').hidden = true; }
const sw = (attr, v, l) => `<button class="sw" role="switch" aria-checked="${v}" aria-label="${esc(l)}" ${attr}></button>`;

/* ---------- horaires : lundi au samedi, 6 h à 21 h (bio Instagram de la boulangerie) ---------- */
function isOpen(d = new Date()) { const m = d.getHours() * 60 + d.getMinutes(); return d.getDay() !== 0 && m >= 360 && m < 1260; }
function days() {
  const out = [], d = new Date(), fmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  for (let i = 0; out.length < 3; i++) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i);
    if (x.getDay() === 0) continue;
    if (i === 0 && d.getHours() * 60 + d.getMinutes() > 1200) continue;
    out.push({ l: i === 0 ? 'Aujourd’hui' : i === 1 ? 'Demain' : fmt.format(x), today: i === 0 });
  }
  return out;
}
function slots(today) {
  const now = new Date(), min = today ? now.getHours() * 60 + now.getMinutes() + 30 : 0, out = [];
  for (let m = 420; m <= 1230; m += 30) if (m >= min) out.push(`${Math.floor(m / 60)}\u00a0h\u00a0${String(m % 60).padStart(2, '0')}`);
  return out;
}

/* ---------- catalogue ---------- */
function piece(i, k) {
  const o = isOut(i), n = left(i), court = i.n.replace(/^(La |Le |L’)/, '');
  return `<article class="piece w-${i.id}${o ? ' out' : ''}" style="--i:${k}">
    <span class="nom-geant" aria-hidden="true">${court}</span>
    <div class="cadre"><div class="toile"><img src="${i.img}" alt="${esc(i.n)}" loading="lazy"></div>
      <span class="sticker mini" aria-hidden="true"><b>W&amp;M</b><i>faux fruit</i><u>n° ${String(k + 1).padStart(2, '0')}</u></span>
      ${i.b && !o ? `<span class="etiquette">${i.b}</span>` : ''}</div>
    <div class="cartel"><span class="num">${String(k + 1).padStart(2, '0')} / ${String(MENU[0].items.length).padStart(2, '0')}</span><h3>${i.n}</h3><p>${i.d}</p>${o ? '<span class="reste">Épuisée aujourd’hui</span>' : on('stock') && n <= 6 ? `<span class="reste">Plus que ${n} aujourd’hui</span>` : ''}
      <div class="rang"><span class="prix">${E(price(i))}</span>${on('ordering') ? `<button class="add" data-add="${i.id}" ${o ? 'disabled' : ''}>${o ? 'Épuisée' : 'Ajouter'}</button>` : ''}</div></div>
  </article>`;
}
function ligne(i) {
  const o = isOut(i), n = left(i);
  return `<li class="ligne${o ? ' out' : ''}"><img src="${i.img}" alt="" loading="lazy"><div><b>${i.n}</b><span class="d">${i.d}${on('stock') && !o && n <= 6 ? ` Plus que ${n} aujourd’hui.` : ''}</span></div><span class="prix">${E(price(i))}</span>${on('ordering') ? `<button class="add" data-add="${i.id}" ${o ? 'disabled' : ''}>${o ? 'Épuisé' : 'Ajouter'}</button>` : ''}</li>`;
}
function renderCatalog() {
  $('#pieces').innerHTML = MENU[0].items.map(piece).join('');
  $('#pieces').style.setProperty('--n', MENU[0].items.length);
  $('#catalog').innerHTML = MENU.slice(1).map(c => `<div class="rayon"><h3>${c.name}</h3><p>${c.sub}</p><ul class="lignes">${c.items.map(ligne).join('')}</ul></div>`).join('');
}
function renderStatic() {
  $('#verbes').innerHTML = GESTES.map(([, l], k) => `<li style="--k:${k}">${l}</li>`).join('');
  $('#gestes').innerHTML = GESTES.map(([n, l], k) => `<figure style="--k:${k}"><img src="${P + n}.jpg" alt="" loading="lazy"><figcaption class="hand">${l}</figcaption></figure>`).join('');
  $('#gens').innerHTML = Array.from({ length: 16 }, (_, k) => `<i style="--k:${k};--c:${['#D4121F', '#FF9D1C', '#10233F', '#E8336D', '#1B0F0B', '#7FA23A', '#A30A15'][k % 7]}"></i>`).join('');
  $('#reels').innerHTML = [...REELS, ...REELS].map(n => `<a href="https://www.instagram.com/boulangerie_wm/" target="_blank" rel="noopener" aria-label="Voir la publication sur Instagram"><img src="${P + n}.jpg" alt="" loading="lazy"></a>`).join('');
  renderGame();
}

/* ---------- le jeu : trouvez le vrai fruit ---------- */
let tries = [];
function renderGame() {
  $('#plateau').innerHTML = GAME.map(([n, l], k) => `<button class="tuile${tries.includes(k) ? ' vu' : ''}" data-tuile="${k}" aria-label="${tries.includes(k) ? 'Pâtisserie' : 'Est-ce ' + l + ' ?'}" ${tries.includes(k) || tries.length >= 3 ? 'disabled' : ''}><img src="${P + n}.jpg" alt="" loading="lazy"></button>`).join('');
  const v = ['', 'Raté : c’est une pâtisserie. Encore deux essais.', 'Encore une pâtisserie. Dernier essai.', 'Perdu. Il n’y en avait aucun : sur ce plateau, tout se mange à la cuillère.'];
  $('#verdict').textContent = v[tries.length];
  $('#rejouer').hidden = tries.length < 3;
}

/* ---------- panier ---------- */
const count = () => st.cart.reduce((s, l) => s + l.q, 0);
const sub = () => st.cart.reduce((s, l) => s + price(ITEMS[l.id]) * l.q, 0);
const disc = () => on('promo') && pick.code.trim().toUpperCase() === PROMO ? Math.round(sub() * 10) / 100 : 0;
function add(id) {
  const i = ITEMS[id], l = st.cart.find(x => x.id === id), q = l ? l.q : 0;
  if (isOut(i)) return;
  if (on('stock') && q >= left(i)) return toast(`Il n’en reste que ${left(i)} aujourd’hui.`);
  l ? l.q++ : st.cart.push({ id, q: 1 });
  save(); badge(); toast(`${i.n} : ajouté au panier`);
}
function badge() { const n = count(); $('#cartN').textContent = n; $('#mbarL').textContent = n ? 'Voir mon panier' : 'Commander'; $('#mbarN').textContent = n ? `(${n})` : ''; }
function renderCart() {
  const body = $('#cartBody'), foot = $('#cartFoot');
  if (done) {
    body.innerHTML = `<div class="done"><div class="ticket"><span class="tampon">Coupe-file</span><b>N° ${done.no}</b><span>Retrait ${esc(done.day.toLowerCase())} à ${done.slot}</span><span>Au nom de ${esc(done.name)}</span></div><p>Donnez votre nom au comptoir, votre commande vous attend.<br>${done.pay}.</p><p class="note">Maquette : aucune commande réelle n’a été passée.</p></div>`;
    foot.innerHTML = `<button class="btn g" data-close>Continuer la visite</button>`; return;
  }
  if (!st.cart.length) { body.innerHTML = `<p class="empty">Votre panier est vide.<br>Ajoutez une pièce pour commencer.</p>`; foot.innerHTML = `<button class="btn o" data-close>Voir la collection</button>`; return; }
  const ds = days(); if (pick.day >= ds.length) pick.day = 0;
  const ss = slots(ds[pick.day].today); if (!ss.includes(pick.slot)) pick.slot = ss[0];
  const pays = on('onlinePay') ? ['Carte en ligne', 'En boutique au retrait'] : ['En boutique au retrait']; if (!pays.includes(pick.pay)) pick.pay = pays[0];
  body.innerHTML = st.cart.map(l => { const i = ITEMS[l.id]; return `<div class="line"><img src="${i.img}" alt=""><div><b>${i.n}</b><small>${E(price(i))}</small></div><div class="qty"><button data-q="${l.id}" data-d="-1" aria-label="Retirer un ${esc(i.n)}">−</button><span>${l.q}</span><button data-q="${l.id}" data-d="1" aria-label="Ajouter un ${esc(i.n)}">+</button></div></div>`; }).join('')
    + `<div class="grp"><span>Jour de retrait</span><div class="opts">${ds.map((d, k) => `<button class="${k === pick.day ? 'on' : ''}" data-day="${k}">${d.l}</button>`).join('')}</div></div>
    <div class="grp"><span>Créneau</span><label class="sr" for="slot">Heure de retrait</label><select id="slot">${ss.map(s => `<option${s === pick.slot ? ' selected' : ''}>${s}</option>`).join('')}</select></div>
    <div class="grp"><span>Vos coordonnées</span><label class="sr" for="cName">Votre nom</label><input id="cName" placeholder="Votre nom" autocomplete="name"><label class="sr" for="cTel">Téléphone</label><input id="cTel" type="tel" placeholder="Téléphone" autocomplete="tel"></div>
    <div class="grp"><span>Règlement</span><div class="opts">${pays.map(p => `<button class="${p === pick.pay ? 'on' : ''}" data-pay="${p}">${p}</button>`).join('')}</div></div>
    ${on('promo') ? `<div class="grp"><span>Code promo</span><label class="sr" for="code">Code promo</label><input id="code" placeholder="Essayez ${PROMO}" value="${esc(pick.code)}"></div>` : ''}`;
  const d = disc();
  foot.innerHTML = `${d ? `<div class="tot" style="font-size:17px"><small>Code ${PROMO}</small><small>− ${E(d)}</small></div>` : ''}<div class="tot"><span>Total</span><span>${E(sub() - d)}</span></div><button class="btn g" id="pay">${pick.pay === 'Carte en ligne' ? 'Payer et obtenir mon coupe-file' : 'Obtenir mon coupe-file'}</button><p class="note" style="text-align:center">Maquette : commande et paiement simulés.</p>`;
}
function checkout() {
  const name = $('#cName').value.trim(), tel = $('#cTel').value.trim();
  if (!name || !tel) { toast('Indiquez votre nom et votre téléphone.'); (name ? $('#cTel') : $('#cName')).focus(); return; }
  const ds = days(), o = { no: st.no++, name, items: st.cart.map(l => [l.id, l.q]), total: sub() - disc(), day: ds[pick.day].l, slot: pick.slot, pay: pick.pay === 'Carte en ligne' ? 'Payée en ligne' : 'À régler en boutique', st: 0 };
  st.cart.forEach(l => { st.left[l.id] = Math.max(0, left(ITEMS[l.id]) - l.q); });
  st.orders.unshift(o); st.cart = []; done = o; save(); badge(); renderCatalog(); renderCart();
}

/* ---------- espace boutique ---------- */
function renderShop() {
  const tabs = [['cmd', 'Commandes'], ['ask', 'Demandes'], ['prod', 'Produits'], ...(on('stats') ? [['stats', 'Statistiques']] : [])];
  if (!tabs.some(t => t[0] === tab)) tab = 'cmd';
  $('#shopTabs').innerHTML = tabs.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('');
  const b = $('#shopBody');
  if (tab === 'cmd') b.innerHTML = st.orders.length ? `<div class="orders">${st.orders.map(o => `<div class="ord"><div class="top"><span class="no">N° ${o.no}</span><span class="st">${STEPS[o.st]}</span></div><b>${esc(o.name)}</b><span class="meta">Retrait ${esc(o.day.toLowerCase())} à ${o.slot} · ${o.pay} · ${E(o.total)}</span><ul>${o.items.map(([id, q]) => `<li>${q} × ${ITEMS[id] ? ITEMS[id].n : id}</li>`).join('')}</ul>${o.st < 3 ? `<button class="btn g sm" data-next="${o.no}">Passer à « ${STEPS[o.st + 1]} »</button>` : ''}</div>`).join('')}</div>` : `<p class="empty">Aucune commande pour le moment.</p>`;
  if (tab === 'ask') b.innerHTML = st.asks.length ? `<div class="orders">${st.asks.map(a => `<div class="ord"><b>${esc(a.nom)}</b><span class="meta">${esc(a.tel)}</span><ul><li>${esc(a.type)}, ${esc(a.parts)} parts</li>${a.date ? `<li>Retrait le ${esc(a.date)}</li>` : ''}${a.msg ? `<li>${esc(a.msg)}</li>` : ''}</ul></div>`).join('')}</div>` : `<p class="empty">Les demandes de gâteaux sur commande arrivent ici.</p>`;
  if (tab === 'prod') b.innerHTML = `<p class="note" style="margin:0 0 12px">${on('editor') ? 'Modifiez un prix ou passez un produit en rupture : le site suit en direct.' : 'Passez un produit en rupture en un geste. La modification des prix arrive avec la formule Premium.'}</p>` + Object.values(ITEMS).map(i => `<div class="prow"><img src="${i.img}" alt=""><b>${i.n}</b>${on('editor') ? `<label class="sr" for="p-${i.id}">Prix de ${esc(i.n)}</label><input id="p-${i.id}" type="number" step="0.1" min="0" value="${price(i)}" data-price="${i.id}">` : `<span class="price">${E(price(i))}</span>`}${sw(`data-out="${i.id}"`, !st.out.includes(i.id), 'En vente : ' + i.n)}</div>`).join('');
  if (tab === 'stats') { const t = st.orders.reduce((s, o) => s + o.total, 0), n = st.orders.length, top = {}; st.orders.forEach(o => o.items.forEach(([id, q]) => top[id] = (top[id] || 0) + q)); const best = Object.entries(top).sort((a, b) => b[1] - a[1])[0];
    b.innerHTML = `<div class="kpis"><div class="kpi"><b>${E(t)}</b><span>Ventes en ligne du jour</span></div><div class="kpi"><b>${n}</b><span>Commandes</span></div><div class="kpi"><b>${n ? E(t / n) : E(0)}</b><span>Panier moyen</span></div><div class="kpi"><b>${best && ITEMS[best[0]] ? ITEMS[best[0]].n : '·'}</b><span>Création la plus commandée</span></div></div>`; }
}

/* ---------- panneau Devis ---------- */
function renderDemo() {
  $('#demoPlan').textContent = PLANS[st.plan].l;
  const row = k => { const d = FEAT[k]; return `<div class="frow"><span>${d.l}${d.ghost ? '<em>non visible dans la maquette</em>' : ''}</span>${sw(`data-feat="${k}"`, on(k), d.l)}</div>`; };
  const grp = (t, from) => `<h4>${t}</h4>` + Object.keys(FEAT).filter(k => FEAT[k].from === from).map(row).join('');
  $('#demoBody').innerHTML = `<p class="note" style="margin-top:0">Choisissez une formule : le site s’adapte en direct. Vous pouvez aussi activer ou couper chaque fonctionnalité pour voir la différence.</p>
  <div class="plans">${Object.entries(PLANS).map(([k, p]) => `<button class="${k === st.plan ? 'on' : ''}" data-plan="${k}">${p.l}<span>${E0(p.p)}</span></button>`).join('')}</div>
  <div class="fl"><p class="note"><b>Toujours inclus :</b> site vitrine à votre image, galerie de vos créations, Instagram et TikTok intégrés, horaires, appel et itinéraire, demande de gâteau par formulaire, version téléphone et référencement Google.</p>
  ${grp('Dès la formule Pro', 'pro')}${grp('Formule Premium', 'premium')}
  <h4>Options mensuelles</h4>${Object.entries(MONTHLY).map(([k, m]) => `<div class="frow"><span>${m.l}<em>${E0(m.p)} par mois</em></span>${sw(`data-opt="${k}"`, !!st.opt[k], m.l)}</div>`).join('')}</div>`;
  const mo = Object.keys(MONTHLY).filter(k => st.opt[k]).reduce((s, k) => s + MONTHLY[k].p, 0);
  $('#demoFoot').innerHTML = `<div class="tot"><span>Formule ${PLANS[st.plan].l}</span><span>${E0(PLANS[st.plan].p)}</span></div>${mo ? `<p class="note" style="margin:-6px 0 10px">+ ${E0(mo)} par mois d’options.</p>` : ''}<p class="note" style="margin:0 0 12px">Prix nets, TVA non applicable (art. 293 B du CGI). Devis DEV-2026-BWM-001.</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap">${on('screen') ? `<a class="btn g sm" href="#/boutique" data-close>Espace boutique</a>` : ''}<button class="btn o sm" data-reset>Remettre à zéro</button></div>`;
}

/* ---------- application ---------- */
function apply() {
  $$('[data-need]').forEach(e => e.hidden = !on(e.dataset.need));
  $$('[data-unless]').forEach(e => e.hidden = on(e.dataset.unless));
  const o = isOpen(); $('#dot').classList.toggle('off', !o); $('#status').textContent = o ? 'Ouvert jusqu’à 21 h' : 'Fermé pour l’instant, réouverture à 6 h';
  $('#demoTab').hidden = Q.get('demo') === '0';
  renderCatalog(); badge(); renderDemo(); route();
}
function route() {
  const shop = location.hash === '#/boutique' && on('screen');
  $('#shop').hidden = !shop; $('#home').hidden = shop; $('footer').hidden = shop;
  if (shop) { renderShop(); scrollTo(0, 0); }
}
addEventListener('hashchange', route);
document.addEventListener('click', e => {
  const t = e.target.closest('button,a'); if (!t) return;
  const d = t.dataset;
  if (d.add) add(d.add);
  else if (d.tuile) { if (tries.length < 3) { tries.push(+d.tuile); renderGame(); } }
  else if (t.id === 'rejouer') { tries = []; renderGame(); }
  else if (d.q) { const l = st.cart.find(x => x.id === d.q); if (+d.d > 0 && on('stock') && l.q >= left(ITEMS[l.id])) return toast(`Il n’en reste que ${left(ITEMS[l.id])} aujourd’hui.`); l.q += +d.d; if (l.q <= 0) st.cart = st.cart.filter(x => x !== l); save(); badge(); renderCart(); }
  else if (d.day) { pick.day = +d.day; pick.slot = null; renderCart(); }
  else if (d.pay) { pick.pay = d.pay; renderCart(); }
  else if (t.id === 'pay') checkout();
  else if (t.id === 'mbarBtn' && !count()) $('#collection').scrollIntoView();
  else if (t.id === 'cartBtn' || t.id === 'mbarBtn') { done = null; renderCart(); openO($('#cart')); }
  else if (t.id === 'demoTab') { renderDemo(); openO($('#demo')); }
  else if (t.id === 'callBtn') toast('Numéro de la boutique à renseigner.');
  else if (d.plan) { st.plan = d.plan; st.on = {}; save(); apply(); }
  else if (d.feat) { st.on[d.feat] = !on(d.feat); if (st.on[d.feat] && FEAT[d.feat].needs) st.on[FEAT[d.feat].needs] = true; save(); apply(); }
  else if (d.opt) { st.opt[d.opt] = !st.opt[d.opt]; save(); renderDemo(); }
  else if ('reset' in d) { try { localStorage.removeItem(KEY); } catch { /* rien à effacer */ } st = DEF(); done = null; apply(); toast('Maquette remise à zéro.'); }
  else if (d.tab) { tab = d.tab; renderShop(); }
  else if (d.next) { const o = st.orders.find(x => x.no === +d.next); o.st++; save(); renderShop(); }
  else if (d.out) { st.out = st.out.includes(d.out) ? st.out.filter(x => x !== d.out) : [...st.out, d.out]; if (!st.out.includes(d.out) && left(ITEMS[d.out]) <= 0) st.left[d.out] = 6; save(); renderShop(); renderCatalog(); }
  if ('close' in d) closeO();
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'slot') pick.slot = t.value;
  else if (t.id === 'code') { pick.code = t.value; const n = $('#cName').value, p = $('#cTel').value; renderCart(); $('#cName').value = n; $('#cTel').value = p; if (disc()) toast('Code appliqué : 10 % de remise.'); }
  else if (t.dataset.price) { st.prices[t.dataset.price] = Math.max(0, +t.value || 0); save(); renderCatalog(); toast('Prix mis à jour sur le site.'); }
});
$('#scrim').addEventListener('click', closeO);
addEventListener('keydown', e => { if (e.key === 'Escape') closeO(); });
renderStatic();
$('#customForm').addEventListener('submit', e => {
  e.preventDefault(); const f = new FormData(e.target);
  st.asks.unshift({ type: f.get('type'), parts: f.get('parts'), date: on('preorder') ? f.get('date') : '', nom: f.get('nom'), tel: f.get('tel'), msg: f.get('msg') }); save(); e.target.reset();
  toast(on('preorder') ? 'Précommande enregistrée (simulation).' : 'Demande envoyée (simulation).');
});
$('#alertForm').addEventListener('submit', e => { e.preventDefault(); e.target.reset(); toast('C’est noté, on vous prévient (simulation).'); });
apply();
