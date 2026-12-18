// input.js — keyboard controls. Mouse lives on the card elements
// themselves (render.js); this file maps keys to the same actions.

export function bindKeyboard(actions) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (key >= '1' && key <= '7') {
      actions.playCardAtIndex(Number(key) - 1);
    } else if (key === ' ' || key === 'Spacebar' || key === 'e' || key === 'E') {
      event.preventDefault();
      actions.endTurn();
    } else if (key === 'Enter') {
      actions.confirm();
    } else if (key === 'm' || key === 'M') {
      actions.toggleMute();
    } else if (key === 'r' || key === 'R') {
      actions.restart();
    }
  });
}

export function bindButtons(actions) {
  document.getElementById('start-btn').addEventListener('click', actions.confirm);
  document.getElementById('again-btn').addEventListener('click', actions.confirm);
  document.getElementById('end-turn-btn').addEventListener('click', actions.endTurn);
  document.getElementById('mute-btn').addEventListener('click', actions.toggleMute);
}
