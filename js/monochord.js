const NODE_RADIUS = 12;

export const monochord = {
  nodeA: { x: 240, y: 240, radius: NODE_RADIUS },
  nodeB: { x: 520, y: 240, radius: NODE_RADIUS },
  dragging: null,
};

export function resetMonochord(width, height) {
  monochord.nodeA.x = width * 0.3;
  monochord.nodeA.y = height * 0.5;
  monochord.nodeB.x = width * 0.7;
  monochord.nodeB.y = height * 0.5;
  monochord.dragging = null;
}

function isPointInNode(px, py, node) {
  return Math.hypot(px - node.x, py - node.y) <= node.radius + 6;
}

export function updateMonochord(input) {
  const { mouse } = input;

  if (mouse.justPressed) {
    if (isPointInNode(mouse.x, mouse.y, monochord.nodeA)) {
      monochord.dragging = monochord.nodeA;
    } else if (isPointInNode(mouse.x, mouse.y, monochord.nodeB)) {
      monochord.dragging = monochord.nodeB;
    }
  }

  if (mouse.down && monochord.dragging) {
    monochord.dragging.x = mouse.x;
    monochord.dragging.y = mouse.y;
  }

  if (mouse.justReleased) {
    monochord.dragging = null;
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
  ctx.restore();
}
