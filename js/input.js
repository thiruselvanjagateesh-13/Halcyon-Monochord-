export function createInput(canvas) {
  const keysDown = new Set();
  const keysPressed = new Set();

  const mouse = {
    x: 0,
    y: 0,
    down: false,
    justPressed: false,
    justReleased: false,
  };

  function updateMousePos(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  }

  window.addEventListener('keydown', (e) => {
    if (!keysDown.has(e.code)) {
      keysPressed.add(e.code);
    }
    keysDown.add(e.code);
  });

  window.addEventListener('keyup', (e) => {
    keysDown.delete(e.code);
  });

  window.addEventListener('blur', () => {
    keysDown.clear();
    keysPressed.clear();
    mouse.down = false;
  });

  canvas.addEventListener('mousemove', updateMousePos);

  canvas.addEventListener('mousedown', (e) => {
    updateMousePos(e);
    if (!mouse.down) {
      mouse.justPressed = true;
    }
    mouse.down = true;
  });

  window.addEventListener('mouseup', (e) => {
    updateMousePos(e);
    if (mouse.down) {
      mouse.justReleased = true;
    }
    mouse.down = false;
  });

  return {
    mouse,
    isKeyDown: (code) => keysDown.has(code),
    isKeyPressed: (code) => keysPressed.has(code),
    endFrame: () => {
      keysPressed.clear();
      mouse.justPressed = false;
      mouse.justReleased = false;
    },
  };
}
