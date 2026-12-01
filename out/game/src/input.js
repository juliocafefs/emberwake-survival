// Keyboard and mouse state for the game. Everything reads from here;
// nothing else touches the DOM events.

export const input = {
  keys: new Set(),
  pressed: new Set(), // keys that went down since the last frame
  mouseX: 0,
  mouseY: 0,
  mouseDown: false,
  clicked: false, // left button went down since the last frame
};

export function attachInput(canvas) {
  window.addEventListener('keydown', (ev) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(ev.code)) {
      ev.preventDefault();
    }
    if (!input.keys.has(ev.code)) input.pressed.add(ev.code);
    input.keys.add(ev.code);
  });
  window.addEventListener('keyup', (ev) => input.keys.delete(ev.code));
  window.addEventListener('blur', () => input.keys.clear());

  const toGame = (ev) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((ev.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((ev.clientY - rect.top) / rect.height) * canvas.height;
  };
  canvas.addEventListener('mousemove', toGame);
  canvas.addEventListener('mousedown', (ev) => {
    toGame(ev);
    if (ev.button === 0) {
      input.mouseDown = true;
      input.clicked = true;
    }
  });
  window.addEventListener('mouseup', (ev) => {
    if (ev.button === 0) input.mouseDown = false;
  });
}

// Called at the end of each frame: one-frame signals reset.
export function endFrameInput() {
  input.pressed.clear();
  input.clicked = false;
}

export function pressed(code) {
  return input.pressed.has(code);
}

export function down(code) {
  return input.keys.has(code);
}
