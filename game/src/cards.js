// cards.js — the card pool: elements, kinds, and every card definition.
// Kinds are told apart by colour AND shape, never by text alone:
//   strike = red triangle, ward = blue diamond, trick = violet circle,
//   trap = gold star, bloom = green leaf-drop.
// Elements drive the combo system: EMBER, TIDE, THORN, VOID.

export const ELEMENTS = {
  ember: { name: 'EMBER', glyph: '▲', hue: '#ff7a3c', deep: '#7a1e08' },
  tide:  { name: 'TIDE',  glyph: '≈', hue: '#39c2ff', deep: '#0a3a5c' },
  thorn: { name: 'THORN', glyph: '♣', hue: '#7ee06b', deep: '#1d4d14' },
  void:  { name: 'VOID',  glyph: '◐', hue: '#c792ff', deep: '#3a1560' },
};

export const KINDS = {
  strike: { name: 'STRIKE', shape: '▲', color: '#ff4d4d' },
  ward:   { name: 'WARD',   shape: '◆', color: '#4da3ff' },
  trick:  { name: 'TRICK',  shape: '●', color: '#b06bff' },
  trap:   { name: 'TRAP',   shape: '★', color: '#ffc93c' },
  bloom:  { name: 'BLOOM',  shape: '❧', color: '#57d977' },
};

// effect: { dmg, shield, heal, draw, energy, weaken, trap, sigil }
// sigil: { id, label, perTurn } — stays on the table (max 3 per side).
export const CARD_POOL = [
  { id: 'ember-lance',   name: 'Ember Lance',   element: 'ember', kind: 'strike', cost: 1, power: 6,
    text: 'Deal 6.', effect: { dmg: 6 } },
  { id: 'pyre-arc',      name: 'Pyre Arc',      element: 'ember', kind: 'strike', cost: 2, power: 9,
    text: 'Deal 9.', effect: { dmg: 9 } },
  { id: 'cinder-veil',   name: 'Cinder Veil',   element: 'ember', kind: 'ward',   cost: 1, power: 7,
    text: 'Gain 7 shield.', effect: { shield: 7 } },
  { id: 'flare-sigil',   name: 'Flare Sigil',   element: 'ember', kind: 'trap',   cost: 2, power: 2,
    text: 'Sigil: your strikes +2.', effect: { sigil: 'flare' } },
  { id: 'backdraft',     name: 'Backdraft',     element: 'ember', kind: 'trap',   cost: 1, power: 0,
    text: 'Trap: reflect half the intent.', effect: { trap: 0.5 } },
  { id: 'tide-spear',    name: 'Tide Spear',    element: 'tide',  kind: 'strike', cost: 1, power: 5,
    text: 'Deal 5. Draw 1.', effect: { dmg: 5, draw: 1 } },
  { id: 'undertow',      name: 'Undertow',      element: 'tide',  kind: 'trick',  cost: 1, power: 4,
    text: 'Weaken intent by 4.', effect: { weaken: 4 } },
  { id: 'glass-tide',    name: 'Glass Tide',    element: 'tide',  kind: 'ward',   cost: 2, power: 11,
    text: 'Gain 11 shield.', effect: { shield: 11 } },
  { id: 'mirror-pool',   name: 'Mirror Pool',   element: 'tide',  kind: 'trap',   cost: 2, power: 0,
    text: 'Sigil: gain 3 shield each turn.', effect: { sigil: 'mirror' } },
  { id: 'riptide',       name: 'Riptide',       element: 'tide',  kind: 'strike', cost: 3, power: 13,
    text: 'Deal 13.', effect: { dmg: 13 } },
  { id: 'thorn-lash',    name: 'Thorn Lash',    element: 'thorn', kind: 'strike', cost: 1, power: 6,
    text: 'Deal 6.', effect: { dmg: 6 } },
  { id: 'briar-mantle',  name: 'Briar Mantle',  element: 'thorn', kind: 'ward',   cost: 1, power: 6,
    text: 'Gain 6 shield, heal 2.', effect: { shield: 6, heal: 2 } },
  { id: 'verdant-bloom', name: 'Verdant Bloom', element: 'thorn', kind: 'bloom',  cost: 2, power: 8,
    text: 'Heal 8.', effect: { heal: 8 } },
  { id: 'root-sigil',    name: 'Root Sigil',    element: 'thorn', kind: 'trap',   cost: 2, power: 3,
    text: 'Sigil: heal 3 each turn.', effect: { sigil: 'root' } },
  { id: 'snare-vine',    name: 'Snare Vine',    element: 'thorn', kind: 'trap',   cost: 1, power: 0,
    text: 'Trap: reflect half the intent.', effect: { trap: 0.5 } },
  { id: 'void-needle',   name: 'Void Needle',   element: 'void',  kind: 'strike', cost: 0, power: 3,
    text: 'Deal 3. Free.', effect: { dmg: 3 } },
  { id: 'unravel',       name: 'Unravel',       element: 'void',  kind: 'trick',  cost: 1, power: 6,
    text: 'Weaken intent by 6.', effect: { weaken: 6 } },
  { id: 'echo-step',     name: 'Echo Step',     element: 'void',  kind: 'trick',  cost: 0, power: 0,
    text: 'Draw 2. Free.', effect: { draw: 2 } },
  { id: 'starless-maw',  name: 'Starless Maw',  element: 'void',  kind: 'strike', cost: 3, power: 12,
    text: 'Deal 12, heal 3.', effect: { dmg: 12, heal: 3 } },
  { id: 'umbral-sigil',  name: 'Umbral Sigil',  element: 'void',  kind: 'trap',   cost: 2, power: 3,
    text: 'Sigil: foe takes 3 each turn.', effect: { sigil: 'umbral' } },
  { id: 'kindled-heart', name: 'Kindled Heart', element: 'ember', kind: 'bloom',  cost: 1, power: 0,
    text: 'Gain 2 energy.', effect: { energy: 2 } },
  { id: 'frostbite-hex', name: 'Frostbite Hex', element: 'tide',  kind: 'trick',  cost: 2, power: 5,
    text: 'Deal 5, weaken intent 3.', effect: { dmg: 5, weaken: 3 } },
];

export const SIGILS = {
  flare:  { label: 'FLARE +2 strike', glyph: '▲', element: 'ember' },
  mirror: { label: 'MIRROR +3 shield', glyph: '≈', element: 'tide' },
  root:   { label: 'ROOT heal 3', glyph: '♣', element: 'thorn' },
  umbral: { label: 'UMBRAL foe −3', glyph: '◐', element: 'void' },
};

// How many copies of each card go into a 26-card deck.
const DECK_RECIPE = {
  'ember-lance': 2, 'pyre-arc': 1, 'cinder-veil': 2, 'flare-sigil': 1, 'backdraft': 1,
  'tide-spear': 2, 'undertow': 1, 'glass-tide': 1, 'mirror-pool': 1, 'riptide': 1,
  'thorn-lash': 2, 'briar-mantle': 1, 'verdant-bloom': 1, 'root-sigil': 1, 'snare-vine': 1,
  'void-needle': 2, 'unravel': 1, 'echo-step': 1, 'starless-maw': 1, 'umbral-sigil': 1,
  'kindled-heart': 1, 'frostbite-hex': 1,
};

let uidCounter = 1;
export function makeCardInstance(defId) {
  const def = CARD_POOL.find((c) => c.id === defId);
  return { ...def, uid: uidCounter++ };
}

export function buildDeck(rng) {
  const deck = [];
  for (const [id, copies] of Object.entries(DECK_RECIPE)) {
    for (let i = 0; i < copies; i++) deck.push(makeCardInstance(id));
  }
  return shuffle(deck, rng);
}

export function shuffle(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Deterministic RNG so screenshot states and tests are reproducible.
export function mulberry32(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
