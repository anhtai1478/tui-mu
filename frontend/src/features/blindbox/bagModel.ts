import * as THREE from 'three';
import type { PouchDesign } from '../../types';

function createPouchTexture(design: PouchDesign, isBack = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 680;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, design.topColor);
  grad.addColorStop(1, design.bottomColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = design.stripeColor;
  for (let x = -40; x < canvas.width + 40; x += 64) {
    ctx.fillRect(x, 0, 26, canvas.height);
  }

  const shine = ctx.createLinearGradient(0, 0, canvas.width, 0);
  shine.addColorStop(0, 'rgba(0,0,0,0.08)');
  shine.addColorStop(0.22, 'rgba(255,255,255,0.28)');
  shine.addColorStop(0.45, 'rgba(255,255,255,0.04)');
  shine.addColorStop(0.76, 'rgba(255,255,255,0.22)');
  shine.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = shine;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(16, 86);
  ctx.lineTo(canvas.width - 16, 86);
  ctx.stroke();
  ctx.setLineDash([]);

  if (!isBack) {
    ctx.save();
    ctx.translate(canvas.width / 2, 340);
    ctx.fillStyle = design.badgeColor;
    ctx.beginPath();
    ctx.arc(0, 0, 146, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = design.inkColor;
    ctx.lineWidth = 5;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(0, 0, 130, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = design.inkColor;
    ctx.font = '800 156px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 8);
    ctx.restore();

    ctx.fillStyle = design.badgeColor;
    ctx.font = '800 30px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BLIND BOX', canvas.width / 2, 142);

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '700 22px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText('SERIES 01 · MINI PLUSH', canvas.width / 2, 548);

    ctx.fillStyle = design.badgeColor;
    ctx.font = '700 18px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText('KÉO XÉ TẠI ĐÂY  ▸', canvas.width / 2, 54);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '700 24px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('12 MẪU THÚ BÔNG', canvas.width / 2, 290);
    ctx.font = '500 18px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText('Thường · Hiếm · Siêu Hiếm · Secret', canvas.width / 2, 330);

    const barX = 166;
    const barY = 470;
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillRect(barX - 18, barY - 14, 216, 84);
    ctx.fillStyle = design.inkColor;
    for (let i = 0; i < 34; i += 1) {
      const w = i % 5 === 0 ? 5 : i % 3 === 0 ? 3 : 2;
      ctx.fillRect(barX + i * 5.3, barY, w, 56);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createSideTexture(design: PouchDesign): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, design.topColor);
  grad.addColorStop(1, design.bottomColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function disposeObject(obj: THREE.Object3D | null): void {
  if (!obj) return;
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) std.map.dispose();
        m.dispose();
      });
    }
  });
}

function getBoxThemeCopy(design: PouchDesign): {
  short: string;
  title: string;
  header: string;
  footer: string;
  sideLines: string[];
  secretLine: string;
} {
  if (design.id === 'doraemon-sky') {
    return {
      short: 'DORAEMON',
      title: 'DORAEMON',
      header: 'DORAEMON · BLIND BOX',
      footer: 'ANIME CHIBI · 6 NHÂN VẬT',
      sideLines: ['Doraemon · Nobita', 'Shizuka · Jaian', 'Honekawa Suneo'],
      secretLine: '★ Dorami Hoàng Kim',
    };
  }
  if (design.id === 'dragonball-gold') {
    return {
      short: 'DBZ',
      title: 'DRAGON BALL',
      header: 'DRAGON BALL · BOX',
      footer: 'ANIME CHIBI · 6 NHÂN VẬT',
      sideLines: ['Goku · Vegeta', 'Piccolo · Gohan', 'Chúa Tể Frieza'],
      secretLine: '★ Goku Siêu Xayda',
    };
  }
  if (design.id === 'demonslayer-teal') {
    return {
      short: 'KIMETSU',
      title: 'DEMON SLAYER',
      header: 'DEMON SLAYER · BOX',
      footer: 'ANIME CHIBI · 6 NHÂN VẬT',
      sideLines: ['Tanjiro · Nezuko', 'Zenitsu · Inosuke', 'Thủy Trụ Giyu'],
      secretLine: '★ Viêm Trụ Rengoku',
    };
  }
  if (design.id === 'conan-navy') {
    return {
      short: 'CONAN',
      title: 'DETECTIVE CONAN',
      header: 'CONAN · BLIND BOX',
      footer: 'ANIME CHIBI · 6 NHÂN VẬT',
      sideLines: ['Conan · Ran', 'Sonoko · Haibara', 'Kudo Shinichi'],
      secretLine: '★ Kaito Kid Secret',
    };
  }
  if (design.id === 'naruto-orange') {
    return {
      short: 'NARUTO',
      title: 'NARUTO SHIPPUDEN',
      header: 'NARUTO · BLIND BOX',
      footer: 'ANIME CHIBI · 6 NHÂN VẬT',
      sideLines: ['Naruto · Sasuke', 'Sakura · Kakashi', 'Uchiha Itachi'],
      secretLine: '★ Cửu Vĩ Vàng Secret',
    };
  }
  if (design.id === 'op-crimson') {
    return {
      short: 'ONE PIECE',
      title: 'ONE PIECE',
      header: 'ONE PIECE · BLIND BOX',
      footer: 'ANIME CHIBI · 6 NHÂN VẬT',
      sideLines: ['Luffy · Zoro · Nami', 'Chopper · Sanji', 'Mũ Rơm Hải Tặc'],
      secretLine: '★ Gear 5 Secret',
    };
  }
  return {
    short: 'BB3',
    title: 'BABY THREE',
    header: 'BB3 · BLIND BOX',
    footer: 'VINYL PLUSH · 6 MẪU SƯU TẦM',
    sideLines: ['Dâu Tây · Thỏ', 'Khủng Long · Đào', 'Mèo Thiên Thần'],
    secretLine: '★ Secret Hoàng Kim',
  };
}

function createBoxFaceTexture(
  design: PouchDesign,
  face: 'front' | 'side' | 'back' | 'top'
): THREE.CanvasTexture {
  const theme = getBoxThemeCopy(design);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = face === 'top' ? 512 : 560;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, design.topColor);
  grad.addColorStop(1, design.bottomColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle pastel polka/ribbon stripes
  ctx.fillStyle = design.stripeColor;
  for (let x = -32; x < canvas.width + 32; x += 72) {
    ctx.fillRect(x, 0, 24, canvas.height);
  }

  // Soft gloss highlight
  const shine = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  shine.addColorStop(0, 'rgba(255,255,255,0.28)');
  shine.addColorStop(0.5, 'rgba(255,255,255,0.03)');
  shine.addColorStop(1, 'rgba(0,0,0,0.08)');
  ctx.fillStyle = shine;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (face === 'top') {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 10;
    ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);

    ctx.fillStyle = design.badgeColor;
    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height / 2, 138, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = design.inkColor;
    ctx.font = '800 38px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(theme.short, canvas.width / 2, canvas.height / 2 - 18);
    ctx.font = '700 20px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText('BLIND BOX', canvas.width / 2, canvas.height / 2 + 28);
  } else if (face === 'front') {
    // Khung kem chính giữa hộp
    ctx.fillStyle = design.badgeColor;
    ctx.beginPath();
    ctx.roundRect(54, 128, canvas.width - 108, 304, 34);
    ctx.fill();

    ctx.strokeStyle = design.inkColor;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(70, 144, canvas.width - 140, 272, 24);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = design.inkColor;
    ctx.font = '800 158px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', canvas.width / 2, 266);

    ctx.font = '800 26px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(theme.title, canvas.width / 2, 376);

    // Header badge
    ctx.fillStyle = design.badgeColor;
    ctx.font = '800 30px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(theme.header, canvas.width / 2, 82);

    // Footer label
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.font = '700 21px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(theme.footer, canvas.width / 2, 488);

    // Small decorative sparkles
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillText('✦', 82, 82);
    ctx.fillText('✦', canvas.width - 82, 82);
  } else if (face === 'side') {
    ctx.fillStyle = design.badgeColor;
    ctx.beginPath();
    ctx.roundRect(68, 128, canvas.width - 136, 304, 28);
    ctx.fill();

    ctx.fillStyle = design.inkColor;
    ctx.font = '800 32px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('6 MẪU', canvas.width / 2, 200);
    ctx.font = '700 20px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText(theme.sideLines[0], canvas.width / 2, 250);
    ctx.fillText(theme.sideLines[1], canvas.width / 2, 286);
    ctx.fillText(theme.sideLines[2], canvas.width / 2, 322);
    ctx.fillStyle = '#A8710A';
    ctx.fillText(theme.secretLine, canvas.width / 2, 372);
  } else {
    ctx.fillStyle = design.badgeColor;
    ctx.font = '800 28px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(theme.title, canvas.width / 2, 160);
    ctx.font = '600 22px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText('Mở nắp hộp để đón nhân vật mới!', canvas.width / 2, 210);

    const barX = 156;
    const barY = 340;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillRect(barX - 20, barY - 16, 240, 108);
    ctx.fillStyle = design.inkColor;
    for (let i = 0; i < 36; i += 1) {
      const w = i % 5 === 0 ? 5 : i % 3 === 0 ? 3 : 2;
      ctx.fillRect(barX + i * 5.6, barY, w, 72);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function buildBlindBoxCube(design: PouchDesign): THREE.Group {
  const root = new THREE.Group();

  const frontTex = createBoxFaceTexture(design, 'front');
  const sideTex = createBoxFaceTexture(design, 'side');
  const backTex = createBoxFaceTexture(design, 'back');
  const topTex = createBoxFaceTexture(design, 'top');

  const frontMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.42, metalness: 0.08 });
  const sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.44, metalness: 0.06 });
  const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.44, metalness: 0.06 });
  const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.36, metalness: 0.1 });
  const baseMat = new THREE.MeshStandardMaterial({
    color: design.bottomColor,
    roughness: 0.5,
    metalness: 0.06,
  });

  // Thân hộp vuông
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.88, 1.78), [
    sideMat,
    sideMat,
    baseMat,
    baseMat,
    frontMat,
    backMat,
  ]);
  body.position.set(0, 0.94, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  // Nắp hộp rời có viền đậy khớp lên thân
  const tearStrip = new THREE.Group();
  const baseY = 1.94;
  tearStrip.position.set(-0.89, baseY, 0);

  const lidSideMat = new THREE.MeshStandardMaterial({
    color: design.topColor,
    roughness: 0.38,
    metalness: 0.08,
  });
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.34, 1.86), [
    lidSideMat,
    lidSideMat,
    topMat,
    lidSideMat,
    lidSideMat,
    lidSideMat,
  ]);
  lid.position.set(0.89, 0.06, 0);
  lid.castShadow = true;
  lid.receiveShadow = true;
  tearStrip.add(lid);

  // Đường niêm phong trắng quanh nắp
  const seam = new THREE.Mesh(
    new THREE.BoxGeometry(1.88, 0.045, 1.88),
    new THREE.MeshBasicMaterial({ color: 0xfff8f2 })
  );
  seam.position.set(0.89, -0.09, 0);
  tearStrip.add(seam);

  // Tai kéo giấy bóng nhỏ trên mặt trước nắp
  const pullTab = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.12, 0.04),
    new THREE.MeshStandardMaterial({ color: design.badgeColor, roughness: 0.3, metalness: 0.15 })
  );
  pullTab.position.set(1.36, -0.06, 0.95);
  tearStrip.add(pullTab);

  root.add(tearStrip);
  root.userData.tearStrip = tearStrip;
  root.userData.body = body;
  root.userData.stripBaseX = -0.89;
  root.userData.stripBaseY = baseY;
  root.userData.isBox = true;
  return root;
}

export function buildBlindBag(
  design: PouchDesign,
  packaging: 'pouch' | 'box' = 'pouch'
): THREE.Group {
  if (packaging === 'box') {
    return buildBlindBoxCube(design);
  }
  const root = new THREE.Group();

  const frontTex = createPouchTexture(design, false);
  const backTex = createPouchTexture(design, true);
  const sideTex = createSideTexture(design);

  const sideMat = new THREE.MeshStandardMaterial({
    map: sideTex,
    roughness: 0.32,
    metalness: 0.28,
  });
  const frontMat = new THREE.MeshStandardMaterial({
    map: frontTex,
    roughness: 0.28,
    metalness: 0.22,
  });
  const backMat = new THREE.MeshStandardMaterial({
    map: backTex,
    roughness: 0.3,
    metalness: 0.22,
  });

  const bodyGeo = new THREE.BoxGeometry(1.72, 2.02, 0.56, 18, 18, 6);
  const pos = bodyGeo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = x / 0.86;
    const ny = y / 1.01;
    const pillow = Math.max(0.18, Math.cos(nx * Math.PI * 0.48) * Math.cos(ny * Math.PI * 0.42));
    pos.setZ(i, z * (0.28 + pillow * 0.92));
  }
  bodyGeo.computeVertexNormals();

  const body = new THREE.Mesh(bodyGeo, [sideMat, sideMat, sideMat, sideMat, frontMat, backMat]);
  body.position.set(0, 1.08, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  const crimpMat = new THREE.MeshStandardMaterial({
    color: design.bottomColor,
    roughness: 0.38,
    metalness: 0.35,
  });
  const bottomCrimp = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.16, 0.12), crimpMat);
  bottomCrimp.position.set(0, 0.08, 0);
  bottomCrimp.castShadow = true;
  root.add(bottomCrimp);

  const tearStrip = new THREE.Group();
  tearStrip.position.set(-0.86, 2.15, 0);
  const stripMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.76, 0.28, 0.16),
    new THREE.MeshStandardMaterial({
      color: design.topColor,
      roughness: 0.34,
      metalness: 0.32,
    })
  );
  stripMesh.position.set(0.86, 0.08, 0);
  stripMesh.castShadow = true;
  tearStrip.add(stripMesh);

  const line = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 0.03, 0.18),
    new THREE.MeshBasicMaterial({ color: 0xfff8ee })
  );
  line.position.set(0.86, -0.05, 0);
  tearStrip.add(line);

  root.add(tearStrip);
  root.userData.tearStrip = tearStrip;
  root.userData.body = body;
  root.userData.bottomCrimp = bottomCrimp;
  root.userData.stripBaseX = -0.86;
  root.userData.stripBaseY = 2.15;
  root.userData.isBox = false;
  return root;
}

