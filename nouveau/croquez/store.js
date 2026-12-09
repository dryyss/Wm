/* Boulangerie W&M — magasin de données de la boutique (démonstration).
   Tout est enregistré dans le navigateur (localStorage) : aucun serveur, aucun paiement réel.
   Les pages boutique, compte et admin ne parlent qu'à cet objet `WM` : pour passer en réel,
   on remplace l'intérieur de ces fonctions par des appels à une API, sans toucher aux pages.
   Prix, stocks et commandes d'exemple sont des valeurs de démonstration. */
(() => {
  const CLE = 'wm-boutique-v3-croquez'; /* données séparées de l'autre design : les deux ne se mélangent pas */
  const P = '../assets/photos/';
  const CATEGORIES = [
    { id: 'trompe', nom: 'Trompe-l’œil' }, { id: 'flans', nom: 'Flans' }, { id: 'cheesecakes', nom: 'Cheesecakes' }, { id: 'coupes', nom: 'Coupes gourmandes' },
    { id: 'viennoiseries', nom: 'Viennoiseries' }, { id: 'patisseries', nom: 'Pâtisseries et desserts' }, { id: 'chocolat', nom: 'Chocolat' },
    { id: 'fetes', nom: 'Fêtes et saisons' }, { id: 'dejeuner', nom: 'Pour déjeuner' },
  ];
  // [id, nom, catégorie, prix, description, photo, stock, couleur de fond, couleur du texte]
  const BASE = [
    ['pomme', 'La Pomme', 'trompe', 6.9, 'Coque rouge miroir, cœur de fruits rouges.', 'pomme', 8, '#c9142a', '#f2eee5'],
    ['mangue', 'La Mangue', 'trompe', 6.9, 'Velours orangé, cœur fruité.', 'mangue', 5, '#f2a30f', '#14120f'],
    ['framboise', 'La Framboise', 'trompe', 6.9, 'Grain par grain, comme la vraie.', 'framboise', 12, '#d81b5a', '#f2eee5'],
    ['citron', 'Le Citron', 'trompe', 6.9, 'Écorce jaune, cœur coulant.', 'citron', 4, '#f4d21f', '#14120f'],
    ['peche', 'La Pêche', 'trompe', 6.9, 'Duvet de velours, cœur tendre.', 'peche', 0, '#f39a6b', '#14120f'],
    ['coco', 'La Noisette', 'trompe', 6.9, 'Coque dorée au pinceau.', 'coco', 9, '#6b4423', '#f2eee5'],
    ['cafe', 'Le Grain de café', 'trompe', 6.9, 'Poudré, intense.', 'cafe', 10, '#3a2a22', '#f2eee5'],
    ['pistache', 'La Pistache', 'trompe', 6.9, 'Présentée avec sa coquille.', 'pistache', 7, '#b9cf7a', '#14120f'],
    ['fruit-rouge', 'Le Litchi', 'trompe', 6.9, 'Sphère aux éclats, sablé croquant.', 'fruit-rouge', 6, '#a80f2a', '#f2eee5'],
    ['fruits-secs', 'Les Minis fruits secs', 'trompe', 8.5, 'Cajou, amande, noisette. Tous faux.', 'fruits-secs', 6, '#e3c9a0', '#14120f'],
    ['cacahuete', 'La Cacahuète', 'trompe', 6.9, 'Coque beige, cœur cacahuète.', '@cacahuete', 8, '#d9b382', '#14120f'],
    ['noix-de-pecan', 'La Noix de pécan', 'trompe', 6.9, 'Coque brune, cœur pécan.', '@noix-de-pecan', 6, '#7a4a2a', '#f2eee5'],
    ['fruit-de-la-passion', 'Le Fruit de la passion', 'trompe', 6.9, 'Doux et acidulé.', '@fruit-de-la-passion', 5, '#5b2a5e', '#f2eee5'],
    ['clementine', 'La Clémentine', 'trompe', 6.9, 'Avec ses feuilles.', '@clementine', 7, '#f28c1a', '#14120f'],
    ['poire', 'La Poire', 'trompe', 6.9, 'Enrobage chocolat.', '@poire', 4, '#e4c93a', '#14120f'],
    ['popcorn', 'Le Popcorn', 'trompe', 6.9, 'Soufflé, doré.', '@popcorn', 9, '#f6dc6b', '#14120f'],
    ['flan-cookie', 'Flan cookie', 'flans', 5.2, 'Un flan sur un fond de cookie.', '@flan-cookie', 8],
    ['crookie-flan', 'Crookie flan vanille', 'flans', 5.5, 'Croissant, cookie et flan.', '@crookie-flan-vanille', 6],
    ['cheesebomb', 'Cheesebomb', 'cheesecakes', 6.9, 'Pistache et chocolat, cœur fondant.', '@cheesebomb', 6],
    ['cinnamon-rolls', 'Cinnamon Roll', 'viennoiseries', 4.9, 'Roulé à la cannelle, garni.', '@cinnamon-rolls', 12],
    ['feuillete-gourmand', 'Feuilleté gourmand', 'viennoiseries', 5.5, 'Pâte feuilletée, intérieur flan, fond cookie.', '@feuillete-gourmand', 10],
    ['donuts', 'Donut maison', 'viennoiseries', 3.5, 'Glacé, garni.', '@donuts', 14],
    ['cookies', 'Cookie', 'viennoiseries', 3.2, 'Épais, garni.', '@cookies', 16],
    ['mi-cuits', 'Mi-cuit', 'viennoiseries', 4.5, 'Cœur coulant.', '@mi-cuits', 8],
    ['tiramisu', 'Tiramisu à la part', 'patisseries', 5.9, 'Sans alcool.', '@tiramisu', 10],
    ['dubai-crousti-box', 'Dubaï Crousti Box', 'patisseries', 9.9, 'Cake chocolat, ganache vanille, croustillant, fraises, chocolat fondu.', '@dubai-crousti-box', 6],
    ['kunafah-cup', 'Kunafah Cup', 'patisseries', 7.5, 'Verrine aux fraises.', '@kunafah-cup', 8],
    ['tablettes-dubai', 'Tablette Dubaï', 'chocolat', 9.9, 'Chocolat fourré, croustillant.', '@tablettes-dubai', 10],
    ['tablettes-franui', 'Tablette façon Franui', 'chocolat', 9.9, 'Framboises enrobées de deux chocolats.', '@tablettes-franui', 8],
    ['buches', 'Bûche de Noël', 'fetes', 32, 'Pour les fêtes, à partager.', '@buches-de-noel', 6],
    ['flan-vanille', 'Flan Diamant', 'flans', 4.5, 'Pâte feuilletée, crème fondante.', 'flan-vanille', 14],
    ['flan-pistache', 'Flan à la part', 'flans', 4.9, 'Coupé à la demande.', 'flan-pistache', 6],
    ['coupe-mangue', 'Coupe de fruits frais, mangue', 'coupes', 7.5, 'Crème onctueuse, mangue fraîche.', 'coupe-mangue', 9],
    ['coupe-fraise', 'Coupe de fruits frais, fraise', 'coupes', 7.5, 'Crème onctueuse, fraises fraîches.', 'coupe-fraise', 3],
    ['cheesecake', 'Cheesecake', 'cheesecakes', 6.5, 'En pot, à la cuillère.', 'coupes', 9],
    ['rolls', 'Crookie Roll', 'viennoiseries', 4.9, 'Pâte feuilletée, crémeux, fond cookie.', 'rolls', 16],
    ['brioches', 'New York Roll', 'viennoiseries', 5.5, 'Haut, feuilleté, nappé.', 'brioches', 8],
    ['beignets', 'Beignet garni', 'viennoiseries', 3.5, 'Le bar à beignets : une dizaine de saveurs.', 'beignets', 20],
    ['creme-brulee', 'Beignet crème brûlée', 'viennoiseries', 4.9, 'Caramélisé à la flamme.', 'creme-brulee', 6],
    ['rose', 'Tarte Fashion Flower', 'patisseries', 6.5, 'Pétale après pétale.', 'rose', 7],
    ['eclairs', 'Finger feuilleté', 'viennoiseries', 5.5, 'Long, fin, poché à la douille.', 'eclairs', 10],
    ['panier', 'Panier de fruits', 'patisseries', 6.9, 'Pâte briochée feuilletée, financier, crème légère, confiture.', 'panier', 5],
    ['entremets', 'Entremets', 'patisseries', 6.5, 'Individuel, sur son socle.', 'entremets', 9],
    ['noel', 'Collection hiver', 'fetes', 6.9, 'Les trompe-l’œil de décembre.', 'noel', 8],
    ['gateau-roses', 'Gâteau de roses', 'fetes', 32, 'Collection Love : un bouquet à partager.', 'gateau-roses', 3],
    ['sandwich', 'Sandwich de la maison', 'dejeuner', 7.9, 'Pain maison, garniture généreuse.', 'sandwich', 12],
    ['buns', 'Burger', 'dejeuner', 6.9, 'Pain brioché, garniture du jour.', 'buns', 10],
    ['coffret', 'Crunchy cake', 'patisseries', 24, 'Dans sa boîte noire, avec sa cuillère dorée.', 'coffret', 6],
  ];
  const I = '../assets/photos-insta/';
  // Parfums et formats relevés dans le catalogue de la boutique. Le stock est commun à tous les parfums d'un produit.
  const DETAILS = {
    framboise: { infos: 'Individuel. Existe aussi en XXL.' }, mangue: { infos: 'Individuel. Existe aussi en XXL.' }, citron: { infos: 'Individuel. Existe aussi en XXL.' },
    'fruits-secs': { infos: 'Format mini, à emporter.' },
    'flan-vanille': { parfums: ['Vanille', 'Pistache', 'Noisette', 'Chocolat', 'Cacahuète'], photos: { Vanille: P + 'flan-vanille.jpg', Pistache: P + 'flan-pistache.jpg' }, infos: 'Individuel. Existe en grand format à partager.' },
    'flan-pistache': { parfums: ['Vanille', 'Noisette', 'Noix de pécan', 'Cacahuète', 'Pistache', 'Marbré', 'Chocolat'], photos: { Vanille: P + 'flan-vanille.jpg', Pistache: P + 'flan-pistache.jpg' }, infos: 'À la part. Existe en 6 parts.' },
    beignets: { parfums: ['Cacahuète', 'Framboise', 'Fraise', 'Chocolat', 'Pistache', 'Vanille', 'Caramel', 'Bueno', 'Mangue', 'Citron'] },
    'creme-brulee': { infos: 'Nouveauté.' },
    eclairs: { parfums: ['Fraise', 'Framboise', 'Mangue', 'Noix de pécan', 'Pistache', 'Noisette'] },
    rose: { parfums: ['Framboise', 'Vanille', 'Amande'], infos: 'Individuel. Existe pour 4 ou 6 personnes.' },
    panier: { parfums: ['Fraise', 'Framboise', 'Mangue', 'Cerise', 'Groseille', 'Mûre', 'Myrtille', 'Exotique'] },
    entremets: { parfums: ['Harmonie Caramel', 'Violetta', 'Atmosphère Chocolat', 'Citrus Love', 'Exotique', 'Tropical'] },
    rolls: { parfums: ['Pistache', 'Cacahuète', 'Fraise', 'Chocolat', 'Framboise'] },
    cheesecake: { parfums: ['Pistache', 'Crème brûlée', 'Chocolat', 'Mangue', 'Fraise', 'Spéculoos', 'Caramel-vanille'], photos: { Mangue: P + 'coupe-mangue.jpg', Fraise: P + 'coupe-fraise.jpg' } },
    cheesebomb: { infos: 'Base kunafa à la pistache, crème légère.' },
    coffret: { parfums: ['Bueno', 'Pistache', 'Chocolat', 'Banane-pécan', 'Vanille'] },
    popcorn: { infos: 'Individuel. Existe aussi en XXL et en mini.' },
    'flan-cookie': { parfums: ['Chocolat', 'Vanille', 'Pistache', 'Noisette', 'Cacahuète'], infos: 'À la part. Existe en 6 parts.' },
    'cinnamon-rolls': { parfums: ['Kinder Bueno', 'Spéculoos', 'Pistache', 'Noisette', 'Cacahuète'], photos: { Spéculoos: I + 'cinnamon-rolls-speculoos.jpg' } },
    'feuillete-gourmand': { parfums: ['Fraise', 'Framboise', 'Pistache', 'Noix de pécan', 'Chocolat', 'Cacahuète', 'Fruits rouges'] },
    cookies: { parfums: ['Cacahuète', 'Fruits rouges', 'Pistache', 'Chocolat', 'Chocolat noisette'], photos: { Chocolat: I + 'cookies-chocolat.jpg' } },
    tiramisu: { parfums: ['Mangue', 'Fruits rouges', 'Fraise', 'Dubaï', 'Pistache', 'Classique'] },
    'dubai-crousti-box': { parfums: ['Pistache', 'Bueno'] }, 'kunafah-cup': { parfums: ['Pistache', 'Bueno'] },
    'tablettes-dubai': { parfums: ['Pistache', 'Bueno', 'Snickers', 'Framboise-pistache'] },
    'tablettes-franui': { parfums: ['Chocolat blanc et lait', 'Chocolat blanc, pistache et lait'] },
    buches: { parfums: ['Exotique', 'Pistache-framboise', 'Vanille', 'Chocolat-pécan'], infos: 'Commande jusqu’au 20 décembre.' },
    noel: { parfums: ['Bonhomme de neige', 'Pomme de pin', 'Boule étoile rouge', 'Boule étoile orange', 'Champignon'], infos: 'En décembre seulement.' },
    'gateau-roses': { infos: 'Saint-Valentin et sur commande.' },
  };
  const ETATS = ['recue', 'preparation', 'prete', 'en_livraison', 'retiree', 'livree', 'annulee'];
  const ETATS_NOMS = { recue: 'Reçue', preparation: 'En préparation', prete: 'Prête', en_livraison: 'En livraison', retiree: 'Retirée', livree: 'Livrée', annulee: 'Annulée' };
  // Parcours d'une commande selon son mode. Une commande sans mode (anciennes données) est un retrait.
  const ETAPES = { retrait: ['recue', 'preparation', 'prete', 'retiree'], livraison: ['recue', 'preparation', 'prete', 'en_livraison', 'livree'] };
  const modeDe = c => (c && c.mode === 'livraison' ? 'livraison' : 'retrait');
  const TERMINE = ['retiree', 'livree'];
  // Livraison à domicile : réglages par défaut, complétés par etat.reglages.livraison (les anciennes données n'en ont pas).
  const LIVRAISON = { active: true, frais: 4.9, gratuitDes: 40, debut: 10, fin: 20, codesPostaux: ['91240', '91700', '91180', '91290', '91390', '91360', '91170', '91600'] };
  const REGLAGES = { ouverture: 6, fermeture: 21, pasMinutes: 30, capaciteParCreneau: 6, joursFermes: [0], delaiMinutes: 45, codeAdmin: 'wm2026', boutiqueOuverte: true };

  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const hache = s => { let h = 5381; for (const c of s) h = ((h << 5) + h + c.charCodeAt(0)) | 0; return (h >>> 0).toString(36); }; // démonstration : pas une protection
  const rond = n => Math.round(n * 100) / 100;

  /* ---------- État ---------- */
  function graine() {
    const produits = BASE.map(([id, nom, cat, prix, desc, img, stock, couleur, encre]) => ({ id, nom, cat, prix, desc, img: img[0] === '@' ? '../assets/photos-insta/' + img.slice(1) + '.jpg' : P + img + '.jpg', petite: img[0] === '@', stock, actif: true, couleur: couleur || '#f2eee5', encre: encre || '#17140f', parfums: (DETAILS[id] || {}).parfums || [], infos: (DETAILS[id] || {}).infos || '' }));
    const e = { produits, panier: [], commandes: [], clients: [], session: null, admin: false, reglages: { ...REGLAGES }, compteur: 1041 };
    // quelques commandes d'exemple pour que l'admin ne soit pas vide
    const cl = { id: 'c1', nom: 'Camille Démonstration', email: 'demo@wm.test', tel: '06 00 00 00 00', mdp: hache('demo1234'), points: 0, creeLe: Date.now() - 6 * 864e5 };
    e.clients.push(cl);
    const ex = [[5, 'retiree', [['pomme', 2], ['flan-vanille', 1]], '10:30'], [3, 'retiree', [['coffret', 1]], '16:00'], [2, 'retiree', [['mangue', 1], ['citron', 1], ['rolls', 2]], '08:00'],
      [1, 'retiree', [['cheesecake', 2]], '12:30'], [1, 'retiree', [['buns', 2], ['beignets', 3]], '13:00'], [0, 'prete', [['framboise', 3]], '11:00'], [0, 'preparation', [['pomme', 1], ['coco', 1], ['cafe', 1]], '15:30'], [0, 'recue', [['sandwich', 1], ['eclairs', 2]], '17:00'],
      // livraisons d'exemple : une livrée hier, une en route, une prête à partir, une à préparer
      [1, 'livree', [['gateau-roses', 1]], '18:00', 'L'], [0, 'en_livraison', [['coffret', 1], ['rolls', 2]], '12:00', 'L'], [0, 'prete', [['entremets', 4]], '14:30', 'L'], [0, 'recue', [['tiramisu', 3], ['cookies', 4]], '18:30', 'L']];
    const ADRESSES = [{ adresse: '12 rue de la Montagne', cp: '91240', ville: 'Saint-Michel-sur-Orge', instructions: 'Interphone 3B' }, { adresse: '4 allée des Tilleuls', cp: '91700', ville: 'Sainte-Geneviève-des-Bois', instructions: '' }, { adresse: '27 avenue Gabriel Péri', cp: '91180', ville: 'Saint-Germain-lès-Arpajon', instructions: 'Laisser au gardien si absent' }, { adresse: '8 rue Jean Jaurès', cp: '91290', ville: 'Arpajon', instructions: '' }];
    let nL = 0;
    ex.forEach(([jours, etat, lignes, heure, type], i) => {
      const d = new Date(Date.now() - jours * 864e5);
      const l = lignes.map(([id, qte]) => { const p = produits.find(x => x.id === id); return p.parfums.length ? { id, nom: p.nom, prix: p.prix, qte, parfum: p.parfums[0] } : { id, nom: p.nom, prix: p.prix, qte }; });
      const sousTotal = rond(l.reduce((s, x) => s + x.prix * x.qte, 0)), livre = type === 'L';
      const frais = livre && sousTotal < LIVRAISON.gratuitDes ? LIVRAISON.frais : 0, total = rond(sousTotal + frais);
      e.commandes.push({ id: 'WM-' + (++e.compteur), lignes: l, sousTotal, frais, total, etat, mode: livre ? 'livraison' : 'retrait', livraison: livre ? { ...ADRESSES[nL++ % ADRESSES.length] } : null,
        paiement: { mode: i % 3 ? 'carte' : 'surplace', statut: i % 3 || TERMINE.includes(etat) ? 'payee' : 'a_payer', ref: i % 3 ? 'DEMO-' + (7000 + i) : null },
        client: { nom: i % 2 ? cl.nom : 'Passage sans compte', email: i % 2 ? cl.email : 'invite@wm.test', tel: cl.tel }, clientId: i % 2 ? cl.id : null, retrait: { date: iso(d), heure }, note: '', creeLe: d.getTime(), exemple: true });
      if (i % 2) cl.points += Math.floor(total);
    });
    return e;
  }
  let etat;
  const lire = () => { try { etat = JSON.parse(localStorage.getItem(CLE)) || graine(); } catch { etat = graine(); } };
  const ecouteurs = new Set();
  const prevenir = () => ecouteurs.forEach(f => { try { f(); } catch (e) { console.error(e); } });
  const ecrire = () => { try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch {} prevenir(); };
  lire();
  if (!localStorage.getItem(CLE)) { try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch {} }
  addEventListener('storage', e => { if (e.key === CLE) { lire(); prevenir(); } }); // un autre onglet (admin) a modifié les données

  const copie = x => JSON.parse(JSON.stringify(x));
  const erreur = m => { throw new Error(m); };
  const produitBrut = id => etat.produits.find(p => p.id === id);
  const cleLigne = l => l.parfum ? `${l.id}|${l.parfum}` : l.id;

  const reglagesLivraison = () => ({ ...LIVRAISON, ...(etat.reglages.livraison || {}) });
  const fraisLivraison = sousTotal => { const lv = reglagesLivraison(); return sousTotal >= lv.gratuitDes ? 0 : lv.frais; };

  /* ---------- Créneaux de retrait ou de livraison ---------- */
  function creneaux(dateISO, mode = 'retrait') {
    const r = etat.reglages, lv = reglagesLivraison(), [a, m, j] = dateISO.split('-').map(Number), jour = new Date(a, m - 1, j);
    if (r.joursFermes.includes(jour.getDay())) return [];
    const limite = Date.now() + r.delaiMinutes * 6e4, liste = [];
    for (let min = r.ouverture * 60; min < r.fermeture * 60; min += r.pasMinutes) {
      const h = Math.floor(min / 60), mm = min % 60, quand = new Date(a, m - 1, j, h, mm).getTime();
      if (quand < limite) continue;
      if (mode === 'livraison' && (h < lv.debut || h >= lv.fin)) continue;
      const heure = `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
      const pris = etat.commandes.filter(c => c.etat !== 'annulee' && c.retrait.date === dateISO && c.retrait.heure === heure).length;
      liste.push({ heure, restant: Math.max(0, r.capaciteParCreneau - pris) });
    }
    return liste;
  }

  const WM = {
    ETATS, ETATS_NOMS, ETAPES, TERMINE,
    /* Livraison : mode d'une commande ('retrait' ou 'livraison'), étapes de son parcours, réglages et frais. */
    modeDe,
    etapes: c => ETAPES[modeDe(c)].slice(),
    suivant: c => { const l = ETAPES[modeDe(c)], i = l.indexOf(c.etat); return i >= 0 && i < l.length - 1 ? l[i + 1] : null; },
    livraison: () => copie(reglagesLivraison()),
    fraisLivraison,
    livrable: cp => reglagesLivraison().codesPostaux.includes(String(cp || '').trim()),
    majLivraison(patch) { etat.reglages.livraison = { ...reglagesLivraison(), ...patch }; ecrire(); return copie(etat.reglages.livraison); },
    /* Abonnement aux changements (panier, commandes, stock… y compris depuis un autre onglet). Renvoie la fonction de désabonnement. */
    on(f) { ecouteurs.add(f); return () => ecouteurs.delete(f); },
    euro: n => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n),
    dateLongue: d => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(typeof d === 'string' ? new Date(d + 'T12:00') : new Date(d)),
    dateISO: iso,

    /* ---------- Catalogue ---------- */
    categories: () => copie(CATEGORIES),
    produits: (opts = {}) => copie(etat.produits.filter(p => (opts.tous || p.actif) && (!opts.cat || p.cat === opts.cat))),
    produit: id => { const p = produitBrut(id); return p ? copie(p) : null; },
    /* Photo propre à un parfum, si la boutique en a une (DETAILS[id].photos), sinon null. */
    photoParfum: (id, parfum) => ((DETAILS[id] || {}).photos || {})[parfum] || null,
    majProduit(id, patch) { const p = produitBrut(id) || erreur('Produit introuvable.'); Object.assign(p, patch); p.prix = rond(Math.max(0, +p.prix || 0)); p.stock = Math.max(0, Math.round(+p.stock || 0)); ecrire(); return copie(p); },
    ajouterProduit(p) {
      const id = (p.nom || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || erreur('Donnez un nom au produit.');
      if (produitBrut(id)) erreur('Un produit porte déjà ce nom.');
      etat.produits.push({ id, nom: p.nom, cat: p.cat || 'patisseries', prix: rond(+p.prix || 0), desc: p.desc || '', img: p.img || P + 'vitrine.jpg', stock: Math.max(0, Math.round(+p.stock || 0)), actif: p.actif !== false, couleur: '#f2eee5', encre: '#17140f', parfums: Array.isArray(p.parfums) ? p.parfums : [], infos: p.infos || '' });
      ecrire(); return this.produit(id);
    },
    supprimerProduit(id) { etat.produits = etat.produits.filter(p => p.id !== id); etat.panier = etat.panier.filter(l => l.id !== id); ecrire(); },
    photosDisponibles: () => ['beignets', 'brioches', 'buns', 'cafe', 'citron', 'coco', 'coffret', 'coupe-fraise', 'coupe-mangue', 'coupes', 'creme-brulee', 'creme', 'eclairs', 'entremets', 'etal', 'flan-pistache', 'flan-vanille', 'framboise', 'fruit-rouge', 'fruits-secs', 'gateau-roses', 'mangue', 'noel', 'oeuf', 'panier', 'peche', 'pistache', 'plateau', 'pomme-ouverte', 'pomme', 'rolls', 'rose', 'sandwich', 'vitrine'].map(n => P + n + '.jpg').concat([...new Set(etat.produits.map(p => p.img).filter(i => i.includes('photos-insta/')))]),

    /* ---------- Panier ----------
       Une ligne = un produit, ou un produit + un parfum. `cle` identifie la ligne (égale à l'id quand il n'y a pas de parfum).
       panier() → [{ cle, id, parfum, qte, nom, prix, img, stock, total }] */
    panier() { return etat.panier.map(l => { const p = produitBrut(l.id); return p ? { cle: cleLigne(l), id: l.id, parfum: l.parfum || null, qte: l.qte, nom: p.nom, prix: p.prix, img: p.img, stock: p.stock, total: rond(p.prix * l.qte) } : null; }).filter(Boolean); },
    totalPanier() { const l = this.panier(); return { articles: l.reduce((s, x) => s + x.qte, 0), total: rond(l.reduce((s, x) => s + x.total, 0)) }; },
    /* Si le produit a des parfums (produit.parfums non vide), `parfum` est obligatoire. */
    ajouterAuPanier(id, qte = 1, parfum = null) {
      const p = produitBrut(id) || erreur('Produit introuvable.');
      if (!p.actif || p.stock < 1) erreur(`${p.nom} est épuisé pour aujourd’hui.`);
      if (p.parfums && p.parfums.length) { if (!parfum) erreur('Choisissez un parfum.'); if (!p.parfums.includes(parfum)) erreur('Ce parfum n’est pas proposé.'); } else parfum = null;
      const dejaPris = etat.panier.filter(x => x.id === id).reduce((n, x) => n + x.qte, 0);
      if (dejaPris + qte > p.stock) erreur(`Il ne reste que ${p.stock} × ${p.nom} en vitrine.`);
      const l = etat.panier.find(x => x.id === id && (x.parfum || null) === parfum);
      l ? (l.qte += qte) : etat.panier.push(parfum ? { id, qte, parfum } : { id, qte });
      ecrire();
    },
    /* `cle` : la clé de ligne renvoyée par panier() (l'id seul convient pour un produit sans parfum). qte ≤ 0 retire la ligne. */
    reglerQuantite(cle, qte) {
      const l = etat.panier.find(x => cleLigne(x) === cle), p = l && produitBrut(l.id); qte = Math.round(qte);
      if (!l) return;
      if (qte <= 0 || !p) etat.panier = etat.panier.filter(x => x !== l);
      else { const autres = etat.panier.filter(x => x.id === l.id && x !== l).reduce((n, x) => n + x.qte, 0); l.qte = Math.max(1, Math.min(qte, p.stock - autres)); }
      ecrire();
    },
    viderPanier() { etat.panier = []; ecrire(); },

    /* ---------- Retrait ---------- */
    reglages: () => copie(etat.reglages),
    majReglages(patch) { Object.assign(etat.reglages, patch); ecrire(); },
    creneaux,
    /* Les n prochains jours où au moins un créneau est libre : [{ date:'2026-12-09', libelle:'mercredi 9 décembre' }] */
    joursDisponibles(n = 6) {
      const jours = []; const d = new Date();
      for (let i = 0; i < 21 && jours.length < n; i++, d.setDate(d.getDate() + 1)) { const date = iso(d); if (creneaux(date).some(c => c.restant > 0)) jours.push({ date, libelle: this.dateLongue(date) }); }
      return jours;
    },

    /* ---------- Paiement (simulé) ----------
       Renvoie une promesse : { ok:true, ref } ou { ok:false, message }. Aucune donnée de carte n'est enregistrée ni envoyée.
       Carte de test refusée : 4000 0000 0000 0002. Toute autre carte au format valide est acceptée. */
    payer({ numero = '', exp = '', cvc = '', nom = '' }) {
      return new Promise(res => setTimeout(() => {
        const n = numero.replace(/\D/g, '');
        let s = 0; [...n].reverse().forEach((c, i) => { let v = +c; if (i % 2) { v *= 2; if (v > 9) v -= 9; } s += v; });
        const [mm, aa] = exp.split('/').map(x => parseInt(x, 10)), fin = new Date(2000 + (aa || 0), mm || 0, 1);
        if (n.length < 13 || n.length > 19 || s % 10) return res({ ok: false, message: 'Le numéro de carte n’est pas valide.' });
        if (!(mm >= 1 && mm <= 12) || fin < new Date()) return res({ ok: false, message: 'La date d’expiration est dépassée ou invalide.' });
        if (!/^\d{3,4}$/.test(cvc)) return res({ ok: false, message: 'Le cryptogramme comporte 3 ou 4 chiffres.' });
        if (!nom.trim()) return res({ ok: false, message: 'Indiquez le nom inscrit sur la carte.' });
        if (n === '4000000000000002') return res({ ok: false, message: 'Paiement refusé par la banque. Essayez une autre carte ou payez sur place.' });
        res({ ok: true, ref: 'DEMO-' + Math.floor(1e5 + Math.random() * 9e5), carte4: n.slice(-4) });
      }, 1300));
    },

    /* ---------- Commandes ----------
       passerCommande({ client:{nom,email,tel}, retrait:{date,heure}, paiement:{mode:'carte'|'surplace', ref, carte4}, note })
       Vérifie le stock et le créneau, décrémente le stock, vide le panier. Lève une Error (message en français) sinon. */
    passerCommande({ client, retrait, paiement, note = '', mode = 'retrait', livraison = null }) {
      const lignes = this.panier();
      if (!lignes.length) erreur('Votre panier est vide.');
      if (!etat.reglages.boutiqueOuverte) erreur('La commande en ligne est momentanément fermée.');
      if (!client || !client.nom?.trim() || !/^\S+@\S+\.\S+$/.test(client.email || '') || !(client.tel || '').replace(/\D/g, '').match(/^\d{10}$/)) erreur('Nom, e-mail et téléphone (10 chiffres) sont nécessaires pour le retrait.');
      const livre = mode === 'livraison';
      if (livre) {
        const lv = reglagesLivraison();
        if (!lv.active) erreur('La livraison n’est pas proposée en ce moment. Choisissez le retrait en boutique.');
        if (!livraison || !livraison.adresse?.trim() || !livraison.ville?.trim()) erreur('Indiquez l’adresse et la ville de livraison.');
        if (!lv.codesPostaux.includes((livraison.cp || '').trim())) erreur('Nous ne livrons pas encore ce code postal. Choisissez le retrait en boutique.');
      }
      const c = creneaux(retrait.date, livre ? 'livraison' : 'retrait').find(x => x.heure === retrait.heure);
      if (!c || c.restant < 1) erreur('Ce créneau vient d’être pris. Choisissez-en un autre.');
      const parProduit = {}; lignes.forEach(l => { parProduit[l.id] = (parProduit[l.id] || 0) + l.qte; });
      for (const l of lignes) if (parProduit[l.id] > l.stock) erreur(`Il ne reste que ${l.stock} × ${l.nom}. Ajustez votre panier.`);
      lignes.forEach(l => { produitBrut(l.id).stock -= l.qte; });
      const sousTotal = rond(lignes.reduce((s, x) => s + x.total, 0)), frais = livre ? fraisLivraison(sousTotal) : 0;
      const total = rond(sousTotal + frais), carte = paiement.mode === 'carte';
      const cmd = { id: 'WM-' + (++etat.compteur), lignes: lignes.map(({ id, nom, prix, qte, parfum }) => (parfum ? { id, nom, prix, qte, parfum } : { id, nom, prix, qte })), sousTotal, frais, total, etat: 'recue',
        mode: livre ? 'livraison' : 'retrait', livraison: livre ? { adresse: livraison.adresse.trim(), cp: livraison.cp.trim(), ville: livraison.ville.trim(), instructions: (livraison.instructions || '').trim() } : null,
        paiement: { mode: carte ? 'carte' : 'surplace', statut: carte ? 'payee' : 'a_payer', ref: carte ? paiement.ref : null, carte4: carte ? paiement.carte4 : null },
        client: { nom: client.nom.trim(), email: client.email.trim(), tel: client.tel.trim() }, clientId: etat.session, retrait: { ...retrait }, note: note.trim(), creeLe: Date.now() };
      etat.commandes.push(cmd);
      const u = etat.clients.find(x => x.id === etat.session); if (u) u.points += Math.floor(total);
      etat.panier = []; ecrire();
      return copie(cmd);
    },
    /* Démonstration : fabrique une commande crédible (client, produits, créneau proche) sans toucher au panier.
       opts.mode : 'retrait' | 'livraison' (au hasard sinon). Renvoie la commande créée. */
    simulerCommande(opts = {}) {
      const hasard = a => a[Math.floor(Math.random() * a.length)], lv = reglagesLivraison();
      const dispo = etat.produits.filter(p => p.actif && p.stock > 0).sort(() => Math.random() - .5);
      if (!dispo.length) erreur('Plus aucun produit en stock : impossible de simuler une commande.');
      const livre = opts.mode ? opts.mode === 'livraison' : lv.active && Math.random() < .45;
      if (livre && !lv.active) erreur('La livraison est désactivée dans les réglages.');
      let date = null, heure = null;
      for (let i = 0; i < 8 && !heure; i++) { const d = iso(new Date(Date.now() + i * 864e5)), l = creneaux(d, livre ? 'livraison' : 'retrait').filter(c => c.restant); if (l.length) { date = d; heure = hasard(l.slice(0, 4)).heure; } }
      if (!heure) erreur('Aucun créneau libre dans les prochains jours.');
      const lignes = dispo.slice(0, 1 + Math.floor(Math.random() * 3)).map(p => {
        const qte = Math.min(p.stock, 1 + Math.floor(Math.random() * 3)); p.stock -= qte;
        return p.parfums.length ? { id: p.id, nom: p.nom, prix: p.prix, qte, parfum: hasard(p.parfums) } : { id: p.id, nom: p.nom, prix: p.prix, qte };
      });
      const NOMS = ['Inès Moreau', 'Lucas Bernard', 'Chloé Petit', 'Yanis Haddad', 'Léa Fontaine', 'Hugo Martin', 'Sarah Lemoine', 'Nathan Diallo', 'Emma Rousseau', 'Karim Benali'];
      const RUES = ['rue de la Montagne', 'allée des Tilleuls', 'avenue Gabriel Péri', 'rue Jean Jaurès', 'rue des Écoles', 'boulevard de la Paix', 'rue Pasteur'];
      const VILLES = { '91240': 'Saint-Michel-sur-Orge', '91700': 'Sainte-Geneviève-des-Bois', '91180': 'Saint-Germain-lès-Arpajon', '91290': 'Arpajon', '91390': 'Morsang-sur-Orge', '91360': 'Villemoisson-sur-Orge', '91170': 'Viry-Châtillon', '91600': 'Savigny-sur-Orge' };
      const nom = hasard(NOMS), cp = hasard(lv.codesPostaux), carte = Math.random() < .6;
      const sousTotal = rond(lignes.reduce((s, x) => s + x.prix * x.qte, 0)), frais = livre ? fraisLivraison(sousTotal) : 0, total = rond(sousTotal + frais);
      const cmd = { id: 'WM-' + (++etat.compteur), lignes, sousTotal, frais, total, etat: 'recue', mode: livre ? 'livraison' : 'retrait',
        livraison: livre ? { adresse: `${1 + Math.floor(Math.random() * 60)} ${hasard(RUES)}`, cp, ville: VILLES[cp] || 'Saint-Michel-sur-Orge', instructions: Math.random() < .4 ? hasard(['Interphone au nom de ' + nom.split(' ')[1], '2e étage, porte gauche', 'Sonner deux fois']) : '' } : null,
        paiement: { mode: carte ? 'carte' : 'surplace', statut: carte ? 'payee' : 'a_payer', ref: carte ? 'DEMO-' + Math.floor(1e5 + Math.random() * 9e5) : null, carte4: carte ? String(1000 + Math.floor(Math.random() * 9000)) : null },
        client: { nom, email: nom.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(' ', '.') + '@exemple.fr', tel: '06 ' + Array.from({ length: 4 }, () => String(Math.floor(Math.random() * 100)).padStart(2, '0')).join(' ') },
        clientId: null, retrait: { date, heure }, note: Math.random() < .3 ? hasard(['Bougie « 30 » si possible', 'C’est pour un anniversaire', 'Sans plateau, merci']) : '', creeLe: Date.now(), exemple: true, simulee: true };
      etat.commandes.push(cmd); ecrire();
      return copie(cmd);
    },
    /* filtre : { etat, clientId, date } — triées de la plus récente à la plus ancienne */
    commandes(f = {}) { return copie(etat.commandes.filter(c => (!f.etat || c.etat === f.etat) && (!f.clientId || c.clientId === f.clientId) && (!f.date || c.retrait.date === f.date)).sort((a, b) => b.creeLe - a.creeLe)); },
    commande: id => { const c = etat.commandes.find(x => x.id === id); return c ? copie(c) : null; },
    changerEtat(id, nouvel) {
      const c = etat.commandes.find(x => x.id === id) || erreur('Commande introuvable.');
      if (!ETATS.includes(nouvel)) erreur('État inconnu.');
      if (nouvel === 'annulee') return this.annulerCommande(id);
      if (!ETAPES[modeDe(c)].includes(nouvel)) erreur(modeDe(c) === 'livraison' ? 'Une livraison ne passe pas par cet état.' : 'Un retrait ne passe pas par cet état.');
      c.etat = nouvel; if (TERMINE.includes(nouvel)) c.paiement.statut = 'payee';
      ecrire(); return copie(c);
    },
    /* Annule, remet les articles en stock et marque un paiement carte comme remboursé. */
    annulerCommande(id) {
      const c = etat.commandes.find(x => x.id === id) || erreur('Commande introuvable.');
      if (TERMINE.includes(c.etat)) erreur(c.etat === 'livree' ? 'Une commande livrée ne peut plus être annulée.' : 'Une commande retirée ne peut plus être annulée.');
      if (c.etat === 'annulee') return copie(c);
      c.lignes.forEach(l => { const p = produitBrut(l.id); if (p) p.stock += l.qte; });
      if (c.paiement.statut === 'payee') c.paiement.statut = 'remboursee'; else c.paiement.statut = 'annulee';
      const u = etat.clients.find(x => x.id === c.clientId); if (u) u.points = Math.max(0, u.points - Math.floor(c.total));
      c.etat = 'annulee'; ecrire(); return copie(c);
    },
    /* Le client peut annuler tant que la préparation n'a pas commencé. */
    annulable: c => c.etat === 'recue',
    /* Remet dans le panier les articles encore disponibles d'une ancienne commande. Renvoie le nombre de lignes ajoutées. */
    recommander(id) {
      const c = etat.commandes.find(x => x.id === id) || erreur('Commande introuvable.'); let n = 0;
      c.lignes.forEach(l => { try { const p = produitBrut(l.id); this.ajouterAuPanier(l.id, l.qte, l.parfum || (p && p.parfums && p.parfums[0]) || null); n++; } catch {} });
      return n;
    },

    /* ---------- Compte client ---------- */
    utilisateur() { const u = etat.clients.find(x => x.id === etat.session); if (!u) return null; const { mdp, ...reste } = u; return copie(reste); },
    inscrire({ nom, email, tel, motdepasse }) {
      email = (email || '').trim().toLowerCase();
      if (!nom?.trim()) erreur('Indiquez votre nom.');
      if (!/^\S+@\S+\.\S+$/.test(email)) erreur('Cette adresse e-mail ne semble pas valide.');
      if ((motdepasse || '').length < 8) erreur('Le mot de passe doit compter au moins 8 caractères.');
      if (etat.clients.some(c => c.email === email)) erreur('Un compte existe déjà avec cette adresse. Connectez-vous.');
      const u = { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nom: nom.trim(), email, tel: (tel || '').trim(), mdp: hache(motdepasse), points: 0, creeLe: Date.now() };
      etat.clients.push(u); etat.session = u.id; ecrire(); return this.utilisateur();
    },
    connecter(email, motdepasse) {
      const u = etat.clients.find(c => c.email === (email || '').trim().toLowerCase() && c.mdp === hache(motdepasse || ''));
      if (!u) erreur('Adresse e-mail ou mot de passe incorrect.');
      etat.session = u.id; ecrire(); return this.utilisateur();
    },
    deconnecter() { etat.session = null; ecrire(); },
    majProfil(patch) { const u = etat.clients.find(x => x.id === etat.session) || erreur('Connectez-vous d’abord.'); ['nom', 'tel'].forEach(k => { if (patch[k] != null) u[k] = String(patch[k]).trim(); }); if (patch.motdepasse) { if (patch.motdepasse.length < 8) erreur('Le mot de passe doit compter au moins 8 caractères.'); u.mdp = hache(patch.motdepasse); } ecrire(); return this.utilisateur(); },
    supprimerCompte() { etat.clients = etat.clients.filter(x => x.id !== etat.session); etat.session = null; ecrire(); },
    /* 1 point par euro. 100 points = une pièce offerte (règle de démonstration). */
    fidelite() { const u = this.utilisateur(); const pts = u ? u.points : 0; return { points: pts, palier: 100, reste: 100 - (pts % 100), offertes: Math.floor(pts / 100) }; },

    /* ---------- Admin ---------- */
    estAdmin: () => !!etat.admin,
    adminConnecter(code) { if (code !== etat.reglages.codeAdmin) erreur('Code incorrect.'); etat.admin = true; ecrire(); },
    adminDeconnecter() { etat.admin = false; ecrire(); },
    clients() { return copie(etat.clients.map(({ mdp, ...c }) => ({ ...c, commandes: etat.commandes.filter(o => o.clientId === c.id && o.etat !== 'annulee').length, depense: rond(etat.commandes.filter(o => o.clientId === c.id && o.etat !== 'annulee').reduce((s, o) => s + o.total, 0)) }))); },
    /* Chiffres du tableau de bord. parJour : 7 derniers jours, du plus ancien à aujourd'hui. */
    stats() {
      const ok = etat.commandes.filter(c => c.etat !== 'annulee'), auj = iso(new Date());
      const jours = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const date = iso(d); const du = ok.filter(c => iso(new Date(c.creeLe)) === date); jours.push({ date, total: rond(du.reduce((s, c) => s + c.total, 0)), commandes: du.length }); }
      const ventes = {}; ok.forEach(c => c.lignes.forEach(l => { ventes[l.id] = ventes[l.id] || { id: l.id, nom: l.nom, qte: 0, total: 0 }; ventes[l.id].qte += l.qte; ventes[l.id].total = rond(ventes[l.id].total + l.qte * l.prix); }));
      const sem = jours.reduce((s, j) => s + j.total, 0), nb = jours.reduce((s, j) => s + j.commandes, 0);
      return { caJour: jours[6].total, commandesJour: jours[6].commandes, caSemaine: rond(sem), commandesSemaine: nb, panierMoyen: nb ? rond(sem / nb) : 0,
        aPreparer: etat.commandes.filter(c => c.etat === 'recue' || c.etat === 'preparation').length,
        retraitsDuJour: etat.commandes.filter(c => c.retrait.date === auj && c.etat !== 'annulee' && modeDe(c) === 'retrait').length,
        livraisonsDuJour: etat.commandes.filter(c => c.retrait.date === auj && c.etat !== 'annulee' && modeDe(c) === 'livraison').length,
        enRoute: etat.commandes.filter(c => c.etat === 'en_livraison').length,
        ruptures: etat.produits.filter(p => p.actif && p.stock === 0).length, parJour: jours, top: Object.values(ventes).sort((a, b) => b.qte - a.qte).slice(0, 5) };
    },
    /* Remet toutes les données de démonstration à zéro. */
    reinitialiser() { etat = graine(); ecrire(); },
  };
  window.WM = WM;
})();
