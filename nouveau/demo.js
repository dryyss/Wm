/* Boulangerie W&M — sélecteur de démonstration, présent sur chaque page.
   Un bouton « Démo » en bas à gauche ouvre la liste des quatre espaces (vitrine, boutique,
   espace client, espace admin) avec les identifiants de démonstration. Aucune dépendance. */
(() => {
  const ESPACES = [
    { href: 'index.html', nom: 'La vitrine', detail: 'Le site public' },
    { href: 'boutique.html', nom: 'La boutique', detail: 'Catalogue, panier, click & collect' },
    { href: 'compte.html', nom: 'Espace client', detail: 'demo@wm.test · demo1234', cle: 'client' },
    { href: 'admin.html', nom: 'Espace admin', detail: 'Code d’accès : wm2026', cle: 'admin' },
    { href: 'croquez/index.html', nom: 'Voir l’autre design', detail: '« Croquez le faux », plus coloré' },
  ];
  const ici = (location.pathname.split('/').pop() || 'index.html').toLowerCase();

  const css = `
.demo-wm{position:fixed;left:max(12px,env(safe-area-inset-left));bottom:max(12px,env(safe-area-inset-bottom));z-index:900;font:500 14px/1.3 Jost,"Century Gothic",system-ui,sans-serif;color:#14120f}
.demo-wm-bouton{display:inline-flex;align-items:center;gap:.55em;min-height:44px;padding:0 1em;border:1px solid #14120f;background:#f4d21f;color:#14120f;font:inherit;font-size:12px;letter-spacing:.16em;text-transform:uppercase;cursor:pointer;box-shadow:0 8px 24px -10px rgba(0,0,0,.5)}
.demo-wm-bouton:focus-visible{outline:2px solid #c6a15b;outline-offset:3px}
.demo-wm-bouton i{font-style:normal;transition:transform .3s}
.demo-wm[data-ouvert] .demo-wm-bouton i{transform:rotate(180deg)}
.demo-wm-menu{position:absolute;left:0;bottom:calc(100% + 8px);width:min(300px,calc(100vw - 24px));margin:0;padding:6px;list-style:none;background:#fbf9f4;border:1px solid #14120f;box-shadow:0 18px 40px -16px rgba(0,0,0,.55);transform-origin:0 100%;transition:opacity .2s,transform .25s cubic-bezier(.16,1,.3,1)}
.demo-wm:not([data-ouvert]) .demo-wm-menu{opacity:0;transform:translateY(6px) scale(.98);pointer-events:none;visibility:hidden}
.demo-wm-menu a{display:grid;gap:2px;padding:10px 12px;color:inherit;text-decoration:none}
.demo-wm-menu a:hover,.demo-wm-menu a:focus-visible{background:#f2eee5;outline:0}
.demo-wm-menu a[aria-current]{background:#14120f;color:#f2eee5}
.demo-wm-menu b{font:520 16px/1.2 "Bricolage Grotesque",Arial,sans-serif;letter-spacing:-.01em}
.demo-wm-menu span{font-size:13px;opacity:.72}
.demo-wm-menu .demo-wm-titre{padding:8px 12px 6px;font-size:11px;letter-spacing:.18em;text-transform:uppercase;opacity:.6}
.demo-wm-simu{display:grid;gap:6px;margin-top:6px;padding:10px 12px 8px;border-top:1px solid rgba(20,18,15,.18)}
.demo-wm-simu-choix{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.demo-wm-simu button{min-height:44px;padding:0 .6em;border:1px solid #14120f;background:#14120f;color:#f2eee5;font:inherit;font-size:12px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}
.demo-wm-simu button+button{background:none;color:#14120f}
.demo-wm-simu button:hover{background:#c9142a;border-color:#c9142a;color:#fff}
.demo-wm-simu button:focus-visible{outline:2px solid #c6a15b;outline-offset:2px}
.demo-wm-simu p{margin:0;font-size:13px;line-height:1.35}
.demo-wm-simu p:empty{display:none}
.demo-wm-simu p a{color:inherit;font-weight:600}
@media (prefers-reduced-motion:reduce){.demo-wm-menu,.demo-wm-bouton i{transition:none}}
@media print{.demo-wm{display:none}}`;
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);

  const racine = document.createElement('div');
  racine.className = 'demo-wm';
  racine.innerHTML = `
    <ul class="demo-wm-menu" id="demoWmMenu">
      <li class="demo-wm-titre" aria-hidden="true">Parcourir la démonstration</li>
      ${ESPACES.map(x => `<li><a href="${x.href}"${x.href === ici ? ' aria-current="page"' : ''}><b>${x.nom}</b><span>${x.detail}</span></a></li>`).join('')}
      <li class="demo-wm-simu"><b>Simuler une commande</b><span>Une commande client arrive dans l’admin, comme en vrai.</span>
        <div class="demo-wm-simu-choix"><button type="button" data-simu="retrait">Retrait</button><button type="button" data-simu="livraison">Livraison</button></div>
        <p role="status" aria-live="polite"></p></li>
    </ul>
    <button type="button" class="demo-wm-bouton" aria-expanded="false" aria-controls="demoWmMenu">Démo <i aria-hidden="true">▴</i></button>`;
  document.body.append(racine);

  const bouton = racine.querySelector('.demo-wm-bouton'), menu = racine.querySelector('ul');
  const basculer = ouvrir => {
    racine.toggleAttribute('data-ouvert', ouvrir);
    bouton.setAttribute('aria-expanded', String(ouvrir));
    if (ouvrir) menu.querySelector('a').focus(); else if (statut) statut.textContent = '';
  };
  bouton.addEventListener('click', () => basculer(!racine.hasAttribute('data-ouvert')));

  // Simulation : store.js n'est pas chargé sur la vitrine, on le charge à la demande.
  const statut = racine.querySelector('.demo-wm-simu p');
  const avecStore = () => window.WM ? Promise.resolve(window.WM) : new Promise((ok, ko) => {
    const sc = document.createElement('script'); sc.src = 'store.js'; sc.onload = () => ok(window.WM); sc.onerror = () => ko(new Error('Impossible de charger la démonstration.')); document.head.append(sc);
  });
  racine.addEventListener('click', ev => {
    const b = ev.target.closest('[data-simu]'); if (!b) return;
    ev.stopPropagation();
    avecStore().then(WM => {
      const c = WM.simulerCommande({ mode: b.dataset.simu });
      const h = c.retrait.heure.replace(':', ' h ');
      statut.innerHTML = `<b>${c.id}</b> · ${c.client.nom} · ${c.mode === 'livraison' ? 'livraison' : 'retrait'} à ${h}, ${WM.euro(c.total)}.${ici === 'admin.html' ? '' : ' <a href="admin.html">Voir dans l’admin →</a>'}`;
    }).catch(err => { statut.textContent = err.message; });
  });
  document.addEventListener('click', e => { if (!racine.contains(e.target)) basculer(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && racine.hasAttribute('data-ouvert')) { basculer(false); bouton.focus(); }
  });
})();
