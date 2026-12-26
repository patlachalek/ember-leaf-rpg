// Fully 3D Pokémon Center Interior Architecture, Furniture, Animated Sliding Doors,
// Reception Counter, 6-Orb Healing Machine, Giant Poké Ball Floor Pattern, Stairs & Lounge.
import * as THREE from 'three';
import { createCharacter3D } from './models3d.js';

function addMesh(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, cast = true, receive = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

function makeCreamFloorTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#faf5e8';
  ctx.fillRect(0, 0, size, size);
  // Crisp warm cream ceramic square tiles
  const step = size / 4;
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#fdf9ef' : '#f3ead6';
      ctx.fillRect(c * step + 2, r * step + 2, step - 4, step - 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(11, 9);
  return tex;
}

function makeMonitorScreenTexture(kind = 'pc') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = kind === 'radar' ? '#0f172a' : '#082f49';
  ctx.fillRect(0, 0, 256, 160);
  if (kind === 'radar') {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(128, 80, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(28, 30, 50, 14);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(28, 52, 42, 10);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(128, 80, 12, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(16, 18, 224, 24);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(22, 54, 96, 86);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(130, 54, 104, 22);
    ctx.fillRect(130, 86, 104, 22);
    ctx.fillRect(130, 118, 70, 22);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePokeballMini3D(radius = 0.14) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25 }),
  );
  const bot = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }),
  );
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.03, radius * 1.03, radius * 0.2, 12),
    new THREE.MeshStandardMaterial({ color: 0x111827 }),
  );
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.6,
  });
  const btn = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.26, 8, 8), glowMat);
  btn.position.z = radius * 0.94;
  g.add(top, bot, band, btn);
  g.userData = { glowMat };
  return g;
}

function addPottedPlant3D(parent, x, z) {
  const potMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.55 });
  const leafLight = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.5 });

  addMesh(parent, new THREE.CylinderGeometry(0.32, 0.24, 0.45, 12), potMat, x, 0.225, z);
  addMesh(parent, new THREE.CylinderGeometry(0.29, 0.29, 0.06, 12), soilMat, x, 0.44, z);
  addMesh(parent, new THREE.CylinderGeometry(0.06, 0.08, 0.55, 8), soilMat, x, 0.65, z);
  for (let i = 0; i < 6; i += 1) {
    const ang = (Math.PI * 2 * i) / 6;
    addMesh(
      parent,
      new THREE.SphereGeometry(0.26, 10, 8),
      i % 2 === 0 ? leafMat : leafLight,
      x + Math.cos(ang) * 0.18,
      0.95 + (i % 2) * 0.14,
      z + Math.sin(ang) * 0.18,
      0,
      0,
      0,
    ).scale.set(1.2, 0.65, 0.9);
  }
}

function addLoungeBench3D(parent, x, z) {
  // Bright green cushioned Pokémon Center sofa bench (matches right-wing benches in reference)
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });

  addMesh(parent, new THREE.BoxGeometry(0.84, 0.22, 1.85), frameMat, x, 0.16, z);
  addMesh(parent, new THREE.BoxGeometry(0.76, 0.18, 1.76), cushionMat, x - 0.04, 0.34, z);
  addMesh(parent, new THREE.BoxGeometry(0.22, 0.62, 1.84), trimMat, x + 0.32, 0.52, z);
  addMesh(parent, new THREE.BoxGeometry(0.82, 0.34, 0.16), trimMat, x, 0.42, z - 0.86);
  addMesh(parent, new THREE.BoxGeometry(0.82, 0.34, 0.16), trimMat, x, 0.42, z + 0.86);
}

function addStaircase3D(parent, x, z) {
  // Grand red-carpeted multi-step architectural staircase (inspired by reference left/right stairs)
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 });
  const redCarpetMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.7 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.45, roughness: 0.35 });

  for (let s = 0; s < 5; s += 1) {
    const sy = 0.16 + s * 0.28;
    const sz = z + 0.65 - s * 0.35;
    addMesh(parent, new THREE.BoxGeometry(1.85, 0.28, 0.38), marbleMat, x, sy, sz);
    addMesh(parent, new THREE.BoxGeometry(1.25, 0.3, 0.36), redCarpetMat, x, sy + 0.01, sz);
  }
  addMesh(parent, new THREE.BoxGeometry(1.9, 1.6, 0.45), marbleMat, x, 0.8, z - 0.9);
  for (const rx of [x - 0.88, x + 0.88]) {
    const rail = addMesh(parent, new THREE.BoxGeometry(0.08, 0.1, 1.9), railMat, rx, 1.35, z);
    rail.rotation.x = -0.62;
  }
}

export function buildPokemonCenter3D(parent, map, npcMeshes) {
  const group = new THREE.Group();
  const w = map.width; // 22
  const h = map.height; // 18

  // 1. Glossy Cream Ceramic Floor + Warm Overhead Ceiling & Atrium Lighting
  const floorTex = makeCreamFloorTexture();
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.28,
    metalness: 0.08,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, h), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(w / 2 - 0.5, 0.01, h / 2 - 0.5);
  floor.receiveShadow = true;
  group.add(floor);

  // Giant Center Poké Ball Floor Medallion Inlay (centered at 10.5, 11.2)
  const medX = 10.5;
  const medZ = 11.4;
  const ringDark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35 });
  const redInlay = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
  const whiteInlay = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
  const centerGlow = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.45 });

  addMesh(group, new THREE.CylinderGeometry(2.65, 2.65, 0.025, 32), ringDark, medX, 0.015, medZ, 0, 0, 0, false, true);
  addMesh(group, new THREE.CylinderGeometry(2.42, 2.42, 0.03, 32, 1, false, Math.PI * 0.5, Math.PI), redInlay, medX, 0.018, medZ, 0, 0, 0, false, true);
  addMesh(group, new THREE.CylinderGeometry(2.42, 2.42, 0.03, 32, 1, false, -Math.PI * 0.5, Math.PI), whiteInlay, medX, 0.018, medZ, 0, 0, 0, false, true);
  addMesh(group, new THREE.BoxGeometry(4.86, 0.034, 0.32), ringDark, medX, 0.02, medZ, 0, 0, 0, false, true);
  addMesh(group, new THREE.CylinderGeometry(0.68, 0.68, 0.038, 24), ringDark, medX, 0.022, medZ, 0, 0, 0, false, true);
  addMesh(group, new THREE.CylinderGeometry(0.46, 0.46, 0.042, 24), centerGlow, medX, 0.024, medZ, 0, 0, 0, false, true);

  // Warm Interior Lighting (Center Spot + Soft Lounge Lamps)
  const centerLight = new THREE.PointLight(0xfff1f2, 1.35, 24);
  centerLight.position.set(10.5, 4.2, 8.5);
  group.add(centerLight);
  const healLight = new THREE.PointLight(0xf472b6, 0.9, 10);
  healLight.position.set(10.5, 2.4, 5.8);
  group.add(healLight);

  // 2. Architectural Cream Walls, Wainscoting, Windows & Overhead Roof Beams
  const creamWallMat = new THREE.MeshStandardMaterial({ color: 0xf5efe0, roughness: 0.62 });
  const coralTrimMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.45 });
  const slateTrimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 });
  const windowGlassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.35,
    roughness: 0.15,
  });

  const addWallSegment = (wx, wz, bw, bd, bh = 3.2) => {
    addMesh(group, new THREE.BoxGeometry(bw, bh, bd), creamWallMat, wx, bh / 2, wz);
    addMesh(group, new THREE.BoxGeometry(bw + 0.04, 0.34, bd + 0.04), slateTrimMat, wx, 0.17, wz);
    addMesh(group, new THREE.BoxGeometry(bw + 0.06, 0.16, bd + 0.06), coralTrimMat, wx, bh - 0.12, wz);
  };

  // North, West, East full walls
  addWallSegment(10.5, 0, 22, 1.0, 3.3);
  addWallSegment(0, 8.5, 1.0, 18, 3.3);
  addWallSegment(21, 8.5, 1.0, 18, 3.3);
  // South Entrance Wall split cleanly around the x=10..11 automatic sliding door portal!
  addWallSegment(4.5, 17, 10, 1.0, 2.8);
  addWallSegment(16.5, 17, 10, 1.0, 2.8);
  // Lintel arch & Glowing Red Cross above sliding entrance
  addMesh(group, new THREE.BoxGeometry(2.4, 0.72, 1.02), coralTrimMat, 10.5, 2.48, 17);
  addMesh(group, new THREE.BoxGeometry(0.6, 0.18, 1.06), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef2f2 }), 10.5, 2.48, 17);
  addMesh(group, new THREE.BoxGeometry(0.18, 0.56, 1.06), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef2f2 }), 10.5, 2.48, 17);

  // Glowing Architectural Skylight Windows & Framed Wall Posters along North Wall
  for (const wx of [4, 10.5, 17]) {
    addMesh(group, new THREE.BoxGeometry(2.6, 1.1, 0.12), slateTrimMat, wx, 2.15, 0.55);
    addMesh(group, new THREE.BoxGeometry(2.35, 0.9, 0.14), windowGlassMat, wx, 2.15, 0.57, 0, 0, 0, false, false);
  }
  // Overhead Atrium Skylight Beams & Ceiling Borders (high at y=3.35 so 3rd-person camera never hits!)
  for (const bx of [5.5, 15.5]) {
    addMesh(group, new THREE.BoxGeometry(0.45, 0.35, 17.5), slateTrimMat, bx, 3.35, 8.5, 0, 0, 0, false, false);
  }
  addMesh(group, new THREE.BoxGeometry(22, 0.25, 2.2), creamWallMat, 10.5, 3.4, 0.6, 0, 0, 0, false, false);

  // 3. Automatic Sliding Glass Entrance Doors (animated left & right panels!)
  const glassDoorMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.28,
    transparent: true,
    opacity: 0.78,
    roughness: 0.1,
  });
  const doorLeft = new THREE.Group();
  doorLeft.position.set(10.0, 1.05, 17.0);
  addMesh(doorLeft, new THREE.BoxGeometry(1.0, 2.05, 0.14), glassDoorMat, 0, 0, 0, 0, 0, 0, false, false);
  addMesh(doorLeft, new THREE.BoxGeometry(1.02, 0.18, 0.16), coralTrimMat, 0, 0.05, 0);

  const doorRight = new THREE.Group();
  doorRight.position.set(11.0, 1.05, 17.0);
  addMesh(doorRight, new THREE.BoxGeometry(1.0, 2.05, 0.14), glassDoorMat, 0, 0, 0, 0, 0, 0, false, false);
  addMesh(doorRight, new THREE.BoxGeometry(1.02, 0.18, 0.16), coralTrimMat, 0, 0.05, 0);
  group.add(doorLeft, doorRight);

  // 4. Grand Central U-Shaped Reception Counter & 6-Orb Healing Machine
  const counterBaseMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.42 });
  const counterTopMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22 });
  const techSlateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });

  // Main front reception desk (`y = 7`, `x = 8..13`) + Side counter wings (`y = 5..7`)
  addMesh(group, new THREE.BoxGeometry(6.1, 0.95, 0.88), counterBaseMat, 10.5, 0.475, 7.0);
  addMesh(group, new THREE.BoxGeometry(6.25, 0.12, 1.02), counterTopMat, 10.5, 0.98, 7.0);
  addMesh(group, new THREE.BoxGeometry(0.88, 0.95, 2.6), counterBaseMat, 8.0, 0.475, 5.7);
  addMesh(group, new THREE.BoxGeometry(1.02, 0.12, 2.7), counterTopMat, 8.0, 0.98, 5.7);
  addMesh(group, new THREE.BoxGeometry(0.88, 0.95, 2.6), counterBaseMat, 13.0, 0.475, 5.7);
  addMesh(group, new THREE.BoxGeometry(1.02, 0.12, 2.7), counterTopMat, 13.0, 0.98, 5.7);
  // Reception Desk Red-Cross Center Crest
  addMesh(group, new THREE.BoxGeometry(0.68, 0.22, 0.08), counterTopMat, 10.5, 0.56, 7.46, 0, 0, 0, false, false);
  addMesh(group, new THREE.BoxGeometry(0.22, 0.62, 0.08), counterTopMat, 10.5, 0.56, 7.46, 0, 0, 0, false, false);

  // Iconic 6-Orb Pokémon Healing Machine behind Reception Counter (`x=11.8, z=5.0`)
  const machineGroup = new THREE.Group();
  machineGroup.position.set(11.6, 0, 5.0);
  addMesh(machineGroup, new THREE.BoxGeometry(2.1, 1.12, 0.95), counterTopMat, 0, 0.56, 0);
  addMesh(machineGroup, new THREE.BoxGeometry(1.9, 0.18, 0.8), techSlateMat, 0, 1.18, 0);
  const machineCradles = [];
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      const ox = -0.5 + col * 0.5;
      const oz = -0.18 + row * 0.36;
      const cradleMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45,
      });
      addMesh(machineGroup, new THREE.CylinderGeometry(0.14, 0.16, 0.08, 12), cradleMat, ox, 1.28, oz);
      const orb = makePokeballMini3D(0.13);
      orb.position.set(ox, 1.4, oz);
      orb.visible = false;
      machineGroup.add(orb);
      machineCradles.push({ orb, cradleMat });
    }
  }
  // Dual Side Medical Scanners & Tall Medical Monitor Arch on Counter Back
  addMesh(machineGroup, new THREE.BoxGeometry(1.4, 0.85, 0.14), techSlateMat, -1.6, 1.42, -0.3);
  addMesh(
    machineGroup,
    new THREE.BoxGeometry(1.24, 0.7, 0.16),
    new THREE.MeshBasicMaterial({ map: makeMonitorScreenTexture('radar') }),
    -1.6,
    1.42,
    -0.29,
    0,
    0,
    0,
    false,
    false,
  );
  group.add(machineGroup);

  // 5. Interactive PC Terminals (`'M'`) & Medical Monitor Consoles
  const pcScreenMat = new THREE.MeshBasicMaterial({ map: makeMonitorScreenTexture('pc') });
  const radarMat = new THREE.MeshBasicMaterial({ map: makeMonitorScreenTexture('radar') });
  const deskMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 });

  const addComputerStation = (cx, cz, isPc = true) => {
    addMesh(group, new THREE.BoxGeometry(1.15, 0.82, 0.78), isPc ? deskMat : techSlateMat, cx, 0.41, cz);
    addMesh(group, new THREE.BoxGeometry(0.86, 0.62, 0.12), techSlateMat, cx, 1.12, cz - 0.12);
    addMesh(group, new THREE.BoxGeometry(0.76, 0.52, 0.14), isPc ? pcScreenMat : radarMat, cx, 1.12, cz - 0.1, 0, 0, 0, false, false);
    addMesh(group, new THREE.BoxGeometry(0.54, 0.05, 0.24), techSlateMat, cx, 0.84, cz + 0.18);
  };
  for (let col = 0; col < w; col += 1) {
    for (let row = 0; row < h; row += 1) {
      if (map.rows[row][col] === 'M') {
        addComputerStation(col, row, row === 2 && (col === 5 || col === 16));
      } else if (map.rows[row][col] === 'b') {
        // Recovery Bed with crisp white frame, coral blanket & privacy monitor
        addMesh(group, new THREE.BoxGeometry(0.92, 0.34, 1.1), counterTopMat, col, 0.17, row);
        addMesh(group, new THREE.BoxGeometry(0.94, 0.16, 0.68), counterBaseMat, col, 0.34, row + 0.15);
        addMesh(group, new THREE.BoxGeometry(0.62, 0.12, 0.26), counterTopMat, col, 0.4, row - 0.28);
      } else if (map.rows[row][col] === 'P') {
        addPottedPlant3D(group, col, row);
      } else if (map.rows[row][col] === 'B') {
        addMesh(group, new THREE.BoxGeometry(0.96, 1.55, 0.65), woodMat, col, 0.78, row);
        addMesh(group, new THREE.BoxGeometry(0.84, 0.24, 0.68), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }), col, 1.12, row);
        addMesh(group, new THREE.BoxGeometry(0.84, 0.24, 0.68), new THREE.MeshStandardMaterial({ color: 0xfacc15 }), col, 0.68, row);
      }
    }
  }

  // 6. Wing Landmarks Matching Reference Image:
  // NW & NE Red Carpet Stairways (`x=2.5, z=2.5` & `x=18.5, z=2.5`)
  addStaircase3D(group, 2.5, 2.5);
  addStaircase3D(group, 18.5, 2.5);

  // West Wing In-Center Poké-Mart Kiosk Desk (`x=2, z=8`)
  addMesh(group, new THREE.BoxGeometry(1.1, 0.95, 1.8), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 }), 2.0, 0.475, 8.0);
  addMesh(group, new THREE.BoxGeometry(1.22, 0.12, 1.9), counterTopMat, 2.0, 0.98, 8.0);
  addMesh(group, new THREE.BoxGeometry(0.18, 0.95, 1.2), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35 }), 2.58, 1.48, 8.0);

  // East Wing Green Cushioned Lounge Sofas (`x=19, z=10.5` and `x=19, z=13.5`)
  addLoungeBench3D(group, 19.0, 10.5);
  addLoungeBench3D(group, 19.0, 13.5);

  // Build NPCs inside the Center cleanly
  for (const npc of map.npcs) {
    const yawMap = { down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 };
    const charMesh = createCharacter3D(npc.sprite);
    charMesh.position.set(npc.x, 0, npc.y);
    charMesh.rotation.y = yawMap[npc.dir] ?? 0;
    group.add(charMesh);
    npcMeshes.set(npc.id, charMesh);
  }

  parent.add(group);

  return {
    doorLeft,
    doorRight,
    doorOpenProgress: 0,
    machineCradles,
    healLight,
    healAnimTimer: 0,
  };
}

export function animatePokemonCenter3D(state, playerX, playerZ, animTick, onDoorOpenSound) {
  if (!state) return;

  // Automatic Sliding Entrance Doors open smoothly as player approaches (z >= 14.2)
  const nearDoor = playerZ >= 14.2 && Math.abs(playerX - 10.5) <= 2.4;
  const prevOpen = state.doorOpenProgress;
  const targetOpen = nearDoor ? 1 : 0;
  state.doorOpenProgress += (targetOpen - state.doorOpenProgress) * 0.16;

  if (prevOpen < 0.15 && state.doorOpenProgress >= 0.15 && onDoorOpenSound) {
    onDoorOpenSound();
  }

  const slideDist = state.doorOpenProgress * 0.92;
  state.doorLeft.position.x = 10.0 - slideDist;
  state.doorRight.position.x = 11.0 + slideDist;

  // Animated 6-Orb Healing Machine Sequence!
  if (state.healAnimTimer > 0) {
    state.healAnimTimer -= 1;
    const elapsed = 76 - state.healAnimTimer;
    state.healLight.intensity = 1.6 + Math.sin(animTick * 0.5) * 0.8;
    state.machineCradles.forEach((slot, idx) => {
      const active = elapsed >= idx * 5;
      slot.orb.visible = active;
      if (active) {
        slot.orb.rotation.y = animTick * 0.14 + idx;
        const pulse = (Math.floor(animTick / 4) + idx) % 2 === 0;
        slot.orb.userData.glowMat.emissiveIntensity = pulse ? 1.8 : 0.4;
        slot.cradleMat.emissiveIntensity = pulse ? 1.6 : 0.6;
      }
    });
  } else {
    state.healLight.intensity = 0.85;
    state.machineCradles.forEach((slot) => {
      slot.orb.visible = false;
      slot.cradleMat.emissiveIntensity = 0.35;
    });
  }
}
