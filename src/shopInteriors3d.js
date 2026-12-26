// Custom 3D Interiors for all 30+ Specialty Shop Categories & Service Buildings

import * as THREE from 'three';
import { createCharacter3D } from './models3d.js';
import { SHOP_CATEGORIES } from './shopCatalog.js';

const DIR_YAW = { down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 };

function addBox(parent, w, h, d, color, x, y, z, emissive = 0, emissiveInt = 0) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive, emissiveIntensity: emissiveInt }),
  );
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addCyl(parent, rt, rb, h, color, x, y, z, emissive = 0) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(rt, rb, h, 14),
    new THREE.MeshStandardMaterial({ color, roughness: 0.5, emissive, emissiveIntensity: emissive ? 0.45 : 0 }),
  );
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function buildThemedShopInterior3D(parent, map, npcMeshes) {
  const cat = SHOP_CATEGORIES[map.shopCategory] || SHOP_CATEGORIES.pokeball_shop;
  const w = map.width || 14;
  const h = map.height || 12;
  const floorColor = new THREE.Color(cat.floorHex || '#f8fafc');
  const wallColor = new THREE.Color(cat.wallHex || '#e2e8f0');

  // Tiled interior floor + runner carpet to exit door
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ color: floorColor, roughness: 0.72 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(w / 2 - 0.5, 0, h / 2 - 0.5);
  floor.receiveShadow = true;
  parent.add(floor);

  addBox(parent, 2.2, 0.04, 7.5, cat.awningHex || 0x3b82f6, 6.5, 0.02, 7.6);
  // Exit mat (`D` at 6..7, y=11)
  addBox(parent, 2.0, 0.05, 1.0, 0xef4444, 6.5, 0.03, 11, 0xef4444, 0.25);

  // Back & side walls with category stripe trim
  const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.78 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(w, 3.0, 0.8), wallMat);
  back.position.set(w / 2 - 0.5, 1.5, 0);
  parent.add(back);
  for (const sx of [0, w - 1]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3.0, h), wallMat);
    side.position.set(sx, 1.5, h / 2 - 0.5);
    parent.add(side);
  }
  addBox(parent, w - 1.2, 0.22, 0.12, cat.accentHex || 0x2563eb, 6.5, 2.45, 0.44, cat.accentHex || 0, 0.35);

  // Glowing Header Signboard behind counter
  addBox(parent, 4.4, 0.85, 0.15, 0x0f172a, 6.5, 2.1, 0.46);
  addBox(parent, 4.1, 0.62, 0.18, cat.accentHex || 0x38bdf8, 6.5, 2.1, 0.48, cat.accentHex || 0x38bdf8, 0.42);

  // Counter at North-West or North-Center matching map.rows (`M`)
  const counterX = cat.group === 'lifestyle' || cat.group === 'entertainment' ? 6.5 : 3.5;
  addBox(parent, 4.2, 1.0, 0.9, 0x78350f, counterX, 0.5, 2.0);
  addBox(parent, 4.35, 0.12, 1.02, 0xf8fafc, counterX, 1.04, 2.0);
  // Register & Monitor on counter
  addBox(parent, 0.6, 0.45, 0.45, 0x1e293b, counterX - 1.1, 1.3, 2.0);
  addBox(parent, 0.44, 0.32, 0.48, 0x38bdf8, counterX - 1.1, 1.32, 2.02, 0x38bdf8, 0.5);

  // Custom Category-Specific 3D Props
  const grp = cat.group;
  if (cat.id === 'game_arcade') {
    for (let i = 0; i < 3; i += 1) {
      const az = 4.5 + i * 2.2;
      addBox(parent, 0.9, 1.9, 0.9, 0x312e81, 1.8, 0.95, az);
      addBox(parent, 0.7, 0.65, 0.94, 0x38bdf8, 1.8, 1.35, az, 0x38bdf8, 0.85);
      addBox(parent, 0.9, 1.9, 0.9, 0x4c1d95, 11.2, 0.95, az);
      addBox(parent, 0.7, 0.65, 0.94, 0xf43f5e, 11.2, 1.35, az, 0xf43f5e, 0.85);
    }
  } else if (cat.id === 'bike_shop') {
    for (let i = 0; i < 3; i += 1) {
      const bx = 9.5;
      const bz = 3.5 + i * 2.5;
      addBox(parent, 1.6, 0.25, 0.8, 0xdbeafe, bx, 0.13, bz);
      addCyl(parent, 0.28, 0.28, 0.08, 0x1e293b, bx - 0.45, 0.5, bz);
      addCyl(parent, 0.28, 0.28, 0.08, 0x1e293b, bx + 0.45, 0.5, bz);
      addBox(parent, 0.95, 0.12, 0.1, [0xef4444, 0x3b82f6, 0x10b981][i], bx, 0.72, bz);
    }
  } else if (cat.id === 'museum' || cat.id === 'fossil_shop' || cat.id === 'antique_shop') {
    for (const [px, pz, gemCol] of [[9.8, 2.2, 0xf59e0b], [11.2, 2.2, 0x38bdf8], [10.5, 6.2, 0xef4444], [2.4, 7.2, 0xa855f7]]) {
      addCyl(parent, 0.45, 0.52, 0.95, 0xe7e5e4, px, 0.48, pz);
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28),
        new THREE.MeshStandardMaterial({ color: gemCol, emissive: gemCol, emissiveIntensity: 0.45, roughness: 0.2 }),
      );
      gem.position.set(px, 1.28, pz);
      parent.add(gem);
    }
  } else if (grp === 'lifestyle') {
    // Cozy Bistro / Salon / Boutique seating tables & display stands
    for (const [tx, tz] of [[2.5, 6.2], [10.5, 6.2], [2.5, 9.0], [10.5, 9.0]]) {
      addCyl(parent, 0.58, 0.58, 0.1, 0xd6d3d1, tx, 0.74, tz);
      addCyl(parent, 0.12, 0.18, 0.74, 0x57534e, tx, 0.37, tz);
      addCyl(parent, 0.25, 0.25, 0.45, cat.accentHex || 0xf97316, tx - 0.75, 0.23, tz);
      addCyl(parent, 0.25, 0.25, 0.45, cat.accentHex || 0xf97316, tx + 0.75, 0.23, tz);
    }
  } else {
    // Pokémon Shops / Medicine / TMs / Special Shelves stocked with glowing spheres & flasks
    for (const [sx, sz] of [[10.2, 2.2], [10.2, 6.2], [2.8, 7.2]]) {
      addBox(parent, 2.6, 1.45, 0.72, 0x475569, sx, 0.72, sz);
      for (let i = -1; i <= 1; i += 1) {
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 10, 10),
          new THREE.MeshStandardMaterial({ color: cat.accentHex || 0xef4444, emissive: cat.accentHex || 0, emissiveIntensity: 0.35 }),
        );
        orb.position.set(sx + i * 0.72, 1.62, sz);
        parent.add(orb);
      }
    }
  }

  // Spawn Interior NPCs (Clerk / Barber / Chef / Curator)
  for (const npc of map.npcs || []) {
    const mesh = createCharacter3D(npc.sprite);
    mesh.position.set(npc.x, 0, npc.y);
    mesh.rotation.y = DIR_YAW[npc.dir] ?? 0;
    parent.add(mesh);
    npcMeshes.set(npc.id, mesh);
  }
}
