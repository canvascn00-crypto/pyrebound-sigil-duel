// main.js — orchestration: screens, turn flow, animation timing,
// screenshot states (?shot=cover|title|combo|win|lose) and a self-test
// (?autotest=1) that plays a full duel and reports into the DOM.

import { createCampaign, startDuel, playPlayerCard, runFoeTurn, beginPlayerTurn, canPlay } from './engine.js';
import { makeCardInstance, ELEMENTS } from './cards.js';
import { renderAll, cardFaceElement, cardBackElement } from './render.js';
import { bindKeyboard, bindButtons } from './input.js';
import { sfx, toggleMute, isMuted } from './audio.js';
import { burst, ringPulse, victoryRain, floatText, shakeStage, flashElement, elementCenter, startAmbientEmbers } from './fx.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const AUTOTEST = params.get('autotest') === '1';
let speedScale = AUTOTEST ? 0 : 1;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms * speedScale));

let campaign = createCampaign(SHOT || AUTOTEST ? 20261218 : undefined);
let state = null;
let screen = 'title'; // title | duel | end
let busy = false;

function refresh() {
  if (state) renderAll(state, (uid, el) => { void onPlayCard(uid, el); });
}

function portraitCenter(side) {
  return elementCenter($(side === 'foe' ? 'foe-portrait' : 'player-portrait'));
}

async function showPlayedCard(card, fromEl) {
  const slot = $('played-card-slot');
  slot.innerHTML = '';
  const el = cardFaceElement(card, { playable: true });
  el.classList.add('played-card');
  slot.appendChild(el);
  if (fromEl && speedScale > 0) {
    const from = elementCenter(fromEl);
    el.style.left = `${from.x - 84}px`;
    el.style.top = `${from.y - 118}px`;
    el.style.transform = 'scale(0.72) rotate(-4deg)';
    requestAnimationFrame(() => {
      el.style.left = '556px';
      el.style.top = '238px';
      el.style.transform = 'scale(1.06) rotate(0deg)';
    });
  } else {
    el.style.left = '556px';
    el.style.top = '238px';
  }
  await sleep(620);
  el.classList.add('played-card-out');
  await sleep(300);
  slot.innerHTML = '';
}

function applyEventFx(events) {
  for (const ev of events) {
    if (ev.type === 'damage') {
      const c = portraitCenter('foe');
      burst(c.x, c.y, { colors: [ELEMENTS[ev.card.element].hue, '#ffffff', '#ffc93c'], count: 30 });
      floatText(c.x - 30, c.y - 86, `−${ev.amount}`, 'dmg');
      if (ev.absorbed > 0) floatText(c.x - 44, c.y - 52, `◆ absorbed ${ev.absorbed}`, 'shield-fx');
      flashElement($('foe-portrait'), 'hit-flash');
      shakeStage(ev.amount >= 11 ? 2 : 1);
      sfx.strike();
    } else if (ev.type === 'shield') {
      const c = portraitCenter('player');
      ringPulse(c.x, c.y, '#4da3ff');
      floatText(c.x - 34, c.y - 86, `◆ +${ev.amount}`, 'shield-fx');
      sfx.shield();
    } else if (ev.type === 'heal' && ev.amount > 0) {
      const c = portraitCenter('player');
      burst(c.x, c.y, { colors: ['#7ee06b', '#d8ffb0'], count: 18, gravity: -120, shape: 'dot' });
      floatText(c.x - 26, c.y - 86, `♥ +${ev.amount}`, 'heal-fx');
      sfx.heal();
    } else if (ev.type === 'weaken') {
      const c = elementCenter($('intent-banner'));
      burst(c.x, c.y, { colors: ['#c792ff', '#ffffff'], count: 20, shape: 'dot' });
      floatText(c.x - 52, c.y - 44, `● intent −${ev.amount}`, 'weaken-fx');
      flashElement($('intent-banner'), 'hit-flash');
      sfx.weaken();
    } else if (ev.type === 'trap') {
      floatText(596, 470, '★ TRAP SET', 'trap-fx');
      sfx.trapSpring();
    } else if (ev.type === 'sigil') {
      const c = elementCenter($('player-sigils'));
      burst(c.x, c.y, { colors: ['#ffc93c', '#ffffff'], count: 22 });
      sfx.shield();
    } else if (ev.type === 'energy') {
      floatText(300, 640, `✦ +${ev.amount} energy`, 'energy-fx');
      sfx.resonance();
    } else if (ev.type === 'combo') {
      floatText(566, 196, `CHAIN ×${ev.link}!`, 'combo-fx');
      sfx.combo(ev.link);
    } else if (ev.type === 'resonance') {
      floatText(540, 196, 'RESONANCE +1 ✦', 'resonance-fx');
      sfx.resonance();
    } else if (ev.type === 'draw') {
      sfx.draw();
    }
  }
}

async function onPlayCard(uid, el) {
  if (screen !== 'duel' || busy || !state) return;
  const card = state.player.hand.find((c) => c.uid === uid);
  if (!card) return;
  if (!canPlay(state, card)) {
    sfx.denied();
    flashElement(el, 'denied-shake', 420);
    state.log = `Not enough energy for ${card.name} (cost ${card.cost}, you have ${state.energy}).`;
    refresh();
    return;
  }
  busy = true;
  const events = playPlayerCard(state, uid);
  sfx.playCard(card.element);
  refresh();
  await showPlayedCard(card, el);
  applyEventFx(events);
  refresh();
  busy = false;
  if (state.winner) await showEndScreen();
}

async function onEndTurn() {
  if (screen !== 'duel' || busy || !state || state.phase !== 'player' || state.winner) return;
  busy = true;
  state.phase = 'foe';
  state.log = `${state.foe.herald.name} acts on the intent…`;
  refresh();
  await sleep(650);
  const steps = runFoeTurn(state);
  for (const step of steps) {
    await animateFoeStep(step);
    refresh();
    await sleep(420);
  }
  if (state.winner) {
    busy = false;
    await showEndScreen();
    return;
  }
  const drawn = beginPlayerTurn(state);
  if (drawn.length) sfx.draw();
  refresh();
  busy = false;
}

async function animateFoeStep(step) {
  const foeC = portraitCenter('foe');
  const youC = portraitCenter('player');
  if (step.type === 'intent-hit') {
    burst(youC.x, youC.y, { colors: ['#ff4d4d', '#ffc93c', '#ffffff'], count: 34 });
    floatText(youC.x - 30, youC.y - 90, `−${step.amount}`, 'dmg');
    if (step.absorbed > 0) floatText(youC.x - 48, youC.y - 54, `◆ absorbed ${step.absorbed}`, 'shield-fx');
    flashElement($('player-portrait'), 'hit-flash');
    shakeStage(step.dealt >= 9 ? 2 : 1);
    sfx.hurt();
    state.log = `${step.intent.name} lands for ${step.amount}${step.absorbed ? ` (${step.absorbed} absorbed by shield)` : ''}.`;
  } else if (step.type === 'trap-spring') {
    burst(foeC.x, foeC.y, { colors: ['#ffc93c', '#ffffff'], count: 36 });
    floatText(foeC.x - 66, foeC.y - 90, `★ TRAP −${step.reflected}`, 'trap-fx');
    flashElement($('foe-portrait'), 'hit-flash');
    sfx.trapSpring();
    state.log = `The trap springs! ${step.reflected} flies back at ${state.foe.herald.name}.`;
  } else if (step.type === 'intent-mend') {
    burst(foeC.x, foeC.y, { colors: ['#7ee06b', '#d8ffb0'], count: 20, gravity: -120, shape: 'dot' });
    floatText(foeC.x - 30, foeC.y - 90, `♥ +${step.healed}`, 'heal-fx');
    sfx.heal();
    state.log = `${state.foe.herald.name} renews itself: +${step.healed} life, +6 shield.`;
  } else if (step.type === 'charged') {
    ringPulse(foeC.x, foeC.y, '#ff4d4d');
    floatText(foeC.x - 70, foeC.y - 90, '◎ RUIN GATHERS…', 'dmg');
    sfx.weaken();
    state.log = 'Ruin gathers. The next intent will be enormous — weaken it or trap it.';
  } else if (step.type === 'charge-fizzled') {
    floatText(foeC.x - 80, foeC.y - 90, '● CHARGE UNRAVELLED', 'weaken-fx');
    sfx.resonance();
    state.log = 'Your weakening unravelled the charge. Nothing comes. +60 score.';
  } else if (step.type === 'intent-neutralised') {
    floatText(youC.x - 80, youC.y - 90, '● INTENT NEUTRALISED', 'weaken-fx');
    sfx.resonance();
    state.log = 'The intent fizzles to nothing. Perfect counter. +50 score.';
  } else if (step.type === 'foe-card') {
    sfx.playCard(step.card.element);
    state.log = `${state.foe.herald.name} plays ${step.card.name}: ${step.card.text}`;
    const slot = $('played-card-slot');
    slot.innerHTML = '';
    const el = cardFaceElement(step.card, { playable: true });
    el.classList.add('played-card', 'foe-played');
    el.style.left = '556px';
    el.style.top = '150px';
    el.style.transform = 'scale(0.82)';
    slot.appendChild(el);
    await sleep(680);
    el.classList.add('played-card-out');
    await sleep(260);
    slot.innerHTML = '';
  } else if (step.type === 'sigil-tick') {
    const c = elementCenter($(step.side === 'player' ? 'player-sigils' : 'foe-sigils'));
    floatText(c.x - 44, c.y - 34, `✦ ${step.text}`, 'sigil-fx');
  } else if (step.type === 'new-intent') {
    flashElement($('intent-banner'), 'intent-new', 800);
  }
}

function beginDuel() {
  state = startDuel(campaign);
  screen = 'duel';
  $('title-screen').classList.add('hidden');
  $('end-screen').classList.add('hidden');
  $('brand-wordmark').classList.remove('hidden');
  refresh();
  sfx.duelStart();
  sfx.draw();
}

async function showEndScreen() {
  screen = 'end';
  const won = state.winner === 'player';
  await sleep(700);
  $('end-title').textContent = won ? 'VICTORY' : 'DEFEAT';
  $('end-title').className = won ? 'win' : 'lose';
  $('end-sigil').textContent = won ? '✦ ★ ✦' : '◐';
  $('end-blurb').textContent = won
    ? `${state.foe.herald.name} kneels. The table is yours — a stronger herald is already climbing the stair.`
    : `${state.foe.herald.name} remains seated. Study the intent, chain your elements, and take the seat back.`;
  $('end-stats').innerHTML = `
    <div><b>${campaign.score}</b><span>SCORE</span></div>
    <div><b>${campaign.wins}</b><span>DUELS WON</span></div>
    <div><b>×${Math.max(1, campaign.bestCombo)}</b><span>BEST CHAIN</span></div>
    <div><b>${state.turn}</b><span>TURNS</span></div>
    <div><b>${state.player.hp} ♥</b><span>LIFE LEFT</span></div>`;
  $('again-btn').innerHTML = won ? '▶ &nbsp;NEXT DUEL — STRONGER HERALD' : '▶ &nbsp;REMATCH';
  $('brand-wordmark').classList.add('hidden');
  $('end-screen').classList.remove('hidden');
  if (won) { sfx.victory(); victoryRain(); } else { sfx.defeat(); shakeStage(2); }
}

function confirmAction() {
  if (screen === 'title') beginDuel();
  else if (screen === 'end') {
    if (state.winner === 'player') campaign.level += 1;
    beginDuel();
  }
}

const actions = {
  playCardAtIndex(i) {
    if (screen !== 'duel' || !state || busy) return;
    const card = state.player.hand[i];
    if (!card) return;
    const el = document.querySelector(`#player-hand .card[data-uid="${card.uid}"]`);
    void onPlayCard(card.uid, el);
  },
  endTurn() { void onEndTurn(); },
  confirm: confirmAction,
  toggleMute() {
    const nowMuted = toggleMute();
    $('mute-btn').textContent = nowMuted ? '✕' : '♪';
    $('mute-btn').classList.toggle('muted', nowMuted);
  },
  restart() {
    if (screen === 'duel') beginDuel();
  },
};

function buildTitleFan() {
  const host = $('title-fan');
  const showcase = ['pyre-arc', 'glass-tide', 'verdant-bloom', 'starless-maw', 'backdraft'];
  showcase.forEach((id, i) => {
    const el = cardFaceElement(makeCardInstance(id), { playable: true });
    el.classList.add('title-card');
    el.style.setProperty('--fan', `rotate(${(i - 2) * 9}deg) translateY(${Math.abs(i - 2) * 12}px)`);
    host.appendChild(el);
  });
}

// ---- screenshot states: real game states, staged for the camera ----
function stageShotState(kind) {
  campaign.level = kind === 'cover' ? 2 : 1;
  campaign.score = kind === 'cover' ? 1240 : 860;
  campaign.wins = kind === 'cover' ? 1 : 0;
  campaign.bestCombo = 3;
  state = startDuel(campaign);
  screen = 'duel';
  $('title-screen').classList.add('hidden');
  $('brand-wordmark').classList.remove('hidden');
  if (kind === 'cover' || kind === 'combo') {
    state.turn = 4;
    state.player.hp = 24; state.player.shield = 8;
    state.foe.hp = 19; state.foe.shield = 5;
    state.energy = 4; state.maxEnergy = 5;
    state.player.sigils = ['flare', 'root'];
    state.foe.sigils = ['mirror'];
    state.chainElement = 'ember';
    state.chainLength = 2;
    state.cardsPlayedThisTurn = 2;
    state.intent = { kind: 'strike', name: 'Glass Deluge', amount: 11, baseAmount: 11, weakened: 0, icon: '▲' };
    state.player.hand = ['pyre-arc', 'unravel', 'glass-tide', 'thorn-lash', 'backdraft', 'void-needle']
      .map((id) => makeCardInstance(id));
    state.foe.hand = state.foe.hand.slice(0, 5);
    state.log = 'Ember chain ×2! Pyre Arc would hit for 15. Or unravel the 11-point intent first…';
    refresh();
  }
  if (kind === 'combo') {
    state.chainLength = 3;
    state.intent.amount = 5;
    state.intent.weakened = 6;
    state.foe.hp = 12;
    state.log = 'Unravel cut the intent 11 → 5. The ember chain is loaded: finish it.';
    refresh();
    const slot = $('played-card-slot');
    const el = cardFaceElement(makeCardInstance('unravel'), { playable: true });
    el.classList.add('played-card');
    el.style.left = '556px';
    el.style.top = '208px';
    el.style.transform = 'scale(1.08) rotate(-2deg)';
    slot.appendChild(el);
    setTimeout(() => floatText(752, 196, '● intent −6', 'weaken-fx'), 480);
  }
  if (kind === 'win' || kind === 'lose') {
    state.turn = 7;
    state.player.hp = kind === 'win' ? 17 : 0;
    state.foe.hp = kind === 'win' ? 0 : 14;
    state.winner = kind === 'win' ? 'player' : 'foe';
    state.phase = 'over';
    campaign.wins = kind === 'win' ? 1 : 0;
    campaign.score = 1870;
    refresh();
    speedScale = 0;
    void showEndScreen();
  }
}

// ---- self-test: greedy bot plays a whole duel, then forces a loss ----
async function runAutotest() {
  const errors = [];
  window.addEventListener('error', (e) => errors.push(String(e.message)));
  const report = { turns: 0, winner: null, score: 0, lossScreen: false, restartOk: false, errors };
  beginDuel();
  let guard = 0;
  while (!state.winner && guard < 60) {
    guard += 1;
    let played = true;
    while (played && !state.winner) {
      played = false;
      const affordable = state.player.hand
        .filter((c) => canPlay(state, c))
        .sort((a, b) => (b.effect.dmg || 0) - (a.effect.dmg || 0));
      if (affordable.length) {
        await onPlayCard(affordable[0].uid, null);
        played = true;
      }
    }
    if (!state.winner) await onEndTurn();
  }
  report.turns = state.turn;
  report.winner = state.winner;
  report.score = campaign.score;
  report.endScreenShown = !$('end-screen').classList.contains('hidden');
  // Force the loss path: 1 life, huge intent, end turn.
  campaign.level = 1;
  beginDuel();
  state.player.hp = 1;
  state.player.shield = 0;
  state.intent = { kind: 'strike', name: 'Test Blow', amount: 99, baseAmount: 99, weakened: 0, icon: '▲' };
  refresh();
  await onEndTurn();
  report.lossScreen = state.winner === 'foe' && $('end-title').textContent === 'DEFEAT';
  confirmAction();
  report.restartOk = screen === 'duel' && state.player.hp > 0 && state.turn === 1;
  const el = $('test-result');
  el.textContent = `AUTOTEST ${JSON.stringify(report)}`;
  document.title = `AUTOTEST winner=${report.winner} turns=${report.turns} loss=${report.lossScreen} restart=${report.restartOk} errors=${errors.length}`;
}

// Scale the fixed 1280x800 stage to fit smaller desktop windows.
function fitStageToWindow() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800, 1);
  $('stage').style.transform = scale < 1 ? `scale(${scale})` : '';
}
window.addEventListener('resize', fitStageToWindow);
fitStageToWindow();

bindKeyboard(actions);
bindButtons(actions);
buildTitleFan();
startAmbientEmbers();
if (SHOT === 'title') {
  campaign.level = 1;
  state = startDuel(campaign);
  refresh();
} else if (SHOT) {
  stageShotState(SHOT);
} else if (AUTOTEST) {
  void runAutotest();
} else {
  state = startDuel(campaign);
  refresh();
}
