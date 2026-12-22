import * as THREE from 'three';
import type { Charm } from '../../types';
import { buildAnimeChibiModel, isAnimeSpecies } from './animeModels';
import { buildExtraAnimeModel, isExtraAnimeSpecies } from './animeModelsExtra';

function createStarShape(outerR = 0.09, innerR = 0.04): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

interface MatOpts {
  roughness?: number;
  metalness?: number;
  emissive?: number;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
}

let cachedPlushBump: THREE.CanvasTexture | null = null;

function getPlushBumpTexture(): THREE.CanvasTexture {
  if (cachedPlushBump) return cachedPlushBump;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Hạt lông bông mịn tạo cảm giác plush khi ánh sáng lướt qua
  for (let i = 0; i < 6500; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1 + Math.random() * 2.6;
    const v = 96 + Math.floor(Math.random() * 96);
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(220,220,220,0.18)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 900; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const a = Math.random() * Math.PI * 2;
    const len = 3 + Math.random() * 5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.needsUpdate = true;
  cachedPlushBump = tex;
  return tex;
}

function makeMat(color: THREE.ColorRepresentation, opts: MatOpts = {}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.68,
    metalness: opts.metalness ?? 0.04,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
  });
}

function makePlushMat(
  color: THREE.ColorRepresentation,
  opts: { metallic?: boolean; bumpScale?: number; sheen?: number; roughness?: number } = {}
): THREE.MeshPhysicalMaterial {
  const base = new THREE.Color(color);
  if (opts.metallic) {
    return new THREE.MeshPhysicalMaterial({
      color: base,
      roughness: 0.18,
      metalness: 0.78,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    });
  }
  const sheenColor = base.clone().lerp(new THREE.Color(0xffffff), 0.35);
  return new THREE.MeshPhysicalMaterial({
    color: base,
    roughness: opts.roughness ?? 0.92,
    metalness: 0,
    sheen: opts.sheen ?? 0.85,
    sheenRoughness: 0.58,
    sheenColor,
    bumpMap: getPlushBumpTexture(),
    bumpScale: opts.bumpScale ?? 0.022,
  });
}

function addRibbonBow(
  parent: THREE.Object3D,
  color: THREE.ColorRepresentation,
  knotColor: THREE.ColorRepresentation,
  x: number,
  y: number,
  z: number,
  scale = 1
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.scale.setScalar(scale);

  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.32,
    metalness: 0.06,
    clearcoat: 0.35,
    clearcoatRoughness: 0.28,
  });
  const knotMat = new THREE.MeshPhysicalMaterial({
    color: knotColor,
    roughness: 0.3,
    metalness: 0.08,
    clearcoat: 0.35,
  });

  [-1, 1].forEach((side) => {
    const loop = new THREE.Mesh(new THREE.SphereGeometry(0.088, 16, 14), ribbonMat);
    loop.scale.set(1.38, 0.86, 0.48);
    loop.position.set(side * 0.095, 0.01, 0);
    loop.rotation.z = side * 0.2;
    loop.castShadow = true;
    group.add(loop);

    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.1, 6, 10), ribbonMat);
    tail.scale.set(1.0, 1.0, 0.42);
    tail.position.set(side * 0.055, -0.095, -0.01);
    tail.rotation.z = side * 0.38;
    group.add(tail);
  });

  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.046, 14, 14), knotMat);
  knot.scale.set(1.1, 0.95, 0.72);
  knot.position.set(0, 0.005, 0.02);
  group.add(knot);

  parent.add(group);
  return group;
}

function drawCardFrameAndLabels(
  ctx: CanvasRenderingContext2D,
  charm: Charm,
  portrait: HTMLImageElement | null
): void {
  const W = 512;
  const H = 720;

  // Nền khung theo độ hiếm
  const framePalette: Record<Charm['rarity'], [string, string, string, string]> = {
    common: ['#F6F1EA', '#E3D7C8', '#CFC0AC', '#524940'],
    rare: ['#E6F5FD', '#8DCBF0', '#3F8EBA', '#144B69'],
    epic: ['#FCEAF3', '#EC9FC4', '#B69CE8', '#752550'],
    secret: ['#FFF6CC', '#F7C948', '#FFE699', '#6B4202'],
  };
  const [c1, c2, c3, ink] = framePalette[charm.rarity];

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, c1);
  grad.addColorStop(0.5, c2);
  grad.addColorStop(1, c3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Viền ngoài ánh kim
  ctx.strokeStyle = charm.rarity === 'secret' ? '#FFF8DC' : '#FFFFFF';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, W - 18, H - 18);

  // Khung ảnh nhân vật lớn (x: 34, y: 84, w: 444, h: 492)
  const fx = 34;
  const fy = 84;
  const fw = 444;
  const fh = 492;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(fx, fy, fw, fh, 22);
  ctx.clip();

  if (portrait) {
    // Vẽ ảnh gốc object-fit: cover, căn phần đầu/mặt phía trên
    const imgRatio = portrait.width / portrait.height;
    const boxRatio = fw / fh;
    let drawW = fw;
    let drawH = fh;
    let offsetX = fx;
    let offsetY = fy;
    if (imgRatio > boxRatio) {
      drawH = fh;
      drawW = fh * imgRatio;
      offsetX = fx - (drawW - fw) / 2;
    } else {
      drawW = fw;
      drawH = fw / imgRatio;
      offsetY = fy - (drawH - fh) * 0.14;
    }
    ctx.drawImage(portrait, offsetX, offsetY, drawW, drawH);

    // Chuyển tối nhẹ phía dưới để chữ nổi rõ
    const shade = ctx.createLinearGradient(0, fy + fh - 110, 0, fy + fh);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(18,12,10,0.68)');
    ctx.fillStyle = shade;
    ctx.fillRect(fx, fy + fh - 110, fw, 110);
  } else {
    const bgGrad = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
    bgGrad.addColorStop(0, charm.primary);
    bgGrad.addColorStop(1, charm.secondary);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(fx, fy, fw, fh);

    ctx.save();
    ctx.translate(W / 2, fy + fh / 2 - 10);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? 118 : 54;
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = charm.primary;
    ctx.font = '800 66px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(charm.rarity === 'secret' ? 'SR' : charm.rarity === 'epic' ? 'SSR' : '★', 0, 6);
    ctx.restore();
  }

  // Ánh bóng holo chéo nhẹ cho thẻ epic / secret
  if (charm.rarity === 'epic' || charm.rarity === 'secret') {
    const holo = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh);
    holo.addColorStop(0.18, 'rgba(255,255,255,0)');
    holo.addColorStop(0.42, 'rgba(255,250,210,0.28)');
    holo.addColorStop(0.6, 'rgba(255,255,255,0)');
    ctx.fillStyle = holo;
    ctx.fillRect(fx, fy, fw, fh);
  }
  ctx.restore();

  // Viền sắc nét quanh khung ảnh
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(fx, fy, fw, fh, 22);
  ctx.stroke();

  // Header Series & độ hiếm
  const rarityLabel: Record<Charm['rarity'], string> = {
    common: 'C · THƯỜNG',
    rare: 'R · HIẾM',
    epic: 'SSR · SIÊU HIẾM',
    secret: 'SR · SECRET',
  };
  ctx.fillStyle = ink;
  ctx.font = '800 22px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(charm.series.toUpperCase(), 38, 54);

  ctx.textAlign = 'right';
  ctx.fillText(rarityLabel[charm.rarity], W - 38, 54);

  // Banner tên nhân vật dưới đáy
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.beginPath();
  ctx.roundRect(34, 594, W - 68, 90, 18);
  ctx.fill();

  ctx.fillStyle = '#1E1A17';
  ctx.textAlign = 'center';
  ctx.font = '800 32px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText(charm.name.slice(0, 22), W / 2, 636);

  const stars =
    charm.rarity === 'secret' ? '★★★★★' : charm.rarity === 'epic' ? '★★★★' : charm.rarity === 'rare' ? '★★★' : '★★';
  ctx.fillStyle = charm.rarity === 'secret' ? '#C98A08' : ink;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText(stars, W / 2, 668);
}

function createCardTexture(charm: Charm, isBack = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 720;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  if (isBack) {
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, charm.primary);
    grad.addColorStop(1, charm.accent);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#FFF9E8';
    ctx.lineWidth = 22;
    ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height / 2, 130, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 44px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TÚI MÙ 3D', canvas.width / 2, canvas.height / 2 - 20);
    ctx.font = '700 24px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillText('COLLECTIBLE CARD', canvas.width / 2, canvas.height / 2 + 28);
    texture.needsUpdate = true;
    return texture;
  }

  // Vẽ khung tạm trước rồi nạp ảnh nhân vật gốc
  drawCardFrameAndLabels(ctx, charm, null);
  texture.needsUpdate = true;

  if (charm.imageUrl) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      drawCardFrameAndLabels(ctx, charm, img);
      texture.needsUpdate = true;
    };
    img.src = charm.imageUrl;
  }

  return texture;
}

function buildCollectibleCardModel(charm: Charm): THREE.Group {
  const root = new THREE.Group();
  const frontTex = createCardTexture(charm, false);
  const backTex = createCardTexture(charm, true);

  const edgeMat = new THREE.MeshPhysicalMaterial({
    color: charm.rarity === 'secret' ? 0xf6cf65 : charm.rarity === 'epic' ? 0xeb9ec2 : 0xf4ebe0,
    roughness: 0.2,
    metalness: charm.rarity === 'secret' || charm.rarity === 'epic' ? 0.88 : 0.4,
    clearcoat: 0.7,
  });
  const frontMat = new THREE.MeshPhysicalMaterial({
    map: frontTex,
    roughness: 0.22,
    metalness: charm.rarity === 'secret' ? 0.32 : 0.14,
    clearcoat: 0.85,
    clearcoatRoughness: 0.18,
  });
  const backMat = new THREE.MeshPhysicalMaterial({
    map: backTex,
    roughness: 0.28,
    metalness: 0.22,
    clearcoat: 0.65,
  });

  const cardMesh = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.0, 0.06), [
    edgeMat,
    edgeMat,
    edgeMat,
    edgeMat,
    frontMat,
    backMat,
  ]);
  cardMesh.position.set(0, 1.08, 0);
  cardMesh.castShadow = true;
  cardMesh.receiveShadow = true;
  root.add(cardMesh);

  let orbitGroup: THREE.Group | null = null;
  if (charm.rarity === 'secret' || charm.rarity === 'epic') {
    orbitGroup = new THREE.Group();
    orbitGroup.position.set(0, 1.08, 0);
    const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.088, 0.036), {
      depth: 0.025,
      bevelEnabled: false,
    });
    const starMat = new THREE.MeshStandardMaterial({
      color: charm.rarity === 'secret' ? 0xffe066 : 0xffb3d9,
      emissive: charm.rarity === 'secret' ? 0xd99b26 : 0xa94976,
      emissiveIntensity: 0.52,
      roughness: 0.18,
      metalness: 0.88,
    });
    const count = charm.rarity === 'secret' ? 6 : 4;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      const star = new THREE.Mesh(starGeo, starMat);
      star.position.set(Math.cos(a) * 1.06, Math.sin(a * 2) * 0.16, Math.sin(a) * 1.06);
      star.lookAt(0, 0, 0);
      orbitGroup.add(star);
    }
    root.add(orbitGroup);
  }

  root.userData.orbitGroup = orbitGroup;
  return root;
}

function addEyesAndCheeks(
  headGroup: THREE.Group,
  charm: Charm,
  options: { eyeY?: number; eyeZ?: number; eyeSpread?: number; eyeRadius?: number } = {}
): void {
  const eyeY = options.eyeY ?? 0.03;
  const eyeZ = options.eyeZ ?? 0.44;
  const eyeSpread = options.eyeSpread ?? 0.17;
  const eyeRadius = options.eyeRadius ?? 0.055;

  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a1312,
    roughness: 0.05,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const cheekMat = makeMat(charm.cheek || '#EF9D9A', {
    roughness: 0.85,
    transparent: true,
    opacity: 0.78,
  });

  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius, 20, 20), eyeMat);
    eye.position.set(side * eyeSpread, eyeY, eyeZ);
    headGroup.add(eye);

    const shine = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius * 0.36, 12, 12), shineMat);
    shine.position.set(side * eyeSpread + eyeRadius * 0.3, eyeY + eyeRadius * 0.32, eyeZ + eyeRadius * 0.86);
    headGroup.add(shine);

    const miniShine = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius * 0.16, 10, 10), shineMat);
    miniShine.position.set(side * eyeSpread - eyeRadius * 0.28, eyeY - eyeRadius * 0.24, eyeZ + eyeRadius * 0.88);
    headGroup.add(miniShine);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 14), cheekMat);
    cheek.scale.set(1.28, 0.72, 0.38);
    cheek.position.set(side * (eyeSpread + 0.1), eyeY - 0.11, eyeZ - 0.03);
    headGroup.add(cheek);
  });
}

function addSmileAndNose(
  headGroup: THREE.Group,
  color: THREE.ColorRepresentation = 0x3b2c27,
  y = -0.05,
  z = 0.49
): void {
  const noseMat = makeMat(color, { roughness: 0.3 });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 14), noseMat);
  nose.scale.set(1.25, 0.9, 0.85);
  nose.position.set(0, y, z);
  headGroup.add(nose);

  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.011, 8, 18, Math.PI), noseMat);
  smile.position.set(0, y - 0.025, z - 0.012);
  smile.rotation.z = Math.PI;
  headGroup.add(smile);
}

function addKeychainRing(root: THREE.Group, topY: number, color = 0xdcb45a): void {
  const metalMat = new THREE.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.88 });
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 12), metalMat);
  pin.position.set(0, topY + 0.03, 0);
  root.add(pin);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 12, 24), metalMat);
  ring.position.set(0, topY + 0.16, 0);
  ring.rotation.x = Math.PI * 0.08;
  root.add(ring);
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  fill: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMiniHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.45);
  ctx.bezierCurveTo(-size, -size * 0.15, -size * 0.55, -size * 0.95, 0, -size * 0.3);
  ctx.bezierCurveTo(size * 0.55, -size * 0.95, size, -size * 0.15, 0, size * 0.45);
  ctx.fill();
  ctx.restore();
}

function createBabyThreeFaceTexture(charm: Charm): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Nền da đào vinyl mịn
  const skinGrad = ctx.createRadialGradient(256, 210, 40, 256, 256, 290);
  skinGrad.addColorStop(0, '#FFEDE2');
  skinGrad.addColorStop(0.65, '#FEE2D3');
  skinGrad.addColorStop(1, '#FCD8C6');
  ctx.fillStyle = skinGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Má hồng tán mịn airbrush
  const cheekColor = charm.cheek || '#F592A8';
  [112, 400].forEach((cx) => {
    const blush = ctx.createRadialGradient(cx, 314, 6, cx, 314, 62);
    blush.addColorStop(0, `${cheekColor}CC`);
    blush.addColorStop(0.55, `${cheekColor}55`);
    blush.addColorStop(1, `${cheekColor}00`);
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.ellipse(cx, 314, 64, 44, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Họa tiết má đặc trưng Baby Three
  if (charm.species === 'bb3-bunny' || charm.species === 'bb3-angel') {
    drawMiniHeart(ctx, 104, 318, 9, '#F0759A');
    drawMiniHeart(ctx, 408, 318, 9, '#F0759A');
  } else if (charm.species === 'bb3-secret') {
    drawFourPointStar(ctx, 102, 318, 12, 4.5, '#F2BE3B');
    drawFourPointStar(ctx, 410, 318, 12, 4.5, '#F2BE3B');
  } else {
    // Tàn nhang trắng siêu xinh
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    [
      [96, 308],
      [112, 322],
      [126, 310],
      [386, 310],
      [400, 322],
      [416, 308],
    ].forEach(([fx, fy]) => {
      ctx.beginPath();
      ctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Bảng màu tròng mắt anime/boba riêng theo từng bé
  const irisPalette: Record<string, [string, string, string]> = {
    'bb3-strawberry': ['#4B1624', '#D94A6C', '#FFB7C8'],
    'bb3-bunny': ['#4D2337', '#DE78A2', '#FFD9E8'],
    'bb3-dino': ['#123A38', '#2CA89A', '#A8F5E5'],
    'bb3-peach': ['#4E2314', '#E8885A', '#FFD3B0'],
    'bb3-angel': ['#232859', '#6B7BE0', '#E1C8FF'],
    'bb3-secret': ['#5C3804', '#E8A820', '#FFF0A0'],
  };
  const [irisTop, irisMid, irisGlow] = irisPalette[charm.species] || ['#2E1C1A', '#8A5A4A', '#FFD8C8'];

  // Đôi lông mày cong mảnh tự nhiên
  ctx.strokeStyle = '#7C4B3B';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(132, 166);
  ctx.quadraticCurveTo(164, 150, 198, 164);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(314, 164);
  ctx.quadraticCurveTo(348, 150, 380, 166);
  ctx.stroke();

  // Đôi mắt boba/anime long lanh (tâm 166, 252 và 346, 252)
  [
    { cx: 166, side: -1 },
    { cx: 346, side: 1 },
  ].forEach(({ cx, side }) => {
    const cy = 252;
    const rx = 50;
    const ry = 58;

    // Bóng đổ nhẹ dưới mi trên trên nền da
    ctx.fillStyle = 'rgba(130, 74, 58, 0.14)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8, rx + 6, ry + 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Viền tròng mắt ngoài đen espresso
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#1B1112';
    ctx.fill();
    ctx.clip();

    // Gradient màu mắt boba chuyển sắc
    const ig = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
    ig.addColorStop(0, '#140C0D');
    ig.addColorStop(0.32, irisTop);
    ig.addColorStop(0.72, irisMid);
    ig.addColorStop(1, irisGlow);
    ctx.fillStyle = ig;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, rx - 4, ry - 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Vầng sáng cong phía dưới tròng mắt
    ctx.strokeStyle = irisGlow;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy + 4, rx - 14, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Con ngươi đậm ở giữa
    ctx.fillStyle = '#140A0B';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, rx * 0.48, ry * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();

    if (charm.species === 'bb3-secret') {
      drawFourPointStar(ctx, cx, cy + 6, 28, 10, '#FFF1A6');
      drawFourPointStar(ctx, cx, cy + 6, 15, 5, '#FFFFFF');
    }

    // 3 đốm sáng trắng long lanh (catchlight)
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(cx - 17, cy - 22, 16, 14, -0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx + 20, cy + 22, 8.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx + 18, cy - 18, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Mi trên dày + 2 sợi mi vểnh ngoài
    ctx.strokeStyle = '#1D1212';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 2, rx + 2, ry + 2, 0, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(cx + side * (rx - 4), cy - 20);
    ctx.quadraticCurveTo(cx + side * (rx + 14), cy - 26, cx + side * (rx + 22), cy - 38);
    ctx.stroke();

    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx + side * (rx - 1), cy - 4);
    ctx.quadraticCurveTo(cx + side * (rx + 12), cy - 8, cx + side * (rx + 18), cy - 16);
    ctx.stroke();
  });

  // Mũi nút nhỏ có chấm sáng nhẹ
  ctx.fillStyle = '#E0978B';
  ctx.beginPath();
  ctx.ellipse(256, 304, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.ellipse(252, 301, 4.5, 2.5, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Miệng :3 chu mỏ dễ thương có bóng môi
  ctx.strokeStyle = '#8F4948';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(232, 336);
  ctx.quadraticCurveTo(244, 352, 256, 338);
  ctx.quadraticCurveTo(268, 352, 280, 336);
  ctx.stroke();

  // Vệt môi hồng nhẹ dưới miệng
  const lipGrad = ctx.createRadialGradient(256, 350, 2, 256, 350, 18);
  lipGrad.addColorStop(0, 'rgba(232, 118, 128, 0.45)');
  lipGrad.addColorStop(1, 'rgba(232, 118, 128, 0)');
  ctx.fillStyle = lipGrad;
  ctx.beginPath();
  ctx.ellipse(256, 350, 18, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Nền mềm viền ngoài cùng
  const edgeShade = ctx.createRadialGradient(256, 256, 175, 256, 256, 270);
  edgeShade.addColorStop(0, 'rgba(220,165,140,0)');
  edgeShade.addColorStop(1, 'rgba(205,140,115,0.18)');
  ctx.fillStyle = edgeShade;
  ctx.fillRect(0, 0, 512, 512);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function buildBabyThreeModel(charm: Charm): THREE.Group {
  const root = new THREE.Group();
  const isSecret = charm.species === 'bb3-secret';
  const isAngel = charm.species === 'bb3-angel';

  const hoodMat = makePlushMat(charm.primary, { metallic: isSecret });
  const secondaryMat = makePlushMat(charm.secondary, {
    metallic: isSecret,
    bumpScale: 0.018,
    sheen: isSecret ? 0 : 0.9,
  });
  const accentMat =
    isAngel || isSecret
      ? makePlushMat(charm.accent, { metallic: true })
      : makePlushMat(charm.accent, { roughness: 0.72, bumpScale: 0.014 });

  // Da vinyl đào mịn cho lõi mặt và bàn tay
  const vinylCoreMat = new THREE.MeshPhysicalMaterial({
    color: '#FFE8DA',
    roughness: 0.32,
    metalness: 0.02,
    clearcoat: 0.4,
    clearcoatRoughness: 0.25,
  });

  // Thân áo bông nhỏ gọn theo tỷ lệ chibi Baby Three
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.39, 32, 26), hoodMat);
  body.scale.set(1.04, 1.06, 0.92);
  body.position.set(0, 0.48, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  const tummy = new THREE.Mesh(new THREE.SphereGeometry(0.255, 22, 18), secondaryMat);
  tummy.scale.set(0.96, 1.02, 0.5);
  tummy.position.set(0, 0.46, 0.255);
  root.add(tummy);

  // Sọc bụng nhỏ đáng yêu cho Khủng Long Mint
  if (charm.species === 'bb3-dino') {
    const stripeMat = makePlushMat('#F6E5A6', { roughness: 0.78, bumpScale: 0.01 });
    [-0.08, 0, 0.08].forEach((dy) => {
      const stripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.24, 4, 8), stripeMat);
      stripe.position.set(0, 0.47 + dy, 0.365 - Math.abs(dy) * 0.14);
      stripe.rotation.z = Math.PI / 2;
      root.add(stripe);
    });
  }

  // Nơ ruy-băng satin trước cổ
  addRibbonBow(
    root,
    isSecret ? '#F5C443' : charm.accent,
    isSecret ? '#FFF4C8' : charm.secondary,
    0,
    0.78,
    0.33,
    0.96
  );

  // Tay ngắn dễ thương & chân có đệm bàn chân pastel
  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.SphereGeometry(0.125, 18, 16), hoodMat);
    arm.scale.set(0.88, 1.2, 0.88);
    arm.position.set(side * 0.38, 0.55, 0.09);
    arm.rotation.z = side * 0.54;
    arm.castShadow = true;
    root.add(arm);

    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), vinylCoreMat);
    paw.position.set(side * 0.44, 0.44, 0.14);
    root.add(paw);

    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 16), secondaryMat);
    foot.scale.set(0.95, 0.72, 1.22);
    foot.position.set(side * 0.2, 0.115, 0.11);
    foot.castShadow = true;
    root.add(foot);

    const pad = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 12, 12),
      makeMat(charm.cheek || '#F598A8', { roughness: 0.65 })
    );
    pad.scale.set(1.0, 0.75, 0.35);
    pad.position.set(side * 0.2, 0.105, 0.265);
    root.add(pad);
  });

  // Đầu mũ lông to chibi
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.24, 0.02);
  root.add(headGroup);

  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.6, 36, 30), hoodMat);
  hood.scale.set(1.08, 0.98, 0.98);
  hood.castShadow = true;
  hood.receiveShadow = true;
  headGroup.add(hood);

  // Lõi cầu mặt vinyl kín ở mọi góc xoay
  const faceCore = new THREE.Mesh(new THREE.SphereGeometry(0.445, 34, 28), vinylCoreMat);
  faceCore.scale.set(1.08, 0.95, 0.62);
  faceCore.position.set(0, -0.02, 0.33);
  headGroup.add(faceCore);

  // Mảnh cầu cong phía trước gắn mặt vẽ nét 512x512 không méo UV
  const faceTex = createBabyThreeFaceTexture(charm);
  const facePatchGeo = new THREE.SphereGeometry(
    0.455,
    36,
    28,
    Math.PI * 0.22,
    Math.PI * 0.56,
    Math.PI * 0.22,
    Math.PI * 0.56
  );
  const facePatchMat = new THREE.MeshPhysicalMaterial({
    map: faceTex,
    roughness: 0.28,
    metalness: 0.02,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22,
  });
  const facePatch = new THREE.Mesh(facePatchGeo, facePatchMat);
  facePatch.scale.set(1.08, 0.95, 0.62);
  facePatch.position.set(0, -0.02, 0.33);
  headGroup.add(facePatch);

  // 18 cục bông xù xếp vòng tròn ôm quanh khuôn mặt vinyl
  const puffCount = 18;
  for (let i = 0; i < puffCount; i += 1) {
    const a = (i / puffCount) * Math.PI * 2;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), secondaryMat);
    const scaleJitter = 0.9 + (i % 2) * 0.14;
    puff.scale.set(scaleJitter, scaleJitter, 0.78);
    puff.position.set(Math.cos(a) * 0.47, -0.02 + Math.sin(a) * 0.415, 0.385);
    puff.castShadow = true;
    headGroup.add(puff);
  }

  let ringTopY = 1.88;
  let orbitGroup: THREE.Group | null = null;

  switch (charm.species) {
    case 'bb3-strawberry': {
      // Đài lá 6 cánh cong ôm sát đỉnh mũ dâu tây
      const calyxMat = makePlushMat(charm.accent || '#5CA663', { roughness: 0.75, bumpScale: 0.015 });
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), calyxMat);
        leaf.scale.set(1.42, 0.32, 0.72);
        leaf.position.set(Math.cos(a) * 0.24, 0.565, Math.sin(a) * 0.22);
        leaf.rotation.y = -a;
        leaf.rotation.z = -0.34;
        leaf.castShadow = true;
        headGroup.add(leaf);
      }
      const stem = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.04, 0.15, 6, 10),
        makePlushMat('#4B864F', { roughness: 0.65, bumpScale: 0.012 })
      );
      stem.position.set(0.01, 0.68, 0);
      stem.rotation.z = 0.25;
      headGroup.add(stem);

      // Hạt dâu vàng nhỏ xung quanh mũ lông
      const seedMat = new THREE.MeshPhysicalMaterial({
        color: '#FCE08A',
        roughness: 0.3,
        clearcoat: 0.45,
      });
      const seedCoords: Array<[number, number, number]> = [
        [-0.48, 0.2, 0.36],
        [0.48, 0.2, 0.36],
        [-0.56, -0.06, 0.16],
        [0.56, -0.06, 0.16],
        [-0.38, 0.39, 0.28],
        [0.38, 0.39, 0.28],
        [0, 0.46, 0.38],
        [-0.28, 0.22, -0.5],
        [0.28, 0.22, -0.5],
      ];
      seedCoords.forEach(([sx, sy, sz]) => {
        const seed = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), seedMat);
        seed.scale.set(0.82, 1.32, 0.7);
        seed.position.set(sx, sy, sz);
        headGroup.add(seed);
      });
      ringTopY = 2.04;
      break;
    }

    case 'bb3-bunny': {
      // Tai thỏ dài gập mềm mại + nơ ruy-băng 2 tầng bên tai
      [-1, 1].forEach((side) => {
        const earRoot = new THREE.Group();
        earRoot.position.set(side * 0.27, 0.56, -0.04);
        earRoot.rotation.z = side * -0.22;
        headGroup.add(earRoot);

        const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.32, 10, 16), hoodMat);
        lower.position.set(0, 0.14, 0);
        lower.castShadow = true;
        earRoot.add(lower);

        const lowerInner = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.24, 8, 12), accentMat);
        lowerInner.position.set(0, 0.14, 0.082);
        earRoot.add(lowerInner);

        const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.108, 0.26, 10, 14), hoodMat);
        tip.position.set(side * 0.06, 0.39, 0.09);
        tip.rotation.x = 0.62;
        tip.rotation.z = side * -0.18;
        tip.castShadow = true;
        earRoot.add(tip);
      });

      addRibbonBow(headGroup, charm.accent, charm.secondary, 0.28, 0.5, 0.3, 0.92);
      ringTopY = 2.1;
      break;
    }

    case 'bb3-dino': {
      // 5 gai khủng long bo tròn chạy dọc mũ + đuôi nhỏ
      for (let i = 0; i < 5; i += 1) {
        const angle = -0.52 + i * 0.42;
        const spike = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 14), accentMat);
        spike.scale.set(0.66, 1.35, 1.0);
        spike.position.set(0, Math.cos(angle) * 0.635, -Math.sin(angle) * 0.6);
        spike.rotation.x = -angle;
        spike.castShadow = true;
        headGroup.add(spike);
      }
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.34, 16), hoodMat);
      tail.position.set(0, 0.34, -0.44);
      tail.rotation.x = -1.18;
      tail.castShadow = true;
      root.add(tail);
      ringTopY = 2.02;
      break;
    }

    case 'bb3-peach': {
      // Đỉnh quả đào chúm chím + 2 lá xanh bóng cong tự nhiên
      const peak = new THREE.Mesh(new THREE.SphereGeometry(0.24, 22, 18), hoodMat);
      peak.scale.set(1.05, 1.15, 0.92);
      peak.position.set(0, 0.55, 0.02);
      headGroup.add(peak);

      const leafMat = new THREE.MeshPhysicalMaterial({
        color: charm.accent || '#6BA865',
        roughness: 0.36,
        clearcoat: 0.4,
        clearcoatRoughness: 0.28,
      });
      [-1, 1].forEach((side) => {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), leafMat);
        leaf.scale.set(1.48, 0.28, 0.72);
        leaf.position.set(side * 0.2, 0.635, 0.05);
        leaf.rotation.z = side * 0.38;
        leaf.rotation.x = 0.16;
        leaf.castShadow = true;
        headGroup.add(leaf);
      });
      ringTopY = 2.06;
      break;
    }

    case 'bb3-angel': {
      // Tai mèo lông mịn + đôi cánh thiên thần 3 lớp lông vũ + hào quang vàng
      const wingMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.38,
        metalness: 0.06,
        sheen: 0.75,
        sheenColor: new THREE.Color('#FFE8F2'),
      });
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.31, 16), hoodMat);
        ear.position.set(side * 0.37, 0.47, -0.02);
        ear.rotation.z = side * -0.26;
        ear.castShadow = true;
        headGroup.add(ear);

        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.19, 12), secondaryMat);
        inner.position.set(side * 0.37, 0.46, 0.06);
        inner.rotation.z = side * -0.26;
        headGroup.add(inner);

        const wingSpecs: Array<[number, number, number, number, number]> = [
          [0.54, 0.84, -0.31, 1.45, 0.42],
          [0.62, 0.69, -0.34, 1.32, 0.2],
          [0.58, 0.54, -0.35, 1.12, -0.02],
        ];
        wingSpecs.forEach(([wx, wy, wz, sx, rz]) => {
          const feather = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 14), wingMat);
          feather.scale.set(sx, 0.52, 0.22);
          feather.position.set(side * wx, wy, wz);
          feather.rotation.z = side * rz;
          feather.rotation.y = side * -0.28;
          feather.castShadow = true;
          root.add(feather);
        });
      });

      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.27, 0.03, 14, 36),
        new THREE.MeshStandardMaterial({
          color: 0xffe073,
          emissive: 0xd99b26,
          emissiveIntensity: 0.48,
          roughness: 0.16,
          metalness: 0.92,
        })
      );
      halo.position.set(0, 0.77, 0.02);
      halo.rotation.x = Math.PI / 2 - 0.08;
      headGroup.add(halo);
      ringTopY = 2.08;
      break;
    }

    case 'bb3-secret': {
      // Tai gấu vàng ánh kim + vương miện đính ngọc nhỏ + 6 ngôi sao xoay quanh
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 18), hoodMat);
        ear.position.set(side * 0.42, 0.44, -0.02);
        ear.castShadow = true;
        headGroup.add(ear);

        const inner = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 14), secondaryMat);
        inner.position.set(side * 0.42, 0.44, 0.095);
        headGroup.add(inner);
      });

      const crownMat = new THREE.MeshPhysicalMaterial({
        color: 0xffe484,
        roughness: 0.14,
        metalness: 0.92,
        clearcoat: 0.9,
      });
      const pearlMat = new THREE.MeshPhysicalMaterial({
        color: 0xfff6f9,
        roughness: 0.12,
        metalness: 0.1,
        clearcoat: 1.0,
      });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.17, 0.135, 20), crownMat);
      base.position.set(0, 0.57, 0.04);
      headGroup.add(base);
      for (let i = 0; i < 5; i += 1) {
        const angle = (i / 5) * Math.PI * 2;
        const px = Math.cos(angle) * 0.15;
        const pz = Math.sin(angle) * 0.15 + 0.04;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.16, 10), crownMat);
        tip.position.set(px, 0.69, pz);
        headGroup.add(tip);

        const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), pearlMat);
        pearl.position.set(px, 0.775, pz);
        headGroup.add(pearl);
      }

      orbitGroup = new THREE.Group();
      orbitGroup.position.set(0, 1.05, 0);
      const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.092, 0.038), {
        depth: 0.025,
        bevelEnabled: false,
      });
      const starMat = new THREE.MeshStandardMaterial({
        color: 0xffe066,
        emissive: 0xd99b26,
        emissiveIntensity: 0.6,
        roughness: 0.16,
        metalness: 0.9,
      });
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        const star = new THREE.Mesh(starGeo, starMat);
        star.position.set(Math.cos(a) * 1.04, Math.sin(a * 2) * 0.14, Math.sin(a) * 1.04);
        star.lookAt(0, 0, 0);
        orbitGroup.add(star);
      }
      root.add(orbitGroup);
      ringTopY = 2.08;
      break;
    }
  }

  addKeychainRing(root, ringTopY, isSecret || isAngel ? 0xf6cf65 : 0xe6c16c);
  root.userData.orbitGroup = orbitGroup;
  return root;
}

export function buildCharmModel(charm: Charm): THREE.Group {
  if (charm.kind === 'card' || charm.species === 'card') {
    return buildCollectibleCardModel(charm);
  }
  if (isAnimeSpecies(charm.species)) {
    return buildAnimeChibiModel(charm);
  }
  if (isExtraAnimeSpecies(charm.species)) {
    return buildExtraAnimeModel(charm);
  }
  if (charm.species.startsWith('bb3-')) {
    return buildBabyThreeModel(charm);
  }

  const root = new THREE.Group();
  const isSecret = charm.species === 'bear-secret';
  const isNebula = charm.species === 'bunny-nebula';

  const bodyMat = makePlushMat(charm.primary, {
    metallic: isSecret,
    roughness: isNebula ? 0.58 : 0.92,
    sheen: isNebula ? 0.95 : 0.85,
  });
  const secondaryMat = makePlushMat(charm.secondary, {
    metallic: isSecret,
    bumpScale: 0.018,
  });
  const accentMat = isSecret
    ? makePlushMat(charm.accent, { metallic: true })
    : makeMat(charm.accent, { roughness: 0.45, metalness: 0.08 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 30, 26), bodyMat);
  body.scale.set(1.0, 1.08, 0.92);
  body.position.set(0, 0.52, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  if (charm.species !== 'panda' && charm.species !== 'capybara') {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.285, 22, 18), secondaryMat);
    belly.scale.set(0.95, 1.05, 0.52);
    belly.position.set(0, 0.5, 0.265);
    root.add(belly);
  }

  // Nơ cổ chibi xinh xắn cho các bé thú bông Series 01
  if (charm.species !== 'panda') {
    addRibbonBow(
      root,
      isSecret ? '#FFE073' : charm.accent,
      isSecret ? '#FFF8DC' : charm.secondary,
      0,
      0.81,
      0.32,
      0.86
    );
  }

  const limbMat = charm.species === 'panda' ? secondaryMat : bodyMat;
  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.SphereGeometry(0.132, 16, 16), limbMat);
    arm.scale.set(0.88, 1.24, 0.88);
    arm.position.set(side * 0.41, 0.58, 0.08);
    arm.rotation.z = side * 0.5;
    arm.castShadow = true;
    root.add(arm);

    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 16), limbMat);
    foot.scale.set(0.95, 0.72, 1.22);
    foot.position.set(side * 0.21, 0.13, 0.11);
    foot.castShadow = true;
    root.add(foot);
  });

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.23, 0.02);
  root.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.54, 34, 28), bodyMat);
  head.scale.set(1.06, 0.94, 0.96);
  head.castShadow = true;
  head.receiveShadow = true;
  headGroup.add(head);

  let ringTopY = 1.72;
  let orbitGroup: THREE.Group | null = null;

  switch (charm.species) {
    case 'bear':
    case 'bear-secret': {
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 18), bodyMat);
        ear.position.set(side * 0.37, 0.36, -0.02);
        ear.castShadow = true;
        headGroup.add(ear);

        const inner = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), secondaryMat);
        inner.position.set(side * 0.37, 0.36, 0.08);
        headGroup.add(inner);
      });

      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 16), secondaryMat);
      muzzle.scale.set(1.25, 0.92, 0.68);
      muzzle.position.set(0, -0.09, 0.44);
      headGroup.add(muzzle);

      addEyesAndCheeks(headGroup, charm, { eyeY: 0.05, eyeZ: 0.48, eyeSpread: 0.18 });
      addSmileAndNose(headGroup, isSecret ? 0x6b4506 : 0x422d24, -0.05, 0.55);

      if (isSecret) {
        const crownMat = new THREE.MeshStandardMaterial({
          color: 0xffe484,
          roughness: 0.18,
          metalness: 0.92,
        });
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.12, 16), crownMat);
        base.position.set(0, 0.5, 0.04);
        headGroup.add(base);
        for (let i = 0; i < 5; i += 1) {
          const angle = (i / 5) * Math.PI * 2;
          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 8), crownMat);
          tip.position.set(Math.cos(angle) * 0.13, 0.61, Math.sin(angle) * 0.13 + 0.04);
          headGroup.add(tip);
        }
        ringTopY = 1.9;

        orbitGroup = new THREE.Group();
        orbitGroup.position.set(0, 0.95, 0);
        const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.085, 0.036), {
          depth: 0.025,
          bevelEnabled: false,
        });
        const starMat = new THREE.MeshStandardMaterial({
          color: 0xffe066,
          emissive: 0xd99b26,
          emissiveIntensity: 0.55,
          roughness: 0.2,
          metalness: 0.85,
        });
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * Math.PI * 2;
          const star = new THREE.Mesh(starGeo, starMat);
          star.position.set(Math.cos(a) * 0.95, Math.sin(a * 2) * 0.12, Math.sin(a) * 0.95);
          star.lookAt(0, 0, 0);
          orbitGroup.add(star);
        }
        root.add(orbitGroup);
      }
      break;
    }

    case 'bunny':
    case 'bunny-nebula': {
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.42, 10, 16), bodyMat);
        ear.position.set(side * 0.22, 0.62, -0.02);
        ear.rotation.z = side * -0.18;
        ear.castShadow = true;
        headGroup.add(ear);

        const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.3, 8, 12), accentMat);
        inner.position.set(side * 0.22, 0.62, 0.075);
        inner.rotation.z = side * -0.18;
        headGroup.add(inner);
      });
      addEyesAndCheeks(headGroup, charm, { eyeY: 0.03, eyeZ: 0.48, eyeSpread: 0.17 });
      addSmileAndNose(headGroup, isNebula ? 0x2a2f52 : 0xc66b7d, -0.055, 0.53);
      ringTopY = 1.98;

      if (isNebula) {
        orbitGroup = new THREE.Group();
        orbitGroup.position.set(0, 1.12, 0);
        const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.07, 0.03), {
          depth: 0.02,
          bevelEnabled: false,
        });
        const starMat = new THREE.MeshStandardMaterial({
          color: 0xffeb99,
          emissive: 0x9eb8ff,
          emissiveIntensity: 0.45,
          roughness: 0.25,
          metalness: 0.7,
        });
        for (let i = 0; i < 4; i += 1) {
          const a = (i / 4) * Math.PI * 2;
          const star = new THREE.Mesh(starGeo, starMat);
          star.position.set(Math.cos(a) * 0.82, Math.sin(a * 2) * 0.15, Math.sin(a) * 0.82);
          orbitGroup.add(star);
        }
        root.add(orbitGroup);
      }
      break;
    }

    case 'cat':
    case 'cat-witch': {
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 4), bodyMat);
        ear.position.set(side * 0.32, 0.42, -0.02);
        ear.rotation.y = Math.PI / 4;
        ear.rotation.z = side * -0.28;
        ear.castShadow = true;
        headGroup.add(ear);

        [0, 1].forEach((row) => {
          const whisker = new THREE.Mesh(
            new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6),
            makeMat(charm.species === 'cat-witch' ? 0xd9c8ee : 0x5d4330, { roughness: 0.4 })
          );
          whisker.position.set(side * 0.37, -0.05 - row * 0.055, 0.39);
          whisker.rotation.z = Math.PI / 2 + side * (row === 0 ? 0.12 : -0.1);
          headGroup.add(whisker);
        });
      });

      if (charm.species === 'cat-witch') {
        const hatMat = makeMat(0x282230, { roughness: 0.55 });
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.05, 28), hatMat);
        brim.position.set(0, 0.42, 0);
        brim.rotation.x = -0.08;
        brim.castShadow = true;
        headGroup.add(brim);

        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.62, 24), hatMat);
        cone.position.set(0, 0.72, -0.02);
        cone.rotation.x = -0.14;
        cone.castShadow = true;
        headGroup.add(cone);

        const band = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.04, 12, 24), accentMat);
        band.position.set(0, 0.47, 0);
        band.rotation.x = Math.PI / 2 - 0.08;
        headGroup.add(band);
        ringTopY = 2.2;
      }

      addEyesAndCheeks(headGroup, charm, { eyeY: 0.03, eyeZ: 0.48, eyeSpread: 0.18 });
      addSmileAndNose(headGroup, charm.species === 'cat-witch' ? 0xe9b949 : 0xc66d4a, -0.055, 0.53);
      break;
    }

    case 'duck': {
      const beak = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), accentMat);
      beak.scale.set(1.35, 0.55, 1.05);
      beak.position.set(0, -0.06, 0.49);
      headGroup.add(beak);

      const tuft = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.14, 6, 10), bodyMat);
      tuft.position.set(0, 0.52, 0.03);
      tuft.rotation.z = 0.25;
      headGroup.add(tuft);

      addEyesAndCheeks(headGroup, charm, { eyeY: 0.07, eyeZ: 0.48, eyeSpread: 0.18 });
      ringTopY = 1.84;
      break;
    }

    case 'corgi': {
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.38, 12), bodyMat);
        ear.scale.set(1.0, 1.0, 0.55);
        ear.position.set(side * 0.34, 0.44, -0.02);
        ear.rotation.z = side * -0.3;
        ear.castShadow = true;
        headGroup.add(ear);
      });
      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 16), secondaryMat);
      muzzle.scale.set(1.22, 0.9, 0.72);
      muzzle.position.set(0, -0.1, 0.41);
      headGroup.add(muzzle);

      addEyesAndCheeks(headGroup, charm, { eyeY: 0.06, eyeZ: 0.48, eyeSpread: 0.18 });
      addSmileAndNose(headGroup, 0x2f231d, -0.06, 0.55);
      ringTopY = 1.78;
      break;
    }

    case 'frog': {
      [-1, 1].forEach((side) => {
        const bump = new THREE.Mesh(new THREE.SphereGeometry(0.185, 20, 18), bodyMat);
        bump.position.set(side * 0.27, 0.39, 0.08);
        bump.castShadow = true;
        headGroup.add(bump);

        const eye = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 16, 16),
          makeMat(0x1f1a18, { roughness: 0.12, metalness: 0.2 })
        );
        eye.position.set(side * 0.27, 0.41, 0.21);
        headGroup.add(eye);

        const shine = new THREE.Mesh(
          new THREE.SphereGeometry(0.028, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        shine.position.set(side * 0.27 + 0.028, 0.44, 0.28);
        headGroup.add(shine);

        const cheek = new THREE.Mesh(
          new THREE.SphereGeometry(0.075, 14, 14),
          makeMat(charm.cheek, { roughness: 0.85, transparent: true, opacity: 0.82 })
        );
        cheek.scale.set(1.3, 0.72, 0.4);
        cheek.position.set(side * 0.32, -0.04, 0.45);
        headGroup.add(cheek);
      });

      const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.015, 8, 22, Math.PI), accentMat);
      mouth.position.set(0, -0.03, 0.51);
      mouth.rotation.z = Math.PI;
      headGroup.add(mouth);
      ringTopY = 1.76;
      break;
    }

    case 'capybara': {
      head.scale.set(1.08, 0.88, 1.12);
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), bodyMat);
        ear.position.set(side * 0.38, 0.32, -0.08);
        headGroup.add(ear);
      });
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 16), secondaryMat);
      snout.scale.set(1.18, 0.9, 1.0);
      snout.position.set(0, -0.08, 0.45);
      headGroup.add(snout);

      const yuzu = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 16), accentMat);
      yuzu.scale.set(1.08, 0.88, 1.08);
      yuzu.position.set(0, 0.57, 0.02);
      yuzu.castShadow = true;
      headGroup.add(yuzu);

      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 10, 10),
        makeMat(0x528f48, { roughness: 0.6 })
      );
      leaf.scale.set(1.4, 0.35, 0.65);
      leaf.position.set(0.06, 0.7, 0.03);
      leaf.rotation.z = 0.35;
      headGroup.add(leaf);

      addEyesAndCheeks(headGroup, charm, { eyeY: 0.06, eyeZ: 0.5, eyeSpread: 0.21, eyeRadius: 0.044 });
      addSmileAndNose(headGroup, 0x3b2a20, -0.02, 0.65);
      ringTopY = 1.92;
      break;
    }

    case 'panda': {
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 16), secondaryMat);
        ear.position.set(side * 0.37, 0.35, -0.02);
        ear.castShadow = true;
        headGroup.add(ear);

        const patch = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 16), secondaryMat);
        patch.scale.set(1.05, 0.9, 0.35);
        patch.position.set(side * 0.19, 0.03, 0.46);
        patch.rotation.z = side * -0.25;
        headGroup.add(patch);
      });

      addEyesAndCheeks(headGroup, charm, { eyeY: 0.03, eyeZ: 0.505, eyeSpread: 0.185, eyeRadius: 0.046 });
      addSmileAndNose(headGroup, 0x262220, -0.06, 0.53);

      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.095, 0.24, 16),
        makeMat(0xd6aa7a, { roughness: 0.35 })
      );
      cup.position.set(0, 0.58, 0.46);
      cup.castShadow = true;
      root.add(cup);
      const lid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.132, 0.132, 0.04, 16),
        makeMat(0xffffff, { roughness: 0.25 })
      );
      lid.position.set(0, 0.71, 0.46);
      root.add(lid);
      const straw = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.14, 10),
        makeMat(0xe85d3f, { roughness: 0.3 })
      );
      straw.position.set(0.03, 0.78, 0.46);
      straw.rotation.z = -0.18;
      root.add(straw);
      break;
    }

    case 'unicorn': {
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 12), bodyMat);
        ear.position.set(side * 0.3, 0.41, 0.0);
        ear.rotation.z = side * -0.28;
        headGroup.add(ear);
      });
      const horn = new THREE.Mesh(
        new THREE.ConeGeometry(0.075, 0.36, 16),
        makeMat(0xe8b948, { roughness: 0.22, metalness: 0.85 })
      );
      horn.position.set(0, 0.58, 0.14);
      horn.rotation.x = 0.28;
      headGroup.add(horn);

      const maneColors = [0xf5a9c0, 0x9cd2ea, 0xf7df8b];
      maneColors.forEach((col, idx) => {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), makeMat(col, { roughness: 0.65 }));
        puff.position.set(0.14 * (idx - 1), 0.45 - Math.abs(idx - 1) * 0.04, -0.05);
        headGroup.add(puff);
      });

      addEyesAndCheeks(headGroup, charm, { eyeY: 0.04, eyeZ: 0.48, eyeSpread: 0.175 });
      addSmileAndNose(headGroup, 0xd87b97, -0.055, 0.53);
      ringTopY = 1.98;
      break;
    }
  }

  addKeychainRing(root, ringTopY, isSecret ? 0xf6cf65 : 0xdcb45a);
  root.userData.orbitGroup = orbitGroup;
  return root;
}
