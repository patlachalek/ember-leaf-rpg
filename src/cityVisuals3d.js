// Per-City 3D Architectural Themes, Biomes (Palms, Sakura, Snow Pines, Neon Pylons, Cacti),
// Outdoor Cafe & Park Furniture, Monuments, Animated City Traffic & Player Turbo Bike.

import * as THREE from 'three';
import { getCityTheme } from './shopCatalog.js';

export function getCityBuildingAppearance(map, roofChar, clusterIdx = 0) {
  const theme = getCityTheme(map.id);
  const scaleY = theme.buildingScaleY || 1.0;

  // Give skyscrapers / industrial towers dramatic varied heights without distorting interiors
  let roofStyle = 'gable';
  if (roofChar === 'C') roofStyle = 'barrel';
  else if (roofChar === 'K') roofStyle = 'parapet';
  else if (roofChar === 'G') roofStyle = 'arena';
  else if (theme.archStyle === 'cyber_skyscraper' || theme.archStyle === 'modern_metro') {
    roofStyle = clusterIdx % 2 === 0 ? 'skyscraper' : 'parapet';
  } else if (theme.archStyle === 'desert_bazaar' || theme.archStyle === 'cosmic_observatory') {
    roofStyle = 'dome';
  } else if (theme.archStyle === 'ancient_sakura' || theme.archStyle === 'astral_temple') {
    roofStyle = 'pagoda';
  } else if (theme.archStyle === 'industrial_factory' || theme.archStyle === 'volcanic_forge') {
    roofStyle = 'factory';
  }

  const wallH = (roofChar === 'G' ? 3.2 : 2.65) * (roofStyle === 'skyscraper' ? scaleY + (clusterIdx % 3) * 0.35 : Math.min(1.45, scaleY));

  const defaultRoofs = {
    r: { main: '#2563eb', dark: '#1e40af', trim: 0xe2e8f0 },
    h: { main: '#dc2626', dark: '#991b1b', trim: 0xf5efe2 },
    G: { main: '#d97706', dark: '#92400e', trim: 0xfacc15 },
    C: { main: '#f8fafc', dark: '#dc2626', trim: 0xef4444 },
    K: { main: '#0284c7', dark: '#0369a1', trim: 0x38bdf8 },
    c: { main: '#7c3aed', dark: '#5b21b6', trim: 0xd6c7b2 },
  };
  const baseRoof = defaultRoofs[roofChar] || defaultRoofs.h;
  const roofHex = roofChar === 'C' || roofChar === 'G' ? baseRoof.main : theme.roofOverride || baseRoof.main;

  return {
    roofStyle,
    wallH,
    wallTint: theme.wallTint || 0xffffff,
    roofHex,
    roofDark: baseRoof.dark,
    trimHex: baseRoof.trim,
    isSnowy: map.biome === 'snow' || map.biome === 'summit',
    isCyber: map.biome === 'cyber' || map.biome === 'night',
  };
}

export function buildCityEnvironmentDecor3D(parent, map) {
  if (!map || map.indoor) return [];
  const theme = getCityTheme(map.id);
  const animated = [];

  // Place Park Benches & Outdoor Café Bistro Parasol Tables around clear Plaza/Flower edges
  const matWood = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78 });
  const matIron = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 });
  const matUmbrella = new THREE.MeshStandardMaterial({ color: theme.archStyle === 'coastal_port' ? 0x0284c7 : 0xef4444, roughness: 0.5 });

  let benchCount = 0;
  for (let row = 8; row < map.height - 8 && benchCount < 6; row += 6) {
    for (let col = 8; col < map.width - 8 && benchCount < 6; col += 8) {
      if (map.rows[row][col] === 'f' && map.rows[row][col + 1] === ',') {
        // Cozy wooden park bench overlooking flowerbed
        const b = new THREE.Group();
        b.position.set(col, 0, row);
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.1, 0.42), matWood);
        seat.position.y = 0.34;
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.36, 0.08), matWood);
        back.position.set(0, 0.56, -0.17);
        const legL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.4), matIron);
        legL.position.set(-0.34, 0.17, 0);
        const legR = legL.clone();
        legR.position.x = 0.34;
        b.add(seat, back, legL, legR);
        parent.add(b);
        benchCount += 1;

        if (benchCount <= 3 && map.rows[row + 1]?.[col] === ',') {
          // Outdoor Bistro Table with sun umbrella
          const tbl = new THREE.Group();
          tbl.position.set(col + 0.5, 0, row + 0.45);
          const top = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 12), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
          top.position.y = 0.65;
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 8), matIron);
          pole.position.y = 0.95;
          const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.38, 10), matUmbrella);
          canopy.position.y = 1.95;
          tbl.add(top, pole, canopy);
          parent.add(tbl);
        }
      }
    }
  }

  // City Landmark Statue / Monument near spawn plaza
  const spawn = map.npcs.find((n) => n.onInteract === 'activity_board');
  if (spawn) {
    const mx = spawn.x;
    const mz = Math.max(3, spawn.y - 2);
    const ch = map.rows[mz]?.[mx];
    if (ch && ch !== '#' && ch !== 'w') {
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.75 }),
      );
      crystal.position.set(mx, 1.85, mz);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.2, 8), matIron);
      ped.position.set(mx, 0.6, mz);
      parent.add(ped, crystal);
      animated.push({ type: 'crystal', mesh: crystal });
    }
  }

  return animated;
}

export function buildVehicleMesh3D(veh) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: veh.colorHex || 0xef4444, roughness: 0.35, metalness: 0.25 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x7dd3fc, emissiveIntensity: 0.25, roughness: 0.15 });

  if (veh.kind === 'boat') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.35, 0.72), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 }));
    hull.position.y = 0.22;
    const sail = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 4), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    sail.position.y = 0.95;
    g.add(hull, sail);
  } else if (veh.kind === 'drone') {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.42, 0.22, 12), bodyMat);
    disc.position.y = 1.65;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.04, 6, 16), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.8 }));
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 1.65;
    g.add(disc, halo);
  } else if (veh.kind === 'bicycle' || veh.kind === 'cart') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.25, 0.32), bodyMat);
    frame.position.y = 0.45;
    for (const wx of [-0.36, 0.36]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 10), wheelMat);
      wh.rotation.x = Math.PI / 2;
      wh.position.set(wx, 0.22, 0);
      g.add(wh);
    }
    g.add(frame);
  } else {
    // Sleek Pokémon-World Compact City Car
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.48, 0.82), bodyMat);
    chassis.position.y = 0.36;
    chassis.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.38, 0.72), glassMat);
    cabin.position.set(-0.08, 0.76, 0);
    for (const [wx, wz] of [[-0.48, 0.42], [0.48, 0.42], [-0.48, -0.42], [0.48, -0.42]]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.1, 10), wheelMat);
      wh.rotation.x = Math.PI / 2;
      wh.position.set(wx, 0.18, wz);
      g.add(wh);
    }
    g.add(chassis, cabin);
  }
  return g;
}

export function buildPlayerBike3D() {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, metalness: 0.4 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  const barMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.92), redMat);
  frame.position.set(0, 0.38, 0);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.06), barMat);
  handle.position.set(0, 0.72, 0.32);
  for (const wz of [-0.36, 0.36]) {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 12), tireMat);
    wh.rotation.z = Math.PI / 2;
    wh.position.set(0, 0.22, wz);
    g.add(wh);
  }
  g.add(frame, handle);
  return g;
}
