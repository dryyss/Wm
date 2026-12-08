/* Catalogue de la maquette Boulangerie W&M.
   Photos : captures du compte Instagram @boulangerie_wm (à remplacer par les originaux).
   Noms des créations et prix : valeurs de démonstration, à remplacer par la carte réelle. */
const P = 'assets/photos/';
const MENU = [
  { id: 'trompe', name: 'Trompe-l’œil', sub: 'La signature de la maison : des fruits plus vrais que nature.', items: [
    { id: 'pomme', n: 'La Pomme', p: 6.9, d: 'Trompe-l’œil pomme, coque rouge brillante.', img: 'pomme', b: 'Signature', left: 8 },
    { id: 'mangue', n: 'La Mangue', p: 6.9, d: 'Trompe-l’œil mangue, cœur fruité.', img: 'mangue', b: 'Signature', left: 5 },
    { id: 'framboise', n: 'La Framboise', p: 6.9, d: 'Trompe-l’œil framboise.', img: 'framboise', left: 12 },
    { id: 'citron', n: 'Le Citron', p: 6.9, d: 'Trompe-l’œil citron, cœur coulant.', img: 'citron', left: 4 },
    { id: 'coco', n: 'La Noix de coco', p: 6.9, d: 'Trompe-l’œil noix de coco.', img: 'coco', left: 9 },
    { id: 'peche', n: 'La Pêche', p: 6.9, d: 'Trompe-l’œil pêche.', img: 'peche', left: 0 },
    { id: 'cafe', n: 'Le Grain de café', p: 6.9, d: 'Trompe-l’œil café.', img: 'cafe', left: 10 },
    { id: 'pistache', n: 'La Pistache', p: 6.9, d: 'Trompe-l’œil pistache, cœur praliné.', img: 'pistache', left: 7 },
    { id: 'fruits-secs', n: 'Cornet de fruits secs', p: 8.5, d: 'Noix de cajou, amandes et noisettes en trompe-l’œil.', img: 'fruits-secs', b: 'Nouveau', left: 6 }] },
  { id: 'flans', name: 'Flans', sub: 'Pâte feuilletée, crème fondante.', items: [
    { id: 'flan-vanille', n: 'Flan vanille', p: 4.5, d: 'Individuel, gousse de vanille.', img: 'flan-vanille', left: 14 },
    { id: 'flan-pistache', n: 'Flan pistache', p: 4.9, d: 'Individuel, éclats de pistache.', img: 'flan-pistache', left: 6 }] },
  { id: 'coupes', name: 'Coupes gourmandes', sub: 'À partager ou pas.', items: [
    { id: 'coupe-mangue', n: 'Coupe mangue', p: 7.5, d: 'Crème onctueuse, dés de mangue fraîche.', img: 'coupe-mangue', left: 9 },
    { id: 'coupe-fraise', n: 'Coupe fraise', p: 7.5, d: 'Crème onctueuse, fraises fraîches.', img: 'coupe-fraise', b: 'Vu en vidéo', left: 3 },
    { id: 'coupes', n: 'Trio de coupes', p: 20, d: 'Trois coupes au choix dans la vitrine du jour.', img: 'coupes', left: 5 }] },
  { id: 'viennoiseries', name: 'Viennoiseries', sub: 'Feuilletées et garnies.', items: [
    { id: 'rolls', n: 'Roll feuilleté garni', p: 4.9, d: 'Fraise, mangue, pistache ou cacahuète.', img: 'rolls', left: 16 },
    { id: 'brioches', n: 'Brioche feuilletée', p: 5.5, d: 'Chocolat ou pistache.', img: 'brioches', left: 8 },
    { id: 'beignets', n: 'Beignet garni', p: 3.5, d: 'Fraise, pistache ou spéculoos.', img: 'beignets', left: 20 },
    { id: 'creme-brulee', n: 'Roll crème brûlée', p: 4.9, d: 'Caramélisé à la flamme.', img: 'creme-brulee', left: 6 }] },
  { id: 'patisseries', name: 'Pâtisseries', sub: 'Les classiques revisités.', items: [
    { id: 'rose', n: 'La Rose', p: 6.5, d: 'Entremets en forme de rose.', img: 'rose', left: 7 },
    { id: 'eclairs', n: 'Éclair signature', p: 5.5, d: 'Pécan, pistache ou fraise.', img: 'eclairs', left: 10 },
    { id: 'panier', n: 'Panier de fruits', p: 6.9, d: 'Tartelette panier, fruits rouges frais.', img: 'panier', left: 5 },
    { id: 'entremets', n: 'Entremets W&M', p: 6.5, d: 'Pistache, chocolat ou fruits rouges.', img: 'entremets', left: 9 }] },
  { id: 'snacking', name: 'Snacking', sub: 'Pour le déjeuner.', items: [
    { id: 'sandwich', n: 'Club de la maison', p: 7.9, d: 'Pain maison, garniture généreuse.', img: 'sandwich', left: 12 },
    { id: 'buns', n: 'Bun chaud', p: 6.9, d: 'Poulet croustillant ou bœuf, pain brioché.', img: 'buns', left: 10 }] },
  { id: 'coffrets', name: 'Coffrets', sub: 'À offrir.', items: [
    { id: 'coffret', n: 'Coffret W&M', p: 24, d: 'Boîte métal et sa pelle dorée, écrin noir.', img: 'coffret', b: 'À offrir', left: 6 }] },
];
const ITEMS = {};
MENU.forEach(c => c.items.forEach(i => { i.cat = c.id; i.img = P + i.img + '.jpg'; ITEMS[i.id] = i; }));
const FEATURED = ['pomme', 'mangue', 'framboise', 'citron'];
const REELS = ['coupe-fraise', 'plateau', 'pistache', 'vitrine', 'rose', 'paniers-vitrine'];
