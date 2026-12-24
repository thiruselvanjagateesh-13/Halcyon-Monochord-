const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function update(dt) {
  // Update state
}

function draw() {
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  // Example drawing
  ctx.fillStyle = '#4fc3f7';
  ctx.beginPath();
  ctx.arc(window.innerWidth / 2, window.innerHeight / 2, 40, 0, Math.PI * 2);
  ctx.fill();
}

let lastTime = 0;
function loop(timestamp) {
  const dt = (timestamp - lastTime) / 1000;
  lastTime = timestamp;

  update(dt);
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener('resize', resize);
resize();
requestAnimationFrame(loop);
