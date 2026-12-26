import * as THREE from 'three';
import { SPECIES } from './data.js';

const faceTextureCache = new Map();
let toonGradientTex = null;
const outlineMatCache = new Map();

function getToonGradient() {
  if (toonGradientTex) return toonGradientTex;
  const tones = new Uint8Array([108, 170, 224, 255]);
  const tex = new THREE.DataTexture(tones, 4, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  toonGradientTex = tex;
  return tex;
}

function getOutlineMat(hex = 0x16111d) {
  if (outlineMatCache.has(hex)) return outlineMatCache.get(hex);
  const m = new THREE.MeshBasicMaterial({ color: hex, side: THREE.BackSide });
  outlineMatCache.set(hex, m);
  return m;
}

function toonMat(color, opts = {}) {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradient(),
    ...opts,
  });
}

function addCelMesh(parent, geo, mat, opts = {}) {
  const mesh = new THREE.Mesh(geo, mat);
  if (opts.pos) mesh.position.set(...opts.pos);
  if (opts.rot) mesh.rotation.set(...opts.rot);
  if (opts.scale) mesh.scale.set(...opts.scale);
  mesh.castShadow = opts.castShadow ?? true;
  mesh.receiveShadow = opts.receiveShadow ?? false;
  const outline = opts.outline ?? 0.045;
  if (outline > 0) {
    const shell = new THREE.Mesh(geo, getOutlineMat(opts.outlineColor ?? 0x16111d));
    shell.scale.setScalar(1 + outline);
    mesh.add(shell);
  }
  parent.add(mesh);
  return mesh;
}

/**
 * Draws an anime face centered on +Z of a SphereGeometry rotated -PI/2 around Y.
 * Because sphere equirectangular UVs stretch 2x wider horizontally near the equator,
 * eye centers are placed closer horizontally and drawn with a 0.56 X scale factor
 * so they project as crisp, proportional anime almond eyes without bulging sideways.
 */
function makeCharacterFaceTexture(role, skinColor, eyeColor, hairColor) {
  const key = `anime4:${role}:${skinColor}:${eyeColor}:${hairColor}`;
  if (faceTextureCache.has(key)) return faceTextureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 0, 512, 512);

  // Soft anime chin & forehead cel-tint
  const chinGrad = ctx.createLinearGradient(0, 290, 0, 390);
  chinGrad.addColorStop(0, 'rgba(0,0,0,0)');
  chinGrad.addColorStop(1, 'rgba(180, 90, 60, 0.14)');
  ctx.fillStyle = chinGrad;
  ctx.fillRect(160, 290, 192, 100);

  const isCool = role === 'leader' || role === 'eclipse' || role === 'professor';
  const isFeminine = role === 'nurse' || role === 'lass';

  const drawAnimeEye = (cx, cy, side) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(0.56, 1.0); // Compensate 2:1 spherical UV horizontal stretch

    // Expressive eyebrow
    ctx.strokeStyle = '#18141c';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const browSlope = isCool ? side * 5 : -side * 3;
    ctx.moveTo(-24, -40 + browSlope);
    ctx.quadraticCurveTo(0, -49, 25, -39 - browSlope);
    ctx.stroke();

    // Delicate double-eyelid crease
    ctx.strokeStyle = 'rgba(120, 62, 42, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-22, -26);
    ctx.quadraticCurveTo(0, -34, 22, -25);
    ctx.stroke();

    // Sclera (white of eye)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-25, -2);
    ctx.quadraticCurveTo(0, -28, 25, -2);
    ctx.quadraticCurveTo(0, 24, -25, -2);
    ctx.closePath();
    ctx.fill();

    // Top sclera shadow from upper lash
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.fillRect(-30, -30, 60, 18);

    // Anime gradient iris
    const irisGrad = ctx.createLinearGradient(0, -22, 0, 22);
    irisGrad.addColorStop(0, '#0f172a');
    irisGrad.addColorStop(0.38, eyeColor);
    irisGrad.addColorStop(1, '#ffffff');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(0, 1, 16, 21, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dark iris rim
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Deep pupil
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.ellipse(0, 1, 7.5, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glowing lower crescent inside iris
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Winged upper anime eyelash
    ctx.strokeStyle = '#110d18';
    ctx.lineWidth = isFeminine ? 8.5 : 7.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-26, 0);
    ctx.quadraticCurveTo(0, -30, 27, -2 + (isFeminine ? -3 : 0));
    ctx.stroke();

    if (isFeminine) {
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(24 * side, -3);
      ctx.lineTo(31 * side, -11);
      ctx.stroke();
    }

    // Subtle bottom lash line
    ctx.strokeStyle = 'rgba(30, 20, 35, 0.55)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-14, 17);
    ctx.quadraticCurveTo(0, 21, 14, 17);
    ctx.stroke();

    // Twin anime specular catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-6, -9, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(7, 8, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  // Eyes tightly framed near center X=256 (±28px on 512px)
  drawAnimeEye(226, 260, -1);
  drawAnimeEye(286, 260, 1);

  // Soft anime cheek blush + cute hash lines
  const drawBlush = (bx) => {
    ctx.save();
    ctx.translate(bx, 289);
    ctx.scale(0.56, 1.0);
    ctx.fillStyle = isFeminine ? 'rgba(244, 114, 182, 0.42)' : 'rgba(244, 114, 182, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.45)';
    ctx.lineWidth = 2.2;
    for (const dx of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.moveTo(dx - 2, 4);
      ctx.lineTo(dx + 3, -4);
      ctx.stroke();
    }
    ctx.restore();
  };
  drawBlush(212);
  drawBlush(300);

  // Minimalist anime shadow nose
  ctx.fillStyle = 'rgba(130, 60, 40, 0.55)';
  ctx.beginPath();
  ctx.moveTo(255, 282);
  ctx.lineTo(258, 290);
  ctx.lineTo(253, 290);
  ctx.closePath();
  ctx.fill();

  // Confident anime smile / smirk
  ctx.strokeStyle = '#6b2718';
  ctx.lineWidth = 3.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (isCool) {
    ctx.moveTo(246, 306);
    ctx.quadraticCurveTo(257, 311, 267, 302);
  } else {
    ctx.moveTo(244, 303);
    ctx.quadraticCurveTo(256, 315, 268, 303);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  faceTextureCache.set(key, tex);
  return tex;
}

function makeCreatureFaceTexture(baseHex, eyeHex, kind = 'cute', cheeksHex = null) {
  const key = `cre3:${baseHex}:${eyeHex}:${kind}:${cheeksHex}`;
  if (faceTextureCache.has(key)) return faceTextureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const drawEye = (cx, cy, side) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(0.56, 1.0);

    // Fierce brow ridge for fierce monsters
    if (kind === 'fierce') {
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-24, -26 - side * 8);
      ctx.lineTo(22, -18 + side * 8);
      ctx.stroke();
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    if (kind === 'fierce') {
      ctx.moveTo(-24, -10);
      ctx.quadraticCurveTo(0, -24, 24, 0);
      ctx.quadraticCurveTo(0, 26, -24, -10);
    } else {
      ctx.ellipse(0, 0, 22, 26, 0, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 5;
    ctx.stroke();

    const irisGrad = ctx.createLinearGradient(0, -18, 0, 18);
    irisGrad.addColorStop(0, '#090d16');
    irisGrad.addColorStop(0.45, eyeHex);
    irisGrad.addColorStop(1, '#fef08a');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.ellipse(0, 2, 14, 19, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.ellipse(0, 2, 7.5, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-5, -8, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(6, 8, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawEye(224, 250, -1);
  drawEye(288, 250, 1);

  if (cheeksHex) {
    for (const bx of [202, 310]) {
      ctx.save();
      ctx.translate(bx, 282);
      ctx.scale(0.56, 1.0);
      ctx.fillStyle = cheeksHex;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Cute nostrils + mouth
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.beginPath();
  ctx.arc(250, 275, 2.4, 0, Math.PI * 2);
  ctx.arc(262, 275, 2.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (kind === 'fierce') {
    ctx.moveTo(240, 294);
    ctx.lineTo(248, 299);
    ctx.lineTo(256, 294);
    ctx.lineTo(264, 299);
    ctx.lineTo(272, 294);
  } else {
    ctx.moveTo(242, 292);
    ctx.quadraticCurveTo(256, 306, 270, 292);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  faceTextureCache.set(key, tex);
  return tex;
}

const ROLE_STYLES = {
  player: {
    skin: '#ffe0c4',
    eye: '#2563eb',
    hat: '#dc2626',
    trim: '#ffffff',
    jacket: '#e11d48',
    inner: '#0f172a',
    pants: '#1e3a8a',
    shoe: '#dc2626',
    hair: '#1e293b',
    pack: '#7c2d12',
    hairStyle: 'spiky',
  },
  peer: {
    skin: '#ffe0c4',
    eye: '#0891b2',
    hat: '#2563eb',
    trim: '#facc15',
    jacket: '#1d4ed8',
    inner: '#f8fafc',
    pants: '#0f172a',
    shoe: '#2563eb',
    hair: '#312e81',
    pack: '#b45309',
    hairStyle: 'spiky',
  },
  professor: {
    skin: '#fbd1a2',
    eye: '#334155',
    hat: null,
    trim: '#cbd5e1',
    jacket: '#f8fafc',
    inner: '#7f1d1d',
    pants: '#475569',
    shoe: '#334155',
    hair: '#cbd5e1',
    pack: null,
    hairStyle: 'swept',
  },
  nurse: {
    skin: '#ffe4cf',
    eye: '#ec4899',
    hat: '#fbcfe8',
    trim: '#ef4444',
    jacket: '#f9a8d4',
    inner: '#ffffff',
    pants: '#f8fafc',
    shoe: '#ec4899',
    hair: '#f472b6',
    pack: null,
    hairStyle: 'long',
  },
  trainer: {
    skin: '#f6c8a0',
    eye: '#0f766e',
    hat: '#0f766e',
    trim: '#facc15',
    jacket: '#0d9488',
    inner: '#f8fafc',
    pants: '#1e293b',
    shoe: '#0f766e',
    hair: '#451a03',
    pack: '#78350f',
    hairStyle: 'spiky',
  },
  lass: {
    skin: '#ffe0c4',
    eye: '#d97706',
    hat: null,
    trim: '#fef08a',
    jacket: '#eab308',
    inner: '#ffffff',
    pants: '#2563eb',
    shoe: '#d97706',
    hair: '#92400e',
    pack: null,
    hairStyle: 'long',
  },
  leader: {
    skin: '#f7d5b9',
    eye: '#7c3aed',
    hat: null,
    trim: '#facc15',
    jacket: '#4c1d95',
    inner: '#1e1b4b',
    pants: '#0f172a',
    shoe: '#6d28d9',
    hair: '#5b21b6',
    pack: null,
    hairStyle: 'swept',
  },
  doctor: {
    skin: '#fbd4b4',
    eye: '#0284c7',
    hat: null,
    trim: '#0ea5e9',
    jacket: '#ffffff',
    inner: '#0284c7',
    pants: '#334155',
    shoe: '#1e293b',
    hair: '#334155',
    pack: null,
    hairStyle: 'swept',
  },
  eclipse: {
    skin: '#f3cbb2',
    eye: '#dc2626',
    hat: '#1e1b4b',
    trim: '#ef4444',
    jacket: '#18181b',
    inner: '#991b1b',
    pants: '#09090b',
    shoe: '#7f1d1d',
    hair: '#090d16',
    pack: '#450a0a',
    hairStyle: 'edgy',
  },
  shopkeeper: {
    skin: '#ffe0c2',
    eye: '#2563eb',
    hat: '#2563eb',
    trim: '#ffffff',
    jacket: '#2563eb',
    inner: '#ffffff',
    pants: '#1e293b',
    shoe: '#1d4ed8',
    hair: '#78350f',
    pack: null,
    hairStyle: 'spiky',
  },
  police: {
    skin: '#fbd4b4',
    eye: '#1d4ed8',
    hat: '#1e3a8a',
    trim: '#facc15',
    jacket: '#1e40af',
    inner: '#ffffff',
    pants: '#0f172a',
    shoe: '#111827',
    hair: '#1e293b',
    pack: null,
    hairStyle: 'swept',
  },
  fisherman: {
    skin: '#e8b48a',
    eye: '#0369a1',
    hat: '#b45309',
    trim: '#fde68a',
    jacket: '#0f766e',
    inner: '#f8fafc',
    pants: '#78350f',
    shoe: '#451a03',
    hair: '#451a03',
    pack: '#92400e',
    hairStyle: 'spiky',
  },
  cleaner: {
    skin: '#ffe0c4',
    eye: '#059669',
    hat: '#10b981',
    trim: '#ffffff',
    jacket: '#059669',
    inner: '#ecfdf5',
    pants: '#334155',
    shoe: '#1e293b',
    hair: '#3f3f46',
    pack: null,
    hairStyle: 'spiky',
  },
  construction: {
    skin: '#f3c39b',
    eye: '#b45309',
    hat: '#facc15',
    trim: '#ea580c',
    jacket: '#f97316',
    inner: '#f8fafc',
    pants: '#1e3a8a',
    shoe: '#78350f',
    hair: '#27272a',
    pack: '#78350f',
    hairStyle: 'spiky',
  },
  jogger: {
    skin: '#ffe4cf',
    eye: '#db2777',
    hat: null,
    trim: '#38bdf8',
    jacket: '#06b6d4',
    inner: '#ffffff',
    pants: '#1e293b',
    shoe: '#f43f5e',
    hair: '#7c2d12',
    pack: null,
    hairStyle: 'long',
  },
};

export function createCharacter3D(role = 'player') {
  const s = ROLE_STYLES[role] || ROLE_STYLES.trainer;
  const root = new THREE.Group();

  // Waist & Pelvis
  addCelMesh(root, new THREE.CylinderGeometry(0.145, 0.16, 0.14, 12), toonMat(s.pants), {
    pos: [0, 0.56, 0],
    outline: 0.04,
  });

  // Heroic V-Taper Upper Torso (Inner shirt)
  addCelMesh(root, new THREE.CylinderGeometry(0.19, 0.145, 0.36, 12), toonMat(s.inner), {
    pos: [0, 0.8, 0],
    scale: [1.05, 1, 0.82],
    outline: 0.04,
  });

  // Open Anime Jacket Flaps (Left & Right panels so inner shirt V shows cleanly!)
  for (const side of [-1, 1]) {
    addCelMesh(root, new THREE.BoxGeometry(0.145, 0.4, 0.25), toonMat(s.jacket), {
      pos: [side * 0.115, 0.78, -0.015],
      rot: [0, 0, side * -0.06],
      outline: 0.035,
    });
    // Jacket shoulder pad flare
    addCelMesh(root, new THREE.SphereGeometry(0.095, 10, 8), toonMat(s.jacket), {
      pos: [side * 0.22, 0.94, 0],
      scale: [1.0, 0.85, 0.95],
      outline: 0.04,
    });
  }

  // Jacket Back
  addCelMesh(root, new THREE.BoxGeometry(0.28, 0.4, 0.12), toonMat(s.jacket), {
    pos: [0, 0.78, -0.09],
    outline: 0.035,
  });

  // Raised Anime Collar around neck
  addCelMesh(
    root,
    new THREE.CylinderGeometry(0.14, 0.15, 0.09, 12, 1, false, Math.PI * 0.18, Math.PI * 1.64),
    toonMat(s.trim),
    {
      pos: [0, 0.98, 0],
      rot: [0, Math.PI, 0],
      outline: 0,
    },
  );

  // Waist Belt + Gold/Trim Buckle
  addCelMesh(root, new THREE.BoxGeometry(0.32, 0.055, 0.25), toonMat('#18181b'), {
    pos: [0, 0.61, 0],
    outline: 0.025,
  });
  addCelMesh(root, new THREE.BoxGeometry(0.09, 0.065, 0.04), toonMat(s.trim), {
    pos: [0, 0.61, 0.13],
    outline: 0,
  });

  // Professor / Leader coat tail OR Adventure Backpack
  if (role === 'leader') {
    addCelMesh(root, new THREE.BoxGeometry(0.4, 0.56, 0.05), toonMat(s.jacket), {
      pos: [0, 0.62, -0.17],
      rot: [0.18, 0, 0],
      outline: 0.035,
    });
  } else if (s.pack) {
    // Detailed multi-part backpack + shoulder straps
    addCelMesh(root, new THREE.BoxGeometry(0.3, 0.34, 0.16), toonMat(s.pack), {
      pos: [0, 0.8, -0.22],
      outline: 0.04,
    });
    addCelMesh(root, new THREE.BoxGeometry(0.31, 0.1, 0.17), toonMat(s.trim), {
      pos: [0, 0.95, -0.22],
      outline: 0.025,
    });
    addCelMesh(root, new THREE.CylinderGeometry(0.055, 0.055, 0.32, 10), toonMat(s.jacket), {
      pos: [0, 1.02, -0.22],
      rot: [0, 0, Math.PI / 2],
      outline: 0.03,
    });
  }

  // Neck joining torso and head
  addCelMesh(root, new THREE.CylinderGeometry(0.068, 0.082, 0.14, 10), toonMat(s.skin), {
    pos: [0, 1.04, 0],
    outline: 0.03,
  });

  // Sculpted Anime Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.32, 0);

  // Main face cranium (UV center +Z via -PI/2 rotation)
  const faceMat = toonMat('#ffffff', {
    map: makeCharacterFaceTexture(role, s.skin, s.eye, s.hair),
  });
  addCelMesh(headGroup, new THREE.SphereGeometry(0.27, 24, 18), faceMat, {
    rot: [0, -Math.PI / 2, 0],
    scale: [0.92, 1.02, 0.96],
    outline: 0.04,
  });

  // Sculpted Anime Jaw / Chin for realistic profile instead of round lollipop
  addCelMesh(headGroup, new THREE.SphereGeometry(0.18, 16, 12), toonMat(s.skin), {
    pos: [0, -0.11, 0.055],
    scale: [0.85, 0.72, 0.88],
    outline: 0.035,
  });

  // Anime Ears
  for (const side of [-1, 1]) {
    addCelMesh(headGroup, new THREE.SphereGeometry(0.062, 10, 8), toonMat(s.skin), {
      pos: [side * 0.25, -0.02, -0.02],
      scale: [0.45, 0.85, 0.7],
      outline: 0.035,
    });
  }

  // Layered Anime Hair Base (Back & Crown)
  addCelMesh(
    headGroup,
    new THREE.SphereGeometry(0.285, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    toonMat(s.hair),
    {
      pos: [0, 0.03, -0.035],
      rot: [-0.42, 0, 0],
      outline: 0.04,
    },
  );

  // Anime Front Bangs & Side Hair Spikes (so forehead/temples have sharp anime locks!)
  const addSpike = (x, y, z, rx, ry, rz, r = 0.06, h = 0.22) => {
    addCelMesh(headGroup, new THREE.ConeGeometry(r, h, 5), toonMat(s.hair), {
      pos: [x, y, z],
      rot: [rx, ry, rz],
      outline: 0.04,
    });
  };

  if (s.hairStyle === 'spiky' || s.hairStyle === 'edgy') {
    // Temple sideburns + dynamic forehead spikes
    addSpike(-0.22, 0.02, 0.14, 2.3, 0, -0.32, 0.065, 0.24);
    addSpike(0.22, 0.02, 0.14, 2.3, 0, 0.32, 0.065, 0.24);
    addSpike(-0.1, 0.16, 0.23, 2.15, 0, -0.35, 0.055, 0.19);
    addSpike(0.11, 0.16, 0.23, 2.15, 0, 0.3, 0.055, 0.19);
    addSpike(0.0, 0.18, 0.24, 2.1, 0, 0.12, 0.052, 0.18);
    // Back anime hair spikes
    addSpike(-0.16, 0.05, -0.25, -2.2, 0, -0.35, 0.08, 0.28);
    addSpike(0.16, 0.05, -0.25, -2.2, 0, 0.35, 0.08, 0.28);
    addSpike(0.0, 0.12, -0.27, -2.0, 0, 0, 0.09, 0.3);
  } else if (s.hairStyle === 'long') {
    // Flowing anime hair locks down shoulders + curved bangs
    addSpike(-0.23, -0.04, 0.1, 2.85, 0, -0.18, 0.075, 0.38);
    addSpike(0.23, -0.04, 0.1, 2.85, 0, 0.18, 0.075, 0.38);
    addSpike(-0.11, 0.15, 0.23, 2.25, 0, -0.25, 0.06, 0.18);
    addSpike(0.11, 0.15, 0.23, 2.25, 0, 0.25, 0.06, 0.18);
    addCelMesh(headGroup, new THREE.CylinderGeometry(0.22, 0.27, 0.42, 12, 1, false, Math.PI * 0.55, Math.PI * 0.9), toonMat(s.hair), {
      pos: [0, -0.12, -0.08],
      outline: 0.04,
    });
  } else {
    // Swept leader/professor hair crown + dramatic wing locks
    addSpike(-0.22, 0.12, 0.11, 1.9, 0, -0.55, 0.07, 0.26);
    addSpike(0.22, 0.12, 0.11, 1.9, 0, 0.55, 0.07, 0.26);
    addSpike(-0.08, 0.22, 0.2, 1.7, 0, -0.25, 0.06, 0.22);
    addSpike(0.08, 0.22, 0.2, 1.7, 0, 0.25, 0.06, 0.22);
    addSpike(0.0, 0.18, -0.26, -2.0, 0, 0, 0.095, 0.32);
  }

  // Curved Anime Cap & Crescent Brim (instead of boxy plank!)
  if (s.hat) {
    if (role === 'nurse') {
      addCelMesh(headGroup, new THREE.CylinderGeometry(0.17, 0.2, 0.13, 12), toonMat(s.hat), {
        pos: [0, 0.28, 0.02],
        rot: [-0.1, 0, 0],
        outline: 0.035,
      });
      addCelMesh(headGroup, new THREE.BoxGeometry(0.1, 0.03, 0.03), toonMat(s.trim), {
        pos: [0, 0.29, 0.19],
        outline: 0,
      });
      addCelMesh(headGroup, new THREE.BoxGeometry(0.03, 0.09, 0.03), toonMat(s.trim), {
        pos: [0, 0.29, 0.19],
        outline: 0,
      });
    } else {
      addCelMesh(
        headGroup,
        new THREE.SphereGeometry(0.295, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.44),
        toonMat(s.hat),
        {
          pos: [0, 0.07, -0.02],
          rot: [-0.18, 0, 0],
          outline: 0.04,
        },
      );
      // Curved Anime Crescent Visor + White Emblem Arc
      addCelMesh(
        headGroup,
        new THREE.CylinderGeometry(0.29, 0.32, 0.034, 16, 1, false, -Math.PI * 0.36, Math.PI * 0.72),
        toonMat(s.hat),
        {
          pos: [0, 0.18, 0.12],
          rot: [0.16, 0, 0],
          outline: 0.03,
        },
      );
      addCelMesh(
        headGroup,
        new THREE.CylinderGeometry(0.288, 0.295, 0.045, 14, 1, false, -Math.PI * 0.22, Math.PI * 0.44),
        toonMat(s.trim),
        {
          pos: [0, 0.21, 0.03],
          rot: [-0.08, 0, 0],
          outline: 0,
        },
      );
    }
  }

  root.add(headGroup);

  // Connected Anime Arms + Cuffed Sleeves + Gloves/Hands
  const makeArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.23, 0.94, 0);
    // Sleeve upper arm
    addCelMesh(pivot, new THREE.CylinderGeometry(0.068, 0.076, 0.22, 10), toonMat(s.jacket), {
      pos: [0, -0.11, 0],
      outline: 0.04,
    });
    // White/trim sleeve cuff
    addCelMesh(pivot, new THREE.CylinderGeometry(0.078, 0.078, 0.04, 10), toonMat(s.trim), {
      pos: [0, -0.21, 0],
      outline: 0,
    });
    // Forearm skin
    addCelMesh(pivot, new THREE.CylinderGeometry(0.055, 0.048, 0.14, 10), toonMat(s.skin), {
      pos: [0, -0.28, 0],
      outline: 0.04,
    });
    // Fingerless trainer glove / hand
    addCelMesh(pivot, new THREE.SphereGeometry(0.062, 10, 8), toonMat(role === 'player' || role === 'eclipse' ? '#18181b' : s.skin), {
      pos: [0, -0.37, 0.01],
      scale: [0.95, 1.1, 0.85],
      outline: 0.04,
    });
    root.add(pivot);
    return pivot;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Contoured Legs + Anime Sneakers
  const makeLeg = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.1, 0.52, 0);
    // Upper + lower pants leg
    addCelMesh(pivot, new THREE.CylinderGeometry(0.086, 0.072, 0.38, 10), toonMat(s.pants), {
      pos: [0, -0.2, 0],
      outline: 0.04,
    });
    // Sneaker white sole
    addCelMesh(pivot, new THREE.BoxGeometry(0.145, 0.045, 0.24), toonMat('#f8fafc'), {
      pos: [0, -0.495, 0.04],
      outline: 0.03,
    });
    // Sneaker upper + toe
    addCelMesh(pivot, new THREE.BoxGeometry(0.135, 0.09, 0.22), toonMat(s.shoe), {
      pos: [0, -0.43, 0.035],
      outline: 0.035,
    });
    addCelMesh(pivot, new THREE.SphereGeometry(0.068, 10, 8), toonMat('#ffffff'), {
      pos: [0, -0.45, 0.13],
      scale: [0.95, 0.6, 0.9],
      outline: 0,
    });
    root.add(pivot);
    return pivot;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  root.userData = { head: headGroup, leftArm, rightArm, leftLeg, rightLeg };
  return root;
}

export function animateCharacter3D(group, moving, tick) {
  const { leftArm, rightArm, leftLeg, rightLeg, head } = group.userData || {};
  if (!leftArm) return;
  if (moving) {
    const swing = Math.sin(tick * 0.32) * 0.62;
    leftLeg.rotation.x = swing;
    rightLeg.rotation.x = -swing;
    leftArm.rotation.x = -swing * 0.72;
    rightArm.rotation.x = swing * 0.72;
    head.position.y = 1.32 + Math.abs(Math.sin(tick * 0.32)) * 0.035;
  } else {
    leftLeg.rotation.x *= 0.75;
    rightLeg.rotation.x *= 0.75;
    leftArm.rotation.x *= 0.75;
    rightArm.rotation.x *= 0.75;
    head.position.y = 1.32 + Math.sin(tick * 0.06) * 0.015;
  }
}

export function createMonster3D(speciesId) {
  const sp = SPECIES[speciesId] || SPECIES.emberkit;
  const root = new THREE.Group();

  const cel = (color, emissive = 0x000000) =>
    toonMat(color, emissive ? { emissive, emissiveIntensity: 0.4 } : {});

  const addPart = (geo, color, x, y, z, sx = 1, sy = 1, sz = 1, emissive = 0, rx = 0, ry = 0, rz = 0, outline = 0.04) =>
    addCelMesh(root, geo, cel(color, emissive), {
      pos: [x, y, z],
      scale: [sx, sy, sz],
      rot: [rx, ry, rz],
      outline,
    });

  const addSphere = (r, color, x, y, z, sx = 1, sy = 1, sz = 1, emissive = 0) =>
    addPart(new THREE.SphereGeometry(r, 18, 14), color, x, y, z, sx, sy, sz, emissive);

  const addFaceHead = (r, baseHex, eyeHex, y, z, kind = 'cute', cheeksHex = null, sx = 1, sy = 1, sz = 1) => {
    const mat = toonMat('#ffffff', {
      map: makeCreatureFaceTexture(baseHex, eyeHex, kind, cheeksHex),
    });
    return addCelMesh(root, new THREE.SphereGeometry(r, 24, 18), mat, {
      pos: [0, y, z],
      rot: [0, -Math.PI / 2, 0],
      scale: [sz, sy, sx],
      outline: 0.04,
    });
  };

  let flameMesh = null;
  let wingL = null;
  let wingR = null;

  switch (speciesId) {
    case 'emberkit': {
      // Sculpted fire dragonet body + cream belly plate
      addPart(new THREE.CylinderGeometry(0.24, 0.34, 0.56, 14), 0xf26430, 0, 0.48, 0, 1, 1, 0.92);
      addSphere(0.26, 0xfff3d6, 0, 0.46, 0.16, 0.82, 1.1, 0.58);
      // Expressive head + sculpted snout
      addFaceHead(0.32, '#f26430', '#92400e', 0.98, 0.06, 'cute', null, 1.02, 0.98, 0.98);
      addSphere(0.14, 0xf26430, 0, 0.88, 0.32, 1.15, 0.72, 1.05);
      // Arms + Claws
      for (const sx of [-1, 1]) {
        addPart(new THREE.CapsuleGeometry(0.06, 0.2, 4, 8), 0xf26430, sx * 0.3, 0.62, 0.12, 1, 1, 1, 0, -0.5, 0, sx * 0.45);
        addSphere(0.095, 0xf26430, sx * 0.18, 0.12, 0.1, 0.95, 0.75, 1.45);
        addPart(new THREE.ConeGeometry(0.025, 0.08, 6), 0xf8fafc, sx * 0.18, 0.1, 0.24, 1, 1, 1, 0, Math.PI / 2);
      }
      // Curved Tail + Dual Flame Core
      addPart(new THREE.ConeGeometry(0.13, 0.64, 10), 0xf26430, 0, 0.44, -0.42, 1, 1, 1, 0, -1.05);
      flameMesh = addSphere(0.16, 0xff6b00, 0, 0.72, -0.7, 0.85, 1.45, 0.85, 0xff5500);
      addSphere(0.09, 0xfef08a, 0, 0.7, -0.7, 0.75, 1.25, 0.75, 0xfacc15);
      break;
    }
    case 'tidefin': {
      // Sculpted turtle carapace + yellow belly + wave tail
      addPart(new THREE.CylinderGeometry(0.26, 0.34, 0.52, 14), 0xf4d35e, 0, 0.48, 0.08, 0.95, 1, 0.8);
      addSphere(0.38, 0x8d5524, 0, 0.5, -0.15, 0.96, 1.12, 0.72);
      addSphere(0.39, 0xfef3c7, 0, 0.5, -0.05, 0.98, 1.12, 0.25); // shell rim
      addFaceHead(0.32, '#38bdf8', '#1d4ed8', 0.98, 0.08, 'cute');
      addSphere(0.13, 0x38bdf8, 0, 0.88, 0.33, 1.1, 0.7, 1.0);
      for (const sx of [-1, 1]) {
        addPart(new THREE.CapsuleGeometry(0.06, 0.18, 4, 8), 0x38bdf8, sx * 0.28, 0.6, 0.14, 1, 1, 1, 0, -0.45, 0, sx * 0.4);
        addSphere(0.1, 0x38bdf8, sx * 0.18, 0.12, 0.1, 0.95, 0.75, 1.4);
      }
      addPart(new THREE.TorusGeometry(0.16, 0.09, 10, 14, Math.PI * 1.4), 0x38bdf8, 0, 0.38, -0.48, 1, 1, 1, 0, 0, Math.PI / 2);
      break;
    }
    case 'sproutling': {
      addSphere(0.38, 0x52b788, 0, 0.42, -0.04, 1.05, 0.84, 1.32);
      addFaceHead(0.33, '#52b788', '#dc2626', 0.64, 0.45, 'cute', null, 1.08, 0.92, 0.95);
      addSphere(0.15, 0x52b788, 0, 0.55, 0.74, 1.1, 0.65, 0.9);
      for (const sx of [-1, 1]) {
        addPart(new THREE.ConeGeometry(0.08, 0.2, 6), 0x40916c, sx * 0.22, 0.9, 0.4, 1, 1, 1, 0, 0, 0, sx * -0.45);
      }
      addPart(new THREE.ConeGeometry(0.36, 0.62, 10), 0x2d6a4f, 0, 0.88, -0.18, 1, 1, 1, 0, -0.32);
      for (const [lx, lz] of [[-0.25, 0.28], [0.25, 0.28], [-0.25, -0.3], [0.25, -0.3]]) {
        addPart(new THREE.CylinderGeometry(0.09, 0.11, 0.28, 10), 0x40916c, lx, 0.14, lz);
      }
      break;
    }
    case 'pipwing': {
      addSphere(0.32, 0xc68b59, 0, 0.46, 0, 0.95, 1.08, 1.05);
      addSphere(0.26, 0xf5e1c8, 0, 0.42, 0.12, 0.9, 0.95, 0.75);
      addFaceHead(0.27, '#f5e1c8', '#451a03', 0.84, 0.08, 'cute');
      addPart(new THREE.ConeGeometry(0.075, 0.22, 8), 0xf4a261, 0, 0.8, 0.36, 1, 1, 1, 0, Math.PI / 2);
      addPart(new THREE.ConeGeometry(0.08, 0.22, 6), 0x8d5b3c, 0, 1.12, 0.02, 1, 1, 1, 0, -0.45);
      wingL = addPart(new THREE.BoxGeometry(0.42, 0.28, 0.05), 0x8d5b3c, -0.34, 0.54, -0.02, 1, 1, 1, 0, 0, 0.35, -0.25);
      wingR = addPart(new THREE.BoxGeometry(0.42, 0.28, 0.05), 0x8d5b3c, 0.34, 0.54, -0.02, 1, 1, 1, 0, 0, -0.35, 0.25);
      break;
    }
    case 'nibblerat': {
      addPart(new THREE.CylinderGeometry(0.22, 0.3, 0.48, 12), 0x9b5de5, 0, 0.42, 0);
      addFaceHead(0.29, '#9b5de5', '#e11d48', 0.84, 0.08, 'fierce');
      addSphere(0.14, 0x9b5de5, -0.24, 1.12, 0.02, 1, 1, 0.42);
      addSphere(0.14, 0x9b5de5, 0.24, 1.12, 0.02, 1, 1, 0.42);
      addPart(new THREE.BoxGeometry(0.08, 0.08, 0.03), 0xffffff, 0, 0.74, 0.36);
      addPart(new THREE.TorusGeometry(0.18, 0.055, 8, 12, Math.PI * 1.4), 0xf5e8ff, 0, 0.4, -0.42, 1, 1, 1, 0, 0, Math.PI / 2);
      break;
    }
    case 'leafmite': {
      addFaceHead(0.28, '#70e000', '#14532d', 0.62, 0.34, 'cute');
      addSphere(0.24, 0x70e000, 0, 0.36, 0.04);
      addSphere(0.22, 0x38b000, 0, 0.28, -0.26);
      addSphere(0.18, 0x70e000, 0, 0.22, -0.52);
      addPart(new THREE.ConeGeometry(0.045, 0.26, 6), 0xff6b6b, -0.09, 0.94, 0.34, 1, 1, 1, 0, 0, 0, 0.4);
      addPart(new THREE.ConeGeometry(0.045, 0.26, 6), 0xff6b6b, 0.09, 0.94, 0.34, 1, 1, 1, 0, 0, 0, -0.4);
      break;
    }
    case 'voltkit': {
      addPart(new THREE.CylinderGeometry(0.22, 0.3, 0.5, 12), 0xffd60a, 0, 0.46, 0);
      addFaceHead(0.31, '#ffd60a', '#451a03', 0.94, 0.06, 'cute', '#ef233c');
      for (const sx of [-1, 1]) {
        addPart(new THREE.ConeGeometry(0.085, 0.38, 8), 0xffd60a, sx * 0.2, 1.3, 0, 1, 1, 1, 0, 0, 0, sx * -0.3);
        addPart(new THREE.ConeGeometry(0.055, 0.14, 8), 0x1e293b, sx * 0.25, 1.44, 0, 1, 1, 1, 0, 0, 0, sx * -0.3);
        addSphere(0.09, 0xffd60a, sx * 0.16, 0.11, 0.1, 0.95, 0.75, 1.4);
      }
      addPart(new THREE.BoxGeometry(0.07, 0.52, 0.16), 0xffd60a, 0, 0.56, -0.4, 1, 1, 1, 0xffaa00, -0.5);
      break;
    }
    case 'ignisrex': {
      addPart(new THREE.CylinderGeometry(0.32, 0.44, 0.74, 14), 0xdc2626, 0, 0.58, 0);
      addSphere(0.32, 0xfef08a, 0, 0.56, 0.18, 0.84, 1.05, 0.65);
      addFaceHead(0.36, '#dc2626', '#facc15', 1.2, 0.12, 'fierce');
      addSphere(0.18, 0xdc2626, 0, 1.1, 0.42, 1.1, 0.75, 1.1);
      for (const sx of [-0.2, 0.2]) {
        addPart(new THREE.ConeGeometry(0.08, 0.38, 8), 0xfacc15, sx, 1.62, -0.04, 1, 1, 1, 0, -0.25, 0, sx < 0 ? 0.3 : -0.3);
      }
      wingL = addPart(new THREE.BoxGeometry(0.72, 0.46, 0.06), 0x991b1b, -0.58, 0.9, -0.22, 1, 1, 1, 0, 0, 0.35);
      wingR = addPart(new THREE.BoxGeometry(0.72, 0.46, 0.06), 0x991b1b, 0.58, 0.9, -0.22, 1, 1, 1, 0, 0, -0.35);
      addPart(new THREE.ConeGeometry(0.16, 0.76, 10), 0xdc2626, 0, 0.46, -0.5, 1, 1, 1, 0, -1.05);
      flameMesh = addSphere(0.22, 0xff6b00, 0, 0.84, -0.82, 0.9, 1.5, 0.9, 0xff4500);
      addSphere(0.13, 0xfef08a, 0, 0.82, -0.82, 0.78, 1.25, 0.78, 0xfacc15);
      break;
    }
    case 'glacifin': {
      addPart(new THREE.CylinderGeometry(0.26, 0.36, 0.6, 14), 0x38bdf8, 0, 0.5, 0);
      addSphere(0.28, 0xe0f2fe, 0, 0.48, 0.16, 0.85, 1, 0.65);
      addFaceHead(0.34, '#38bdf8', '#1d4ed8', 1.04, 0.08, 'fierce');
      addPart(new THREE.OctahedronGeometry(0.18), 0xbae6fd, 0, 1.46, 0.06, 1, 1.3, 1, 0x38bdf8);
      addSphere(0.2, 0x0284c7, 0, 0.38, -0.58, 1.2, 0.8, 1.55, 0x38bdf8);
      break;
    }
    case 'stormlynx': {
      addSphere(0.38, 0x1e3a8a, 0, 0.48, -0.05, 1, 0.92, 1.32);
      addSphere(0.4, 0xfacc15, 0, 0.82, 0.24, 1.15, 1.08, 0.85, 0xca8a04);
      addFaceHead(0.33, '#2563eb', '#facc15', 0.88, 0.4, 'fierce');
      addSphere(0.15, 0x2563eb, 0, 0.8, 0.68, 1.05, 0.7, 1.0);
      for (const sx of [-0.2, 0.2]) {
        addPart(new THREE.ConeGeometry(0.095, 0.34, 6), 0xfacc15, sx, 1.26, 0.38);
      }
      addPart(new THREE.OctahedronGeometry(0.18), 0xfef08a, 0, 0.82, -0.74, 1, 1, 1, 0xfacc15);
      break;
    }
    case 'luminamoth': {
      addSphere(0.28, 0x059669, 0, 0.6, 0, 0.9, 1.25, 0.9);
      addFaceHead(0.27, '#34d399', '#fde047', 1.02, 0.06, 'cute');
      wingL = addPart(new THREE.BoxGeometry(0.86, 0.65, 0.05), 0x34d399, -0.56, 0.8, -0.14, 1, 1, 1, 0x10b981);
      wingR = addPart(new THREE.BoxGeometry(0.86, 0.65, 0.05), 0x34d399, 0.56, 0.8, -0.14, 1, 1, 1, 0x10b981);
      break;
    }
    default: {
      // Custom 3D Legendary / Mythical / Very-Rare Silhouette driven by species palette!
      const pal = sp.palette || {};
      const bodyHex = pal[3] || '#94a3b8';
      const darkHex = pal[2] || '#475569';
      const glowHex = pal[5] || '#facc15';
      const eyeHex = pal[7] || '#ffffff';
      const isHeavy = ['pyroclasm', 'ferrodon', 'pharaox', 'elderbloom'].includes(speciesId);
      const isWinged = ['solarioth', 'aetherwing', 'astralyx', 'phantasmor', 'tsukikami', 'lumiereon', 'dragovorn', 'abyssalis'].includes(speciesId);

      addPart(new THREE.CylinderGeometry(isHeavy ? 0.36 : 0.28, isHeavy ? 0.48 : 0.38, 0.78, 14), bodyHex, 0, 0.56, 0);
      addSphere(isHeavy ? 0.36 : 0.3, darkHex, 0, 0.54, 0.16, 0.85, 1.0, 0.72);
      addFaceHead(0.34, bodyHex, eyeHex, 1.15, 0.1, 'fierce');
      // Crown / Crystal / Dragon Horns
      for (const sx of [-0.2, 0.2]) {
        addPart(new THREE.ConeGeometry(0.08, 0.42, 6), glowHex, sx, 1.56, -0.02, 1, 1, 1, glowHex, -0.2, 0, sx < 0 ? 0.32 : -0.32);
      }
      addPart(new THREE.OctahedronGeometry(0.18), glowHex, 0, 1.58, 0.08, 1, 1.3, 1, glowHex);

      if (isWinged) {
        wingL = addPart(new THREE.BoxGeometry(0.88, 0.52, 0.06), darkHex, -0.64, 0.88, -0.18, 1, 1, 1, glowHex, 0, 0.3, 0.15);
        wingR = addPart(new THREE.BoxGeometry(0.88, 0.52, 0.06), darkHex, 0.64, 0.88, -0.18, 1, 1, 1, glowHex, 0, -0.3, -0.15);
      }
      if (speciesId === 'solarioth' || speciesId === 'astralyx' || speciesId === 'mechavolt') {
        // Floating Sacred Halo behind back
        flameMesh = addPart(new THREE.TorusGeometry(0.56, 0.055, 8, 24), glowHex, 0, 1.05, -0.34, 1, 1, 1, glowHex);
      }
      if (speciesId === 'dragovorn' || speciesId === 'abyssalis') {
        addPart(new THREE.ConeGeometry(0.18, 0.86, 10), bodyHex, 0, 0.48, -0.52, 1, 1, 1, 0, -1.05);
      }
      break;
    }
  }

  let rareRing = null;
  if (['RARE', 'VERY_RARE', 'LEGENDARY', 'MYTHICAL'].includes(sp.rarity)) {
    const ringColor =
      sp.rarity === 'MYTHICAL' ? 0xe879f9 : sp.rarity === 'LEGENDARY' ? 0xfacc15 : sp.rarity === 'VERY_RARE' ? 0x38bdf8 : 0xfbbf24;
    rareRing = new THREE.Mesh(
      new THREE.RingGeometry(0.54, 0.74, 24),
      new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }),
    );
    rareRing.rotation.x = -Math.PI / 2;
    rareRing.position.y = 0.03;
    root.add(rareRing);
  }

  root.userData = { flameMesh, wingL, wingR, rareRing };
  return root;
}

export function animateMonster3D(group, tick) {
  const { flameMesh, wingL, wingR, rareRing } = group.userData || {};
  if (flameMesh) {
    const s = 0.88 + Math.sin(tick * 0.35) * 0.22;
    flameMesh.scale.set(s, s * 1.45, s);
  }
  if (wingL && wingR) {
    const flap = Math.sin(tick * 0.22) * 0.38;
    wingL.rotation.y = 0.3 + flap;
    wingR.rotation.y = -0.3 - flap;
  }
  if (rareRing) {
    rareRing.rotation.z = tick * 0.04;
    rareRing.material.opacity = 0.5 + Math.sin(tick * 0.1) * 0.25;
  }
}
