import { createInput } from './input.js';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);

const STATES = Object.freeze({
  MENU: 'menu',
  PLAY: 'play',
  WIN: 'win',
  LOSE: 'lose',
});

let currentState = STATES.MENU;
let lastTime = 0;

function setState(nextState) {
  currentState = nextState;
}

function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function handleAction() {
  if (currentState === STATES.MENU || currentState === STATES.WIN || currentState === STATES.LOSE) {
    setState(STATES.PLAY);
  }
}

function update(dt) {
  if (input.isKeyPressed('Space') || input.isKeyPressed('Enter') || input.mouse.justPressed) {
    handleAction();
  }

  if (currentState !== STATES.PLAY) return;

  if (input.isKeyPressed('KeyW')) setState(STATES.WIN);
  if (input.isKeyPressed('KeyL')) setState(STATES.LOSE);
  // Update gameplay using dt (seconds) and input
}

function drawCenteredText(title, subtitle) {
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText(title, cx, cy - 20);

  ctx.fillStyle = '#aaaaaa';
  ctx.font = '18px sans-serif';
  ctx.fillText(subtitle, cx, cy + 28);
}

function draw() {
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  switch (currentState) {
    case STATES.MENU:
      drawCenteredText('MAIN MENU', 'Press Space, Enter, or Click to Play');
      break;
    case STATES.PLAY:
      drawCenteredText('PLAYING', 'Press W to Win or L to Lose');
      break;
    case STATES.WIN:
      drawCenteredText('YOU WIN!', 'Press Space, Enter, or Click to Play Again');
      break;
    case STATES.LOSE:
      drawCenteredText('GAME OVER', 'Press Space, Enter, or Click to Try Again');
      break;
  }
}

function loop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const dt = Math.min((timestamp - lastTime) / 1000, 0.1);
  lastTime = timestamp;

  update(dt);
  draw();
  input.endFrame();
  requestAnimationFrame(loop);
}

window.addEventListener('resize', resize);
resize();
requestAnimationFrame(loop);
