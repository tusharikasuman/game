// Simple platformer physics. Every solid is a circle (r) or a box (hw, hd) seen from
// above, with a flat top, or a height function for things you can only land on.
const RADIUS = 0.36, TALL = 1.1, STEP = 0.38, GRAVITY = 27;
export const SPEED = 6.8, JUMP = 10.4;

const over = (s, x, z, pad) => (s.r !== undefined
  ? (x - s.x) ** 2 + (z - s.z) ** 2 < (s.r + pad) ** 2
  : Math.abs(x - s.x) < s.hw + pad && Math.abs(z - s.z) < s.hd + pad);
const topOf = (s, x, z) => (s.height ? s.height(x - s.x, z - s.z) : s.top);

export function groundAt(solids, x, y, z) {
  let best = null, top = -Infinity;
  for (const s of solids) {
    if (!over(s, x, z, s.land ? 0 : 0.12)) continue;
    const h = topOf(s, x, z);
    if (h <= y + STEP && h > top) { top = h; best = s; }
  }
  return { solid: best, top };
}

// Moves the body by dt. Returns what happened: { landed, bounced }
export function move(b, solids, wishX, wishZ, dt) {
  const grip = (b.grounded ? 14 : 7) * dt;
  b.vx += (wishX * SPEED - b.vx) * Math.min(1, grip);
  b.vz += (wishZ * SPEED - b.vz) * Math.min(1, grip);
  // Fall faster than you rise, and shorter hops when jump is let go early
  const heavy = b.vy < 0 ? 1.25 : b.jumping && !b.held ? 2.1 : 1;
  b.vy = Math.max(-24, b.vy - GRAVITY * heavy * dt);
  const was = b.y;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;

  for (const s of solids) {
    if (s.land || s.height || !over(s, b.x, b.z, RADIUS)) continue;
    if (b.y >= s.top - STEP || b.y + TALL <= (s.bottom ?? -99)) continue;
    if (was >= s.top - 0.02) continue; // coming down on it, so let it catch you
    let dx = b.x - s.x, dz = b.z - s.z;
    if (s.r !== undefined) {
      const d = Math.hypot(dx, dz) || 0.001, k = (s.r + RADIUS) / d;
      b.x = s.x + dx * k; b.z = s.z + dz * k;
    } else {
      const px = s.hw + RADIUS - Math.abs(dx), pz = s.hd + RADIUS - Math.abs(dz);
      if (px < pz) b.x += Math.sign(dx || 1) * px; else b.z += Math.sign(dz || 1) * pz;
    }
  }

  const { solid, top } = groundAt(solids, b.x, Math.max(b.y, was), b.z);
  const event = {};
  if (solid && b.vy <= 0 && (b.y <= top || (b.grounded && b.y - top < 0.3))) {
    if (solid.bounce) {
      b.y = top; event.bounced = solid;
      b.vy = solid.bounce; b.grounded = b.jumping = false;
      return event;
    }
    if (!b.grounded) event.landed = -b.vy;
    b.y = top; b.vy = 0; b.grounded = true; b.jumping = false; b.on = solid;
  } else b.grounded = false;
  return event;
}
