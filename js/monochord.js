const NODE_RADIUS = 12;
const BRIDGE_RADIUS = 10;
const BRIDGE_SPEED = 0.6; // normalized string units per second

export const RATIO_TARGETS = [
  { label: '1:1', value: 1.0 },
  { label: '2:1', value: 2.0 },
  { label: '3:2', value: 1.5 },
];
export const RATIO_TOLERANCE = 0.05;

export function getStringRatio() {
  const { t } = monochord.bridge;
  const longer = Math.max(t, 1 - t);
  const shorter = Math.min(t, 1 - t);
  return longer / shorter;
}

export function getMatchedTarget() {
  const ratio = getStringRatio();
  return RATIO_TARGETS.find((target) => Math.abs(ratio - target.value) <= RATIO_TOLERANCE) || null;
}

export const monochord = {
  nodeA: { x: 240, y: 240, radius: NODE_RADIUS },
  nodeB: { x: 520, y: 240, radius: NODE_RADIUS },
  bridge: { t: 0.5, radius: BRIDGE_RADIUS },
  dragging: null,
};

export function getBridgePosition() {
  const { nodeA, nodeB, bridge } = monochord;
  return {
    x: nodeA.x + (nodeB.x - nodeA.x) * bridge.t,
    y: nodeA.y + (nodeB.y - nodeA.y) * bridge.t,
  };
}

export function resetMonochord(width, height) {
  monochord.nodeA.x = width * 0.3;
  monochord.nodeA.y = height * 0.5;
  monochord.nodeB.x = width * 0.7;
  monochord.nodeB.y = height * 0.5;
  monochord.bridge.t = 0.5;
  monochord.dragging = null;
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
    } else {
      monochord.dragging.x = mouse.x;
      monochord.dragging.y = mouse.y;
    }
  }

  if (mouse.justReleased) {
    monochord.dragging = null;
  }

  // Keyboard bridge movement (Q/E or [ / ])
  let bridgeDir = 0;
  if (input.isKeyDown('KeyQ') || input.isKeyDown('BracketLeft')) bridgeDir -= 1;
  if (input.isKeyDown('KeyE') || input.isKeyDown('BracketRight')) bridgeDir += 1;
  if (bridgeDir !== 0) {
    bridge.t = clamp(bridge.t + bridgeDir * BRIDGE_SPEED * dt, 0.08, 0.92);
  }
}

export function drawMonochord(ctx) {
  const { nodeA, nodeB } = monochord;

  // Drawn string between the two nodes
  ctx.save();
  ctx.strokeStyle = '#ffd54f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(nodeA.x, nodeA.y);
  ctx.lineTo(nodeB.x, nodeB.y);
  ctx.stroke();

  // Draw both nodes
  for (const node of [nodeA, nodeB]) {
    ctx.fillStyle = node === monochord.dragging ? '#fff59d' : '#ffb300';
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Draw the movable bridge
  const bridgePos = getBridgePosition();
  const matched = getMatchedTarget();
  ctx.fillStyle = matched ? '#66bb6a' : monochord.dragging === monochord.bridge ? '#80deea' : '#26c6da';
  ctx.beginPath();
  ctx.arc(bridgePos.x, bridgePos.y, monochord.bridge.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Ratio HUD
  const ratio = getStringRatio();
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const targetText = matched ? `MATCH: ${matched.label}` : 'Targets: 1:1, 2:1, 3:2';
  ctx.fillText(`Ratio: ${ratio.toFixed(2)}:1  |  ${targetText}`, 40, 40);

  ctx.restore();
}
