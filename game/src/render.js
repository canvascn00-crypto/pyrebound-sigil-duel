// render.js — builds and updates every DOM piece of the table:
// card faces and backs, hands, bars, intent banner, sigils, combo meter.

import { ELEMENTS, KINDS, SIGILS } from './cards.js';
import { intentSummary, intentCounterHint } from './ai.js';
import { previewCard, canPlay } from './engine.js';

const $ = (id) => document.getElementById(id);

export function cardFaceElement(card, { preview = null, keyHint = null, playable = true } = {}) {
  const el = document.createElement('div');
  const element = ELEMENTS[card.element];
  const kind = KINDS[card.kind];
  el.className = `card kind-${card.kind} element-${card.element}${playable ? ' playable' : ' unplayable'}`;
  el.dataset.uid = String(card.uid);
  el.style.setProperty('--element-hue', element.hue);
  el.style.setProperty('--element-deep', element.deep);
  el.style.setProperty('--kind-color', kind.color);
  const power = preview && preview.dmg ? preview.dmg : card.power;
  const bonus = preview && preview.bonus ? `<span class="card-bonus">+${preview.bonus}</span>` : '';
  el.innerHTML = `
    <div class="card-top">
      <span class="cost-orb" title="Energy cost">${card.cost}</span>
      <span class="card-name">${card.name}</span>
      <span class="element-glyph" title="${element.name}">${element.glyph}</span>
    </div>
    <div class="card-art">
      <span class="art-halo"></span>
      <span class="art-shape">${kind.shape}</span>
      <span class="art-element">${element.glyph}</span>
      <span class="art-sparks">✦ ✧ ✦</span>
    </div>
    <div class="card-body">
      <span class="power-badge" title="Power">${power}${bonus}</span>
      <span class="card-text">${card.text}</span>
    </div>
    <div class="card-foot">
      <span class="kind-label">${kind.shape} ${kind.name}</span>
      <span class="element-label">${element.name}</span>
      ${keyHint !== null ? `<span class="key-hint">${keyHint}</span>` : ''}
    </div>`;
  return el;
}

export function cardBackElement(small = false) {
  const el = document.createElement('div');
  el.className = `card-back${small ? ' small' : ''}`;
  el.innerHTML = '<span class="back-sigil">✦</span><span class="back-ring"></span>';
  return el;
}

function fanTransform(index, count, spreadDeg, lift) {
  const mid = (count - 1) / 2;
  const offset = index - mid;
  return `rotate(${offset * spreadDeg}deg) translateY(${Math.abs(offset) * lift}px)`;
}

export function renderPlayerHand(state, onCardClick) {
  const host = $('player-hand');
  host.innerHTML = '';
  state.player.hand.forEach((card, i) => {
    const el = cardFaceElement(card, {
      preview: previewCard(state, card),
      keyHint: i + 1,
      playable: canPlay(state, card),
    });
    el.style.setProperty('--fan', fanTransform(i, state.player.hand.length, 4.5, 7));
    el.style.zIndex = String(10 + i);
    el.addEventListener('click', () => onCardClick(card.uid, el));
    host.appendChild(el);
  });
}

export function renderFoeHand(state) {
  const host = $('foe-hand');
  host.innerHTML = '';
  state.foe.hand.forEach((_, i) => {
    const el = cardBackElement(true);
    el.style.setProperty('--fan', fanTransform(i, state.foe.hand.length, 6, 4));
    host.appendChild(el);
  });
}

function renderSigils(hostId, sigils) {
  const host = $(hostId);
  host.innerHTML = '';
  if (sigils.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'sigil-empty';
    empty.textContent = '· no sigils on the table ·';
    host.appendChild(empty);
    return;
  }
  for (const id of sigils) {
    const sigil = SIGILS[id];
    const chip = document.createElement('div');
    chip.className = 'sigil-chip';
    chip.style.setProperty('--element-hue', ELEMENTS[sigil.element].hue);
    chip.innerHTML = `<span class="sigil-glyph">${sigil.glyph}</span> ${sigil.label}`;
    host.appendChild(chip);
  }
}

function renderBar(prefix, duelist) {
  $(`${prefix}-hp-num`).textContent = String(duelist.hp);
  const pct = Math.max(0, (duelist.hp / duelist.maxHp) * 100);
  $(`${prefix}-hp-fill`).style.width = `${pct}%`;
  const chip = $(`${prefix}-shield-chip`);
  chip.textContent = `◆ ${duelist.shield}`;
  chip.classList.toggle('active', duelist.shield > 0);
}

export function renderIntent(state) {
  const banner = $('intent-banner');
  const intent = state.intent;
  $('intent-icon').textContent = intent ? intent.icon : '—';
  $('intent-text').textContent = intentSummary(intent);
  $('intent-hint').textContent = intentCounterHint(intent);
  banner.className = intent ? `intent-${intent.kind}` : '';
  banner.id = 'intent-banner';
  if (intent && intent.weakened > 0) banner.classList.add('weakened');
}

export function renderEnergy(state) {
  const host = $('energy-orbs');
  host.innerHTML = '';
  const slots = Math.max(state.maxEnergy, state.energy);
  for (let i = 0; i < slots; i++) {
    const orb = document.createElement('span');
    orb.className = `energy-orb${i < state.energy ? ' full' : ' spent'}${i >= state.maxEnergy ? ' bonus' : ''}`;
    orb.textContent = '✦';
    host.appendChild(orb);
  }
  $('trap-chip').classList.toggle('hidden', state.player.trap <= 0);
}

export function renderCombo(state) {
  const pips = $('combo-pips');
  pips.innerHTML = '';
  for (let i = 0; i < 5; i++) {
    const pip = document.createElement('span');
    pip.className = `combo-pip${i < state.chainLength ? ' lit' : ''}`;
    if (state.chainElement) pip.style.setProperty('--element-hue', ELEMENTS[state.chainElement].hue);
    pips.appendChild(pip);
  }
  const text = $('combo-text');
  if (state.chainLength >= 2) {
    text.textContent = `${ELEMENTS[state.chainElement].name} CHAIN ×${state.chainLength} — strikes +${state.chainLength * 2}`;
  } else if (state.chainElement) {
    text.textContent = `${ELEMENTS[state.chainElement].name} opened — chain it or resonate`;
  } else {
    text.textContent = 'chain one element · alternate for energy';
  }
}

export function renderAll(state, onCardClick) {
  $('foe-name').textContent = state.foe.herald.name;
  $('foe-title').textContent = state.foe.herald.title;
  $('foe-face').textContent = state.foe.herald.face;
  renderBar('foe', state.foe);
  renderBar('player', state.player);
  renderIntent(state);
  renderEnergy(state);
  renderCombo(state);
  renderSigils('foe-sigils', state.foe.sigils);
  renderSigils('player-sigils', state.player.sigils);
  renderFoeHand(state);
  renderPlayerHand(state, onCardClick);
  $('foe-deck-count').textContent = String(state.foe.deck.length);
  $('player-deck-count').textContent = String(state.player.deck.length);
  $('turn-badge').textContent = state.phase === 'foe' ? 'FOE TURN' : `TURN ${state.turn}`;
  $('score-num').textContent = String(state.campaign.score);
  $('level-num').textContent = String(state.campaign.level);
  $('wins-num').textContent = String(state.campaign.wins);
  $('log-line').textContent = state.log;
  const endBtn = $('end-turn-btn');
  endBtn.disabled = state.phase !== 'player' || Boolean(state.winner);
  endBtn.classList.toggle('pulse', state.phase === 'player' && state.energy === 0);
}
