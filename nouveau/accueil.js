/* Boulangerie W&M — page d'accueil : bandeau d'annonce, compteur du panier, ajout rapide au panier.
   Les prix et les stocks viennent du même magasin de données que la boutique (store.js). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);

  /* ---------- Bandeau d'annonce ---------- */
  const MESSAGES = [
    'Commande en ligne, retrait en boutique',
    'Ouvert du lundi au samedi, de 6 h à 21 h',
    'Bûches de Noël : commande jusqu’au 20 décembre',
  ];
  const annonce = $('#annonce');
  if (annonce) {
    let i = 0, minuteur = null;
    const montrer = n => {
      i = (n + MESSAGES.length) % MESSAGES.length;
      annonce.classList.add('change');
      setTimeout(() => { annonce.textContent = MESSAGES[i]; annonce.classList.remove('change'); }, 300);
    };
    const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
    if (!calme) minuteur = setInterval(() => montrer(i + 1), 6000);
    document.querySelectorAll('.annonce-fl').forEach(b => b.addEventListener('click', () => {
      clearInterval(minuteur); /* dès qu'on prend la main, le bandeau ne défile plus tout seul */
      montrer(i + Number(b.dataset.pas));
    }));
  }

  if (!window.WM) return;

  /* ---------- Compteur du panier ---------- */
  const nb = $('#panierNb');
  const majPanier = () => { const n = WM.totalPanier().articles; if (nb && nb.textContent !== String(n)) nb.textContent = n; };

  /* ---------- Message bref ---------- */
  const toast = $('#toast'); let fin = null;
  function dire(texte, lien) {
    toast.textContent = texte;
    if (lien) { const a = document.createElement('a'); a.href = 'boutique.html#/panier'; a.textContent = 'Voir le panier'; toast.append(a); }
    toast.classList.toggle('erreur', !lien);
    toast.classList.add('vu');
    clearTimeout(fin); fin = setTimeout(() => toast.classList.remove('vu'), 4200);
  }

  /* ---------- Cartes de la sélection ---------- */
  function majCartes() {
    document.querySelectorAll('.acc-carte[data-id]').forEach(carte => {
      const p = WM.produit(carte.dataset.id), bouton = $('[data-ajouter]', carte);
      if (!p || !p.actif) { carte.hidden = true; return; }
      carte.hidden = false;
      $('[data-prix]', carte).textContent = WM.euro(p.prix);
      const epuise = p.stock < 1;
      carte.classList.toggle('epuise', epuise);
      $('[data-stock]', carte).textContent = epuise ? 'Épuisé' : p.stock <= 5 ? `Plus que ${p.stock}` : '';
      bouton.disabled = epuise;
    });
  }
  document.addEventListener('click', e => {
    const bouton = e.target.closest('[data-ajouter]'); if (!bouton) return;
    const p = WM.produit(bouton.closest('[data-id]').dataset.id); if (!p) return;
    try { WM.ajouterAuPanier(p.id, 1); dire(`${p.nom} est dans votre panier.`, true); }
    catch (err) { dire(err.message, false); }
  });

  WM.on(() => { majPanier(); majCartes(); });
  majPanier(); majCartes();
})();
