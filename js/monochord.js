import { playStringTone, playSolvedChime } from './audio.js';

const NODE_RADIUS = 12;
const BRIDGE_RADIUS = 10;
const BRIDGE_SPEED = 0.6; // normalized string units per second

export const RATIO_TARGETS = [
  { label: '1:1', value: 1.0 },
  { label: '2:1', value: 2.0 },
  { label: '3:2', value: 1.5 },
];
export const RATIO_TOLERANCE = 0.07;

export function getStringRatio() {
  const { t } = monochord.bridge;
  const longer = Math.max(t, 1 - t);
  const shorter = Math.min(t, 1 - t);
  return longer / shorter;
}

export function getMatchedTarget() {
  const ratio = getStringRatio();
  const target = getCurrentTarget();
  return Math.abs(ratio - target.value) <= RATIO_TOLERANCE ? target : null;
}

export const monochord = {
  baseA: { x: 240, y: 240 },
  baseB: { x: 520, y: 240 },
  nodeA: { x: 240, y: 240, radius: NODE_RADIUS },
  nodeB: { x: 520, y: 240, radius: NODE_RADIUS },
  nodeC: { x: 380, y: 340, radius: NODE_RADIUS },
  hasExtraNode: false,
  bridge: { t: 0.5, radius: BRIDGE_RADIUS },
  dragging: null,
  vibrationTime: 0,
  vibrationAmp: 0,
  temperatureTime: 0,
  temperatureScale: 1,
  wasMatched: false,
  toneCooldown: 0,
  level: 1,
};

export function getCurrentTarget() {
  const index = Math.max(0, Math.min(monochord.level - 1, RATIO_TARGETS.length - 1));
  return RATIO_TARGETS[index];
}

export function getBridgePosition() {
  const { nodeA, nodeB, bridge } = monochord;
  return {
    x: nodeA.x + (nodeB.x - nodeA.x) * bridge.t,
    y: nodeA.y + (nodeB.y - nodeA.y) * bridge.t,
  };
}

export function resetMonochord(width, height, level = 1) {
  monochord.baseA.x = width * 0.25;
  monochord.baseA.y = height * 0.5;
  monochord.baseB.x = width * 0.75;
  monochord.baseB.y = height * 0.5;
  monochord.nodeA.x = monochord.baseA.x;
  monochord.nodeA.y = monochord.baseA.y;
  monochord.nodeB.x = monochord.baseB.x;
  monochord.nodeB.y = monochord.baseB.y;
  monochord.nodeC.x = width * 0.5;
  monochord.nodeC.y = height * 0.32;
  monochord.hasExtraNode = level >= 2;
  monochord.bridge.t = 0.5;
  monochord.dragging = null;
  monochord.vibrationTime = 0;
  monochord.vibrationAmp = 0;
  monochord.temperatureTime = 0;
  monochord.temperatureScale = 1;
  monochord.wasMatched = false;
  monochord.toneCooldown = 0;
  monochord.level = level;
}

function isPointInNode(px, py, node) {
  return Math.hypot(px - node.x, py - node.y) <= node.radius + 6;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function updateMonochord(dt, input) {
  const { mouse } = input;
  const { nodeA, nodeB, bridge } = monochord;

  if (mouse.justPressed) {
    const bridgePos = getBridgePosition();
    if (isPointInNode(mouse.x, mouse.y, { ...bridgePos, radius: bridge.radius })) {
      monochord.dragging = bridge;
    } else if (isPointInNode(mouse.x, mouse.y, nodeA)) {
      monochord.dragging = nodeA;
    } else if (isPointInNode(mouse.x, mouse.y, nodeB)) {
      monochord.dragging = nodeB;
    }
  }

  if (mouse.down && monochord.dragging) {
    if (monochord.dragging === bridge) {
      const dx = nodeB.x - nodeA.x;
      const dy = nodeB.y - nodeA.y;
      const lenSq = dx * dx + dy * dy;
      if (lenSq > 0.0001) {
        const proj = ((mouse.x - nodeA.x) * dx + (mouse.y - nodeA.y) * dy) / lenSq;
        bridge.t = clamp(proj, 0.08, 0.92);
      }
    } else if (monochord.dragging === nodeA) {
      monochord.baseA.x = mouse.x;
      monochord.baseA.y = mouse.y;
    } else if (monochord.dragging === nodeB) {
      monochord.baseB.x = mouse.x;
      monochord.baseB.y = mouse.y;
    }
  }

  if (mouse.justReleased) {
    monochord.dragging = null;
  }

  monochord.toneCooldown = Math.max(0, monochord.toneCooldown - dt);

  // Keyboard bridge movement (Q/E or [ / ])
  let bridgeDir = 0;
  if (input.isKeyDown('KeyQ') || input.isKeyDown('BracketLeft')) bridgeDir -= 1;
  if (input.isKeyDown('KeyE') || input.isKeyDown('BracketRight')) bridgeDir += 1;
  if (bridgeDir !== 0) {
    bridge.t = clamp(bridge.t + bridgeDir * BRIDGE_SPEED * dt, 0.08, 0.92);
    monochord.vibrationAmp = Math.max(monochord.vibrationAmp, 6);
    if (monochord.toneCooldown <= 0) {
      playStringTone(getStringRatio());
      monochord.toneCooldown = 0.18;
    }
  }

  if (monochord.dragging === bridge) {
    monochord.vibrationAmp = Math.max(monochord.vibrationAmp, 5);
    if (monochord.toneCooldown <= 0) {
      playStringTone(getStringRatio());
      monochord.toneCooldown = 0.18;
    }
  }

  monochord.temperatureTime += dt;
  monochord.temperatureScale = 1 + 0.08 * Math.sin(monochord.temperatureTime * 0.8);

  const midX = (monochord.baseA.x + monochord.baseB.x) / 2;
  const midY = (monochord.baseA.y + monochord.baseB.y) / 2;
  nodeA.x = midX + (monochord.baseA.x - midX) * monochord.temperatureScale;
  nodeA.y = midY + (monochord.baseA.y - midY) * monochord.temperatureScale;
  nodeB.x = midX + (monochord.baseB.x - midX) * monochord.temperatureScale;
  nodeB.y = midY + (monochord.baseB.y - midY) * monochord.temperatureScale;

  monochord.vibrationTime += dt;
  const matched = getMatchedTarget();
  if (matched && !monochord.wasMatched) {
    playSolvedChime();
  }
  monochord.wasMatched = Boolean(matched);
  const targetAmp = matched ? 5 : 0;
  monochord.vibrationAmp += (targetAmp - monochord.vibrationAmp) * Math.min(1, dt * 6);
}

function drawVibratingSegment(ctx, p1, p2, amp, time, freqScale) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return;

  const nx = -dy / len;
  const ny = dx / len;
  const steps = 24;

  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const envelope = Math.sin(u * Math.PI);
    const wave = Math.sin(time * 28 * freqScale) * envelope * amp;
    const x = p1.x + dx * u + nx * wave;
    const y = p1.y + dy * u + ny * wave;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

export function drawMonochord(ctx) {
  const { nodeA, nodeB } = monochord;
  const bridgePos = getBridgePosition();
  const matched = getMatchedTarget();

  // Drawn vibrating string between the two nodes, divided at the bridge
  ctx.save();
  if (matched) {
    ctx.shadowColor = '#66bb6a';
    ctx.shadowBlur = 16;
  }
  ctx.strokeStyle = matched ? '#a5d6a7' : '#ffd54f';
  ctx.lineWidth = 3;
  drawVibratingSegment(ctx, nodeA, bridgePos, monochord.vibrationAmp, monochord.vibrationTime, 1.0);
  drawVibratingSegment(ctx, bridgePos, nodeB, monochord.vibrationAmp, monochord.vibrationTime, 1.35);

  // Draw all nodes
  const nodes = monochord.hasExtraNode ? [nodeA, nodeB, monochord.nodeC] : [nodeA, nodeB];
  for (const node of nodes) {
    ctx.fillStyle = node === monochord.dragging ? '#fff59d' : '#ffb300';
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Draw the movable bridge
  ctx.fillStyle = matched ? '#66bb6a' : monochord.dragging === monochord.bridge ? '#80deea' : '#26c6da';
  ctx.beginPath();
  ctx.arc(bridgePos.x, bridgePos.y, monochord.bridge.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // HUD with current ratio, target, and level
  const ratio = getStringRatio();
  const target = getCurrentTarget();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(36, 36, 460, 36);

  ctx.fillStyle = matched ? '#a5d6a7' : '#ffffff';
  ctx.font = '16px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const status = matched ? ' [MATCHED]' : '';
  ctx.fillText(
    `Level ${monochord.level}/${RATIO_TARGETS.length}  |  Target: ${target.label}  |  Ratio: ${ratio.toFixed(2)}:1${status}`,
    48,
    54
  );

  ctx.restore();
}
