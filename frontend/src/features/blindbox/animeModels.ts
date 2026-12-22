import * as THREE from 'three';
import type { Charm, CharmSpecies } from '../../types';

export const ANIME_SPECIES = new Set<CharmSpecies>([
  'conan-edogawa',
  'ran-mouri',
  'sonoko-suzuki',
  'ai-haibara',
  'shinichi-kudo',
  'kaito-kid',
  'naruto-uzumaki',
  'sasuke-uchiha',
  'sakura-haruno',
  'kakashi-hatake',
  'itachi-uchiha',
  'naruto-kurama',
  'luffy',
  'zoro',
  'nami',
  'chopper',
  'sanji',
  'luffy-gear5',
]);

export function isAnimeSpecies(species: CharmSpecies): boolean {
  return ANIME_SPECIES.has(species);
}

function makeMat(
  color: THREE.ColorRepresentation,
  opts: {
    roughness?: number;
    metalness?: number;
    clearcoat?: number;
    clearcoatRoughness?: number;
    emissive?: THREE.ColorRepresentation;
    emissiveIntensity?: number;
  } = {}
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: opts.roughness ?? 0.56,
    metalness: opts.metalness ?? 0.04,
    clearcoat: opts.clearcoat ?? 0,
    clearcoatRoughness: opts.clearcoatRoughness ?? 0.2,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
}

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

function addKeychainRing(root: THREE.Group, topY: number, color = 0xdcb45a): void {
  const metalMat = new THREE.MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.88 });
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.11, 12), metalMat);
  pin.position.set(0, topY + 0.03, 0);
  root.add(pin);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 12, 24), metalMat);
  ring.position.set(0, topY + 0.15, 0);
  ring.rotation.x = Math.PI * 0.08;
  root.add(ring);
}

function drawSharingan(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  // Nền đỏ Sharingan
  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
  g.addColorStop(0, '#FF4B4B');
  g.addColorStop(0.75, '#C81E1E');
  g.addColorStop(1, '#4A0808');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Vòng tomoe
  ctx.strokeStyle = '#180505';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();

  // Con ngươi giữa
  ctx.fillStyle = '#140505';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.22, 0, Math.PI * 2);
  ctx.fill();

  // 3 phẩy tomoe
  for (let i = 0; i < 3; i += 1) {
    const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
    const tx = cx + Math.cos(a) * r * 0.62;
    const ty = cy + Math.sin(a) * r * 0.62;
    ctx.fillStyle = '#140505';
    ctx.beginPath();
    ctx.arc(tx, ty, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawAnimeEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  side: -1 | 1,
  opts: {
    rx: number;
    ry: number;
    irisTop: string;
    irisMid: string;
    irisGlow: string;
    isSharingan?: boolean;
    isFemale?: boolean;
    isSerious?: boolean;
    isRedGlow?: boolean;
  }
): void {
  const { rx, ry, irisTop, irisMid, irisGlow, isSharingan, isFemale, isSerious, isRedGlow } = opts;

  // Tròng trắng mắt (sclera) kiểu Nendoroid
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx + 7, ry + 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(42,26,24,0.22)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.clip();

  if (isSharingan) {
    drawSharingan(ctx, cx, cy + 2, rx * 0.92);
  } else {
    const ig = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
    ig.addColorStop(0, irisTop);
    ig.addColorStop(0.55, irisMid);
    ig.addColorStop(1, irisGlow);
    ctx.fillStyle = ig;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Con ngươi đậm
    ctx.fillStyle = isRedGlow ? '#420408' : '#181113';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, rx * 0.44, ry * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();

    // Vầng sáng dưới tròng mắt
    ctx.strokeStyle = irisGlow;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy + 2, rx * 0.65, Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();
  }

  // Catchlight trắng sắc nét
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(cx - 12, cy - 16, 11, 9, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + 13, cy + 16, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Mi trên dày sắc nét kiểu anime
  ctx.strokeStyle = '#1B1314';
  ctx.lineWidth = isFemale ? 9.5 : 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (isSerious) {
    ctx.moveTo(cx - rx - 6, cy - ry * 0.42 + side * -6);
    ctx.quadraticCurveTo(cx, cy - ry * 0.95, cx + rx + 6, cy - ry * 0.42 - side * -6);
  } else {
    ctx.ellipse(cx, cy - 2, rx + 6, ry + 4, 0, Math.PI * 1.12, Math.PI * 1.88);
  }
  ctx.stroke();

  if (isFemale) {
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx + side * (rx + 1), cy - 16);
    ctx.lineTo(cx + side * (rx + 15), cy - 27);
    ctx.stroke();
  }
}

function createAnimeFaceTexture(charm: Charm): THREE.CanvasTexture {
  const sp = charm.species;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const isChopper = sp === 'chopper';
  const skinCenter = isChopper ? '#E3B489' : sp === 'naruto-kurama' ? '#FFEBC8' : '#FFEEE3';
  const skinOuter = isChopper ? '#C89262' : sp === 'naruto-kurama' ? '#FFD190' : '#FCD8C4';

  const grad = ctx.createRadialGradient(256, 220, 40, 256, 256, 290);
  grad.addColorStop(0, skinCenter);
  grad.addColorStop(1, skinOuter);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Má hồng mịn kiểu Nendoroid
  const cheekCol = charm.cheek || '#F5A5A5';
  [124, 388].forEach((cx) => {
    const blush = ctx.createRadialGradient(cx, 314, 6, cx, 314, 52);
    blush.addColorStop(0, `${cheekCol}99`);
    blush.addColorStop(1, `${cheekCol}00`);
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.ellipse(cx, 314, 54, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // Bảng màu mắt từng nhân vật
  const eyeMap: Partial<
    Record<
      CharmSpecies,
      {
        top: string;
        mid: string;
        glow: string;
        female?: boolean;
        serious?: boolean;
        sharingan?: boolean;
        redGlow?: boolean;
      }
    >
  > = {
    'conan-edogawa': { top: '#182C5C', mid: '#3B6EC2', glow: '#9EC5FF' },
    'ran-mouri': { top: '#2E235C', mid: '#6B59C2', glow: '#C8B8FF', female: true },
    'sonoko-suzuki': { top: '#4A2B18', mid: '#A86E3E', glow: '#F2C894', female: true },
    'ai-haibara': { top: '#1E4652', mid: '#5697A8', glow: '#B8E8F2', female: true, serious: true },
    'shinichi-kudo': { top: '#182B54', mid: '#3D6BB8', glow: '#9AC2FF', serious: true },
    'kaito-kid': { top: '#1A3466', mid: '#487CD0', glow: '#A8D4FF', serious: true },
    'naruto-uzumaki': { top: '#1B4B7A', mid: '#3B91E0', glow: '#A8E0FF' },
    'sasuke-uchiha': { top: '#140C0E', mid: '#8F1E1E', glow: '#FF5A5A', sharingan: true, serious: true },
    'sakura-haruno': { top: '#1D522E', mid: '#4AB86C', glow: '#B8F5C8', female: true },
    'kakashi-hatake': { top: '#1C1B22', mid: '#484852', glow: '#A8ABB5', serious: true },
    'itachi-uchiha': { top: '#140C0E', mid: '#9A1D1D', glow: '#FF5555', sharingan: true, serious: true },
    'naruto-kurama': { top: '#782208', mid: '#F26B18', glow: '#FFE066', serious: true, redGlow: true },
    luffy: { top: '#181414', mid: '#362D2A', glow: '#8F7A70' },
    zoro: { top: '#162820', mid: '#3B5C4E', glow: '#8EC4A8', serious: true },
    nami: { top: '#592E14', mid: '#C97B3A', glow: '#FFD09A', female: true },
    chopper: { top: '#241812', mid: '#5C3C2A', glow: '#B89070' },
    sanji: { top: '#1A3052', mid: '#3B6BA6', glow: '#9AC8FF', serious: true },
    'luffy-gear5': { top: '#5C0B18', mid: '#E02838', glow: '#FF9EAA', redGlow: true },
  };
  const cfg = eyeMap[sp] || { top: '#1C1C22', mid: '#4A5568', glow: '#CBD5E0' };

  // Lông mày
  ctx.strokeStyle =
    sp === 'naruto-uzumaki' || sp === 'naruto-kurama' || sp === 'sanji'
      ? '#C28A28'
      : sp === 'sakura-haruno'
        ? '#B85475'
        : sp === 'zoro'
          ? '#245838'
          : sp === 'nami'
            ? '#B85B20'
            : sp === 'kakashi-hatake' || sp === 'luffy-gear5'
              ? '#9BA0AA'
              : sp === 'ai-haibara'
                ? '#68382C'
                : sp === 'sonoko-suzuki'
                  ? '#754C2E'
                  : '#241C1E';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';

  if (sp === 'sanji') {
    // Lông mày xoắn đặc trưng của Sanji (mắt phải hiển thị)
    ctx.beginPath();
    ctx.moveTo(304, 178);
    ctx.quadraticCurveTo(352, 154, 392, 176);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(388, 168, 9, 0, Math.PI * 1.7);
    ctx.stroke();
  } else if (sp === 'kakashi-hatake') {
    // Chỉ vẽ lông mày bên phải (trái bị băng trán che)
    ctx.beginPath();
    ctx.moveTo(306, 182);
    ctx.quadraticCurveTo(348, 164, 390, 178);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(126, cfg.serious ? 182 : 174);
    ctx.quadraticCurveTo(164, cfg.serious ? 172 : 156, 204, cfg.serious ? 188 : 172);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(308, cfg.serious ? 188 : 172);
    ctx.quadraticCurveTo(348, cfg.serious ? 172 : 156, 386, cfg.serious ? 182 : 174);
    ctx.stroke();
  }

  // Đôi mắt (chú ý các nhân vật nhắm/che 1 mắt)
  if (sp === 'zoro') {
    // Mắt trái nhắm kèm vết sẹo dọc đặc trưng
    ctx.strokeStyle = '#1B1314';
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(128, 250);
    ctx.quadraticCurveTo(168, 260, 208, 248);
    ctx.stroke();
    ctx.strokeStyle = '#8F4848';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(168, 198);
    ctx.lineTo(162, 304);
    ctx.stroke();
  } else if (sp !== 'kakashi-hatake') {
    drawAnimeEye(ctx, 168, 248, -1, {
      rx: isChopper ? 38 : 34,
      ry: isChopper ? 42 : cfg.female ? 42 : 36,
      irisTop: cfg.top,
      irisMid: cfg.mid,
      irisGlow: cfg.glow,
      isSharingan: cfg.sharingan,
      isFemale: cfg.female,
      isSerious: cfg.serious,
      isRedGlow: cfg.redGlow,
    });
  }

  drawAnimeEye(ctx, 344, 248, 1, {
    rx: isChopper ? 38 : 34,
    ry: isChopper ? 42 : cfg.female ? 42 : 36,
    irisTop: cfg.top,
    irisMid: cfg.mid,
    irisGlow: cfg.glow,
    isSharingan: cfg.sharingan,
    isFemale: cfg.female,
    isSerious: cfg.serious,
    isRedGlow: cfg.redGlow,
  });

  // === ĐẶC TRƯNG KHUÔN MẶT TỪNG NHÂN VẬT ===
  if (sp === 'conan-edogawa') {
    // Kính tròn trắng dày đặc trưng của Conan
    ctx.strokeStyle = '#1D1E24';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(166, 248, 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(346, 248, 58, 0, Math.PI * 2);
    ctx.stroke();
    // Cầu kính & gọng
    ctx.beginPath();
    ctx.moveTo(224, 242);
    ctx.quadraticCurveTo(256, 232, 288, 242);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(108, 238);
    ctx.lineTo(68, 224);
    ctx.moveTo(404, 238);
    ctx.lineTo(444, 224);
    ctx.stroke();
    // Ánh kính chéo nhẹ
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(152, 226, 26, 10, -0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  if (sp === 'kaito-kid') {
    // Kính một mắt Monocle + dây vàng
    ctx.strokeStyle = '#E8B838';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(344, 248, 54, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(210, 238, 255, 0.28)';
    ctx.beginPath();
    ctx.arc(344, 248, 51, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E8B838';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(398, 252);
    ctx.quadraticCurveTo(426, 300, 412, 360);
    ctx.stroke();
  }

  if (sp === 'naruto-uzumaki' || sp === 'naruto-kurama') {
    // 3 vệt râu mèo mỗi bên má
    ctx.strokeStyle = sp === 'naruto-kurama' ? '#3B2308' : '#5E3824';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    [-1, 1].forEach((s) => {
      const bx = 256 + s * 108;
      const ex = 256 + s * 168;
      [-14, 0, 14].forEach((dy, i) => {
        ctx.beginPath();
        ctx.moveTo(bx, 302 + dy);
        ctx.lineTo(ex, 302 + dy + (i - 1) * 5);
        ctx.stroke();
      });
    });
  }

  if (sp === 'luffy' || sp === 'luffy-gear5') {
    // Vết sẹo khâu nhỏ dưới mắt trái
    ctx.strokeStyle = '#75332E';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(148, 302);
    ctx.quadraticCurveTo(170, 312, 192, 302);
    ctx.stroke();
    [156, 170, 184].forEach((sx) => {
      ctx.beginPath();
      ctx.moveTo(sx, 297);
      ctx.lineTo(sx, 312);
      ctx.stroke();
    });
  }

  // Mũi
  if (isChopper) {
    ctx.fillStyle = '#2B72C4';
    ctx.beginPath();
    ctx.ellipse(256, 296, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.ellipse(248, 290, 7, 4, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (sp !== 'kakashi-hatake') {
    ctx.fillStyle = '#DDA08A';
    ctx.beginPath();
    ctx.ellipse(256, 296, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Khẩu trang đen che nửa mặt cho Kakashi
  if (sp === 'kakashi-hatake') {
    ctx.fillStyle = '#252932';
    ctx.beginPath();
    ctx.moveTo(40, 274);
    ctx.quadraticCurveTo(256, 300, 472, 274);
    ctx.lineTo(472, 512);
    ctx.lineTo(40, 512);
    ctx.closePath();
    ctx.fill();

    // Viền nếp vải khẩu trang
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(96, 336);
    ctx.quadraticCurveTo(256, 356, 416, 336);
    ctx.stroke();
  } else {
    // Miệng biểu cảm theo nhân vật
    ctx.strokeStyle = '#7A3D3E';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    if (sp === 'luffy' || sp === 'luffy-gear5' || sp === 'naruto-uzumaki' || sp === 'sonoko-suzuki') {
      // Nụ cười rạng rỡ mở miệng
      ctx.fillStyle = '#D9646A';
      ctx.beginPath();
      ctx.moveTo(212, 332);
      ctx.quadraticCurveTo(256, 344, 300, 332);
      ctx.quadraticCurveTo(288, 378, 256, 378);
      ctx.quadraticCurveTo(224, 378, 212, 332);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(226, 334, 60, 12);
    } else if (sp === 'sasuke-uchiha' || sp === 'zoro' || sp === 'itachi-uchiha' || sp === 'ai-haibara') {
      // Nét miệng lạnh lùng ngầu
      ctx.beginPath();
      ctx.moveTo(234, 344);
      ctx.quadraticCurveTo(256, 340, 278, 338);
      ctx.stroke();
    } else if (sp === 'kaito-kid' || sp === 'shinichi-kudo' || sp === 'conan-edogawa' || sp === 'sanji') {
      // Nụ cười tự tin nhếch mép
      ctx.beginPath();
      ctx.moveTo(226, 340);
      ctx.quadraticCurveTo(256, 356, 288, 334);
      ctx.stroke();
    } else {
      // Miệng cười hiền dễ thương
      ctx.beginPath();
      ctx.moveTo(226, 338);
      ctx.quadraticCurveTo(256, 362, 286, 338);
      ctx.stroke();
    }
  }

  // Hai vạch nhẹ dưới mắt Itachi
  if (sp === 'itachi-uchiha') {
    ctx.strokeStyle = 'rgba(42,26,28,0.68)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(156, 294);
    ctx.quadraticCurveTo(148, 316, 134, 336);
    ctx.moveTo(356, 294);
    ctx.quadraticCurveTo(364, 316, 378, 336);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function addHairSpikes(
  headGroup: THREE.Group,
  mat: THREE.Material,
  specs: Array<[number, number, number, number, number, number, number]>
): void {
  specs.forEach(([x, y, z, r, h, rx, rz]) => {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), mat);
    spike.position.set(x, y, z);
    spike.rotation.set(rx, 0, rz);
    spike.castShadow = true;
    headGroup.add(spike);
  });
}

function addHeadband(
  headGroup: THREE.Group,
  clothColor: THREE.ColorRepresentation,
  tiltZ = 0,
  slashed = false
): void {
  const cloth = new THREE.Mesh(
    new THREE.TorusGeometry(0.495, 0.055, 12, 36),
    makeMat(clothColor, { roughness: 0.78 })
  );
  cloth.scale.set(1.02, 1.0, 0.96);
  cloth.position.set(0, 0.23, 0.01);
  cloth.rotation.x = Math.PI / 2;
  cloth.rotation.z = tiltZ;
  headGroup.add(cloth);

  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.145, 0.045),
    makeMat('#D2DAE4', { roughness: 0.22, metalness: 0.88, clearcoat: 0.5 })
  );
  plate.position.set(0, 0.235, 0.49);
  plate.rotation.x = -0.22;
  plate.rotation.z = tiltZ;
  headGroup.add(plate);

  if (slashed) {
    const slash = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.02, 0.052),
      makeMat('#1A1A20', { roughness: 0.4 })
    );
    slash.position.set(0, 0.235, 0.494);
    slash.rotation.x = -0.22;
    slash.rotation.z = -0.18;
    headGroup.add(slash);
  }
}

export function buildAnimeChibiModel(charm: Charm): THREE.Group {
  const root = new THREE.Group();
  const sp = charm.species;
  const isChopper = sp === 'chopper';
  const isSecret = sp === 'kaito-kid' || sp === 'naruto-kurama' || sp === 'luffy-gear5';

  const skinColor = isChopper ? '#C89262' : sp === 'naruto-kurama' ? '#FFD190' : '#FFE4D4';
  const skinMat = makeMat(skinColor, { roughness: 0.34, clearcoat: 0.3 });
  const primaryMat = makeMat(charm.primary, { roughness: isSecret && sp === 'naruto-kurama' ? 0.28 : 0.62 });
  const secondaryMat = makeMat(charm.secondary, { roughness: 0.6 });
  const accentMat = makeMat(charm.accent, { roughness: 0.48, metalness: sp === 'kaito-kid' ? 0.4 : 0.08 });

  // Màu quần / váy / giày theo nhân vật
  const pantsColor: Record<string, string> = {
    'conan-edogawa': '#3A4664',
    'ran-mouri': '#2C426B',
    'sonoko-suzuki': '#2C426B',
    'ai-haibara': '#6B3646',
    'shinichi-kudo': '#2B3A5C',
    'kaito-kid': '#FAFBFD',
    'naruto-uzumaki': '#E86E1E',
    'sasuke-uchiha': '#323846',
    'sakura-haruno': '#32303A',
    'kakashi-hatake': '#2C3442',
    'itachi-uchiha': '#1E1C22',
    'naruto-kurama': '#F08C1C',
    luffy: '#2E5C9E',
    zoro: '#24382E',
    nami: '#386EA8',
    chopper: '#A8485A',
    sanji: '#1E2026',
    'luffy-gear5': '#F6F7FB',
  };
  const shoeColor: Record<string, string> = {
    'conan-edogawa': '#D93B3B',
    luffy: '#8C6239',
    'luffy-gear5': '#A6835C',
    chopper: '#3B2820',
    'kaito-kid': '#FFFFFF',
    sanji: '#151518',
  };

  // === THÂN CHIBI NENDOROID ===
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.5, 22), primaryMat);
  torso.position.set(0, 0.56, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  root.add(torso);

  // Áo sơ mi / cổ áo / cà vạt / nơ / đai lưng đặc trưng
  if (sp === 'conan-edogawa' || sp === 'shinichi-kudo' || sp === 'kaito-kid' || sp === 'sanji') {
    const shirt = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 12), makeMat('#FFFFFF', { roughness: 0.45 }));
    shirt.rotation.x = Math.PI;
    shirt.position.set(0, 0.68, 0.16);
    root.add(shirt);

    if (sp === 'conan-edogawa') {
      // Nơ đỏ đổi giọng
      [-1, 1].forEach((s) => {
        const bow = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.13, 8), makeMat('#D92E2E', { roughness: 0.35 }));
        bow.rotation.z = s * (Math.PI / 2);
        bow.position.set(s * 0.06, 0.72, 0.26);
        root.add(bow);
      });
    } else if (sp === 'kaito-kid') {
      // Cà vạt đỏ
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.03), makeMat('#D93232', { roughness: 0.4 }));
      tie.position.set(0, 0.6, 0.28);
      root.add(tie);
    } else {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.03), accentMat);
      tie.position.set(0, 0.6, 0.28);
      root.add(tie);
    }
  } else if (sp === 'ran-mouri' || sp === 'sonoko-suzuki') {
    // Váy xếp ly đồng phục Teitan + nơ xanh/đỏ
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.22, 18), makeMat('#263B63', { roughness: 0.65 }));
    skirt.position.set(0, 0.36, 0);
    skirt.castShadow = true;
    root.add(skirt);
    const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.12), makeMat('#FFFFFF', { roughness: 0.5 }));
    shirt.position.set(0, 0.7, 0.2);
    root.add(shirt);
    const ribbon = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), makeMat('#C93848', { roughness: 0.4 }));
    ribbon.position.set(0, 0.69, 0.27);
    root.add(ribbon);
  } else if (sp === 'itachi-uchiha') {
    // Áo choàng Akatsuki đen cổ cao + mây đỏ nổi bật
    const cloak = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.42, 0.68, 22), makeMat('#18161C', { roughness: 0.68 }));
    cloak.position.set(0, 0.46, 0);
    cloak.castShadow = true;
    root.add(cloak);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.16, 20, 1, true), makeMat('#18161C', { roughness: 0.68 }));
    collar.position.set(0, 0.78, 0);
    root.add(collar);
    // Các đám mây đỏ
    const cloudMat = makeMat('#D92828', { roughness: 0.45 });
    [
      [-0.2, 0.56, 0.3],
      [0.2, 0.42, 0.32],
      [-0.18, 0.26, 0.36],
      [0, 0.48, -0.34],
    ].forEach(([cx, cy, cz]) => {
      const cloud = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), cloudMat);
      cloud.scale.set(1.5, 0.85, 0.4);
      cloud.position.set(cx, cy, cz);
      root.add(cloud);
    });
  } else if (sp === 'luffy' || sp === 'luffy-gear5' || sp === 'zoro') {
    // Đai lưng vàng (Luffy) / đai bụng xanh haramaki (Zoro)
    const sash = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.34, 0.14, 20),
      makeMat(sp === 'zoro' ? '#4CA665' : sp === 'luffy-gear5' ? '#9C6CE0' : '#F5C443', { roughness: 0.55 })
    );
    sash.position.set(0, 0.44, 0);
    root.add(sash);
  } else if (sp === 'nami') {
    // Áo sọc trắng xanh
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.285, 0.09, 20), makeMat('#3878C4', { roughness: 0.5 }));
    stripe.position.set(0, 0.62, 0);
    root.add(stripe);
    const stripe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.315, 0.09, 20), makeMat('#3878C4', { roughness: 0.5 }));
    stripe2.position.set(0, 0.48, 0);
    root.add(stripe2);
  } else if (sp === 'kakashi-hatake') {
    // Áo giáp Jounin có túi trước ngực
    const pocketMat = makeMat('#3B523E', { roughness: 0.65 });
    [-0.14, 0.14].forEach((px) => {
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.08), pocketMat);
      pocket.position.set(px, 0.58, 0.26);
      root.add(pocket);
    });
  } else if (sp === 'naruto-uzumaki' || sp === 'naruto-kurama') {
    // Khóa kéo trắng/đen ở giữa áo khoác
    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.48, 0.04), secondaryMat);
    zip.position.set(0, 0.55, 0.28);
    root.add(zip);
  }

  // Áo choàng trắng tung bay sau lưng cho Kaito Kid
  if (sp === 'kaito-kid') {
    const cape = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.86, 0.06),
      makeMat('#FFFFFF', { roughness: 0.5, clearcoat: 0.12 })
    );
    cape.position.set(0, 0.58, -0.34);
    cape.rotation.x = 0.26;
    cape.castShadow = true;
    root.add(cape);
  }

  // Dải mây trắng hagoromo quấn quanh vai cho Luffy Gear 5
  if (sp === 'luffy-gear5') {
    const cloudMat = makeMat('#FFFFFF', {
      roughness: 0.45,
      emissive: '#DDE6FF',
      emissiveIntensity: 0.25,
    });
    for (let i = 0; i < 11; i += 1) {
      const a = Math.PI * 0.15 + (i / 10) * Math.PI * 0.7;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), cloudMat);
      puff.position.set(Math.cos(a) * 0.56 - (i - 5) * 0.04, 0.78 + Math.sin(a * 2) * 0.08, -0.26 - Math.sin(a) * 0.18);
      root.add(puff);
    }
  }

  // Tay & bàn tay chibi
  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.24, 8, 12), primaryMat);
    arm.position.set(side * 0.34, 0.58, 0.05);
    arm.rotation.z = side * 0.38;
    arm.castShadow = true;
    root.add(arm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 14), skinMat);
    hand.position.set(side * 0.41, 0.42, 0.08);
    root.add(hand);

    // Chân & giày
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.09, 0.24, 14),
      makeMat(pantsColor[sp] || '#323846', { roughness: 0.7 })
    );
    leg.position.set(side * 0.14, 0.22, 0.02);
    leg.castShadow = true;
    root.add(leg);

    const shoe = new THREE.Mesh(
      new THREE.SphereGeometry(0.125, 14, 12),
      makeMat(shoeColor[sp] || '#2C2A2D', { roughness: 0.42 })
    );
    shoe.scale.set(0.92, 0.68, 1.32);
    shoe.position.set(side * 0.14, 0.095, 0.075);
    shoe.castShadow = true;
    root.add(shoe);
  });

  // === ĐẦU CHIBI NENDOROID ===
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.24, 0.02);
  root.add(headGroup);

  // Lõi cầu mặt kín
  const headCore = new THREE.Mesh(new THREE.SphereGeometry(0.485, 36, 30), skinMat);
  headCore.scale.set(1.04, 0.96, 0.96);
  headCore.castShadow = true;
  headCore.receiveShadow = true;
  headGroup.add(headCore);

  // Mảnh cầu cong phía trước gắn mặt vẽ nét 512x512 không méo UV
  const faceTex = createAnimeFaceTexture(charm);
  const facePatchGeo = new THREE.SphereGeometry(
    0.495,
    36,
    28,
    Math.PI * 0.22,
    Math.PI * 0.56,
    Math.PI * 0.22,
    Math.PI * 0.56
  );
  const facePatch = new THREE.Mesh(
    facePatchGeo,
    new THREE.MeshPhysicalMaterial({
      map: faceTex,
      roughness: 0.3,
      metalness: 0.02,
      clearcoat: 0.32,
      clearcoatRoughness: 0.26,
    })
  );
  facePatch.scale.set(1.04, 0.96, 0.96);
  headGroup.add(facePatch);

  // Tai hai bên (trừ khi che hết)
  if (!isChopper) {
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), skinMat);
      ear.scale.set(0.6, 1.0, 0.85);
      ear.position.set(side * 0.5, -0.02, -0.02);
      headGroup.add(ear);

      if (sp === 'zoro') {
        // 3 khuyên tai vàng bên tai trái
        [0, 1, 2].forEach((i) => {
          const drop = new THREE.Mesh(
            new THREE.CylinderGeometry(0.012, 0.012, 0.07, 8),
            makeMat('#F5C443', { roughness: 0.2, metalness: 0.92 })
          );
          drop.position.set(-0.54, -0.095 - i * 0.012, -0.05 + i * 0.028);
          headGroup.add(drop);
        });
      }
    });
  }

  // === TÓC 3D & MŨ ĐẶC TRƯNG TỪNG NHÂN VẬT ===
  const hairColorMap: Partial<Record<CharmSpecies, string>> = {
    'conan-edogawa': '#1D1B24',
    'ran-mouri': '#1A1822',
    'sonoko-suzuki': '#8F603B',
    'ai-haibara': '#7D4234',
    'shinichi-kudo': '#1D1B24',
    'kaito-kid': '#1D1B24',
    'naruto-uzumaki': '#F5C443',
    'sasuke-uchiha': '#191B26',
    'sakura-haruno': '#F29BB8',
    'kakashi-hatake': '#D2D6DE',
    'itachi-uchiha': '#18161E',
    'naruto-kurama': '#FFB82E',
    luffy: '#1C181C',
    zoro: '#3B7D4E',
    nami: '#F2862E',
    chopper: '#C89262',
    sanji: '#F2C649',
    'luffy-gear5': '#F8FAFF',
  };
  const hairMat = makeMat(hairColorMap[sp] || '#1D1B24', {
    roughness: sp === 'naruto-kurama' ? 0.26 : 0.52,
    metalness: sp === 'naruto-kurama' ? 0.45 : 0.06,
    emissive: sp === 'naruto-kurama' ? '#FF9400' : sp === 'luffy-gear5' ? '#DDE6FF' : 0x000000,
    emissiveIntensity: sp === 'naruto-kurama' ? 0.45 : sp === 'luffy-gear5' ? 0.2 : 0,
  });

  // Mũ tóc nền che đỉnh và sau đầu (trừ Chopper đội mũ trùm)
  if (!isChopper) {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.515, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    hairCap.scale.set(1.06, 1.0, 1.02);
    hairCap.rotation.x = -0.34;
    hairCap.castShadow = true;
    headGroup.add(hairCap);
  }

  let ringTopY = 1.84;
  let orbitGroup: THREE.Group | null = null;

  switch (sp) {
    case 'conan-edogawa':
    case 'shinichi-kudo': {
      addHairSpikes(headGroup, hairMat, [
        [-0.24, 0.34, 0.42, 0.12, 0.34, 0.55, 0.25],
        [0, 0.38, 0.44, 0.12, 0.32, 0.65, -0.05],
        [0.24, 0.34, 0.42, 0.12, 0.34, 0.55, -0.25],
        [0.18, 0.5, -0.14, 0.14, 0.38, -0.5, -0.4],
        [-0.36, 0.44, -0.1, 0.14, 0.36, -0.3, 0.48],
      ]);
      ringTopY = 1.9;
      break;
    }

    case 'ran-mouri': {
      // Sừng tóc nhọn huyền thoại của Ran + tóc đen dài sau lưng
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.46, 12), hairMat);
      horn.position.set(0.12, 0.58, 0.2);
      horn.rotation.set(0.28, 0, -0.26);
      horn.castShadow = true;
      headGroup.add(horn);

      const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.78, 0.34), hairMat);
      backHair.position.set(0, -0.22, -0.36);
      backHair.castShadow = true;
      headGroup.add(backHair);
      ringTopY = 2.02;
      break;
    }

    case 'sonoko-suzuki': {
      // Tóc bob nâu vàng + băng đô trắng
      const bobBack = new THREE.Mesh(new THREE.SphereGeometry(0.52, 24, 18), hairMat);
      bobBack.scale.set(1.06, 0.72, 0.72);
      bobBack.position.set(0, -0.1, -0.22);
      headGroup.add(bobBack);
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.515, 0.042, 12, 32, Math.PI),
        makeMat('#FFFFFF', { roughness: 0.35, clearcoat: 0.3 })
      );
      band.position.set(0, 0.05, 0.08);
      band.rotation.z = 0;
      headGroup.add(band);
      ringTopY = 1.86;
      break;
    }

    case 'ai-haibara': {
      // Tóc bob nâu đỏ uốn cúp ôm mặt
      [-1, 1].forEach((s) => {
        const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.44, 8, 12), hairMat);
        sideLock.position.set(s * 0.48, -0.04, 0.04);
        sideLock.rotation.z = s * -0.16;
        headGroup.add(sideLock);
      });
      const backBob = new THREE.Mesh(new THREE.SphereGeometry(0.52, 22, 16), hairMat);
      backBob.scale.set(1.04, 0.75, 0.76);
      backBob.position.set(0, -0.1, -0.24);
      headGroup.add(backBob);
      break;
    }

    case 'kaito-kid': {
      // Mũ trụ trắng cao dải xanh
      const hatMat = makeMat('#FAFBFD', { roughness: 0.38, clearcoat: 0.3 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.06, 32), hatMat);
      brim.position.set(0, 0.36, 0.02);
      brim.castShadow = true;
      headGroup.add(brim);

      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.56, 28), hatMat);
      crown.position.set(0, 0.64, 0.0);
      crown.castShadow = true;
      headGroup.add(crown);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.39, 0.1, 28), makeMat('#265CA8', { roughness: 0.45 }));
      band.position.set(0, 0.44, 0.0);
      headGroup.add(band);

      // 6 ngôi sao xoay quanh
      orbitGroup = new THREE.Group();
      orbitGroup.position.set(0, 1.08, 0);
      const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.088, 0.036), { depth: 0.02, bevelEnabled: false });
      const starMat = makeMat('#E8F2FF', { emissive: '#6AA2FF', emissiveIntensity: 0.65, metalness: 0.6, roughness: 0.2 });
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        const star = new THREE.Mesh(starGeo, starMat);
        star.position.set(Math.cos(a) * 1.02, Math.sin(a * 2) * 0.16, Math.sin(a) * 1.02);
        star.lookAt(0, 0, 0);
        orbitGroup.add(star);
      }
      root.add(orbitGroup);
      ringTopY = 2.22;
      break;
    }

    case 'naruto-uzumaki':
    case 'naruto-kurama': {
      addHairSpikes(headGroup, hairMat, [
        [-0.38, 0.44, 0.1, 0.16, 0.42, 0.18, 0.72],
        [-0.18, 0.56, 0.06, 0.17, 0.46, 0.12, 0.34],
        [0, 0.6, 0.02, 0.18, 0.48, 0.05, 0],
        [0.18, 0.56, 0.06, 0.17, 0.46, 0.12, -0.34],
        [0.38, 0.44, 0.1, 0.16, 0.42, 0.18, -0.72],
        [-0.42, 0.26, -0.18, 0.15, 0.38, -0.32, 0.92],
        [0.42, 0.26, -0.18, 0.15, 0.38, -0.32, -0.92],
      ]);
      addHeadband(headGroup, sp === 'naruto-kurama' ? '#36220A' : '#253864');

      if (sp === 'naruto-kurama') {
        // Tai cáo Chakra + 6 cầu Đạo Ngọc xoay quanh
        const glowMat = makeMat('#FFCC36', { emissive: '#FF7B00', emissiveIntensity: 0.75, roughness: 0.2 });
        [-1, 1].forEach((s) => {
          const foxEar = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.4, 8), glowMat);
          foxEar.position.set(s * 0.36, 0.64, 0.04);
          foxEar.rotation.z = s * -0.25;
          headGroup.add(foxEar);
        });
        orbitGroup = new THREE.Group();
        orbitGroup.position.set(0, 1.06, 0);
        const orbGeo = new THREE.SphereGeometry(0.095, 14, 14);
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * Math.PI * 2;
          const orb = new THREE.Mesh(orbGeo, glowMat);
          orb.position.set(Math.cos(a) * 1.02, Math.sin(a * 2) * 0.16, Math.sin(a) * 1.02);
          orbitGroup.add(orb);
        }
        root.add(orbitGroup);
      }
      ringTopY = 2.02;
      break;
    }

    case 'sasuke-uchiha': {
      // Tóc đen dựng xòe sau kiểu Uchiha + mái ôm hai bên
      addHairSpikes(headGroup, hairMat, [
        [-0.3, 0.34, -0.44, 0.16, 0.5, -1.1, 0.38],
        [0, 0.42, -0.46, 0.18, 0.52, -1.0, 0],
        [0.3, 0.34, -0.44, 0.16, 0.5, -1.1, -0.38],
        [-0.44, 0.16, -0.28, 0.14, 0.42, -0.5, 0.72],
        [0.44, 0.16, -0.28, 0.14, 0.42, -0.5, -0.72],
        [-0.28, 0.16, 0.38, 0.1, 0.42, 0.25, 0.22],
        [0.28, 0.16, 0.38, 0.1, 0.42, 0.25, -0.22],
      ]);
      break;
    }

    case 'sakura-haruno': {
      const bob = new THREE.Mesh(new THREE.SphereGeometry(0.51, 22, 16), hairMat);
      bob.scale.set(1.06, 0.7, 0.74);
      bob.position.set(0, -0.06, -0.22);
      headGroup.add(bob);
      addHeadband(headGroup, '#D93B52');
      break;
    }

    case 'kakashi-hatake': {
      // Tóc bạc dựng nghiêng nổi tiếng + băng trán che mắt trái
      addHairSpikes(headGroup, hairMat, [
        [-0.32, 0.52, 0.04, 0.17, 0.48, 0.12, 0.72],
        [-0.14, 0.62, 0.02, 0.19, 0.56, 0.08, 0.52],
        [0.06, 0.6, 0.0, 0.18, 0.54, 0.05, 0.32],
        [0.26, 0.5, -0.04, 0.16, 0.48, 0.0, 0.1],
      ]);
      addHeadband(headGroup, '#222630', -0.22);
      ringTopY = 2.04;
      break;
    }

    case 'itachi-uchiha': {
      // Băng trán gạch ngang + 2 lọn mái dài + đuôi tóc thấp sau lưng
      addHeadband(headGroup, '#1C1B22', 0, true);
      [-1, 1].forEach((s) => {
        const strand = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.56, 8, 10), hairMat);
        strand.position.set(s * 0.32, -0.08, 0.42);
        strand.rotation.z = s * -0.1;
        headGroup.add(strand);
      });
      const ponytail = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.54, 12), hairMat);
      ponytail.position.set(0, -0.34, -0.44);
      ponytail.rotation.x = 0.25;
      headGroup.add(ponytail);
      break;
    }

    case 'luffy': {
      // Mũ rơm huyền thoại dải đỏ
      const strawMat = makeMat('#F5C84B', { roughness: 0.72 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.78, 0.06, 36), strawMat);
      brim.position.set(0, 0.28, 0.0);
      brim.rotation.x = -0.14;
      brim.castShadow = true;
      headGroup.add(brim);

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.49, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.52),
        strawMat
      );
      dome.position.set(0, 0.28, 0.0);
      dome.rotation.x = -0.14;
      dome.castShadow = true;
      headGroup.add(dome);

      const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.048, 10, 32), makeMat('#D92E2E', { roughness: 0.5 }));
      ribbon.position.set(0, 0.33, 0.01);
      ribbon.rotation.x = Math.PI / 2 - 0.14;
      headGroup.add(ribbon);
      ringTopY = 2.02;
      break;
    }

    case 'zoro': {
      addHairSpikes(headGroup, hairMat, [
        [-0.3, 0.44, 0.08, 0.15, 0.28, 0.1, 0.48],
        [0, 0.5, 0.06, 0.16, 0.28, 0.1, 0],
        [0.3, 0.44, 0.08, 0.15, 0.28, 0.1, -0.48],
      ]);
      break;
    }

    case 'nami': {
      // Tóc cam dài bồng bềnh sau lưng
      const longHair = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.54, 0.86, 22), hairMat);
      longHair.scale.set(1.06, 1.0, 0.56);
      longHair.position.set(0, -0.26, -0.28);
      longHair.castShadow = true;
      headGroup.add(longHair);
      break;
    }

    case 'chopper': {
      // Mũ hồng chữ X trắng + cặp sừng tuần lộc
      const hatMat = makeMat('#F07596', { roughness: 0.72 });
      const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.7, 0.08, 32), hatMat);
      hatBrim.position.set(0, 0.26, 0.0);
      hatBrim.castShadow = true;
      headGroup.add(hatBrim);

      const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.46, 0.48, 28), hatMat);
      hatTop.position.set(0, 0.52, 0.0);
      hatTop.castShadow = true;
      headGroup.add(hatTop);

      // Chữ X trắng trước mũ
      const xMat = makeMat('#FFFFFF', { roughness: 0.45 });
      [0.78, -0.78].forEach((rot) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.075, 0.04), xMat);
        bar.position.set(0, 0.54, 0.48);
        bar.rotation.z = rot;
        headGroup.add(bar);
      });

      // Cặp sừng tuần lộc
      const antlerMat = makeMat('#754B2E', { roughness: 0.65 });
      [-1, 1].forEach((s) => {
        const main = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.28, 6, 10), antlerMat);
        main.position.set(s * 0.52, 0.44, 0.0);
        main.rotation.z = s * -0.9;
        headGroup.add(main);
        const branch = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.16, 6, 8), antlerMat);
        branch.position.set(s * 0.6, 0.56, 0.02);
        branch.rotation.z = s * -0.2;
        headGroup.add(branch);
      });
      ringTopY = 2.02;
      break;
    }

    case 'sanji': {
      // Mái tóc vàng che hẳn mắt trái (phía -X)
      const bangs = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.62, 12), hairMat);
      bangs.scale.set(1.0, 1.0, 0.45);
      bangs.position.set(-0.22, 0.16, 0.46);
      bangs.rotation.set(0.18, 0, -0.28);
      headGroup.add(bangs);
      break;
    }

    case 'luffy-gear5': {
      // Tóc mây trắng bồng bềnh + 6 tia sáng xoay quanh
      const g5Hair = makeMat('#FFFFFF', {
        roughness: 0.4,
        emissive: '#E0EAFF',
        emissiveIntensity: 0.28,
      });
      for (let i = 0; i < 9; i += 1) {
        const a = (i / 9) * Math.PI * 2;
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), g5Hair);
        puff.position.set(Math.cos(a) * 0.36, 0.44 + Math.sin(a * 2) * 0.06, Math.sin(a) * 0.32 - 0.06);
        headGroup.add(puff);
      }

      orbitGroup = new THREE.Group();
      orbitGroup.position.set(0, 1.08, 0);
      const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.09, 0.036), { depth: 0.02, bevelEnabled: false });
      const starMat = makeMat('#FFFFFF', { emissive: '#FF5E7E', emissiveIntensity: 0.65, roughness: 0.2 });
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        const star = new THREE.Mesh(starGeo, starMat);
        star.position.set(Math.cos(a) * 1.04, Math.sin(a * 2) * 0.16, Math.sin(a) * 1.04);
        star.lookAt(0, 0, 0);
        orbitGroup.add(star);
      }
      root.add(orbitGroup);
      ringTopY = 2.02;
      break;
    }
  }

  addKeychainRing(root, ringTopY, isSecret ? 0xf6cf65 : 0xdcb45a);
  root.userData.orbitGroup = orbitGroup;
  return root;
}

