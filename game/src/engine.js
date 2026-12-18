// engine.js — duel state and rules. Pure logic: no DOM here.
// The renderer reads state; main.js orchestrates animations between steps.

import { buildDeck, mulberry32 } from './cards.js';
import { heraldForLevel, rollIntent, planFoeSupport } from './ai.js';

export const MAX_HAND = 7;
export const MAX_SIGILS = 3;

export function createCampaign(seed) {
  return {
    rng: mulberry32(seed ?? Math.floor(Math.random() * 1e9)),
    level: 1,
    wins: 0,
    score: 0,
    bestCombo: 0,
  };
}

function freshDuelist(hp) {
  return {
    hp, maxHp: hp, shield: 0, hand: [], deck: [], discard: [],
    sigils: [], trap: 0, charged: false, herald: null,
  };
}

export function startDuel(campaign) {
  const herald = heraldForLevel(campaign.level);
  const state = {
    campaign,
    phase: 'player', // player | foe | over
    turn: 1,
    player: freshDuelist(30 + (campaign.level - 1) * 2),
    foe: freshDuelist(herald.hp),
    energy: 3,
    maxEnergy: 3,
    chainElement: null,
    chainLength: 0,
    cardsPlayedThisTurn: 0,
    intent: null,
    log: '',
    winner: null,
  };
  state.foe.herald = herald;
  state.player.deck = buildDeck(campaign.rng);
  state.foe.deck = buildDeck(campaign.rng);
  drawCards(state, state.player, 5);
  drawCards(state, state.foe, 5);
  state.intent = rollIntent(state, campaign.rng);
  state.log = `${herald.name}, ${herald.title}, takes the far seat. Read the intent, then answer it.`;
  return state;
}

export function drawCards(state, who, count) {
  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (who.hand.length >= MAX_HAND) break;
    if (who.deck.length === 0) {
      if (who.discard.length === 0) break;
      who.deck = who.discard.splice(0).sort(() => state.campaign.rng() - 0.5);
    }
    const card = who.deck.pop();
    who.hand.push(card);
    drawn.push(card);
  }
  return drawn;
}

function applyDamage(target, raw) {
  const absorbed = Math.min(target.shield, raw);
  target.shield -= absorbed;
  const dealt = raw - absorbed;
  target.hp = Math.max(0, target.hp - dealt);
  return { absorbed, dealt };
}

// What a card would do right now, including chain and sigil bonuses.
// The renderer shows this on the card face so every play is a real decision.
export function previewCard(state, card) {
  const fx = card.effect;
  let bonus = 0;
  if (fx.dmg && state.chainElement === card.element && state.chainLength > 0) {
    bonus += state.chainLength * 2;
  }
  if (fx.dmg && state.player.sigils.includes('flare')) bonus += 2;
  return { dmg: fx.dmg ? fx.dmg + bonus : 0, bonus };
}

export function canPlay(state, card) {
  return state.phase === 'player' && !state.winner && card.cost <= state.energy;
}

// Play one player card. Returns an event list for animation/sound:
// { type: 'damage'|'shield'|'heal'|'weaken'|'trap'|'sigil'|'energy'|'draw', ... }
export function playPlayerCard(state, cardUid) {
  const idx = state.player.hand.findIndex((c) => c.uid === cardUid);
  if (idx < 0) return null;
  const card = state.player.hand[idx];
  if (!canPlay(state, card)) return null;
  state.player.hand.splice(idx, 1);
  state.energy -= card.cost;
  state.cardsPlayedThisTurn += 1;
  // Preview is computed before the chain updates, so the number the
  // player saw on the card face is the number that lands.
  const preview = previewCard(state, card);

  // Combo bookkeeping: same element chains, alternating resonates.
  const events = [{ type: 'played', card }];
  let resonance = false;
  if (state.chainElement === card.element) {
    state.chainLength += 1;
  } else {
    if (state.chainElement !== null && state.cardsPlayedThisTurn > 1) resonance = true;
    state.chainElement = card.element;
    state.chainLength = 1;
  }
  if (state.chainLength > state.campaign.bestCombo) state.campaign.bestCombo = state.chainLength;
  if (resonance) {
    state.energy = Math.min(state.energy + 1, state.maxEnergy + 2);
    events.push({ type: 'resonance', card });
    state.campaign.score += 15;
  }
  if (state.chainLength >= 2) {
    events.push({ type: 'combo', link: state.chainLength, card });
    state.campaign.score += state.chainLength * 10;
  }

  const fx = card.effect;
  if (fx.dmg) {
    const { absorbed, dealt } = applyDamage(state.foe, preview.dmg);
    events.push({ type: 'damage', target: 'foe', amount: preview.dmg, absorbed, dealt, card });
    state.campaign.score += dealt * 10 + absorbed * 4;
    state.log = `${card.name} hits ${state.foe.herald.name} for ${preview.dmg}${preview.bonus ? ` (+${preview.bonus} chain/sigil)` : ''}.`;
  }
  if (fx.shield) {
    state.player.shield += fx.shield;
    events.push({ type: 'shield', target: 'player', amount: fx.shield, card });
    state.log = `${card.name}: +${fx.shield} shield. The intent will break on it.`;
  }
  if (fx.heal) {
    const healed = Math.min(fx.heal, state.player.maxHp - state.player.hp);
    state.player.hp += healed;
    events.push({ type: 'heal', target: 'player', amount: healed, card });
    state.log = `${card.name} restores ${healed} life.`;
  }
  if (fx.weaken && state.intent) {
    const before = Math.max(0, state.intent.amount);
    state.intent.amount = Math.max(0, state.intent.amount - fx.weaken);
    state.intent.weakened += fx.weaken;
    events.push({ type: 'weaken', amount: before - state.intent.amount, card });
    state.log = `${card.name} unravels the intent: now ${state.intent.amount}.`;
    state.campaign.score += 25;
  }
  if (fx.trap) {
    state.player.trap = fx.trap;
    events.push({ type: 'trap', card });
    state.log = `${card.name} set. Half the intent will fly back at its maker.`;
  }
  if (fx.sigil) {
    if (state.player.sigils.length < MAX_SIGILS && !state.player.sigils.includes(fx.sigil)) {
      state.player.sigils.push(fx.sigil);
    } else {
      state.campaign.score += 30;
    }
    events.push({ type: 'sigil', sigil: fx.sigil, card });
    state.log = `${card.name} takes its place on the table.`;
  }
  if (fx.energy) {
    state.energy += fx.energy;
    events.push({ type: 'energy', amount: fx.energy, card });
    state.log = `${card.name}: +${fx.energy} energy. Keep going.`;
  }
  if (fx.draw) {
    const drawn = drawCards(state, state.player, fx.draw);
    events.push({ type: 'draw', cards: drawn, card });
  }
  state.player.discard.push(card);
  checkWinner(state);
  return events;
}

export function checkWinner(state) {
  if (state.winner) return state.winner;
  if (state.foe.hp <= 0) {
    state.winner = 'player';
    state.phase = 'over';
    state.campaign.wins += 1;
    state.campaign.score += 300 + state.player.hp * 10;
  } else if (state.player.hp <= 0) {
    state.winner = 'foe';
    state.phase = 'over';
  }
  return state.winner;
}

// The foe's turn, as a list of steps main.js animates in order:
// intent lands (trap may reflect), sigils tick, support cards, new intent.
export function runFoeTurn(state) {
  const steps = [];
  const intent = state.intent;
  const foe = state.foe;
  const player = state.player;

  if (intent && intent.amount > 0 && intent.kind === 'strike') {
    let amount = intent.amount;
    if (player.trap > 0) {
      const reflected = Math.floor(amount * player.trap);
      amount -= reflected;
      const r = applyDamage(foe, reflected);
      steps.push({ type: 'trap-spring', reflected, dealt: r.dealt, intent });
      state.campaign.score += reflected * 12;
      player.trap = 0;
    }
    const hit = applyDamage(player, amount);
    steps.push({ type: 'intent-hit', intent, amount, absorbed: hit.absorbed, dealt: hit.dealt });
  } else if (intent && intent.kind === 'barrage' && intent.amount > 0) {
    let totalDealt = 0;
    let totalAbsorbed = 0;
    for (let i = 0; i < intent.hits; i++) {
      const hit = applyDamage(player, intent.amount);
      totalDealt += hit.dealt;
      totalAbsorbed += hit.absorbed;
    }
    if (player.trap > 0) {
      const reflected = Math.floor(totalDealt * player.trap);
      if (reflected > 0) {
        applyDamage(foe, reflected);
        steps.push({ type: 'trap-spring', reflected, dealt: reflected, intent });
      }
      player.trap = 0;
    }
    steps.push({ type: 'intent-hit', intent, amount: intent.amount * intent.hits, absorbed: totalAbsorbed, dealt: totalDealt });
  } else if (intent && intent.kind === 'charge') {
    if (intent.weakened >= 4) {
      steps.push({ type: 'charge-fizzled', intent });
      state.campaign.score += 60;
    } else {
      foe.charged = true;
      steps.push({ type: 'charged', intent });
    }
  } else if (intent && intent.kind === 'mend' && intent.amount > 0) {
    const healed = Math.min(intent.amount, foe.maxHp - foe.hp);
    foe.hp += healed;
    foe.shield += 6;
    steps.push({ type: 'intent-mend', intent, healed });
  } else if (intent) {
    steps.push({ type: 'intent-neutralised', intent });
    state.campaign.score += 50;
  }
  player.trap = 0;
  if (checkWinner(state)) return steps;

  // Sigils tick for both sides.
  for (const sigil of player.sigils) {
    if (sigil === 'mirror') { player.shield += 3; steps.push({ type: 'sigil-tick', side: 'player', sigil, text: '+3 shield' }); }
    if (sigil === 'root') {
      const healed = Math.min(3, player.maxHp - player.hp);
      player.hp += healed;
      steps.push({ type: 'sigil-tick', side: 'player', sigil, text: `heal ${healed}` });
    }
    if (sigil === 'umbral') {
      const hit = applyDamage(foe, 3);
      steps.push({ type: 'sigil-tick', side: 'player', sigil, text: `foe −${hit.dealt + hit.absorbed}` });
    }
  }
  for (const sigil of foe.sigils) {
    if (sigil === 'mirror') { foe.shield += 3; steps.push({ type: 'sigil-tick', side: 'foe', sigil, text: '+3 shield' }); }
    if (sigil === 'root') {
      const healed = Math.min(3, foe.maxHp - foe.hp);
      foe.hp += healed;
      steps.push({ type: 'sigil-tick', side: 'foe', sigil, text: `heal ${healed}` });
    }
    if (sigil === 'umbral') {
      const hit = applyDamage(player, 3);
      steps.push({ type: 'sigil-tick', side: 'foe', sigil, text: `you −${hit.dealt + hit.absorbed}` });
    }
  }
  if (checkWinner(state)) return steps;

  // Foe support cards, played face-up so its choices stay readable.
  drawCards(state, foe, 2);
  for (const card of planFoeSupport(state)) {
    const i = foe.hand.findIndex((c) => c.uid === card.uid);
    if (i >= 0) foe.hand.splice(i, 1);
    const fx = card.effect;
    if (fx.shield) foe.shield += fx.shield;
    if (fx.heal) foe.hp = Math.min(foe.maxHp, foe.hp + fx.heal);
    if (fx.sigil && foe.sigils.length < MAX_SIGILS && !foe.sigils.includes(fx.sigil)) foe.sigils.push(fx.sigil);
    foe.discard.push(card);
    steps.push({ type: 'foe-card', card });
  }

  state.turn += 1;
  state.intent = rollIntent(state, state.campaign.rng);
  steps.push({ type: 'new-intent', intent: state.intent });
  return steps;
}

export function beginPlayerTurn(state) {
  state.phase = 'player';
  state.maxEnergy = Math.min(3 + Math.floor((state.turn - 1) / 2), 6);
  state.energy = state.maxEnergy;
  state.chainElement = null;
  state.chainLength = 0;
  state.cardsPlayedThisTurn = 0;
  const drawn = drawCards(state, state.player, 2);
  state.log = `Turn ${state.turn}. Energy ${state.energy}. Answer the intent, or race it.`;
  return drawn;
}
