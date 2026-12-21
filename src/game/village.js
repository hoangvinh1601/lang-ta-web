// Village map (1975–2000 countryside): who stands where, how they move, what they say, what they open.
// Pure data + maths so it runs in tests and in both clients. World units are metres.
export const RADIUS = 30;          // walkable island
export const SPAWN = { x: 0, z: 18, face: Math.PI }; // inside the gate, so the camera is not behind it
export const TALK_RANGE = 4;
export const SPEED = 5;

// move: still | line (a <-> b) | loop (circle). action: caro opens the game menu.
export const NPCS = [
  { id: 'ti-lem', name: 'Tí Lém', look: { shirt: 0x3fae4f, hat: 'none' }, move: { type: 'still', x: -4, z: -6 }, action: 'caro',
    lines: ['Ê, làm ván caro không? Chơi bàn giấy hay ra sân đối kháng đều được!'] },
  { id: 'ba-nam', name: 'Bà Năm', look: { shirt: 0x8e5aa8, hair: 0xdddddd }, move: { type: 'still', x: 15, z: -9 }, action: 'soon',
    lines: ['Ô ăn quan dưới gốc đa nè cháu. Bà đang dọn sân, mai mốt chơi nghen.'] },
  { id: 'ong-bay', name: 'Ông Bảy', look: { shirt: 0x6d5a3d, hat: 'la' }, move: { type: 'line', ax: -22, az: -12, bx: -22, bz: 10, speed: 0.9 }, buffalo: true,
    lines: ['Trâu ơi ta bảo trâu này, trâu ra ngoài ruộng trâu cày với ta.', 'Mùa này lúa trổ đều lắm con.'] },
  { id: 'be-sen', name: 'Bé Sen', look: { shirt: 0xff8fb1, hat: 'none' }, move: { type: 'still', x: -6, z: 6 }, jump: true,
    lines: ['Nhảy dây với tụi em hông? Tới số mười là thắng!'] },
  { id: 'cu-teo', name: 'Cu Tèo', look: { shirt: 0xffd54a, hat: 'none' }, move: { type: 'still', x: 7, z: 8 }, kite: true,
    lines: ['Diều em bay cao chưa nè! Gió chiều nay mát rượi.'] },
  { id: 'be-na', name: 'Bé Na', look: { shirt: 0x4cc3e8, hat: 'la' }, move: { type: 'still', x: 13.5, z: 13 }, fishing: true,
    lines: ['Suỵt, nói nhỏ thôi, cá sắp cắn câu rồi.'] },
  { id: 'co-hai', name: 'Cô Hai', look: { shirt: 0xf2f2f2, pants: 0x222222, hat: 'la' }, move: { type: 'line', ax: 2, az: 20, bx: 2, bz: -2, speed: 1.1 }, carryPole: true,
    lines: ['Ai mua bánh bò, bánh da lợn hông? Ngọt lắm nè!'] },
  { id: 'chu-tu', name: 'Chú Tư', look: { shirt: 0x2f6f9e, hat: 'coi' }, move: { type: 'loop', cx: 0, cz: 0, r: 26, speed: 3 }, bicycle: true,
    lines: ['Kính coong! Tránh đường cho chú qua nha!'] },
  { id: 'tun', name: 'Tũn', look: { shirt: 0xeb4b3d, hat: 'none', scale: 0.85 }, move: { type: 'loop', cx: 5, cz: -1, r: 3, speed: 2.6 }, dogChase: true,
    lines: ['Đuổi bắt nè! Chạy lẹ lên!'] },
];

export const ANNOUNCEMENTS = [
  'A lô a lô! Chiều nay bà con ra sân đình xem đấu caro nghen!',
  'Loa phường thông báo: tối nay có chiếu phim ngoài sân kho.',
  'Bà con nhớ tưới rau, phơi lúa cho kịp nắng nghen!',
];
export const LOA = { x: -6, z: -14 };

// Round obstacles the player walks around: houses, đình, banyan, pond, loa pole.
export const OBSTACLES = [
  { x: 0, z: -18, r: 5 }, { x: 15, z: -11, r: 2.2 }, { x: 14, z: 16, r: 4.2 }, { x: LOA.x, z: LOA.z, r: 0.5 },
  { x: -12, z: 16, r: 2.6 }, { x: 12, z: 2, r: 2.6 }, { x: -12, z: -2, r: 2.6 }, { x: 20, z: -2, r: 2.6 },
];

export function npcPos(npc, t) {
  const m = npc.move;
  if (m.type === 'still') return { x: m.x, z: m.z, face: 0 };
  if (m.type === 'loop') {
    const a = (t * m.speed) / m.r;
    return { x: m.cx + Math.cos(a) * m.r, z: m.cz + Math.sin(a) * m.r, face: Math.atan2(-Math.sin(a), Math.cos(a)) };
  }
  const len = Math.hypot(m.bx - m.ax, m.bz - m.az), d = (t * m.speed) % (2 * len), k = d < len ? d / len : 2 - d / len;
  const dir = d < len ? 1 : -1;
  return { x: m.ax + (m.bx - m.ax) * k, z: m.az + (m.bz - m.az) * k, face: Math.atan2((m.bx - m.ax) * dir, (m.bz - m.az) * dir) };
}

export function stepPlayer(p, mx, mz, dt) {
  const len = Math.hypot(mx, mz);
  if (len < 0.05) return p;
  if (len > 1) { mx /= len; mz /= len; }
  let x = p.x + mx * SPEED * dt, z = p.z + mz * SPEED * dt;
  for (const o of OBSTACLES) {
    const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), min = o.r + 0.4;
    if (d < min && d > 0) { x = o.x + (dx / d) * min; z = o.z + (dz / d) * min; }
  }
  const d = Math.hypot(x, z);
  if (d > RADIUS) { x *= RADIUS / d; z *= RADIUS / d; }
  return { x, z, face: Math.atan2(mx, mz) };
}

export function nearestNpc(p, t) {
  let best = null, bd = TALK_RANGE;
  for (const n of NPCS) {
    const q = npcPos(n, t), d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}
