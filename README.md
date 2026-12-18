# pyrebound-sigil-duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/canvascn00-crypto/pyrebound-sigil-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/canvascn00-crypto/pyrebound-sigil-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A duel of telegraphed blows. Your opponent announces its next move a full
turn before it lands — the red **INTENT** banner — and every hand you hold is
an answer to it: strike first, ward the blow, unravel it, or set a trap and
send it back at its maker.

## How it plays

- **Energy** refills each turn and grows as the duel heats up. Cards cost
  0–3, shown in the gold orb; power is the big number in the kind badge.
- **Kinds read by colour and shape**: ▲ red strikes, ◆ blue wards,
  ● violet tricks, ★ gold traps and sigils, ❧ green blooms.
- **Chain**: play the same element (EMBER ▲, TIDE ≈, THORN ♣, VOID ◐) in a
  row and each link adds +2 to your strikes.
- **Resonance**: alternate elements instead and gain +1 energy back.
- **Sigils** stay on the table and keep working every turn — bonus strike
  power, shield, healing, or a slow drain on the foe.
- **Intents** vary: single strikes, three-hit barrages (weaken beats
  shield), a charge that becomes enormous unless unravelled, and a mend
  you must burst through.
- **Ascend**: win and a stronger herald takes the seat — Morvane, Selvira,
  Thorngate, and finally the Hollow Star. Score, wins and best chain carry
  across duels.

## Controls

Mouse: click a card to play it, click END TURN when done.
Keyboard: `1`–`7` play a card, `Space`/`E` end turn, `Enter` start/continue,
`R` restart the duel, `M` mute. All sound is synthesised with WebAudio.

## Run it

Static files, no build step, no network requests. Serve `game/` with any
static server, or from this repository:

```sh
node serve.ts
# then open the printed address in desktop Chrome
```

Screenshots in `screenshots/` are real browser renders of the game
(cover duel, title, the defeat screen, and the victory screen).

Source layout: `game/src/cards.js` (pool and deck), `ai.js` (heralds and
intents), `engine.js` (rules), `render.js` (table DOM), `fx.js`
(particles), `audio.js` (synth sound), `input.js` (keys), `main.js`
(orchestration). `node main.ts` with `MAKEFUN_OUTPUT_DIR` set writes the
hand-in dossier.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
