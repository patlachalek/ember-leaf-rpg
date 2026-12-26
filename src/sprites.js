import { SPECIES } from './data.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function drawPixelMatrix(ctx, matrix, palette, x, y, scale = 1) {
  for (let row = 0; row < matrix.length; row += 1) {
    const line = matrix[row];
    for (let col = 0; col < line.length; col += 1) {
      const code = line[col];
      if (code === '0' || code === '.') continue;
      const color = palette[code];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x + col * scale, y + row * scale, scale, scale);
    }
  }
}

export function createSpriteCache() {
  const monsters = {};
  for (const [id, sp] of Object.entries(SPECIES)) {
    const scale = sp.sprite.length >= 24 ? 2 : 3;
    const size = sp.sprite.length * scale;

    const front = makeCanvas(size, size);
    drawPixelMatrix(front.getContext('2d'), sp.sprite, sp.palette, 0, 0, scale);

    const back = makeCanvas(size, size);
    const bctx = back.getContext('2d');
    bctx.save();
    bctx.translate(size, 0);
    bctx.scale(-1, 1);
    drawPixelMatrix(bctx, sp.sprite, sp.palette, 0, 0, scale);
    bctx.restore();

    const iconSize = sp.sprite.length;
    const icon = makeCanvas(iconSize, iconSize);
    drawPixelMatrix(icon.getContext('2d'), sp.sprite, sp.palette, 0, 0, 1);

    const iconRight = makeCanvas(iconSize, iconSize);
    const irctx = iconRight.getContext('2d');
    irctx.save();
    irctx.translate(iconSize, 0);
    irctx.scale(-1, 1);
    drawPixelMatrix(irctx, sp.sprite, sp.palette, 0, 0, 1);
    irctx.restore();

    const entry = { front, back, icon, iconRight, size, hdLoaded: false };
    monsters[id] = entry;

    if (typeof Image !== 'undefined') {
      const img = new Image();
      img.onload = () => {
        const hd = makeCanvas(160, 160);
        const hctx = hd.getContext('2d');
        hctx.imageSmoothingEnabled = true;
        hctx.drawImage(img, 0, 0, 160, 160);

        const hdFlip = makeCanvas(160, 160);
        const hfctx = hdFlip.getContext('2d');
        hfctx.imageSmoothingEnabled = true;
        hfctx.save();
        hfctx.translate(160, 0);
        hfctx.scale(-1, 1);
        hfctx.drawImage(img, 0, 0, 160, 160);
        hfctx.restore();

        // In battle: enemy faces left (front), player faces right toward enemy (hdFlip)
        entry.front = hd;
        entry.back = hdFlip;
        entry.icon = hd;
        entry.iconRight = hdFlip;
        entry.size = 160;
        entry.hdLoaded = true;
      };
      img.src = `./assets/monsters/${id}.png`;
    }
  }

  return { monsters };
}

function tileAt(map, col, row) {
  if (row < 0 || row >= map.height || col < 0 || col >= map.width) return null;
  return map.rows[row][col];
}

function drawGroundBase(ctx, px, py, animTick, map, col, row) {
  if (map.indoor) {
    const checker = (col + row) % 2 === 0;
    ctx.fillStyle = checker ? '#e5dfd3' : '#ddd6c8';
    ctx.fillRect(px, py, 16, 16);
    ctx.fillStyle = '#c8bfae';
    ctx.fillRect(px, py + 15, 16, 1);
    ctx.fillRect(px + 15, py, 1, 16);
    return;
  }

  // Lush GBA grass with deterministic micro-texture
  ctx.fillStyle = '#6dc45f';
  ctx.fillRect(px, py, 16, 16);
  const hash = (col * 37 + row * 17) % 7;
  ctx.fillStyle = '#5eb351';
  if (hash < 3) {
    ctx.fillRect(px + 2 + hash * 3, py + 3, 2, 1);
    ctx.fillRect(px + 1, py + 4, 1, 1);
  }
  ctx.fillStyle = '#84d875';
  if (hash >= 3) {
    ctx.fillRect(px + 9, py + 11, 2, 1);
    ctx.fillRect(px + 10, py + 10, 1, 1);
  }
}

export function drawTile(ctx, tile, px, py, animTick, map, col = 0, row = 0) {
  drawGroundBase(ctx, px, py, animTick, map, col, row);

  const up = tileAt(map, col, row - 1);
  const down = tileAt(map, col, row + 1);
  const left = tileAt(map, col - 1, row);
  const right = tileAt(map, col + 1, row);

  switch (tile) {
    case ',': {
      ctx.fillStyle = '#ebd4a2';
      ctx.fillRect(px, py, 16, 16);
      // Soft path edge borders against grass
      ctx.fillStyle = '#cba86c';
      if (up !== ',' && up !== 'd' && up !== 'S') ctx.fillRect(px, py, 16, 1);
      if (down !== ',' && down !== 'S') ctx.fillRect(px, py + 15, 16, 1);
      if (left !== ',') ctx.fillRect(px, py, 1, 16);
      if (right !== ',') ctx.fillRect(px + 15, py, 1, 16);
      // Cobble speckles
      const pHash = (col * 13 + row * 29) % 5;
      ctx.fillStyle = '#d9be83';
      ctx.fillRect(px + 3 + pHash * 2, py + 4, 3, 2);
      ctx.fillRect(px + 10 - pHash, py + 11, 2, 2);
      ctx.fillStyle = '#f5e4bc';
      ctx.fillRect(px + 4 + pHash * 2, py + 4, 1, 1);
      break;
    }
    case 'f': {
      const sway = Math.floor(animTick / 22) % 2;
      const drawFlower = (fx, fy, petalColor) => {
        ctx.fillStyle = '#3f8a36';
        ctx.fillRect(fx + 1, fy + 3, 1, 2);
        ctx.fillStyle = petalColor;
        ctx.fillRect(fx, fy + 1, 3, 1);
        ctx.fillRect(fx + 1, fy, 1, 3);
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(fx + 1, fy + 1, 1, 1);
      };
      drawFlower(px + 3 + sway, py + 3, '#ef476f');
      drawFlower(px + 10 - sway, py + 9, '#ff9f1c');
      drawFlower(px + 4, py + 11, '#fff3b0');
      break;
    }
    case 'g': {
      ctx.fillStyle = '#3f8d38';
      ctx.fillRect(px, py, 16, 16);
      ctx.fillStyle = '#265c23';
      ctx.fillRect(px, py + 13, 16, 3);
      const wave = Math.floor(animTick / 26) % 2;
      for (let i = 0; i < 3; i += 1) {
        const bx = px + 2 + i * 5;
        // Back blades
        ctx.fillStyle = '#276624';
        ctx.fillRect(bx, py + 2, 3, 6);
        ctx.fillRect(bx + wave, py + 8, 3, 6);
        // Mid blades
        ctx.fillStyle = '#52b74a';
        ctx.fillRect(bx + 1, py + 2, 2, 5);
        ctx.fillRect(bx + 1 + wave, py + 8, 2, 5);
        // Sunlit tips
        ctx.fillStyle = '#9ce887';
        ctx.fillRect(bx + 1, py + 1, 1, 2);
        ctx.fillRect(bx + 1 + wave, py + 7, 1, 2);
      }
      break;
    }
    case 'T': {
      // Ground drop shadow
      ctx.fillStyle = 'rgba(13, 35, 22, 0.28)';
      ctx.fillRect(px + 2, py + 13, 12, 3);
      // Trunk
      ctx.fillStyle = '#52341c';
      ctx.fillRect(px + 5, py + 11, 6, 5);
      ctx.fillStyle = '#734b2a';
      ctx.fillRect(px + 6, py + 11, 3, 4);
      // Layered FireRed pine/oak canopy
      ctx.fillStyle = '#143625';
      ctx.fillRect(px + 2, py + 2, 12, 10);
      ctx.fillRect(px + 1, py + 4, 14, 7);
      ctx.fillStyle = '#22593d';
      ctx.fillRect(px + 2, py + 2, 12, 8);
      ctx.fillStyle = '#338056';
      ctx.fillRect(px + 3, py + 2, 10, 6);
      ctx.fillStyle = '#52ad74';
      ctx.fillRect(px + 4, py + 2, 7, 3);
      ctx.fillStyle = '#74c69d';
      ctx.fillRect(px + 5, py + 3, 3, 1);
      break;
    }
    case '~': {
      const shimmer = Math.floor(animTick / 18) % 3;
      ctx.fillStyle = '#2b7de9';
      ctx.fillRect(px, py, 16, 16);
      ctx.fillStyle = '#3a8ef6';
      ctx.fillRect(px + 1, py + 1, 14, 14);
      // Shoreline edges
      ctx.fillStyle = '#e5cf99';
      if (up !== '~') ctx.fillRect(px, py, 16, 2);
      if (down !== '~') ctx.fillRect(px, py + 14, 16, 2);
      if (left !== '~') ctx.fillRect(px, py, 2, 16);
      if (right !== '~') ctx.fillRect(px + 14, py, 2, 16);
      // Animated wave highlights
      ctx.fillStyle = '#90e0ef';
      ctx.fillRect(px + 3 + shimmer, py + 5, 5, 1);
      ctx.fillRect(px + 8 - shimmer, py + 10, 5, 1);
      ctx.fillStyle = '#caf0f8';
      ctx.fillRect(px + 4 + shimmer, py + 5, 2, 1);
      break;
    }
    case '_': {
      ctx.fillStyle = '#8b633c';
      ctx.fillRect(px, py + 9, 16, 2);
      ctx.fillStyle = '#5e4024';
      ctx.fillRect(px, py + 11, 16, 3);
      ctx.fillStyle = '#2f1f10';
      ctx.fillRect(px, py + 14, 16, 2);
      break;
    }
    case '#': {
      ctx.fillStyle = '#3b4559';
      ctx.fillRect(px, py, 16, 16);
      ctx.fillStyle = '#57657d';
      ctx.fillRect(px, py + 2, 16, 5);
      ctx.fillStyle = '#718096';
      ctx.fillRect(px, py + 2, 16, 1);
      ctx.fillStyle = '#262e3d';
      ctx.fillRect(px, py + 13, 16, 3);
      break;
    }
    case 'M': {
      const blink = Math.floor(animTick / 20) % 2;
      ctx.fillStyle = '#374151';
      ctx.fillRect(px + 1, py + 1, 14, 14);
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(px + 3, py + 3, 10, 7);
      ctx.fillStyle = '#bfdbfe';
      ctx.fillRect(px + 4, py + 4, 4, 2);
      ctx.fillRect(px + 4, py + 7, 7, 1);
      ctx.fillStyle = blink ? '#34d399' : '#10b981';
      ctx.fillRect(px + 3, py + 12, 3, 2);
      ctx.fillStyle = blink ? '#f87171' : '#ef4444';
      ctx.fillRect(px + 8, py + 12, 3, 2);
      break;
    }
    case 'B': {
      ctx.fillStyle = '#5c3a1e';
      ctx.fillRect(px + 1, py + 1, 14, 14);
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(px + 2, py + 2, 12, 12);
      ctx.fillStyle = '#4a2e16';
      ctx.fillRect(px + 2, py + 7, 12, 2);
      const colors = ['#e63946', '#457b9d', '#f4a261', '#52b788', '#e9c46a', '#9b5de5'];
      for (let i = 0; i < 4; i += 1) {
        ctx.fillStyle = colors[i];
        ctx.fillRect(px + 3 + i * 3, py + 3, 2, 4);
        ctx.fillStyle = colors[(i + 2) % 6];
        ctx.fillRect(px + 3 + i * 3, py + 9, 2, 4);
      }
      break;
    }
    case 'D': {
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(px + 1, py + 3, 14, 11);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(px + 2, py + 4, 12, 9);
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(px + 3, py + 5, 10, 1);
      break;
    }
    case 'r': {
      ctx.fillStyle = '#2b5594';
      ctx.fillRect(px, py, 16, 16);
      ctx.fillStyle = '#3b6eb5';
      ctx.fillRect(px, py + 2, 16, 5);
      ctx.fillStyle = '#6096de';
      ctx.fillRect(px, py + 3, 16, 2);
      ctx.fillStyle = '#1d3c6b';
      ctx.fillRect(px, py + 12, 16, 4);
      for (let sx = 0; sx < 16; sx += 4) {
        ctx.fillStyle = '#234982';
        ctx.fillRect(px + sx, py, 1, 14);
      }
      break;
    }
    case 'h': {
      ctx.fillStyle = '#b23b3b';
      ctx.fillRect(px, py, 16, 16);
      ctx.fillStyle = '#cf5252';
      ctx.fillRect(px, py + 2, 16, 5);
      ctx.fillStyle = '#e57c7c';
      ctx.fillRect(px, py + 3, 16, 2);
      ctx.fillStyle = '#7f2424';
      ctx.fillRect(px, py + 12, 16, 4);
      for (let sx = 0; sx < 16; sx += 4) {
        ctx.fillStyle = '#962e2e';
        ctx.fillRect(px + sx, py, 1, 14);
      }
      break;
    }
    case 'G': {
      ctx.fillStyle = '#b45309';
      ctx.fillRect(px, py, 16, 16);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(px, py + 2, 16, 5);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(px, py + 3, 16, 2);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(px, py + 12, 16, 4);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(px + 6, py + 6, 4, 4);
      break;
    }
    case 'C': {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(px, py, 16, 16);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(px + 1, py + 1, 14, 14);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(px + 6, py + 3, 4, 10);
      ctx.fillRect(px + 3, py + 6, 10, 4);
      break;
    }
    case 'b': {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(px + 2, py + 1, 12, 14);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(px + 2, py + 6, 12, 9);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px + 4, py + 2, 8, 3);
      break;
    }
    case 'P': {
      ctx.fillStyle = '#475569';
      ctx.fillRect(px + 2, py + 1, 12, 14);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(px + 3, py + 2, 10, 11);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(px + 5, py + 4, 6, 5);
      ctx.fillStyle = '#334155';
      ctx.fillRect(px + 2, py + 13, 12, 2);
      break;
    }
    case 'w': {
      ctx.fillStyle = '#f5efe4';
      ctx.fillRect(px, py, 16, 16);
      if (up === 'r' || up === 'h') {
        ctx.fillStyle = '#cfc5b4';
        ctx.fillRect(px, py, 16, 2);
      }
      // Paned window
      ctx.fillStyle = '#334155';
      ctx.fillRect(px + 3, py + 4, 10, 7);
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(px + 4, py + 5, 8, 5);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(px + 5, py + 5, 2, 2);
      ctx.fillStyle = '#f5efe4';
      ctx.fillRect(px + 7, py + 5, 2, 5);
      // Stone foundation
      ctx.fillStyle = '#64748b';
      ctx.fillRect(px, py + 14, 16, 2);
      break;
    }
    case 'd':
    case 'x': {
      ctx.fillStyle = '#f5efe4';
      ctx.fillRect(px, py, 16, 16);
      ctx.fillStyle = '#4a301d';
      ctx.fillRect(px + 3, py + 2, 10, 14);
      ctx.fillStyle = tile === 'd' ? '#475569' : '#8b5e3c';
      ctx.fillRect(px + 4, py + 3, 8, 12);
      ctx.fillStyle = tile === 'd' ? '#93c5fd' : '#a9744f';
      ctx.fillRect(px + 5, py + 4, 6, 5);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(px + 10, py + 10, 2, 2);
      break;
    }
    case 'S': {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(px + 3, py + 13, 10, 2);
      ctx.fillStyle = '#5c3d28';
      ctx.fillRect(px + 7, py + 10, 2, 5);
      ctx.fillStyle = '#8b5a2b';
      ctx.fillRect(px + 2, py + 3, 12, 8);
      ctx.fillStyle = '#d4a373';
      ctx.fillRect(px + 3, py + 4, 10, 6);
      ctx.fillStyle = '#5c4033';
      ctx.fillRect(px + 4, py + 5, 8, 1);
      ctx.fillRect(px + 4, py + 7, 6, 1);
      break;
    }
    case 'H': {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(px + 1, py + 1, 14, 14);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(px + 2, py + 2, 12, 11);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(px + 6, py + 3, 4, 9);
      ctx.fillRect(px + 4, py + 5, 8, 5);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(px + 1, py + 13, 14, 2);
      break;
    }
    case '1':
    case '2':
    case '3': {
      ctx.fillStyle = '#7f4f24';
      ctx.fillRect(px, py + 2, 16, 13);
      ctx.fillStyle = '#ddb892';
      ctx.fillRect(px + 1, py + 3, 14, 10);
      const topColor = tile === '1' ? '#ef4444' : tile === '2' ? '#3b82f6' : '#22c55e';
      const pulse = Math.floor(animTick / 20) % 2;
      if (pulse) {
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(px + 3, py + 3, 10, 10);
      }
      ctx.fillStyle = '#111827';
      ctx.fillRect(px + 4, py + 4, 8, 8);
      ctx.fillStyle = topColor;
      ctx.fillRect(px + 5, py + 5, 6, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(px + 5, py + 8, 6, 3);
      ctx.fillRect(px + 6, py + 5, 1, 1);
      ctx.fillStyle = '#111827';
      ctx.fillRect(px + 7, py + 7, 2, 2);
      break;
    }
    default:
      break;
  }
}

export function drawPickupOrb(ctx, px, py) {
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(px + 4, py + 12, 8, 2);
  ctx.fillStyle = '#111827';
  ctx.fillRect(px + 4, py + 4, 8, 8);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(px + 5, py + 5, 6, 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(px + 5, py + 8, 6, 3);
  ctx.fillRect(px + 6, py + 5, 1, 1);
  ctx.fillStyle = '#111827';
  ctx.fillRect(px + 7, py + 7, 2, 2);
}

const CHARACTER_COLORS = {
  player: { hat: '#dc2626', trim: '#f8fafc', hair: '#1e293b', skin: '#ffcf9e', shirt: '#ef4444', accent: '#1d4ed8', pants: '#1e293b' },
  professor: { hat: '#cbd5e1', trim: '#94a3b8', hair: '#94a3b8', skin: '#ffcf9e', shirt: '#f8fafc', accent: '#334155', pants: '#475569' },
  nurse: { hat: '#f472b6', trim: '#ffffff', hair: '#ec4899', skin: '#ffcf9e', shirt: '#fbcfe8', accent: '#ef4444', pants: '#f8fafc' },
  trainer: { hat: '#0d9488', trim: '#facc15', hair: '#3b261d', skin: '#f4c095', shirt: '#0f766e', accent: '#f59e0b', pants: '#1e3a8a' },
  peer: { hat: '#2563eb', trim: '#ffffff', hair: '#1e293b', skin: '#ffcf9e', shirt: '#3b82f6', accent: '#facc15', pants: '#0f172a' },
  leader: { hat: '#7c3aed', trim: '#facc15', hair: '#1e1b4b', skin: '#ffcf9e', shirt: '#5b21b6', accent: '#facc15', pants: '#0f172a' },
  doctor: { hat: '#38bdf8', trim: '#ffffff', hair: '#475569', skin: '#ffcf9e', shirt: '#f8fafc', accent: '#0ea5e9', pants: '#334155' },
  eclipse: { hat: '#1e1b4b', trim: '#ef4444', hair: '#111827', skin: '#f5d0b5', shirt: '#1f2937', accent: '#dc2626', pants: '#090d16' },
  lass: { hat: '#f59e0b', trim: '#fef3c7', hair: '#78350f', skin: '#ffcf9e', shirt: '#fde047', accent: '#ec4899', pants: '#3b82f6' },
};

export function drawCharacter(ctx, role, dir, stepFrame, px, py) {
  const c = CHARACTER_COLORS[role] || CHARACTER_COLORS.lass;
  const bob = stepFrame % 2 === 1 ? -1 : 0;

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(px + 3, py + 13, 10, 3);

  // Shoes & animated legs
  ctx.fillStyle = c.pants;
  if (stepFrame === 1) {
    ctx.fillRect(px + 4, py + 11, 3, 3);
    ctx.fillRect(px + 9, py + 10, 3, 3);
    ctx.fillStyle = '#111827';
    ctx.fillRect(px + 4, py + 14, 3, 1);
  } else if (stepFrame === 3) {
    ctx.fillRect(px + 4, py + 10, 3, 3);
    ctx.fillRect(px + 9, py + 11, 3, 3);
    ctx.fillStyle = '#111827';
    ctx.fillRect(px + 9, py + 14, 3, 1);
  } else {
    ctx.fillRect(px + 4, py + 11, 3, 3);
    ctx.fillRect(px + 9, py + 11, 3, 3);
    ctx.fillStyle = '#111827';
    ctx.fillRect(px + 4, py + 14, 3, 1);
    ctx.fillRect(px + 9, py + 14, 3, 1);
  }

  // Outlined torso / jacket
  ctx.fillStyle = '#111827';
  ctx.fillRect(px + 3, py + 7 + bob, 10, 5);
  ctx.fillStyle = c.shirt;
  ctx.fillRect(px + 4, py + 7 + bob, 8, 4);
  // Vest / tie / lab coat lapel
  ctx.fillStyle = c.accent;
  ctx.fillRect(px + 7, py + 8 + bob, 2, 3);

  // Arms swinging gently
  ctx.fillStyle = c.skin;
  const armOffset = stepFrame === 1 ? 1 : stepFrame === 3 ? -1 : 0;
  ctx.fillRect(px + 2, py + 8 + bob + armOffset, 1, 3);
  ctx.fillRect(px + 13, py + 8 + bob - armOffset, 1, 3);

  // Head outline & face
  ctx.fillStyle = '#111827';
  ctx.fillRect(px + 3, py + 1 + bob, 10, 6);
  ctx.fillStyle = c.skin;
  ctx.fillRect(px + 4, py + 2 + bob, 8, 5);

  // Hair / Hat
  if (role === 'professor') {
    ctx.fillStyle = c.hair;
    ctx.fillRect(px + 3, py + bob, 10, 3);
  } else {
    ctx.fillStyle = c.hat;
    ctx.fillRect(px + 3, py + bob, 10, 3);
    ctx.fillStyle = c.trim;
    ctx.fillRect(px + 5, py + 1 + bob, 6, 1);
    if (role === 'nurse') {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(px + 7, py + 1 + bob, 2, 1);
    }
  }

  if (dir === 'up') {
    ctx.fillStyle = c.hair;
    ctx.fillRect(px + 4, py + 2 + bob, 8, 5);
  } else if (dir === 'left') {
    ctx.fillStyle = '#111827';
    ctx.fillRect(px + 5, py + 4 + bob, 1, 2);
  } else if (dir === 'right') {
    ctx.fillStyle = '#111827';
    ctx.fillRect(px + 10, py + 4 + bob, 1, 2);
  } else {
    ctx.fillStyle = '#111827';
    ctx.fillRect(px + 5, py + 4 + bob, 1, 2);
    ctx.fillRect(px + 10, py + 4 + bob, 1, 2);
  }
}
