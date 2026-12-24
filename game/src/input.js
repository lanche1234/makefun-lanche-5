// Keyboard and pointer input. Held keys make a movement vector; one-shot presses are
// collected for the frame and cleared at its end, so a tap is never lost or doubled.

const MOVE = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyE', 'KeyF', 'KeyM', 'Space', 'Enter', 'Escape',
]);

export function createInput() {
  const held = new Set();
  const pressed = new Set();

  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      if (MOVE.has(event.code)) event.preventDefault();
      return;
    }
    held.add(event.code);
    pressed.add(event.code);
    if (MOVE.has(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
  });
  window.addEventListener('pointerdown', () => {
    pressed.add('Pointer');
  });

  const down = (code) => held.has(code);
  const press = (code) => pressed.has(code);

  return {
    down,
    press,
    axis() {
      const x = (down('KeyD') || down('ArrowRight') ? 1 : 0) - (down('KeyA') || down('ArrowLeft') ? 1 : 0);
      const y = (down('KeyS') || down('ArrowDown') ? 1 : 0) - (down('KeyW') || down('ArrowUp') ? 1 : 0);
      return { x, y };
    },
    endFrame() {
      pressed.clear();
    },
  };
}
