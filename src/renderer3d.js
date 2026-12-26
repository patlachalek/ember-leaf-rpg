import * as THREE from 'three';
import { CITY_GATES } from './aiDirector.js';
import { animateCharacter3D, animateMonster3D, createCharacter3D, createMonster3D } from './models3d.js';
import { animatePokemonCenter3D, buildPokemonCenter3D } from './pokemonCenter3d.js';
import {
  animateSecretChamber3D,
  buildOverworldSecretPortals3D,
  buildSecretChamber3D,
} from './secretChambers3d.js';
import { buildThemedShopInterior3D } from './shopInteriors3d.js';
import {
  buildCityEnvironmentDecor3D,
  buildPlayerBike3D,
  buildVehicleMesh3D,
  getCityBuildingAppearance,
} from './cityVisuals3d.js';
import { getCityTheme } from './shopCatalog.js';
import {
  getBookshelfTexture,
  getGroundTexture,
  getRoadTexture,
  getRoofTexture,
  getWallTexture,
} from './textures3d.js';

const DIR_YAW = {
  down: 0,
  right: Math.PI / 2,
  up: Math.PI,
  left: -Math.PI / 2,
};

const BLD_TILES = new Set(['w', 'r', 'h', 'G', 'C', 'K', 'c', 'x']);

function extractBuildingClusters(map) {
  const visited = new Set();
  const clusters = [];
  const rows = map.rows;
  const h = map.height;
  const w = map.width;

  const isBld = (r, c) => {
    if (r < 0 || r >= h || c < 0 || c >= w) return false;
    const ch = rows[r][c];
    if (BLD_TILES.has(ch)) return true;
    // Walkable entrance warp 'd' adjacent to a wall/building belongs to that building facade
    if (!map.indoor && ch === 'd') {
      return (
        (r > 0 && BLD_TILES.has(rows[r - 1][c])) ||
        (c > 0 && BLD_TILES.has(rows[r][c - 1])) ||
        (c + 1 < w && BLD_TILES.has(rows[r][c + 1]))
      );
    }
    return false;
  };

  for (let row = 0; row < h; row += 1) {
    for (let col = 0; col < w; col += 1) {
      const k = `${col},${row}`;
      if (visited.has(k) || !isBld(row, col)) continue;
      const queue = [[col, row]];
      visited.add(k);
      const tiles = [];
      let minX = col;
      let maxX = col;
      let minZ = row;
      let maxZ = row;
      const roofCounts = {};

      while (queue.length > 0) {
        const [cx, cz] = queue.pop();
        const ch = rows[cz][cx];
        tiles.push({ x: cx, z: cz, ch });
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cz < minZ) minZ = cz;
        if (cz > maxZ) maxZ = cz;
        if ('rhGCKc'.includes(ch)) {
          roofCounts[ch] = (roofCounts[ch] || 0) + 1;
        }
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx;
          const nz = cz + dz;
          const nk = `${nx},${nz}`;
          if (!visited.has(nk) && isBld(nz, nx)) {
            visited.add(nk);
            queue.push([nx, nz]);
          }
        }
      }

      const roofChar = Object.entries(roofCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'h';
      clusters.push({ tiles, minX, maxX, minZ, maxZ, roofChar });
    }
  }
  return { clusters, visited };
}

function add3DBox(group, w, h, d, mat, x, y, z, castShadow = true, receiveShadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  group.add(m);
  return m;
}

function addFramedWindow3D(group, x, y, z, rotY, width = 0.72, height = 0.76, flowerBox = false) {
  const win = new THREE.Group();
  win.position.set(x, y, z);
  win.rotation.y = rotY;

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0xfde68a,
    emissiveIntensity: 0.24,
    roughness: 0.14,
    metalness: 0.2,
  });

  // Outer frame + protruding stone sill
  add3DBox(win, width + 0.1, height + 0.1, 0.08, frameMat, 0, 0, 0, false, false);
  add3DBox(win, width, height, 0.095, glassMat, 0, 0, 0.005, false, false);
  // White mullion crossbars
  add3DBox(win, 0.05, height, 0.11, trimMat, 0, 0, 0.008, false, false);
  add3DBox(win, width, 0.05, 0.11, trimMat, 0, 0, 0.008, false, false);
  // Sill
  add3DBox(win, width + 0.18, 0.08, 0.16, trimMat, 0, -height / 2 - 0.04, 0.04, true, false);

  if (flowerBox) {
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.8 });
    add3DBox(win, width + 0.06, 0.14, 0.18, boxMat, 0, -height / 2 - 0.12, 0.08, true, false);
    const flowerColors = [0xef4444, 0xfacc15, 0xf472b6];
    for (let i = -1; i <= 1; i += 1) {
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 6, 6),
        new THREE.MeshStandardMaterial({ color: flowerColors[(i + 2) % 3], roughness: 0.6 }),
      );
      fl.position.set(i * 0.19, -height / 2 - 0.03, 0.09);
      win.add(fl);
    }
  }

  group.add(win);
}

function addBuildingEntrance3D(group, x, z, roofChar, isOpenWarp) {
  const ent = new THREE.Group();
  ent.position.set(x, 0, z);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.78 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c361c, roughness: 0.7 });
  const glassDoorMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.48,
    roughness: 0.2,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 0.9,
  });

  // Stone threshold / steps (kept low so the golden warp mat on 'd' doors stays clearly visible)
  add3DBox(ent, 1.24, 0.04, 0.68, stoneMat, 0, 0.02, 0.38, false, true);

  // Door frame jambs & lintel
  const jambZ = isOpenWarp ? -0.15 : 0.42;
  add3DBox(ent, 0.14, 1.92, 0.22, darkWoodMat, -0.49, 0.96, jambZ);
  add3DBox(ent, 0.14, 1.92, 0.22, darkWoodMat, 0.49, 0.96, jambZ);
  add3DBox(ent, 1.16, 0.2, 0.26, darkWoodMat, 0, 1.92, jambZ);

  // Recessed warm glass double-doors
  const doorPanelZ = isOpenWarp ? -0.34 : 0.41;
  add3DBox(ent, 0.84, 1.76, 0.08, darkWoodMat, 0, 0.9, doorPanelZ);
  add3DBox(ent, 0.3, 0.85, 0.1, glassDoorMat, -0.2, 1.24, doorPanelZ + 0.01, false, false);
  add3DBox(ent, 0.3, 0.85, 0.1, glassDoorMat, 0.2, 1.24, doorPanelZ + 0.01, false, false);

  // Projecting canopy awning over doorway
  const awningColors = {
    h: 0xb91c1c,
    r: 0x1d4ed8,
    C: 0xef4444,
    K: 0x0284c7,
    G: 0xd97706,
    c: 0x6d28d9,
  };
  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.12, 0.68),
    new THREE.MeshStandardMaterial({ color: awningColors[roofChar] || 0xb91c1c, roughness: 0.55 }),
  );
  awning.position.set(0, 2.04, 0.42);
  awning.rotation.x = 0.18;
  awning.castShadow = true;
  ent.add(awning);

  // Twin porch sconces flanking the door
  for (const sx of [-0.6, 0.6]) {
    add3DBox(ent, 0.09, 0.16, 0.11, lanternMat, sx, 1.48, 0.5, false, false);
  }

  // Grand Gym / Tournament Marble Columns
  if (roofChar === 'G') {
    const colMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.4 });
    for (const sx of [-0.68, 0.68]) {
      const colMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 2.4, 12), colMat);
      colMesh.position.set(sx, 1.24, 0.48);
      colMesh.castShadow = true;
      ent.add(colMesh);
      add3DBox(ent, 0.34, 0.14, 0.34, capMat, sx, 2.44, 0.48);
    }
  }

  group.add(ent);
}

function buildArchitecturalBuilding3D(parent, cluster, lodBuildings = null, map = null, clusterIdx = 0) {
  const { minX, maxX, minZ, maxZ, roofChar, tiles } = cluster;
  const bw = maxX - minX + 1;
  const bd = maxZ - minZ + 1;
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const app = map ? getCityBuildingAppearance(map, roofChar, clusterIdx) : null;
  const wallH = app ? app.wallH : (roofChar === 'G' ? 3.1 : 2.65);

  const bGroup = new THREE.Group();

  const wallKindMap = {
    h: 'house',
    r: 'lab',
    C: 'hospital',
    K: 'shop',
    G: 'gym',
    c: 'hall',
  };
  const roofPalette = {
    r: { main: '#2563eb', dark: '#1e40af', trim: 0xe2e8f0 },
    h: { main: '#dc2626', dark: '#991b1b', trim: 0xf5efe2 },
    G: { main: '#d97706', dark: '#92400e', trim: 0xfacc15 },
    C: { main: '#f8fafc', dark: '#dc2626', trim: 0xef4444 },
    K: { main: '#0284c7', dark: '#0369a1', trim: 0x38bdf8 },
    c: { main: '#7c3aed', dark: '#5b21b6', trim: 0xd6c7b2 },
  };
  const rSpec = app
    ? { main: app.roofHex, dark: app.roofDark, trim: app.trimHex }
    : (roofPalette[roofChar] || roofPalette.h);
  const wallKind = wallKindMap[roofChar] || 'house';
  const wallMat = new THREE.MeshStandardMaterial({
    map: getWallTexture(wallKind, Math.max(1, Math.round(bw / 2)), 1),
    color: app && roofChar !== 'C' ? new THREE.Color(app.wallTint) : 0xffffff,
    roughness: 0.78,
  });
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
  const pilasterColors = {
    h: 0x6b4423,
    r: 0x94a3b8,
    C: 0x14b8a6,
    K: 0x1e40af,
    G: 0xf59e0b,
    c: 0x78350f,
  };
  const pilasterMat = new THREE.MeshStandardMaterial({ color: pilasterColors[roofChar] || 0x64748b, roughness: 0.65 });
  const corniceMat = new THREE.MeshStandardMaterial({ color: rSpec.trim, roughness: 0.55 });

  // 1. Stone foundation plinth & main back/mid body shell
  if (bd > 1) {
    const midDepth = bd - 1;
    const midCz = (minZ + (maxZ - 1)) / 2;
    add3DBox(bGroup, bw + 0.14, 0.34, midDepth + 0.12, plinthMat, cx, 0.17, midCz);
    add3DBox(bGroup, bw - 0.04, wallH - 0.3, midDepth, wallMat, cx, 0.32 + (wallH - 0.3) / 2, midCz);
  }

  // 2. Front row (maxZ) rendered per-tile so walkable warp 'd' stays open beneath an upper header!
  const doorTiles = new Set();
  for (const t of tiles) {
    if (t.z === maxZ && (t.ch === 'd' || t.ch === 'x')) {
      doorTiles.add(t.x);
      addBuildingEntrance3D(bGroup, t.x, t.z, roofChar, t.ch === 'd');
      if (t.ch === 'd') {
        // Upper lintel wall section high above walkable doorway (player height ~1.65)
        add3DBox(bGroup, 1.02, wallH - 1.98, 0.96, wallMat, t.x, 1.98 + (wallH - 1.98) / 2, maxZ - 0.02);
      } else {
        add3DBox(bGroup, 1.02, 0.34, 1.06, plinthMat, t.x, 0.17, maxZ);
        add3DBox(bGroup, 1.0, wallH - 0.3, 0.96, wallMat, t.x, 0.32 + (wallH - 0.3) / 2, maxZ - 0.02);
      }
    }
  }
  for (let col = minX; col <= maxX; col += 1) {
    if (doorTiles.has(col)) continue;
    add3DBox(bGroup, 1.06, 0.34, 1.08, plinthMat, col, 0.17, maxZ);
    add3DBox(bGroup, 1.0, wallH - 0.3, 0.96, wallMat, col, 0.32 + (wallH - 0.3) / 2, maxZ - 0.02);
    // Add crisp 3D windows on front wall (skip extreme outer corners where pilasters sit)
    if (col > minX && col < maxX && (col - minX) % 2 === 1) {
      addFramedWindow3D(
        bGroup,
        col,
        1.48,
        maxZ + 0.47,
        0,
        roofChar === 'K' || roofChar === 'C' ? 0.86 : 0.68,
        roofChar === 'K' || roofChar === 'C' ? 0.92 : 0.72,
        roofChar === 'h' || roofChar === 'c',
      );
    }
  }

  // Side windows along East & West walls
  if (bd >= 4) {
    const winZ = minZ + 1.5;
    addFramedWindow3D(bGroup, minX - 0.49, 1.5, winZ, -Math.PI / 2, 0.68, 0.72, false);
    addFramedWindow3D(bGroup, maxX + 0.49, 1.5, winZ, Math.PI / 2, 0.68, 0.72, false);
  }

  // 3. Raised Corner Pilasters & Eaves Cornice Molding
  for (const px of [minX - 0.46, maxX + 0.46]) {
    for (const pz of [minZ - 0.46, maxZ + 0.44]) {
      add3DBox(bGroup, 0.24, wallH + 0.04, 0.24, pilasterMat, px, wallH / 2, pz);
    }
  }
  add3DBox(bGroup, bw + 0.28, 0.16, bd + 0.26, corniceMat, cx, wallH + 0.05, cz);

  // 4. Realistic Architectural Roof by Building Type
  const roofMat = new THREE.MeshStandardMaterial({
    map: getRoofTexture(rSpec.main, rSpec.dark, Math.max(1, Math.round(bw / 2)), Math.max(1, Math.round(bd / 2))),
    roughness: 0.68,
  });

  if (roofChar === 'C') {
    // Hospital: Curved white-and-crimson barrel roof + glowing 3D Red Cross medallion
    const barrelGeo = new THREE.CylinderGeometry(bd * 0.48, bd * 0.5, bw + 0.4, 16, 1, false, 0, Math.PI);
    barrelGeo.rotateZ(Math.PI / 2);
    const cyl = new THREE.Mesh(barrelGeo, roofMat);
    cyl.position.set(cx, wallH + 0.08, cz);
    cyl.scale.set(1, 0.55, 1);
    cyl.castShadow = true;
    cyl.receiveShadow = true;
    bGroup.add(cyl);

    const pedimentMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const crossMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.55 });
    add3DBox(bGroup, 1.35, 1.05, 0.24, pedimentMat, cx, wallH + 0.56, maxZ + 0.45);
    add3DBox(bGroup, 0.62, 0.2, 0.28, crossMat, cx, wallH + 0.56, maxZ + 0.48, false, false);
    add3DBox(bGroup, 0.2, 0.62, 0.28, crossMat, cx, wallH + 0.56, maxZ + 0.48, false, false);
  } else if (roofChar === 'K') {
    // Shop / Mart: Commercial stepped parapet flat roof + Rooftop AC units + Striped Storefront Awning
    add3DBox(bGroup, bw + 0.22, 0.46, bd + 0.22, roofMat, cx, wallH + 0.34, cz);
    add3DBox(bGroup, bw - 0.15, 0.22, bd - 0.15, new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 }), cx, wallH + 0.5, cz);
    // Rooftop HVAC box
    const acMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.5 });
    add3DBox(bGroup, 0.95, 0.55, 0.75, acMat, cx + bw * 0.2, wallH + 0.82, cz - 0.2);
    // Striped Shop Awning across front windows
    for (let i = 0; i < bw; i += 1) {
      const stripeColor = i % 2 === 0 ? 0x0284c7 : 0xf8fafc;
      const aw = new THREE.Mesh(
        new THREE.BoxGeometry(0.98, 0.1, 0.55),
        new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.5 }),
      );
      aw.position.set(minX + i, 2.25, maxZ + 0.65);
      aw.rotation.x = 0.28;
      aw.castShadow = true;
      bGroup.add(aw);
    }
  } else if (roofChar === 'G') {
    // Grand Gym / Tournament Arena: Two-tier temple roof + Golden Ridge Crest + Trophy Emblem
    const shape1 = new THREE.Shape();
    const halfD = (bd + 0.6) / 2;
    shape1.moveTo(-halfD, 0);
    shape1.lineTo(0, 1.55);
    shape1.lineTo(halfD, 0);
    shape1.closePath();
    const geo1 = new THREE.ExtrudeGeometry(shape1, { depth: bw + 0.7, bevelEnabled: false });
    geo1.rotateY(Math.PI / 2);
    const roof1 = new THREE.Mesh(geo1, roofMat);
    roof1.position.set(minX - 0.85, wallH + 0.12, cz);
    roof1.castShadow = true;
    roof1.receiveShadow = true;
    bGroup.add(roof1);
    // Gold ridge beam & emblem
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.35, metalness: 0.4, roughness: 0.3 });
    add3DBox(bGroup, bw + 0.85, 0.22, 0.26, goldMat, cx, wallH + 1.68, cz);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), goldMat);
    crest.position.set(cx, wallH + 0.82, maxZ + 0.56);
    bGroup.add(crest);
  } else if (app?.roofStyle === 'skyscraper') {
    // Tall Metropolitan / Cyber Glass Curtain-Wall Crown & Neon Beacon
    add3DBox(bGroup, bw + 0.12, 0.52, bd + 0.12, corniceMat, cx, wallH + 0.25, cz);
    const towerTop = new THREE.Mesh(
      new THREE.BoxGeometry(bw * 0.7, 1.35, bd * 0.7),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: app.isCyber ? 0x38bdf8 : 0x64748b, emissiveIntensity: app.isCyber ? 0.55 : 0.1 }),
    );
    towerTop.position.set(cx, wallH + 1.15, cz);
    bGroup.add(towerTop);
    addFramedWindow3D(bGroup, cx, wallH - 0.8, maxZ + 0.48, 0, bw * 0.55, 0.8, false);
  } else if (app?.roofStyle === 'dome') {
    // Sandstone Oasis Dome / Cosmic Observatory Planetarium Dome
    add3DBox(bGroup, bw + 0.2, 0.25, bd + 0.2, corniceMat, cx, wallH + 0.18, cz);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(Math.min(bw, bd) * 0.42, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      roofMat,
    );
    dome.position.set(cx, wallH + 0.28, cz);
    bGroup.add(dome);
  } else if (app?.roofStyle === 'pagoda') {
    // Multi-tiered Curved Pagoda Temple Roof
    add3DBox(bGroup, bw + 0.85, 0.26, bd + 0.85, roofMat, cx, wallH + 0.18, cz);
    add3DBox(bGroup, bw * 0.68, 0.9, bd * 0.68, wallMat, cx, wallH + 0.75, cz);
    add3DBox(bGroup, bw * 0.82, 0.22, bd * 0.82, roofMat, cx, wallH + 1.25, cz);
  } else if (app?.roofStyle === 'factory') {
    // Industrial Foundry Sawtooth Shed + Smokestack
    add3DBox(bGroup, bw + 0.2, 0.35, bd + 0.2, roofMat, cx, wallH + 0.22, cz);
    const stack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.44, 1.85, 10),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 }),
    );
    stack.position.set(maxX - 0.7, wallH + 1.2, minZ + 0.7);
    bGroup.add(stack);
  } else {
    // House ('h'), Hall ('c'), Lab ('r'): True 3D Pitched Gable Roof + Chimney or Solar Array
    const overhang = 0.55;
    const halfD = (bd + overhang) / 2;
    const pitchH = roofChar === 'r' ? 1.1 : 1.5;
    const shape = new THREE.Shape();
    shape.moveTo(-halfD, 0);
    shape.lineTo(0, pitchH);
    shape.lineTo(halfD, 0);
    shape.closePath();

    const extGeo = new THREE.ExtrudeGeometry(shape, { depth: bw + overhang, bevelEnabled: false });
    extGeo.rotateY(Math.PI / 2);
    const pitchedRoof = new THREE.Mesh(extGeo, roofMat);
    pitchedRoof.position.set(minX - 0.5 - overhang / 2, wallH + 0.1, cz);
    pitchedRoof.castShadow = true;
    pitchedRoof.receiveShadow = true;
    bGroup.add(pitchedRoof);

    // Ridge beam cap
    add3DBox(bGroup, bw + overhang + 0.1, 0.14, 0.22, pilasterMat, cx, wallH + 0.12 + pitchH, cz);

    if (roofChar === 'r') {
      // Lab solar panels on south roof slope
      const solarMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x1d4ed8, emissiveIntensity: 0.25, roughness: 0.2 });
      for (const sx of [-1.2, 0, 1.2]) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 1.35), solarMat);
        panel.position.set(cx + sx, wallH + 0.72, cz + 0.9);
        panel.rotation.x = 0.44;
        bGroup.add(panel);
      }
    } else {
      // Brick Chimney with stone cap
      const brickMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85 });
      add3DBox(bGroup, 0.56, 1.25, 0.56, brickMat, maxX - 0.65, wallH + 1.05, minZ + 0.65);
      add3DBox(bGroup, 0.68, 0.12, 0.68, plinthMat, maxX - 0.65, wallH + 1.7, minZ + 0.65);
    }
  }

  parent.add(bGroup);
  if (lodBuildings) lodBuildings.push({ cx, cz, group: bGroup });
}

const MOVE_COLORS = {
  Fire: [0xff4d4d, 0xff9f43, 0xfacc15],
  Water: [0x38bdf8, 0x0284c7, 0xe0f2fe],
  Grass: [0x22c55e, 0x86efac, 0x15803d],
  Electric: [0xfacc15, 0xfef08a, 0x38bdf8],
  Bug: [0x84cc16, 0xfacc15, 0xffffff],
  Normal: [0xf8fafc, 0xfde68a, 0x94a3b8],
};

function makePokeball3D(topColor = 0xef4444) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.3 }),
  );
  const bot = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }),
  );
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.245, 0.245, 0.05, 12),
    new THREE.MeshStandardMaterial({ color: 0x111827 }),
  );
  const btn = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x94a3b8 }),
  );
  btn.position.z = 0.22;
  g.add(top, bot, band, btn);
  return g;
}

function addInstancedBatch(parent, geo, mat, positions, castShadow = false, receiveShadow = false) {
  if (positions.length === 0) return null;
  const inst = new THREE.InstancedMesh(geo, mat, positions.length);
  inst.castShadow = castShadow;
  inst.receiveShadow = receiveShadow;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < positions.length; i += 1) {
    const p = positions[i];
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0);
    dummy.scale.set(p.sx || 1, p.sy || 1, p.sz || 1);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  parent.add(inst);
  return inst;
}

export class GameRenderer3D {
  constructor(canvas, width = 720, height = 480) {
    this.canvas = canvas;
    this.width = width;
    this.height = height;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    this.initOverworldScene();
    this.initBattleScene();
  }

  initOverworldScene() {
    this.owScene = new THREE.Scene();
    this.owScene.background = new THREE.Color(0x87ceeb);
    this.owScene.fog = new THREE.Fog(0x87ceeb, 24, 58);

    this.owCam = new THREE.PerspectiveCamera(44, this.width / this.height, 0.1, 140);
    this.owCam.position.set(6, 4.8, 13.5);

    const hemi = new THREE.HemisphereLight(0xfef9c3, 0x3b6e4c, 0.95);
    this.owHemi = hemi;
    this.owScene.add(hemi);

    this.owSun = new THREE.DirectionalLight(0xfffbeb, 1.35);
    this.owSun.position.set(14, 24, 16);
    this.owSun.castShadow = true;
    this.owSun.shadow.mapSize.set(1024, 1024);
    this.owSun.shadow.camera.near = 2;
    this.owSun.shadow.camera.far = 70;
    const d = 22;
    this.owSun.shadow.camera.left = -d;
    this.owSun.shadow.camera.right = d;
    this.owSun.shadow.camera.top = d;
    this.owSun.shadow.camera.bottom = -d;
    this.owScene.add(this.owSun);
    this.owScene.add(this.owSun.target);

    this.mapGroup = new THREE.Group();
    this.owScene.add(this.mapGroup);

    this.playerMesh = createCharacter3D('player');
    this.owScene.add(this.playerMesh);

    this.npcMeshes = new Map();
    this.livingNpcMeshes = new Map();
    this.citizenPartnerMeshes = new Map();
    this.vehicleMeshes = new Map();
    this.wildMeshes = new Map();
    this.peerMeshes = new Map();
    this.pickupMeshes = new Map();
    this.starterOrbMeshes = [];
    this.fountainWaterMeshes = [];
    this.cityAnimatedDecor = [];
    this.lodBuildings = [];
    this.playerBikeMesh = buildPlayerBike3D();
    this.playerBikeMesh.visible = false;
    this.playerMesh.add(this.playerBikeMesh);
    this.lastLodPx = -999;
    this.lastLodPz = -999;
    this.aiDynamicGroup = new THREE.Group();
    this.owScene.add(this.aiDynamicGroup);
    this.aiVisualKey = '';
    this.aiAnimatedMeshes = [];
    this.centerState = null;
    this.chamberState = null;
    this.cinematicFocus = null;
    this.builtMapId = null;

    // Third-person camera state
    this.camYaw = 0;
    this.targetCamYaw = 0;
    this.camPitch = 0.44;
    this.camZoom = 6.6;
    this.currentCamDist = 6.6;
  }

  orbitCamera(dYaw, dPitch = 0) {
    this.targetCamYaw += dYaw;
    this.camPitch = Math.max(0.22, Math.min(1.05, this.camPitch + dPitch));
  }

  zoomCamera(delta) {
    this.camZoom = Math.max(3.4, Math.min(11.8, this.camZoom + delta));
  }

  snapCameraForMap(px, pz) {
    // Keep consistent North-facing camera orientation across indoor/outdoor warps
    // so building doors & roads never flip upside-down on exit!
    this.camYaw = 0;
    this.targetCamYaw = 0;
    this.currentCamDist = this.camZoom;
    const horizDist = Math.cos(this.camPitch) * this.camZoom;
    const vertHeight = Math.max(1.85, 1.25 + Math.sin(this.camPitch) * this.camZoom);
    this.owCam.position.set(px, vertHeight, pz + horizDist);
    this.owCam.lookAt(px, 1.22, pz);
  }

  snapCameraBehindPlayer(dir = 'up') {
    const yawMap = { up: 0, down: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 };
    const desired = yawMap[dir] ?? 0;
    // Shortest angular delta
    let diff = desired - this.targetCamYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.targetCamYaw += diff;
  }

  getCameraYaw() {
    return this.camYaw;
  }

  resolveCameraCollision(map, tx, ty, tz, camX, camY, camZ) {
    if (!map || !map.rows) return 1;
    const steps = 18;
    for (let i = 2; i <= steps; i += 1) {
      const f = i / steps;
      const sx = Math.round(tx + (camX - tx) * f);
      const sy = ty + (camY - ty) * f;
      const sz = Math.round(tz + (camZ - tz) * f);
      if (sx < 0 || sz < 0 || sx >= map.width || sz >= map.height) {
        if (map.indoor) return Math.max(0.32, (i - 1) / steps);
        continue;
      }
      const ch = map.rows[sz][sx];
      if (ch === '#' && sy < 3.0) return Math.max(0.34, (i - 1) / steps);
      if (BLD_TILES.has(ch) && sy < 6.5) return Math.max(0.34, (i - 1) / steps);
      if (ch === 'T' && sy < 3.6) return Math.max(0.36, (i - 1) / steps);
    }
    return 1;
  }

  initBattleScene() {
    this.btScene = new THREE.Scene();
    this.btScene.background = new THREE.Color(0x9be0ec);
    this.btScene.fog = new THREE.Fog(0xdbeafe, 16, 48);

    this.btCam = new THREE.PerspectiveCamera(42, this.width / this.height, 0.1, 80);
    this.btCam.position.set(-4.8, 3.1, 5.4);
    this.btCam.lookAt(0.2, 0.9, -0.2);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x4d7c4f, 1.0);
    this.btScene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.3);
    sun.position.set(6, 12, 8);
    sun.castShadow = true;
    this.btScene.add(sun);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(24, 36),
      new THREE.MeshStandardMaterial({
        map: getGroundTexture('town', 12, 12),
        roughness: 0.9,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.btScene.add(floor);

    for (let i = 0; i < 16; i += 1) {
      const ang = (Math.PI * 2 * i) / 16;
      const dist = 12 + (i % 3) * 2.5;
      const hill = new THREE.Mesh(
        new THREE.ConeGeometry(2.8, 3.4 + (i % 2), 8),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x3b8a42 : 0x2d6a4f, roughness: 0.9 }),
      );
      hill.position.set(Math.cos(ang) * dist, 1.5, Math.sin(ang) * dist);
      this.btScene.add(hill);
    }

    const makePad = (x, z) => {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(1.55, 1.75, 0.18, 24),
        new THREE.MeshStandardMaterial({ color: 0x5d9e4d, roughness: 0.78 }),
      );
      base.position.set(x, 0.09, z);
      base.receiveShadow = true;
      this.btScene.add(base);
    };
    makePad(-2.2, 1.8);
    makePad(2.2, -1.8);

    this.btPlayerPos = new THREE.Vector3(-2.2, 0.18, 1.8);
    this.btEnemyPos = new THREE.Vector3(2.2, 0.18, -1.8);
    this.btPlayerMesh = null;
    this.btPlayerSpecies = null;
    this.btEnemyMesh = null;
    this.btEnemySpecies = null;

    this.btVfxGroup = new THREE.Group();
    this.btScene.add(this.btVfxGroup);
    this.attackAnim = null;
    this.orbAnim = null;
    this.btParticles = [];
  }

  ensureOverworldMap(map, collectedPickups) {
    if (this.builtMapId === map.id) return;
    this.builtMapId = map.id;

    while (this.mapGroup.children.length > 0) {
      this.mapGroup.remove(this.mapGroup.children[0]);
    }
    this.npcMeshes.clear();
    if (this.livingNpcMeshes) this.livingNpcMeshes.clear();
    if (this.citizenPartnerMeshes) this.citizenPartnerMeshes.clear();
    if (this.vehicleMeshes) this.vehicleMeshes.clear();
    if (this.wildMeshes) this.wildMeshes.clear();
    this.pickupMeshes.clear();
    this.starterOrbMeshes = [];
    this.fountainWaterMeshes = [];
    this.cityAnimatedDecor = [];
    this.centerState = null;
    this.chamberState = null;
    if (this.lodBuildings) this.lodBuildings = [];
    this.lastLodPx = -999;
    this.lastLodPz = -999;

    if (map.isSecretChamber) {
      const ch = buildSecretChamber3D(this.mapGroup, map);
      this.chamberState = ch;
      this.owScene.background = new THREE.Color(ch.pal.sky);
      this.owScene.fog = new THREE.Fog(ch.pal.sky, 14, 34);
      return;
    }

    if (map.biome === 'hospital') {
      this.owScene.background = new THREE.Color(0x281e26);
      this.owScene.fog = new THREE.Fog(0x281e26, 20, 46);
      this.centerState = buildPokemonCenter3D(this.mapGroup, map, this.npcMeshes);
      return;
    }

    if (map.indoor && (map.shopCategory || map.biome === 'shop')) {
      this.owScene.background = new THREE.Color(0x1e293b);
      this.owScene.fog = new THREE.Fog(0x1e293b, 18, 42);
      buildThemedShopInterior3D(this.mapGroup, map, this.npcMeshes);
      return;
    }

    const cityTheme = getCityTheme(map.id);
    const skyColor = map.indoor ? 0x161b26 : (cityTheme?.skyHex || 0x87ceeb);
    this.owScene.background = new THREE.Color(skyColor);
    this.owScene.fog = new THREE.Fog(skyColor, 26, 62);

    const groundTex = getGroundTexture(map.biome, Math.max(1, Math.round((map.width + 12) / 2)), Math.max(1, Math.round((map.height + 12) / 2)));
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(map.width + 12, map.height + 12),
      new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.9 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(map.width / 2 - 0.5, 0, map.height / 2 - 0.5);
    ground.receiveShadow = true;
    this.mapGroup.add(ground);

    const mat = (color, rough = 0.75, emissive = 0) =>
      new THREE.MeshStandardMaterial({ color, roughness: rough, emissive, emissiveIntensity: emissive ? 0.55 : 0 });

    // Extract full connected 3D architectural buildings styled by City Theme!
    const { clusters, visited: bldVisited } = extractBuildingClusters(map);
    clusters.forEach((cluster, idx) => {
      buildArchitecturalBuilding3D(this.mapGroup, cluster, this.lodBuildings, map, idx);
    });
    if (!map.indoor) {
      this.cityAnimatedDecor = buildCityEnvironmentDecor3D(this.mapGroup, map);
    }

    // Instanced batches for terrain, foliage, props & interiors
    const roads = [];
    const matsExit = [];
    const doors = [];
    const treeTrunks = [];
    const treeLeaves1 = [];
    const treeLeaves2 = [];
    const grassBlades = [];
    const waterTiles = [];
    const ledges = [];
    const indoorWalls = [];
    const bookshelves = [];
    const flowers = { red: [], gold: [] };

    for (let row = 0; row < map.height; row += 1) {
      for (let col = 0; col < map.width; col += 1) {
        const ch = map.rows[row][col];
        const x = col;
        const z = row;
        const inBld = bldVisited.has(`${col},${row}`);

        if (ch === ',') roads.push({ x, y: 0.02, z });
        else if (ch === 'D') matsExit.push({ x, y: 0.02, z });
        else if (ch === 'd') doors.push({ x, y: 0.02, z });

        if (inBld) continue;

        if (ch === 'f') {
          flowers.red.push({ x: x - 0.24, y: 0.12, z: z - 0.18 });
          flowers.gold.push({ x: x + 0.22, y: 0.12, z: z + 0.2 });
        } else if (ch === 'g') {
          for (const [gx, gz] of [[-0.24, -0.2], [0.22, -0.18], [0, 0.04], [-0.18, 0.25], [0.24, 0.22]]) {
            grassBlades.push({ x: x + gx, y: 0.24, z: z + gz });
          }
        } else if (ch === '~') {
          waterTiles.push({ x, y: 0.02, z });
        } else if (ch === '_') {
          ledges.push({ x, y: 0.18, z: z + 0.25 });
        } else if (ch === 'T') {
          const j = ((col * 37 + row * 19) % 10) * 0.025;
          const sc = 0.92 + j;
          const ry = ((col + row) * 1.1) % Math.PI;
          treeTrunks.push({ x, y: 0.5 * sc, z, ry, sx: sc, sy: sc, sz: sc });
          treeLeaves1.push({ x, y: 1.4 * sc, z, ry, sx: sc, sy: sc, sz: sc });
          treeLeaves2.push({ x, y: 2.1 * sc, z, ry, sx: sc, sy: sc, sz: sc });
        } else if (ch === '#') {
          indoorWalls.push({ x, y: 1.05, z });
        } else if (ch === 'B') {
          bookshelves.push({ x, y: 0.72, z });
        } else if (ch === 'S') {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.72, 6), mat(0x5c361c));
          post.position.set(x, 0.36, z);
          const board = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.52, 0.12), mat(0x8b5e3c));
          board.position.set(x, 0.8, z);
          board.castShadow = true;
          const paper = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.36, 0.14), mat(0xfef3c7));
          paper.position.set(x, 0.8, z);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 0.22), mat(0x4a2c16));
          cap.position.set(x, 1.08, z);
          this.mapGroup.add(post, board, paper, cap);
        } else if (ch === 'L') {
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.24, 8), mat(0x334155));
          base.position.set(x, 0.12, z);
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 2.35, 8), mat(0x1e293b));
          pole.position.set(x, 1.18, z);
          pole.castShadow = true;
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.38), mat(0x1e293b));
          arm.position.set(x, 2.32, z + 0.16);
          const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.26, 6), mat(0xfef08a, 0.2, 0xfacc15));
          lamp.position.set(x, 2.18, z + 0.32);
          const hood = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.14, 6), mat(0x1e293b));
          hood.position.set(x, 2.34, z + 0.32);
          this.mapGroup.add(base, pole, arm, lamp, hood);
        } else if (ch === 'F') {
          const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.45, 16), mat(0xcbd5e1));
          basin.position.set(x, 0.22, z);
          basin.castShadow = true;
          const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.48, 16), mat(0x38bdf8, 0.2, 0x0284c7));
          pool.position.set(x, 0.24, z);
          const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.3, 12), mat(0x94a3b8));
          spire.position.set(x, 0.85, z);
          const spout = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), mat(0xbae6fd, 0.2, 0x38bdf8));
          spout.position.set(x, 1.6, z);
          this.mapGroup.add(basin, pool, spire, spout);
          this.fountainWaterMeshes.push(spout);
        } else if (ch === 'P') {
          const colMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.6, 10), mat(0xcbd5e1));
          colMesh.position.set(x, 0.8, z);
          colMesh.castShadow = true;
          const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24), mat(0xfacc15, 0.2, 0xf59e0b));
          gem.position.set(x, 1.82, z);
          this.mapGroup.add(colMesh, gem);
        } else if (ch === 'H') {
          const ped = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.1, 0.86), mat(0xf8fafc));
          ped.position.set(x, 0.55, z);
          const cross = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), mat(0xef4444, 0.3, 0xef4444));
          cross.position.set(x, 1.32, z);
          this.mapGroup.add(ped, cross);
        } else if (ch === 'b') {
          const frame = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.36, 0.96), mat(0xf8fafc));
          frame.position.set(x, 0.18, z);
          frame.castShadow = true;
          const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.18, 0.6), mat(0x38bdf8));
          blanket.position.set(x, 0.34, z + 0.14);
          const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.24), mat(0xffffff));
          pillow.position.set(x, 0.4, z - 0.26);
          this.mapGroup.add(frame, blanket, pillow);
        } else if (ch === 'M') {
          const desk = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.8), mat(0x475569));
          desk.position.set(x, 0.55, z);
          const scr = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.46, 0.84), mat(0x60a5fa, 0.2, 0x3b82f6));
          scr.position.set(x, 0.82, z);
          this.mapGroup.add(desk, scr);
        } else if (ch === '1' || ch === '2' || ch === '3') {
          const ped = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.92), mat(0xd4a373));
          ped.position.set(x, 0.36, z);
          ped.castShadow = true;
          const orbColor = ch === '1' ? 0xef4444 : ch === '2' ? 0x3b82f6 : 0x22c55e;
          const orb = makePokeball3D(orbColor);
          orb.position.set(x, 1.0, z);
          this.mapGroup.add(ped, orb);
          this.starterOrbMeshes.push(orb);
        }
      }
    }

    // Flush InstancedMeshes (Themed Roads & Biome-Distinct Vegetation!)
    const treeStyle = cityTheme?.treeStyle || 'oak';
    const roadStyle = cityTheme?.roadStyle || 'cobble';
    addInstancedBatch(this.mapGroup, new THREE.BoxGeometry(1, 0.06, 1), new THREE.MeshStandardMaterial({ map: getRoadTexture(map.indoor, roadStyle), roughness: 0.88 }), roads, false, true);
    addInstancedBatch(this.mapGroup, new THREE.BoxGeometry(1, 0.07, 1), mat(0xef4444), matsExit, false, true);
    addInstancedBatch(this.mapGroup, new THREE.BoxGeometry(1, 0.07, 1), mat(0xfacc15, 0.4, 0xf59e0b), doors, false, true);
    const trunkColor = treeStyle === 'neon_pylon' ? 0x1e293b : treeStyle === 'cactus' ? 0x15803d : 0x6b4423;
    const leaf1Color =
      treeStyle === 'sakura' ? 0xf9a8d4 :
      treeStyle === 'snow_pine' ? 0xe0f2fe :
      treeStyle === 'palm' ? 0x22c55e :
      treeStyle === 'crystal' ? 0x8b5cf6 :
      treeStyle === 'neon_pylon' ? 0x0ea5e9 :
      treeStyle === 'cactus' ? 0x22c55e :
      map.biome === 'woods' ? 0x1b4332 : 0x2d6a4f;
    const leaf2Color =
      treeStyle === 'sakura' ? 0xfbcfe8 :
      treeStyle === 'snow_pine' ? 0xffffff :
      treeStyle === 'crystal' ? 0xa855f7 :
      treeStyle === 'neon_pylon' ? 0x38bdf8 :
      map.biome === 'woods' ? 0x2d6a4f : 0x40916c;
    addInstancedBatch(this.mapGroup, new THREE.CylinderGeometry(0.18, 0.24, 1.0, 8), mat(trunkColor, 0.9), treeTrunks, true, false);
    addInstancedBatch(this.mapGroup, new THREE.ConeGeometry(0.68, 1.25, 8), mat(leaf1Color, 0.82), treeLeaves1, true, false);
    addInstancedBatch(this.mapGroup, new THREE.ConeGeometry(0.5, 1.0, 8), mat(leaf2Color, 0.78), treeLeaves2, true, false);
    addInstancedBatch(this.mapGroup, new THREE.ConeGeometry(0.13, 0.5, 5), mat(0x3ca336, 0.85), grassBlades);
    addInstancedBatch(
      this.mapGroup,
      new THREE.BoxGeometry(1.02, 0.08, 1.02),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.18, transparent: true, opacity: 0.86 }),
      waterTiles,
    );
    addInstancedBatch(this.mapGroup, new THREE.BoxGeometry(1, 0.36, 0.36), mat(0x7c532e, 0.9), ledges, true, false);
    addInstancedBatch(
      this.mapGroup,
      new THREE.BoxGeometry(1.02, 2.1, 1.02),
      new THREE.MeshStandardMaterial({ map: getWallTexture('indoor'), roughness: 0.78 }),
      indoorWalls,
      true,
      true,
    );
    addInstancedBatch(
      this.mapGroup,
      new THREE.BoxGeometry(0.95, 1.44, 0.68),
      new THREE.MeshStandardMaterial({ map: getBookshelfTexture(), roughness: 0.75 }),
      bookshelves,
      true,
      false,
    );
    addInstancedBatch(this.mapGroup, new THREE.SphereGeometry(0.11, 6, 6), mat(0xef476f, 0.6), flowers.red);
    addInstancedBatch(this.mapGroup, new THREE.SphereGeometry(0.11, 6, 6), mat(0xfacc15, 0.6), flowers.gold);

    // Build NPCs
    for (const npc of map.npcs) {
      const charMesh = createCharacter3D(npc.sprite);
      charMesh.position.set(npc.x, 0, npc.y);
      charMesh.rotation.y = DIR_YAW[npc.dir] ?? 0;
      this.mapGroup.add(charMesh);
      this.npcMeshes.set(npc.id, charMesh);
    }

    // Build uncollected pickups
    for (const item of map.pickups) {
      if (collectedPickups.has(item.id)) continue;
      const orb = makePokeball3D(0xef4444);
      orb.position.set(item.x, 0.35, item.y);
      this.mapGroup.add(orb);
      this.pickupMeshes.set(item.id, orb);
    }
  }

  syncAiVisuals(map, storyFlags, aiObstacles) {
    const activeGates = CITY_GATES.filter((g) => g.mapId === map.id && !storyFlags?.has(g.requiredFlag));
    const activeObs = (aiObstacles || []).filter((o) => o.mapId === map.id);
    const key = `${map.id}|${activeGates.map((g) => g.id).join(',')}|${activeObs.map((o) => o.id).join(',')}`;
    if (key === this.aiVisualKey) return;
    this.aiVisualKey = key;

    while (this.aiDynamicGroup.children.length > 0) {
      this.aiDynamicGroup.remove(this.aiDynamicGroup.children[0]);
    }
    this.aiAnimatedMeshes = [];

    for (const gate of activeGates) {
      for (let gx = gate.x; gx < gate.x + gate.width; gx += 1) {
        for (let gz = gate.y; gz < gate.y + gate.height; gz += 1) {
          const pylon = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.45),
            new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.9, transparent: true, opacity: 0.88 }),
          );
          pylon.position.set(gx, 0.9, gz);
          this.aiDynamicGroup.add(pylon);
          this.aiAnimatedMeshes.push({ type: 'crystal', mesh: pylon });
        }
      }
    }

    for (const obs of activeObs) {
      if (obs.kind === 'alpha_boss') {
        const boss = createMonster3D(obs.speciesId);
        boss.scale.setScalar(1.38);
        boss.position.set(obs.x, 0, obs.y);
        this.aiDynamicGroup.add(boss);
        this.aiAnimatedMeshes.push({ type: 'boss', mesh: boss });
      } else if (obs.kind === 'ambush') {
        const hunter = createCharacter3D('eclipse');
        hunter.position.set(obs.x, 0, obs.y);
        this.aiDynamicGroup.add(hunter);
        this.aiAnimatedMeshes.push({ type: 'char', mesh: hunter });
      } else {
        const crystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.55),
          new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x7e22ce, emissiveIntensity: 1.0, transparent: true, opacity: 0.9 }),
        );
        crystal.position.set(obs.x, 0.95, obs.y);
        this.aiDynamicGroup.add(crystal);
        this.aiAnimatedMeshes.push({ type: 'crystal', mesh: crystal });
      }
    }

    if (!map.indoor) {
      for (const sc of buildOverworldSecretPortals3D(this.aiDynamicGroup, map.id, storyFlags)) {
        this.aiAnimatedMeshes.push({ type: 'crystal', mesh: sc });
      }
    }
  }

  triggerCinematicFocus(wx, wz, frames = 85) {
    this.cinematicFocus = { wx, wz, timer: frames };
  }

  triggerCenterHealAnimation() {
    if (this.centerState) {
      this.centerState.healAnimTimer = 76;
    }
  }

  renderOverworld({ map, player, follower, leadSpeciesId, peers, livingNpcs = [], cityTraffic = [], bikeActive = false, roamingWilds = [], collectedPickups, animTick, isDialogue, storyFlags, aiObstacles, weather, worldTime = 720, onDoorSlide = null, chamberSwitchCount = 0 }) {
    this.ensureOverworldMap(map, collectedPickups);
    this.syncAiVisuals(map, storyFlags, aiObstacles);

    // Day-Night Cycle + Weather Atmosphere
    if (!map.indoor) {
      const m = ((worldTime % 1440) + 1440) % 1440;
      const hour = m / 60;
      let skyHex = 0x87ceeb;
      let sunInt = 1.35;
      let hemiInt = 0.95;
      if (hour >= 5 && hour < 8) {
        skyHex = 0xfdba74; // Dawn amber-peach
        sunInt = 1.05;
        hemiInt = 0.85;
      } else if (hour >= 8 && hour < 17) {
        skyHex = map.biome === 'summit' ? 0x9bb7d4 : map.biome === 'night' ? 0x312e81 : 0x87ceeb;
        sunInt = 1.38;
        hemiInt = 0.95;
      } else if (hour >= 17 && hour < 20.5) {
        skyHex = 0xf97316; // Dusk sunset orange
        sunInt = 0.95;
        hemiInt = 0.72;
      } else {
        skyHex = 0x0f172a; // Starry Night indigo
        sunInt = 0.45;
        hemiInt = 0.45;
      }
      const targetSky = new THREE.Color(skyHex);
      if (weather?.skyColor && weather.id !== 'clear') {
        targetSky.lerp(new THREE.Color(weather.skyColor), 0.52);
      }
      this.owScene.background.lerp(targetSky, 0.04);
      this.owScene.fog.color.lerp(targetSky, 0.04);
      this.owSun.intensity += (sunInt - this.owSun.intensity) * 0.05;
      if (this.owHemi) this.owHemi.intensity += (hemiInt - this.owHemi.intensity) * 0.05;
    }

    for (const item of this.aiAnimatedMeshes) {
      if (item.type === 'crystal') {
        item.mesh.rotation.y = animTick * 0.05;
        item.mesh.position.y = 0.92 + Math.sin(animTick * 0.08) * 0.14;
      } else if (item.type === 'boss') {
        animateMonster3D(item.mesh, animTick);
      } else if (item.type === 'char') {
        animateCharacter3D(item.mesh, false, animTick);
      }
    }

    for (const [id, mesh] of this.pickupMeshes.entries()) {
      if (collectedPickups.has(id)) {
        mesh.visible = false;
      } else {
        mesh.rotation.y = animTick * 0.05;
        mesh.position.y = 0.35 + Math.sin(animTick * 0.08) * 0.08;
      }
    }

    for (let i = 0; i < this.starterOrbMeshes.length; i += 1) {
      const orb = this.starterOrbMeshes[i];
      orb.rotation.y = animTick * 0.04 + i;
      orb.position.y = 1.0 + Math.sin(animTick * 0.07 + i) * 0.07;
    }

    for (const spout of this.fountainWaterMeshes) {
      const s = 0.9 + Math.sin(animTick * 0.2) * 0.22;
      spout.scale.set(s, s * 1.3, s);
    }

    const t = player.moving ? player.moveProgress : 0;
    const px = player.fromX + (player.x - player.fromX) * t;
    const pz = player.fromY + (player.y - player.fromY) * t;
    const hopY = player.hop ? Math.sin(t * Math.PI) * 0.85 : 0;

    this.playerMesh.position.set(px, bikeActive && !map.indoor ? hopY + 0.16 : hopY, pz);
    this.playerMesh.rotation.y = DIR_YAW[player.dir] ?? 0;
    if (this.playerBikeMesh) this.playerBikeMesh.visible = Boolean(bikeActive && !map.indoor);
    animateCharacter3D(this.playerMesh, player.moving, animTick);

    for (const dec of this.cityAnimatedDecor || []) {
      if (dec.type === 'crystal' && dec.mesh) {
        dec.mesh.rotation.y = animTick * 0.04;
      }
    }

    // Animated Street Traffic Vehicles (Cars, Bicycles, Coastal Boats, Drones, Carts)
    const activeVehIds = new Set();
    for (const veh of cityTraffic) {
      if (!veh || map.indoor) continue;
      if ((veh.x - px) ** 2 + (veh.y - pz) ** 2 > 1400) continue;
      activeVehIds.add(veh.id);
      let vMesh = this.vehicleMeshes.get(veh.id);
      if (!vMesh) {
        vMesh = buildVehicleMesh3D(veh);
        this.mapGroup.add(vMesh);
        this.vehicleMeshes.set(veh.id, vMesh);
      }
      vMesh.visible = true;
      vMesh.position.set(veh.x, 0, veh.y);
      vMesh.rotation.y = veh.dir >= 0 ? 0 : Math.PI;
    }
    for (const [id, vMesh] of this.vehicleMeshes.entries()) {
      if (!activeVehIds.has(id)) vMesh.visible = false;
    }

    if (this.centerState) {
      animatePokemonCenter3D(this.centerState, px, pz, animTick, onDoorSlide);
    }
    if (this.chamberState) {
      animateSecretChamber3D(this.chamberState, storyFlags, chamberSwitchCount, animTick);
    }

    for (const npcMesh of this.npcMeshes.values()) {
      animateCharacter3D(npcMesh, false, animTick);
    }

    // Living Scheduled Citizens + Walking Partner Pokémon with distance LOD culling
    const activeCitizenIds = new Set();
    for (const c of livingNpcs) {
      if (!c) continue;
      const distSq = (c.renderX - px) ** 2 + (c.renderY - pz) ** 2;
      if (distSq > 900) continue; // > 30 tiles culled for performance
      activeCitizenIds.add(c.id);
      let mesh = this.livingNpcMeshes.get(c.id);
      if (!mesh) {
        mesh = createCharacter3D(c.sprite);
        this.mapGroup.add(mesh);
        this.livingNpcMeshes.set(c.id, mesh);
      }
      mesh.visible = true;
      mesh.position.set(c.renderX, c.pose === 'sit' ? -0.18 : 0, c.renderY);
      mesh.rotation.y = DIR_YAW[c.dir] ?? 0;
      animateCharacter3D(mesh, c.moving, animTick);

      if (c.partnerSpeciesId) {
        let pMesh = this.citizenPartnerMeshes.get(c.id);
        if (!pMesh) {
          pMesh = createMonster3D(c.partnerSpeciesId);
          pMesh.scale.setScalar(0.62);
          this.mapGroup.add(pMesh);
          this.citizenPartnerMeshes.set(c.id, pMesh);
        }
        pMesh.visible = true;
        const offX = c.dir === 'left' ? 0.68 : c.dir === 'right' ? -0.68 : 0.62;
        const offZ = c.dir === 'up' ? 0.68 : c.dir === 'down' ? -0.68 : 0;
        pMesh.position.set(c.renderX + offX, Math.abs(Math.sin(animTick * 0.14)) * 0.1, c.renderY + offZ);
        pMesh.rotation.y = DIR_YAW[c.dir] ?? 0;
        animateMonster3D(pMesh, animTick);
      }
    }
    for (const [id, mesh] of this.livingNpcMeshes.entries()) {
      if (!activeCitizenIds.has(id)) {
        mesh.visible = false;
        const pm = this.citizenPartnerMeshes.get(id);
        if (pm) pm.visible = false;
      }
    }

    // Intelligent Roaming Wild Pokémon with State Animations & LOD Culling
    const activeWildIds = new Set();
    for (const w of roamingWilds) {
      if (!w) continue;
      const distSq = (w.renderX - px) ** 2 + (w.renderY - pz) ** 2;
      if (distSq > 1050) continue;
      activeWildIds.add(w.id);
      let mesh = this.wildMeshes.get(w.id);
      if (!mesh) {
        mesh = createMonster3D(w.speciesId);
        mesh.scale.setScalar(w.rarity === 'RARE' ? 0.92 : 0.72);
        this.mapGroup.add(mesh);
        this.wildMeshes.set(w.id, mesh);
      }
      mesh.visible = true;
      const hop = w.state === 'SLEEPING' ? 0 : Math.abs(Math.sin(animTick * (w.state === 'FLEEING' ? 0.35 : 0.16))) * (w.moving ? 0.16 : 0.04);
      mesh.position.set(w.renderX, hop, w.renderY);
      mesh.rotation.y = DIR_YAW[w.dir] ?? 0;
      mesh.rotation.x = w.state === 'SLEEPING' ? 0.38 : 0;
      animateMonster3D(mesh, animTick);
    }
    for (const [id, mesh] of this.wildMeshes.entries()) {
      if (!activeWildIds.has(id)) mesh.visible = false;
    }

    // Building LOD & Frustum Distance Culling (updates every ~2 tiles moved)
    if (this.lodBuildings && Math.hypot(px - this.lastLodPx, pz - this.lastLodPz) > 2.0) {
      this.lastLodPx = px;
      this.lastLodPz = pz;
      for (const b of this.lodBuildings) {
        const dSq = (b.cx - px) ** 2 + (b.cz - pz) ** 2;
        b.group.visible = dSq <= 1900; // Hide buildings beyond ~43.5 tiles
      }
    }

    const visiblePeers = new Set();
    for (const peer of peers.values()) {
      if (peer.mapId !== map.id) continue;
      visiblePeers.add(peer.username);
      let entry = this.peerMeshes.get(peer.username);
      if (!entry) {
        const charMesh = createCharacter3D('peer');
        this.owScene.add(charMesh);
        entry = { charMesh };
        this.peerMeshes.set(peer.username, entry);
      }
      const pMoving = Math.hypot(peer.targetX - peer.renderX, peer.targetY - peer.renderY) > 0.06;
      entry.charMesh.visible = true;
      entry.charMesh.position.set(peer.renderX, 0, peer.renderY);
      entry.charMesh.rotation.y = DIR_YAW[peer.dir] ?? 0;
      animateCharacter3D(entry.charMesh, pMoving, animTick);
    }

    for (const [uname, entry] of this.peerMeshes.entries()) {
      if (!visiblePeers.has(uname)) {
        entry.charMesh.visible = false;
      }
    }

    // Smooth Third-Person Camera with Orbit, Zoom & Wall Collision Avoidance
    this.camYaw += (this.targetCamYaw - this.camYaw) * 0.18;
    const baseDist = isDialogue ? 4.1 : map.indoor ? Math.min(this.camZoom, 5.8) : this.camZoom;
    const pitch = isDialogue ? 0.34 : this.camPitch;
    const horizDist = Math.cos(pitch) * baseDist;
    const vertHeight = 1.25 + Math.sin(pitch) * baseDist;

    const lookY = isDialogue ? 1.28 : 1.22;
    let targetLookX = px;
    let targetLookZ = pz;
    if (this.cinematicFocus && this.cinematicFocus.timer > 0) {
      this.cinematicFocus.timer -= 1;
      targetLookX = this.cinematicFocus.wx;
      targetLookZ = this.cinematicFocus.wz;
      if (this.cinematicFocus.timer <= 0) this.cinematicFocus = null;
    }

    const idealX = targetLookX + Math.sin(this.camYaw) * horizDist;
    const idealY = Math.max(1.85, vertHeight);
    const idealZ = targetLookZ + Math.cos(this.camYaw) * horizDist;

    const colFactor = this.resolveCameraCollision(map, targetLookX, lookY, targetLookZ, idealX, idealY, idealZ);
    const targetDist = Math.max(2.0, baseDist * colFactor);
    const lerpRate = targetDist < this.currentCamDist ? 0.42 : 0.14;
    this.currentCamDist += (targetDist - this.currentCamDist) * lerpRate;

    const clampedRatio = this.currentCamDist / Math.max(0.1, baseDist);
    const finalX = targetLookX + (idealX - targetLookX) * clampedRatio;
    const finalY = lookY + (idealY - lookY) * clampedRatio;
    const finalZ = targetLookZ + (idealZ - targetLookZ) * clampedRatio;

    this.owCam.position.x += (finalX - this.owCam.position.x) * 0.24;
    this.owCam.position.y += (finalY - this.owCam.position.y) * 0.24;
    this.owCam.position.z += (finalZ - this.owCam.position.z) * 0.24;
    this.owCam.lookAt(targetLookX, lookY, targetLookZ);

    this.owSun.position.set(px + 12, 22, pz + 14);
    this.owSun.target.position.set(px, 0, pz);

    this.renderer.render(this.owScene, this.owCam);
  }

  projectToScreen(wx, wy, wz) {
    const v = new THREE.Vector3(wx, wy, wz);
    v.project(this.owCam);
    return {
      x: (v.x * 0.5 + 0.5) * this.width,
      y: (-v.y * 0.5 + 0.5) * this.height,
      visible: v.z < 1,
    };
  }

  triggerAttackAnimation({ attackerSide, moveType, isStatus }) {
    while (this.btVfxGroup.children.length > 0) {
      this.btVfxGroup.remove(this.btVfxGroup.children[0]);
    }
    const colors = MOVE_COLORS[moveType] || MOVE_COLORS.Normal;
    const proj = new THREE.Group();

    if (isStatus) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.65, 0.08, 8, 20),
        new THREE.MeshBasicMaterial({ color: colors[0], transparent: true, opacity: 0.9 }),
      );
      ring.rotation.x = Math.PI / 2;
      proj.add(ring);
    } else if (moveType === 'Fire') {
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 12, 10),
        new THREE.MeshStandardMaterial({ color: colors[2], emissive: colors[0], emissiveIntensity: 1.4 }),
      );
      proj.add(core);
      for (let i = 0; i < 6; i += 1) {
        const sub = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), new THREE.MeshBasicMaterial({ color: colors[i % 3] }));
        const a = (Math.PI * 2 * i) / 6;
        sub.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0);
        proj.add(sub);
      }
    } else if (moveType === 'Water') {
      for (let i = 0; i < 5; i += 1) {
        const drop = new THREE.Mesh(
          new THREE.SphereGeometry(0.26 - i * 0.03, 10, 8),
          new THREE.MeshStandardMaterial({ color: colors[i % 2], emissive: 0x0284c7, emissiveIntensity: 0.8 }),
        );
        drop.position.z = -i * 0.28;
        proj.add(drop);
      }
    } else if (moveType === 'Grass') {
      for (let i = 0; i < 4; i += 1) {
        const leaf = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 0.07, 0.22),
          new THREE.MeshStandardMaterial({ color: colors[i % 2], emissive: 0x15803d, emissiveIntensity: 0.6 }),
        );
        leaf.rotation.y = (Math.PI / 2) * i;
        proj.add(leaf);
      }
    } else if (moveType === 'Electric') {
      const bolt = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42),
        new THREE.MeshStandardMaterial({ color: colors[0], emissive: colors[1], emissiveIntensity: 1.5 }),
      );
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.06, 6, 16), new THREE.MeshBasicMaterial({ color: colors[2] }));
      proj.add(bolt, ring);
    } else {
      const comet = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 12, 10),
        new THREE.MeshStandardMaterial({ color: colors[0], emissive: colors[1], emissiveIntensity: 1.0 }),
      );
      proj.add(comet);
    }

    proj.visible = false;
    this.btVfxGroup.add(proj);
    this.attackAnim = { attackerSide, moveType, isStatus, proj, progress: 0, duration: 46, burstDone: false };
  }

  triggerOrbCaptureAnimation() {
    while (this.btVfxGroup.children.length > 0) {
      this.btVfxGroup.remove(this.btVfxGroup.children[0]);
    }
    const orb = makePokeball3D(0xef4444);
    orb.scale.setScalar(1.3);
    this.btVfxGroup.add(orb);
    this.orbAnim = { orb, progress: 0, duration: 54 };
  }

  spawnImpactBurst(pos, moveType) {
    const colors = MOVE_COLORS[moveType] || MOVE_COLORS.Normal;
    for (let i = 0; i < 22; i += 1) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }));
      mesh.position.set(pos.x, pos.y + 0.75, pos.z);
      const theta = Math.random() * Math.PI * 2;
      const spd = 0.06 + Math.random() * 0.14;
      this.btScene.add(mesh);
      this.btParticles.push({
        mesh,
        vx: Math.cos(theta) * spd,
        vy: 0.08 + Math.random() * 0.12,
        vz: Math.sin(theta) * spd,
        life: 24 + Math.floor(Math.random() * 10),
      });
    }
  }

  renderBattle({ playerSpeciesId, enemySpeciesId, playerAlive, enemyAlive, animTick }) {
    if (this.btPlayerSpecies !== playerSpeciesId) {
      if (this.btPlayerMesh) this.btScene.remove(this.btPlayerMesh);
      this.btPlayerMesh = createMonster3D(playerSpeciesId);
      this.btPlayerMesh.scale.setScalar(1.25);
      this.btPlayerSpecies = playerSpeciesId;
      this.btScene.add(this.btPlayerMesh);
    }
    if (this.btEnemySpecies !== enemySpeciesId) {
      if (this.btEnemyMesh) this.btScene.remove(this.btEnemyMesh);
      this.btEnemyMesh = createMonster3D(enemySpeciesId);
      this.btEnemyMesh.scale.setScalar(1.25);
      this.btEnemySpecies = enemySpeciesId;
      this.btScene.add(this.btEnemyMesh);
    }

    this.btPlayerMesh.visible = playerAlive;
    this.btEnemyMesh.visible = enemyAlive;

    this.btPlayerMesh.position.copy(this.btPlayerPos);
    this.btPlayerMesh.position.y += Math.sin(animTick * 0.08) * 0.05;
    this.btPlayerMesh.lookAt(this.btEnemyPos.x, this.btPlayerPos.y, this.btEnemyPos.z);

    this.btEnemyMesh.position.copy(this.btEnemyPos);
    this.btEnemyMesh.position.y += Math.cos(animTick * 0.08) * 0.05;
    this.btEnemyMesh.lookAt(this.btPlayerPos.x, this.btEnemyPos.y, this.btPlayerPos.z);

    animateMonster3D(this.btPlayerMesh, animTick);
    animateMonster3D(this.btEnemyMesh, animTick);

    if (this.attackAnim) {
      const a = this.attackAnim;
      a.progress += 1 / a.duration;
      const p = Math.min(1, a.progress);

      const attMesh = a.attackerSide === 'player' ? this.btPlayerMesh : this.btEnemyMesh;
      const defMesh = a.attackerSide === 'player' ? this.btEnemyMesh : this.btPlayerMesh;
      const startPos = a.attackerSide === 'player' ? this.btPlayerPos : this.btEnemyPos;
      const endPos = a.attackerSide === 'player' ? this.btEnemyPos : this.btPlayerPos;
      const dirVec = new THREE.Vector3().subVectors(endPos, startPos).normalize();

      if (p < 0.38) {
        const lunge = Math.sin((p / 0.38) * Math.PI) * 0.95;
        attMesh.position.addScaledVector(dirVec, lunge);
        attMesh.position.y += Math.sin((p / 0.38) * Math.PI) * 0.35;
      }

      if (p >= 0.2 && p <= 0.68) {
        const fp = (p - 0.2) / 0.48;
        a.proj.visible = true;
        if (a.isStatus) {
          a.proj.position.set(endPos.x, endPos.y + 0.6, endPos.z);
          a.proj.scale.setScalar(0.5 + fp * 1.4);
        } else {
          a.proj.position.lerpVectors(startPos, endPos, fp);
          a.proj.position.y += 0.75 + Math.sin(fp * Math.PI) * 0.65;
          a.proj.rotation.y += 0.32;
          a.proj.rotation.z += 0.22;
        }
      } else {
        a.proj.visible = false;
      }

      if (p >= 0.64) {
        if (!a.burstDone) {
          a.burstDone = true;
          this.spawnImpactBurst(endPos, a.moveType);
        }
        const kp = (p - 0.64) / 0.36;
        const recoil = Math.sin(kp * Math.PI) * 0.65;
        defMesh.position.addScaledVector(dirVec, recoil);
        defMesh.position.x += Math.sin(kp * 28) * 0.14;
      }

      if (p >= 1) {
        this.btVfxGroup.remove(a.proj);
        this.attackAnim = null;
      }
    }

    if (this.orbAnim) {
      const oa = this.orbAnim;
      oa.progress += 1 / oa.duration;
      const p = Math.min(1, oa.progress);
      if (p < 0.4) {
        const fp = p / 0.4;
        oa.orb.position.lerpVectors(this.btPlayerPos, this.btEnemyPos, fp);
        oa.orb.position.y += 0.5 + Math.sin(fp * Math.PI) * 2.2;
        oa.orb.rotation.x += 0.25;
      } else {
        this.btEnemyMesh.visible = false;
        oa.orb.position.set(this.btEnemyPos.x, 0.32, this.btEnemyPos.z);
        oa.orb.rotation.z = Math.sin((p - 0.4) * 32) * 0.45;
      }
      if (p >= 1) {
        this.btVfxGroup.remove(oa.orb);
        this.orbAnim = null;
      }
    }

    this.btParticles = this.btParticles.filter((pt) => {
      pt.mesh.position.x += pt.vx;
      pt.mesh.position.y += pt.vy;
      pt.mesh.position.z += pt.vz;
      pt.vy -= 0.008;
      pt.life -= 1;
      if (pt.life <= 0) {
        this.btScene.remove(pt.mesh);
        return false;
      }
      return true;
    });

    this.btCam.position.x = -4.7 + Math.sin(animTick * 0.015) * 0.35;
    this.btCam.position.y = 3.05 + Math.cos(animTick * 0.012) * 0.12;
    this.btCam.lookAt(0.2, 0.85, -0.15);

    this.renderer.render(this.btScene, this.btCam);
  }
}
