// Bespoke 3D Secret Chamber Environments (16 Legendary Themes),
// Animated Puzzle Switches, Sanctum Barriers, Boss Altar & Overworld Secret Shrines.
import * as THREE from 'three';
import { LEGENDARY_LOCATIONS } from './legendarySystem.js';
import { animateMonster3D, createMonster3D } from './models3d.js';

const CHAMBER_PALETTES = {
  temple: { sky: 0x2c1e0f, floor: 0xd6c7a9, wall: 0xb49664, accent: 0xfacc15, barrier: 0xf59e0b },
  cave: { sky: 0x1a0b09, floor: 0x3b2d2c, wall: 0x573b36, accent: 0xff5722, barrier: 0xef4444 },
  frost: { sky: 0x0b1e38, floor: 0xbae6fd, wall: 0x38bdf8, accent: 0xe0f2fe, barrier: 0x06b6d4 },
  haunted: { sky: 0x120924, floor: 0x2e2147, wall: 0x433066, accent: 0xc084fc, barrier: 0xa855f7 },
  jungle: { sky: 0x0b2116, floor: 0x2d6a4f, wall: 0x1b4332, accent: 0x4ade80, barrier: 0x22c55e },
  volcanic: { sky: 0x240905, floor: 0x292524, wall: 0x7c2d12, accent: 0xf97316, barrier: 0xdc2626 },
  ocean: { sky: 0x061b33, floor: 0x0e4d6e, wall: 0x0284c7, accent: 0x67e8f9, barrier: 0x38bdf8 },
  lab: { sky: 0x0c1322, floor: 0x334155, wall: 0x475569, accent: 0xfacc15, barrier: 0x38bdf8 },
  sky: { sky: 0x1e3a5f, floor: 0xe0f2fe, wall: 0x93c5fd, accent: 0xfef08a, barrier: 0x60a5fa },
  pyramid: { sky: 0x2b1d07, floor: 0xeab308, wall: 0xca8a04, accent: 0xfef08a, barrier: 0xf59e0b },
  cosmos: { sky: 0x08051a, floor: 0x1e1b4b, wall: 0x312e81, accent: 0xe879f9, barrier: 0xc084fc },
};

function putBox(parent, w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function buildSecretChamber3D(parent, map) {
  const loc = map.secretMeta;
  const pal = CHAMBER_PALETTES[loc?.theme] || CHAMBER_PALETTES.temple;
  const group = new THREE.Group();

  const floorMat = new THREE.MeshStandardMaterial({ color: pal.floor, roughness: 0.52, metalness: 0.12 });
  const wallMat = new THREE.MeshStandardMaterial({ color: pal.wall, roughness: 0.68 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: pal.accent,
    emissive: pal.accent,
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });

  // Floor & Sacred Altar Carpet
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(8.5, 0.01, 7.5);
  floor.receiveShadow = true;
  group.add(floor);

  putBox(group, 2.6, 0.04, 12.2, new THREE.MeshStandardMaterial({ color: pal.accent, roughness: 0.45 }), 8.5, 0.025, 8.2);
  // Altar platform at North (8.5, 3)
  const altar = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, 0.25, 24), wallMat);
  altar.position.set(8.5, 0.125, 3.0);
  group.add(altar);

  // Chamber Atmospheric PointLight
  const pLight = new THREE.PointLight(pal.accent, 1.5, 26);
  pLight.position.set(8.5, 4.4, 5.5);
  group.add(pLight);

  // Perimeter Walls & Corner Crystals/Spires + Sanctum Dividing Columns (row 6)
  for (let row = 0; row < map.height; row += 1) {
    for (let col = 0; col < map.width; col += 1) {
      const ch = map.rows[row][col];
      if (ch === '#') {
        putBox(group, 1.0, 2.4, 1.0, wallMat, col, 1.2, row);
        if ((col + row) % 4 === 0) {
          const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), accentMat);
          spire.position.set(col, 2.7, row);
          group.add(spire);
        }
      } else if (ch === 'S' || ch === 'B') {
        putBox(group, 0.8, 1.15, 0.55, wallMat, col, 0.58, row);
        putBox(group, 0.72, 0.35, 0.6, accentMat, col, 1.22, row);
      }
    }
  }

  // Exit glowing warp pad (`y = 15, x = 8..9`)
  const exitPad = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.9), accentMat);
  exitPad.position.set(8.5, 0.04, 15.0);
  group.add(exitPad);

  // 3 Interactive Puzzle Pillar Switches (`4,9`, `13,9`, `6,8`)
  const switches = [];
  for (const [sx, sz] of [[4, 9], [13, 9], [6, 8]]) {
    putBox(group, 0.75, 1.2, 0.75, wallMat, sx, 0.6, sz);
    const orbMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: pal.accent,
      emissiveIntensity: 0.25,
    });
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), orbMat);
    orb.position.set(sx, 1.55, sz);
    group.add(orb);
    switches.push({ x: sx, z: sz, orb, orbMat });
  }

  // Inner Sanctum Forcefield Barrier (`x = 7..10, z = 6`)
  const barrierMat = new THREE.MeshStandardMaterial({
    color: pal.barrier,
    emissive: pal.barrier,
    emissiveIntensity: 0.95,
    transparent: true,
    opacity: 0.68,
  });
  const barrier = putBox(group, 4.0, 2.5, 0.35, barrierMat, 8.5, 1.25, 6.0);

  // 1.45x Scale Exclusive Legendary Boss standing majestically at Altar `(8.5, 0.25, 3.0)`!
  let bossMesh = null;
  if (loc?.speciesId) {
    bossMesh = createMonster3D(loc.speciesId);
    bossMesh.scale.setScalar(1.42);
    bossMesh.position.set(8.5, 0.25, 3.0);
    group.add(bossMesh);
  }

  parent.add(group);
  return {
    loc,
    pal,
    switches,
    barrier,
    bossMesh,
  };
}

export function animateSecretChamber3D(state, storyFlags, switchProgressCount, animTick) {
  if (!state) return;
  const solved = storyFlags?.has(`puzzle_${state.loc?.id}`);
  if (state.barrier) {
    state.barrier.visible = !solved;
    if (!solved) {
      state.barrier.material.opacity = 0.55 + Math.sin(animTick * 0.12) * 0.2;
    }
  }
  state.switches.forEach((sw, idx) => {
    sw.orb.rotation.y = animTick * 0.06;
    const lit = solved || idx < switchProgressCount;
    sw.orbMat.color.setHex(lit ? 0x22c55e : 0x64748b);
    sw.orbMat.emissive.setHex(lit ? 0x4ade80 : state.pal.accent);
    sw.orbMat.emissiveIntensity = lit ? 1.4 : 0.35;
  });

  if (state.bossMesh) {
    const caught = storyFlags?.has(`caught_legend_${state.loc?.speciesId}`);
    state.bossMesh.visible = !caught;
    if (!caught) {
      state.bossMesh.position.y = 0.28 + Math.sin(animTick * 0.07) * 0.08;
      animateMonster3D(state.bossMesh, animTick);
    }
  }
}

export function buildOverworldSecretPortals3D(group, mapId, storyFlags) {
  const anims = [];
  const locs = LEGENDARY_LOCATIONS.filter((l) => l.hostMapId === mapId);
  for (const loc of locs) {
    const unlocked = storyFlags?.has(`discovered_${loc.id}`);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
    const runeMat = new THREE.MeshStandardMaterial({
      color: unlocked ? 0xfacc15 : 0xa855f7,
      emissive: unlocked ? 0xf59e0b : 0x7e22ce,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.88,
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.55, 0.25, 10), frameMat);
    base.position.set(loc.portalX, 0.125, loc.portalY);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.36), runeMat);
    crystal.position.set(loc.portalX, 1.05, loc.portalY);
    group.add(base, crystal);
    anims.push(crystal);
  }
  return anims;
}
