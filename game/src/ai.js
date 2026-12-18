// ai.js — the heralds you face, their telegraphed intents, and how the
// foe spends its own turn. The intent is always shown a full player turn
// before it lands, so every blow can be read and countered.

export const HERALDS = [
  { name: 'MORVANE', title: 'the Ash Herald', face: '♞', hp: 34, power: 0,
    moves: ['Ember Lance', 'Cinder Rush', 'Ashen Sweep'] },
  { name: 'SELVIRA', title: 'the Drowned Oracle', face: '♜', hp: 42, power: 2,
    moves: ['Tide Spear', 'Glass Deluge', 'Oracle\'s Verdict'] },
  { name: 'THORNGATE', title: 'Warden of the Briar Court', face: '♝', hp: 52, power: 4,
    moves: ['Thorn Lash', 'Briar Verdict', 'Rootquake'] },
  { name: 'THE HOLLOW STAR', title: 'it remembers your name', face: '♛', hp: 64, power: 6,
    moves: ['Void Needle', 'Starless Maw', 'Event Horizon'] },
];

export function heraldForLevel(level) {
  const base = HERALDS[Math.min(level - 1, HERALDS.length - 1)];
  const beyond = Math.max(0, level - HERALDS.length);
  return {
    ...base,
    hp: base.hp + beyond * 10,
    power: base.power + beyond * 2,
    title: beyond > 0 ? `${base.title} · echo ${beyond + 1}` : base.title,
  };
}

// Intent kinds the player can answer in different ways:
//   strike — damage; ward it, weaken it, trap it, or race it.
//   barrage — several small hits; shield is worth less, weaken shines.
//   charge — no damage now, but next intent is huge unless weakened.
//   mend — the foe heals and shields; burst it down or weaken the heal.
export function rollIntent(state, rng) {
  const herald = state.foe.herald;
  const turn = state.turn;
  const roll = rng();
  const scale = herald.power + Math.floor(turn / 3);
  let intent;
  if (state.foe.charged) {
    intent = { kind: 'strike', name: herald.moves[2], amount: 15 + scale * 2, icon: '▲▲' };
    state.foe.charged = false;
  } else if (roll < 0.52) {
    intent = { kind: 'strike', name: herald.moves[turn % 2], amount: 7 + scale + Math.floor(rng() * 4), icon: '▲' };
  } else if (roll < 0.68) {
    intent = { kind: 'barrage', name: `${herald.moves[0]} Barrage`, amount: 3 + Math.floor(scale / 2), hits: 3, icon: '▲▲▲' };
  } else if (roll < 0.82 && turn >= 2) {
    intent = { kind: 'charge', name: 'Gathering Ruin', amount: 0, icon: '◎' };
  } else if (state.foe.hp < state.foe.maxHp * 0.55) {
    intent = { kind: 'mend', name: 'Herald\'s Renewal', amount: 9 + scale, icon: '❧' };
  } else {
    intent = { kind: 'strike', name: herald.moves[1], amount: 9 + scale + Math.floor(rng() * 3), icon: '▲' };
  }
  intent.baseAmount = intent.amount;
  intent.weakened = 0;
  return intent;
}

export function intentSummary(intent) {
  if (!intent) return 'INTENT: —';
  const amt = Math.max(0, intent.amount);
  switch (intent.kind) {
    case 'strike': return `INTENT: ${intent.name} for ${amt}`;
    case 'barrage': return `INTENT: ${intent.name} — ${intent.hits} hits of ${amt}`;
    case 'charge': return `INTENT: ${intent.name} — something huge is coming`;
    case 'mend': return `INTENT: ${intent.name} — heals ${amt}, gains shield`;
    default: return `INTENT: ${intent.name}`;
  }
}

export function intentCounterHint(intent) {
  if (!intent) return '';
  if (intent.amount <= 0 && intent.kind !== 'charge') return 'neutralised!';
  switch (intent.kind) {
    case 'strike': return 'ward ◆ · weaken ● · trap ★';
    case 'barrage': return 'weaken ● cuts every hit';
    case 'charge': return 'weaken ● now, or set a trap ★';
    case 'mend': return 'burst ▲ before it lands';
    default: return '';
  }
}

// After its intent lands, the foe plays support cards from its own hand:
// shields when hurt, a sigil early, a mend when desperate. Returns a list
// of {card} plays for the engine to animate one by one.
export function planFoeSupport(state) {
  const foe = state.foe;
  const plays = [];
  let energy = Math.min(3 + Math.floor(state.turn / 2), 6);
  const hand = [...foe.hand];
  const pick = (pred) => {
    const i = hand.findIndex((c) => pred(c) && c.cost <= energy);
    if (i < 0) return null;
    const [card] = hand.splice(i, 1);
    energy -= card.cost;
    return card;
  };
  if (foe.hp < foe.maxHp * 0.45) {
    const heal = pick((c) => c.effect.heal);
    if (heal) plays.push(heal);
  }
  if (foe.sigils.length < 2 && state.turn <= 4) {
    const sigil = pick((c) => c.effect.sigil && !foe.sigils.includes(c.effect.sigil));
    if (sigil) plays.push(sigil);
  }
  if (foe.shield < 5) {
    const ward = pick((c) => c.effect.shield);
    if (ward) plays.push(ward);
  }
  const extra = pick((c) => c.effect.shield || c.effect.heal);
  if (extra && plays.length < 2) plays.push(extra);
  return plays;
}
