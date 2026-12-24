export const player = {
  x: 160,
  y: 160,
  radius: 14,
  speed: 240,
  angle: 0,
};

// Level 1 & Level 2 tidepool rock/cliff obstacles (normalized 0..1 coordinates)
const LEVEL_1_ROCKS = [
  { rx: 0.24, ry: 0.20, rw: 0.14, rh: 0.12 },
  { rx: 0.58, ry: 0.26, rw: 0.12, rh: 0.20 },
  { rx: 0.34, ry: 0.64, rw: 0.22, rh: 0.10 },
];

const LEVEL_2_ROCKS = [
  { rx: 0.20, ry: 0.18, rw: 0.12, rh: 0.16 },
  { rx: 0.44, ry: 0.16, rw: 0.10, rh: 0.22 },
  { rx: 0.68, ry: 0.22, rw: 0.12, rh: 0.16 },
  { rx: 0.30, ry: 0.62, rw: 0.16, rh: 0.12 },
  { rx: 0.60, ry: 0.64, rw: 0.14, rh: 0.14 },
];

const WALL_THICKNESS = 28;

// Moon-tide eddies that cycle between receding (open) and surging (closed)
const LEVEL_1_EDDIES = [
  { rx: 0.46, ry: 0.36, maxRadius: 46, phaseOffset: 0 },
  { rx: 0.72, ry: 0.62, maxRadius: 52, phaseOffset: Math.PI },
];

const LEVEL_2_EDDIES = [
  { rx: 0.32, ry: 0.42, maxRadius: 46, phaseOffset: 0 },
  { rx: 0.56, ry: 0.52, maxRadius: 50, phaseOffset: Math.PI * 0.66 },
  { rx: 0.78, ry: 0.42, maxRadius: 48, phaseOffset: Math.PI * 1.33 },
];

let currentCoveLevel = 1;
let tideTime = 0;
export let alertLevel = 0;

export function resetCove(level = 1) {
  currentCoveLevel = level;
  tideTime = 0;
  alertLevel = 0;
}

function segmentIntersectsRect(x1, y1, x2, y2, rect) {
  const steps = 10;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = x1 + (x2 - x1) * t;
    const py = y1 + (y2 - y1) * t;
    if (px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h) {
      return true;
    }
  }
  return false;
}

function isPlayerHiddenByRock(eddy, walls) {
  return walls.some((wall) => segmentIntersectsRect(eddy.x, eddy.y, player.x, player.y, wall));
}

export function updateCove(dt, width, height) {
  tideTime += dt;

  const walls = getWallRects(width, height);
  let detected = false;
  for (const eddy of getActiveEddies(width, height)) {
    if (!eddy.isClosed) continue;
    const detectRadius = eddy.radius + 70;
    const dist = Math.hypot(player.x - eddy.x, player.y - eddy.y);
    if (dist <= detectRadius && !isPlayerHiddenByRock(eddy, walls)) {
      detected = true;
      break;
    }
  }

  alertLevel = Math.max(0, Math.min(1, alertLevel + (detected ? 0.35 : -0.35) * dt));
}

function getActiveEddies(width, height) {
  const eddies = currentCoveLevel >= 2 ? LEVEL_2_EDDIES : LEVEL_1_EDDIES;
  return eddies.map((eddy) => {
    const level = (Math.sin(tideTime * 0.7 + eddy.phaseOffset) + 1) / 2;
    const isClosed = level > 0.45;
    return {
      x: eddy.rx * width,
      y: eddy.ry * height,
      radius: eddy.maxRadius * (0.25 + 0.75 * level),
      level,
      isClosed,
    };
  });
}

export function getExitRect(width, height) {
  return {
    x: width - WALL_THICKNESS - 12,
    y: height * 0.5 - 44,
    w: WALL_THICKNESS + 12,
    h: 88,
  };
}

export function isPlayerAtExit(width, height) {
  const exit = getExitRect(width, height);
  return (
    player.x + player.radius >= exit.x &&
    player.y >= exit.y &&
    player.y <= exit.y + exit.h
  );
}

export function resetPlayer(width, height) {
  player.x = Math.max(WALL_THICKNESS + player.radius + 16, width * 0.12);
  player.y = Math.max(WALL_THICKNESS + player.radius + 16, height * 0.5);
}

function getWallRects(width, height) {
  const rects = [
    { x: 0, y: 0, w: width, h: WALL_THICKNESS }, // Top cliff
    { x: 0, y: height - WALL_THICKNESS, w: width, h: WALL_THICKNESS }, // Bottom cliff
    { x: 0, y: 0, w: WALL_THICKNESS, h: height }, // Left cliff
    { x: width - WALL_THICKNESS, y: 0, w: WALL_THICKNESS, h: height }, // Right cliff
  ];

  const rocks = currentCoveLevel >= 2 ? LEVEL_2_ROCKS : LEVEL_1_ROCKS;
  for (const r of rocks) {
    rects.push({
      x: r.rx * width,
      y: r.ry * height,
      w: r.rw * width,
      h: r.rh * height,
    });
  }

  return rects;
}

function resolveCircleRect(circle, rect) {
  const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));

  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= circle.radius * circle.radius) return;

  const dist = Math.sqrt(distSq);
  if (dist > 0.0001) {
    const overlap = circle.radius - dist;
    circle.x += (dx / dist) * overlap;
    circle.y += (dy / dist) * overlap;
  } else {
    // Circle center is inside rect; push out along shallowest axis
    const leftPen = circle.x - rect.x;
    const rightPen = rect.x + rect.w - circle.x;
    const topPen = circle.y - rect.y;
    const bottomPen = rect.y + rect.h - circle.y;
    const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

    if (minPen === leftPen) circle.x = rect.x - circle.radius;
    else if (minPen === rightPen) circle.x = rect.x + rect.w + circle.radius;
    else if (minPen === topPen) circle.y = rect.y - circle.radius;
    else circle.y = rect.y + rect.h + circle.radius;
  }
}

function resolveCircleCircle(circle, obstacle) {
  const dx = circle.x - obstacle.x;
  const dy = circle.y - obstacle.y;
  const minDist = circle.radius + obstacle.radius;
  const distSq = dx * dx + dy * dy;

  if (distSq >= minDist * minDist) return;

  const dist = Math.sqrt(distSq);
  if (dist > 0.0001) {
    const overlap = minDist - dist;
    circle.x += (dx / dist) * overlap;
    circle.y += (dy / dist) * overlap;
  } else {
    circle.x += minDist;
  }
}

export function updatePlayer(dt, input, width, height) {
  let moveX = 0;
  let moveY = 0;

  if (input.isKeyDown('KeyA') || input.isKeyDown('ArrowLeft')) moveX -= 1;
  if (input.isKeyDown('KeyD') || input.isKeyDown('ArrowRight')) moveX += 1;
  if (input.isKeyDown('KeyW') || input.isKeyDown('ArrowUp')) moveY -= 1;
  if (input.isKeyDown('KeyS') || input.isKeyDown('ArrowDown')) moveY += 1;

  if (moveX !== 0 || moveY !== 0) {
    const len = Math.hypot(moveX, moveY);
    moveX /= len;
    moveY /= len;

    player.x += moveX * player.speed * dt;
    player.y += moveY * player.speed * dt;
    player.angle = Math.atan2(moveY, moveX);
  }

  const walls = getWallRects(width, height);
  for (const wall of walls) {
    resolveCircleRect(player, wall);
  }

  for (const eddy of getActiveEddies(width, height)) {
    if (eddy.isClosed) {
      resolveCircleCircle(player, eddy);
    }
  }
}

export function drawCove(ctx, width, height, isSolved = false) {
  // Tidepool water gradient
  const waterGrad = ctx.createLinearGradient(0, 0, width, height);
  waterGrad.addColorStop(0, '#092030');
  waterGrad.addColorStop(0.5, '#0d2b3e');
  waterGrad.addColorStop(1, '#081a28');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient water caustics/ripples
  ctx.save();
  ctx.strokeStyle = 'rgba(79, 195, 247, 0.06)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const r = 80 + i * 70 + Math.sin(tideTime * 0.9 + i) * 10;
    ctx.beginPath();
    ctx.arc(width * 0.5, height * 0.5, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Cove cliffs and beveled rocks
  const walls = getWallRects(width, height);
  for (const wall of walls) {
    ctx.fillStyle = '#3b4248';
    ctx.fillRect(wall.x, wall.y, wall.w, wall.h);

    ctx.strokeStyle = '#525b63';
    ctx.lineWidth = 2;
    ctx.strokeRect(wall.x + 1, wall.y + 1, Math.max(0, wall.w - 2), Math.max(0, wall.h - 2));
  }

  // Moon-tide eddies (detection zone ring + body)
  for (const eddy of getActiveEddies(width, height)) {
    ctx.save();
    if (eddy.isClosed) {
      ctx.beginPath();
      ctx.arc(eddy.x, eddy.y, eddy.radius + 70, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 138, 101, 0.35)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.beginPath();
    ctx.arc(eddy.x, eddy.y, eddy.radius, 0, Math.PI * 2);
    ctx.fillStyle = eddy.isClosed
      ? 'rgba(38, 198, 218, 0.42)'
      : 'rgba(38, 198, 218, 0.14)';
    ctx.fill();

    ctx.strokeStyle = eddy.isClosed ? '#4dd0e1' : 'rgba(77, 208, 225, 0.35)';
    ctx.lineWidth = eddy.isClosed ? 3 : 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // Exit gate on the right wall (opens when solved)
  const exit = getExitRect(width, height);
  ctx.save();
  if (isSolved) {
    ctx.shadowColor = '#66bb6a';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#66bb6a';
  } else {
    ctx.fillStyle = '#546e7a';
  }
  ctx.fillRect(exit.x, exit.y, exit.w, exit.h);
  ctx.restore();

  // Alert meter (top-right)
  ctx.save();
  const barW = 180;
  const barH = 16;
  const barX = width - barW - 40;
  const barY = 42;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(barX - 4, barY - 4, barW + 8, barH + 8);
  ctx.fillStyle = alertLevel > 0.7 ? '#ef5350' : '#ffa726';
  ctx.fillRect(barX, barY, barW * alertLevel, barH);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(barX, barY, barW, barH);
  ctx.restore();
}

export function drawPlayer(ctx) {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);

  // Diver body
  ctx.fillStyle = '#29b6f6';
  ctx.beginPath();
  ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e1f5fe';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Visor facing movement direction
  ctx.fillStyle = '#fff59d';
  ctx.beginPath();
  ctx.arc(player.radius * 0.45, 0, player.radius * 0.36, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.fill();

  ctx.restore();
}
