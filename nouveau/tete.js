/* Boulangerie W&M — menu de l'en-tête sur téléphone (bouton + panneau déroulant). Aucune dépendance. */
(() => {
  const bouton = document.querySelector('.tete-menu'), tiroir = document.getElementById('tiroir');
  if (!bouton || !tiroir) return;
  const regler = ouvert => {
    tiroir.hidden = !ouvert;
    bouton.setAttribute('aria-expanded', String(ouvert));
    bouton.setAttribute('aria-label', ouvert ? 'Fermer le menu' : 'Ouvrir le menu');
  };
  bouton.addEventListener('click', () => regler(tiroir.hidden));
  tiroir.addEventListener('click', e => { if (e.target.closest('a')) regler(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !tiroir.hidden) { regler(false); bouton.focus(); } });
  document.addEventListener('click', e => { if (!tiroir.hidden && !e.target.closest('.tete')) regler(false); });
  matchMedia('(min-width:900px)').addEventListener('change', () => regler(false));
})();

/* La pastille du panier ne s'affiche que s'il contient quelque chose. */
(() => {
  const nb = document.getElementById('panierNb'); if (!nb) return;
  const maj = () => nb.toggleAttribute('data-vide', nb.textContent.trim() === '0');
  new MutationObserver(maj).observe(nb, { childList: true, characterData: true, subtree: true });
  maj();
})();
