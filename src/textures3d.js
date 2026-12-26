import * as THREE from 'three';

const texCache = new Map();

function makeCanvasTex(key, size, drawFn, repeatX = 1, repeatY = 1) {
  const fullKey = `${key}:${repeatX}:${repeatY}`;
  if (texCache.has(fullKey)) return texCache.get(fullKey);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  texCache.set(fullKey, tex);
  return tex;
}

export function getGroundTexture(biome, repeatX = 1, repeatY = 1) {
  if (biome === 'hospital') {
    return makeCanvasTex('floor_hosp2', 128, (ctx, s) => {
      ctx.fillStyle = '#edf8f6';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#d7efe9';
      ctx.fillRect(0, 0, s / 2, s / 2);
      ctx.fillRect(s / 2, s / 2, s / 2, s / 2);
      ctx.strokeStyle = '#c5e2dc';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, s, s);
    }, repeatX, repeatY);
  }
  if (biome === 'lab' || biome === 'gym1' || biome === 'gym2' || biome === 'shop') {
    return makeCanvasTex(`floor2_${biome}`, 128, (ctx, s) => {
      const a = biome === 'gym1' ? '#f7edd9' : biome === 'gym2' ? '#e1eaf5' : biome === 'shop' ? '#eef2ff' : '#e6dfd1';
      const b = biome === 'gym1' ? '#eadac0' : biome === 'gym2' ? '#cfddf0' : biome === 'shop' ? '#dbe4ff' : '#d6cebe';
      ctx.fillStyle = a;
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = b;
      ctx.fillRect(0, 0, s / 2, s / 2);
      ctx.fillRect(s / 2, s / 2, s / 2, s / 2);
    }, repeatX, repeatY);
  }

  const BIOME_PALETTES = {
    woods: ['#367d3d', '#2c6832', '#48984f'],
    summit: ['#587054', '#495e45', '#6d8a67'],
    meadow: ['#6ec254', '#58ab40', '#86d66b'],
    snow: ['#dbeafe', '#bfdbfe', '#f8fafc'],
    volcanic: ['#57534e', '#44403c', '#78716c'],
    desert: ['#eab308', '#ca8a04', '#fde047'],
    cyber: ['#334155', '#1e293b', '#38bdf8'],
    night: ['#312e81', '#1e1b4b', '#4f46e5'],
    tropical: ['#4ade80', '#22c55e', '#fde68a'],
    sakura: ['#86efac', '#4ade80', '#f9a8d4'],
    industrial: ['#64748b', '#475569', '#94a3b8'],
    canyon: ['#7c2d12', '#5c210e', '#9a3412'],
    royal: ['#52b788', '#40916c', '#74c69d'],
    sky: ['#7dd3fc', '#38bdf8', '#e0f2fe'],
    apex: ['#4c1d95', '#3b0764', '#a855f7'],
    coastal: ['#60b868', '#4ea356', '#facc15'],
  };
  const [grassBase, grassDark, grassLight] = BIOME_PALETTES[biome] || ['#58b34e', '#4a9e42', '#6ec963'];

  return makeCanvasTex(`grass2_${biome}`, 128, (ctx, s) => {
    ctx.fillStyle = grassBase;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 48; i += 1) {
      const x = (i * 31) % s;
      const y = (i * 53) % s;
      ctx.fillStyle = i % 2 === 0 ? grassDark : grassLight;
      ctx.fillRect(x, y, 5, 3);
      ctx.fillRect(x + 2, y - 3, 2, 4);
    }
  }, repeatX, repeatY);
}

export function getRoadTexture(indoor = false, roadStyle = 'cobble') {
  return makeCanvasTex(`road3_${indoor}_${roadStyle}`, 256, (ctx, s) => {
    if (indoor) {
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(0, 0, 14, s);
      ctx.fillRect(s - 14, 0, 14, s);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(14, 0, 6, s);
      ctx.fillRect(s - 20, 0, 6, s);
      return;
    }
    if (roadStyle === 'asphalt' || roadStyle === 'neon_asphalt') {
      ctx.fillStyle = roadStyle === 'neon_asphalt' ? '#1e293b' : '#334155';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = roadStyle === 'neon_asphalt' ? '#38bdf8' : '#facc15';
      ctx.fillRect(s / 2 - 5, 16, 10, 88);
      ctx.fillRect(s / 2 - 5, 144, 10, 88);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, 0, 12, s);
      ctx.fillRect(s - 12, 0, 12, s);
      return;
    }
    if (roadStyle === 'boardwalk') {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 32) {
        ctx.fillStyle = (y / 32) % 2 === 0 ? '#b45309' : '#a16207';
        ctx.fillRect(0, y + 2, s, 28);
      }
      return;
    }
    if (roadStyle === 'marble' || roadStyle === 'snow_cobble') {
      ctx.fillStyle = roadStyle === 'snow_cobble' ? '#e0f2fe' : '#f8fafc';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = roadStyle === 'snow_cobble' ? '#93c5fd' : '#eab308';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, s - 8, s - 8);
      return;
    }
    if (roadStyle === 'steel_grid' || roadStyle === 'basalt') {
      ctx.fillStyle = roadStyle === 'basalt' ? '#292524' : '#475569';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = roadStyle === 'basalt' ? '#ef4444' : '#94a3b8';
      ctx.lineWidth = 3;
      ctx.strokeRect(0, 0, s, s);
      return;
    }
    // Sandstone / Cobblestone
    const isSand = roadStyle === 'sandstone';
    ctx.fillStyle = isSand ? '#d97706' : '#cdb78a';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = isSand ? '#92400e' : '#9e885b';
    ctx.lineWidth = 3;
    const cell = s / 4;
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        const ox = r % 2 === 0 ? 0 : cell / 2;
        const shade = (r * 3 + c) % 3;
        ctx.fillStyle = isSand
          ? (shade === 0 ? '#fde68a' : '#fcd34d')
          : (shade === 0 ? '#dfd0ab' : shade === 1 ? '#d4c194' : '#c6b07f');
        ctx.fillRect((c * cell + ox) % s, r * cell, cell - 2, cell - 2);
        ctx.strokeRect((c * cell + ox) % s, r * cell, cell - 2, cell - 2);
      }
    }
  }, 1, 1);
}

export function getWallTexture(kind = 'house', repeatX = 1, repeatY = 1) {
  return makeCanvasTex(`wall3_${kind}`, 256, (ctx, s) => {
    if (kind === 'hospital') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#e2e8f0';
      for (let x = 0; x < s; x += 64) ctx.fillRect(x, 0, 2, s);
      for (let y = 0; y < s; y += 64) ctx.fillRect(0, y, s, 2);
      // Clean teal hospital stripe + stone plinth
      ctx.fillStyle = '#14b8a6';
      ctx.fillRect(0, s * 0.48, s, 14);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, s - 28, s, 28);
      return;
    }

    if (kind === 'gym') {
      // Dark architectural ashlar stone blocks
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 0, s, s);
      for (let r = 0; r < 8; r += 1) {
        const y = r * 32;
        const off = r % 2 === 0 ? 0 : 32;
        for (let c = 0; c < 4; c += 1) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#3f4f66' : '#364459';
          ctx.fillRect((c * 64 + off) % s, y + 1, 61, 29);
        }
      }
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(0, 14, s, 8);
      return;
    }

    if (kind === 'hall') {
      // Warm architectural terracotta brick
      ctx.fillStyle = '#d6c7b2'; // mortar
      ctx.fillRect(0, 0, s, s);
      for (let r = 0; r < 12; r += 1) {
        const y = r * 21.3;
        const off = r % 2 === 0 ? 0 : 21;
        for (let c = 0; c < 6; c += 1) {
          ctx.fillStyle = (r * 5 + c) % 3 === 0 ? '#b4533c' : (r + c) % 2 === 0 ? '#a1432d' : '#c25e46';
          ctx.fillRect((c * 42.6 + off) % s, y + 1, 39, 18);
        }
      }
      ctx.fillStyle = '#64748b';
      ctx.fillRect(0, s - 26, s, 26);
      return;
    }

    if (kind === 'shop') {
      ctx.fillStyle = '#eff6ff';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#dbeafe';
      for (let y = 0; y < s; y += 24) ctx.fillRect(0, y, s, 3);
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(0, 0, s, 18);
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, s - 24, s, 24);
      return;
    }

    if (kind === 'lab') {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      for (let y = 0; y < s; y += 64) {
        for (let x = 0; x < s; x += 64) {
          ctx.strokeRect(x, y, 64, 64);
        }
      }
      ctx.fillStyle = '#64748b';
      ctx.fillRect(0, s - 26, s, 26);
      return;
    }

    if (kind === 'indoor') {
      ctx.fillStyle = '#e9e2d0';
      ctx.fillRect(0, 0, s, s);
      // Wood wainscoting lower half
      ctx.fillStyle = '#8b5e3c';
      ctx.fillRect(0, s * 0.56, s, s * 0.44);
      ctx.fillStyle = '#6e472b';
      for (let x = 0; x < s; x += 32) ctx.fillRect(x, s * 0.56, 3, s * 0.44);
      ctx.fillStyle = '#4a2e1b';
      ctx.fillRect(0, s * 0.54, s, 8);
      return;
    }

    // Default 'house': realistic warm stucco + subtle timber trim & stone dado
    ctx.fillStyle = '#f5efe2';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 160; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(180, 160, 130, 0.14)' : 'rgba(255,255,255,0.22)';
      ctx.fillRect((i * 47) % s, (i * 83) % s, 6, 4);
    }
    ctx.fillStyle = '#785032'; // Top & mid wood beam
    ctx.fillRect(0, 0, s, 10);
    ctx.fillStyle = '#78716c'; // Stone base band
    ctx.fillRect(0, s - 32, s, 32);
    ctx.strokeStyle = '#57534e';
    ctx.lineWidth = 2;
    for (let x = 0; x < s; x += 42) ctx.strokeRect(x, s - 32, 42, 32);
  }, repeatX, repeatY);
}

export function getRoofTexture(colorHex, shingleHex, repeatX = 1, repeatY = 1) {
  return makeCanvasTex(`roof3_${colorHex}`, 256, (ctx, s) => {
    ctx.fillStyle = colorHex;
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const rh = s / rows;
    for (let r = 0; r < rows; r += 1) {
      const y = r * rh;
      ctx.fillStyle = shingleHex;
      ctx.fillRect(0, y + rh - 5, s, 5);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(0, y, s, 2);
      const off = r % 2 === 0 ? 0 : 24;
      ctx.fillStyle = shingleHex;
      for (let x = 0; x < s; x += 48) {
        ctx.fillRect((x + off) % s, y, 3, rh);
      }
    }
  }, repeatX, repeatY);
}

export function getBookshelfTexture() {
  return makeCanvasTex('bookshelf2', 128, (ctx, s) => {
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#4a2c16';
    ctx.fillRect(8, 10, s - 16, 48);
    ctx.fillRect(8, 68, s - 16, 48);
    const colors = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899'];
    for (let i = 0; i < 9; i += 1) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(12 + i * 11, 14, 9, 42);
      ctx.fillStyle = colors[(i + 3) % colors.length];
      ctx.fillRect(12 + i * 11, 72, 9, 42);
    }
  }, 1, 1);
}
