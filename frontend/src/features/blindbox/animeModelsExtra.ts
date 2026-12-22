import * as THREE from 'three';
import type { Charm, CharmSpecies } from '../../types';

export const EXTRA_ANIME_SPECIES = new Set<CharmSpecies>([
  'doraemon',
  'nobita',
  'shizuka',
  'gian',
  'suneo',
  'dorami',
  'goku',
  'vegeta',
  'piccolo',
  'gohan',
  'frieza',
  'goku-ssj',
  'tanjiro',
  'nezuko',
  'zenitsu',
  'inosuke',
  'giyu',
  'rengoku',
]);

export function isExtraAnimeSpecies(species: CharmSpecies): boolean {
  return EXTRA_ANIME_SPECIES.has(species);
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
    isFemale?: boolean;
    isSerious?: boolean;
    isRedGlow?: boolean;
  }
): void {
  const { rx, ry, irisTop, irisMid, irisGlow, isFemale, isSerious, isRedGlow } = opts;
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx + 7, ry + 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(42,26,24,0.22)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.clip();

  const ig = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
  ig.addColorStop(0, irisTop);
  ig.addColorStop(0.55, irisMid);
  ig.addColorStop(1, irisGlow);
  ctx.fillStyle = ig;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isRedGlow ? '#420408' : '#181113';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, rx * 0.44, ry * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = irisGlow;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy + 2, rx * 0.65, Math.PI * 0.2, Math.PI * 0.8);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(cx - 12, cy - 16, 11, 9, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + 13, cy + 16, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#1B1314';
  ctx.lineWidth = isFemale ? 9.5 : 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (isSerious) {
    ctx.moveTo(cx - rx - 6, cy - ry * 0.4 + side * -6);
    ctx.quadraticCurveTo(cx, cy - ry * 0.95, cx + rx + 6, cy - ry * 0.4 - side * -6);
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

function createExtraAnimeFaceTexture(charm: Charm): THREE.CanvasTexture {
  const sp = charm.species;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // === MẶT MÈO MÁY DORAEMON / DORAMI ===
  if (sp === 'doraemon' || sp === 'dorami') {
    const isDorami = sp === 'dorami';
    const outerCol = isDorami ? '#F8CE3B' : '#2B93E3';
    ctx.fillStyle = outerCol;
    ctx.fillRect(0, 0, 512, 512);

    // Mảng mặt trắng bầu dục ở giữa
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(256, 304, 212, 186, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,25,35,0.22)';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Đôi mắt bầu dục lớn sát nhau
    [206, 306].forEach((ex, idx) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ex, 168, 52, 66, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#18181E';
      ctx.lineWidth = 7;
      ctx.stroke();

      // Con ngươi đen vui vẻ
      const px = idx === 0 ? ex + 16 : ex - 16;
      ctx.fillStyle = '#141418';
      ctx.beginPath();
      ctx.ellipse(px, 182, 17, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(px - 4, 174, 6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Đường dọc nối mũi xuống miệng
    ctx.strokeStyle = '#1C1C22';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(256, 250);
    ctx.lineTo(256, 378);
    ctx.stroke();

    // Mũi đỏ tròn bóng (Dorami hồng đỏ)
    ctx.fillStyle = isDorami ? '#F05278' : '#E03434';
    ctx.beginPath();
    ctx.arc(256, 232, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1C1C22';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(244, 218, 10, 0, Math.PI * 2);
    ctx.fill();

    // 6 sợi râu mèo
    ctx.strokeStyle = '#1C1C22';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    [-1, 1].forEach((s) => {
      [
        [256 + s * 68, 254, 256 + s * 176, 226],
        [256 + s * 70, 286, 256 + s * 184, 286],
        [256 + s * 68, 318, 256 + s * 176, 344],
      ].forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      });
    });

    // Miệng cười rộng rạng rỡ
    ctx.fillStyle = '#E04248';
    ctx.beginPath();
    ctx.moveTo(118, 342);
    ctx.quadraticCurveTo(256, 408, 394, 342);
    ctx.quadraticCurveTo(368, 456, 256, 456);
    ctx.quadraticCurveTo(144, 456, 118, 342);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1C1C22';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Lưỡi hồng
    ctx.fillStyle = '#F58FA0';
    ctx.beginPath();
    ctx.ellipse(256, 434, 72, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  // === MẶT LỢN RỪNG INOSUKE ===
  if (sp === 'inosuke') {
    const g = ctx.createRadialGradient(256, 240, 40, 256, 256, 280);
    g.addColorStop(0, '#96A9BC');
    g.addColorStop(1, '#64768A');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Mõm lợn rừng hồng nhạt ở giữa
    ctx.fillStyle = '#E5B0B8';
    ctx.beginPath();
    ctx.ellipse(256, 336, 98, 66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#384654';
    ctx.lineWidth = 6;
    ctx.stroke();

    // 2 lỗ mũi
    [224, 288].forEach((nx) => {
      ctx.fillStyle = '#52343C';
      ctx.beginPath();
      ctx.ellipse(nx, 334, 14, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Cặp nanh trắng cong lên
    [-1, 1].forEach((s) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#2B3540';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(256 + s * 66, 376);
      ctx.quadraticCurveTo(256 + s * 116, 358, 256 + s * 118, 294);
      ctx.quadraticCurveTo(256 + s * 92, 338, 256 + s * 56, 352);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    // Đôi mắt xanh lam phát sáng hoang dã
    [166, 346].forEach((ex) => {
      ctx.fillStyle = '#1C242E';
      ctx.beginPath();
      ctx.ellipse(ex, 224, 48, 38, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#48C8F5';
      ctx.beginPath();
      ctx.ellipse(ex, 226, 30, 26, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0F2538';
      ctx.beginPath();
      ctx.arc(ex, 228, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 9, 214, 8, 0, Math.PI * 2);
      ctx.fill();
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  // === CÁC NHÂN VẬT NGƯỜI / NAMEK / FRIEZA ===
  const skinCenter =
    sp === 'piccolo' ? '#8BD478' : sp === 'frieza' ? '#FFFFFF' : '#FFEEE3';
  const skinOuter =
    sp === 'piccolo' ? '#5CA34B' : sp === 'frieza' ? '#E4DEEC' : '#FCD8C4';

  const grad = ctx.createRadialGradient(256, 220, 40, 256, 256, 290);
  grad.addColorStop(0, skinCenter);
  grad.addColorStop(1, skinOuter);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Má hồng mịn (trừ Frieza / Piccolo)
  if (sp !== 'frieza' && sp !== 'piccolo') {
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
  }

  // Vạch tím dưới mắt Frieza
  if (sp === 'frieza') {
    ctx.strokeStyle = '#7B3FA8';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(148, 286);
    ctx.lineTo(140, 346);
    ctx.moveTo(364, 286);
    ctx.lineTo(372, 346);
    ctx.stroke();
  }

  // Bảng màu mắt
  const eyeCfg: Partial<
    Record<
      CharmSpecies,
      { top: string; mid: string; glow: string; female?: boolean; serious?: boolean; redGlow?: boolean }
    >
  > = {
    nobita: { top: '#1E1B20', mid: '#48424A', glow: '#9A949E' },
    shizuka: { top: '#24181E', mid: '#6B4854', glow: '#D9B2C0', female: true },
    gian: { top: '#261C18', mid: '#5C4438', glow: '#A88C7E', serious: true },
    suneo: { top: '#1E1E24', mid: '#4E505C', glow: '#A8ACB8' },
    goku: { top: '#181414', mid: '#362D2A', glow: '#8F7A70' },
    vegeta: { top: '#18161C', mid: '#32303A', glow: '#858094', serious: true },
    piccolo: { top: '#1A1C1A', mid: '#404840', glow: '#98A898', serious: true },
    gohan: { top: '#181414', mid: '#362D2A', glow: '#8F7A70', serious: true },
    frieza: { top: '#5C0B1C', mid: '#D9263E', glow: '#FF8FA0', serious: true, redGlow: true },
    'goku-ssj': { top: '#0E4842', mid: '#26A896', glow: '#9BF2DF', serious: true },
    tanjiro: { top: '#3B0E18', mid: '#9C283B', glow: '#F298A8' },
    nezuko: { top: '#5E1838', mid: '#E8689E', glow: '#FFD4E8', female: true },
    zenitsu: { top: '#4E2A08', mid: '#D99426', glow: '#FFE496' },
    giyu: { top: '#142442', mid: '#2E5C9A', glow: '#90B8EB', serious: true },
    rengoku: { top: '#6E1408', mid: '#E86B1A', glow: '#FFE266', serious: true },
  };
  const cfg = eyeCfg[sp] || { top: '#1C1C22', mid: '#4A5568', glow: '#CBD5E0' };

  // Lông mày
  ctx.strokeStyle =
    sp === 'goku-ssj'
      ? '#E0A814'
      : sp === 'rengoku'
        ? '#B82818'
        : sp === 'zenitsu'
          ? '#B87B18'
          : sp === 'tanjiro'
            ? '#521A20'
            : sp === 'piccolo'
              ? '#2A5824'
              : '#241C1E';
  ctx.lineWidth = sp === 'rengoku' ? 12 : sp === 'gian' ? 10 : 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(126, cfg.serious ? 182 : 174);
  ctx.quadraticCurveTo(164, cfg.serious ? 172 : 156, 204, cfg.serious ? 190 : 172);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(308, cfg.serious ? 190 : 172);
  ctx.quadraticCurveTo(348, cfg.serious ? 172 : 156, 386, cfg.serious ? 182 : 174);
  ctx.stroke();

  drawAnimeEye(ctx, 168, 248, -1, {
    rx: 34,
    ry: cfg.female ? 42 : 36,
    irisTop: cfg.top,
    irisMid: cfg.mid,
    irisGlow: cfg.glow,
    isFemale: cfg.female,
    isSerious: cfg.serious,
    isRedGlow: cfg.redGlow,
  });
  drawAnimeEye(ctx, 344, 248, 1, {
    rx: 34,
    ry: cfg.female ? 42 : 36,
    irisTop: cfg.top,
    irisMid: cfg.mid,
    irisGlow: cfg.glow,
    isFemale: cfg.female,
    isSerious: cfg.serious,
    isRedGlow: cfg.redGlow,
  });

  // === ĐẶC TRƯNG MẶT ===
  if (sp === 'nobita') {
    ctx.strokeStyle = '#1D1E24';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(166, 248, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(346, 248, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(222, 244);
    ctx.lineTo(290, 244);
    ctx.stroke();
  }

  if (sp === 'tanjiro') {
    // Vết bớt lửa đỏ trên trán trái
    ctx.fillStyle = '#8F2028';
    ctx.beginPath();
    ctx.moveTo(118, 134);
    ctx.lineTo(156, 108);
    ctx.lineTo(164, 140);
    ctx.lineTo(192, 122);
    ctx.lineTo(176, 162);
    ctx.lineTo(132, 166);
    ctx.closePath();
    ctx.fill();
  }

  // Mũi nhỏ
  ctx.fillStyle = sp === 'piccolo' ? '#4C8A3F' : sp === 'frieza' ? '#D6CEDE' : '#DDA08A';
  ctx.beginPath();
  ctx.ellipse(256, 296, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ống tre xanh ngậm miệng đặc trưng của Nezuko
  if (sp === 'nezuko') {
    ctx.fillStyle = '#4FA85A';
    ctx.strokeStyle = '#24582C';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(178, 322, 156, 42, 14);
    ctx.fill();
    ctx.stroke();

    // Dải ruy-băng đỏ buộc ống tre ra sau
    ctx.strokeStyle = '#C92838';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(178, 342);
    ctx.lineTo(68, 314);
    ctx.moveTo(334, 342);
    ctx.lineTo(444, 314);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(256, 322);
    ctx.lineTo(256, 364);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#7A3D3E';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    if (sp === 'goku' || sp === 'gian' || sp === 'rengoku' || sp === 'shizuka') {
      ctx.fillStyle = '#D9646A';
      ctx.beginPath();
      ctx.moveTo(212, 334);
      ctx.quadraticCurveTo(256, 344, 300, 334);
      ctx.quadraticCurveTo(286, 376, 256, 376);
      ctx.quadraticCurveTo(226, 376, 212, 334);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(228, 336, 56, 11);
    } else if (sp === 'vegeta' || sp === 'piccolo' || sp === 'giyu' || sp === 'frieza' || sp === 'goku-ssj') {
      ctx.beginPath();
      ctx.moveTo(234, 344);
      ctx.quadraticCurveTo(256, 338, 280, 336);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(228, 338);
      ctx.quadraticCurveTo(256, 360, 284, 338);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function buildExtraAnimeModel(charm: Charm): THREE.Group {
  const root = new THREE.Group();
  const sp = charm.species;
  const isRobotCat = sp === 'doraemon' || sp === 'dorami';
  const isSecret = sp === 'dorami' || sp === 'goku-ssj' || sp === 'rengoku';

  const skinColor = isRobotCat
    ? sp === 'dorami'
      ? '#F8CE3B'
      : '#2B93E3'
    : sp === 'piccolo'
      ? '#7AC26B'
      : sp === 'frieza'
        ? '#F4F2F8'
        : sp === 'inosuke'
          ? '#E6BCA4'
          : '#FFE4D4';
  const skinMat = makeMat(skinColor, { roughness: sp === 'frieza' ? 0.18 : 0.34, clearcoat: sp === 'frieza' ? 0.8 : 0.25 });
  const primaryMat = makeMat(charm.primary, { roughness: 0.58 });
  const secondaryMat = makeMat(charm.secondary, { roughness: 0.55 });
  const accentMat = makeMat(charm.accent, { roughness: 0.45 });

  // === THÂN ===
  if (isRobotCat) {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 24), primaryMat);
    body.scale.set(1.0, 1.05, 0.94);
    body.position.set(0, 0.48, 0);
    body.castShadow = true;
    root.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.31, 22, 18), makeMat('#FFFFFF', { roughness: 0.35 }));
    belly.scale.set(0.95, 0.98, 0.55);
    belly.position.set(0, 0.49, 0.25);
    root.add(belly);

    // Túi thần kỳ 4D
    const pocket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.04, 20, 1, false, 0, Math.PI),
      makeMat('#FFFFFF', { roughness: 0.4 })
    );
    pocket.rotation.x = Math.PI / 2;
    pocket.rotation.z = Math.PI;
    pocket.position.set(0, 0.44, 0.41);
    root.add(pocket);

    // Vòng cổ + chuông vàng
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.31, 0.045, 10, 28),
      makeMat(sp === 'dorami' ? '#3078C8' : '#E03434', { roughness: 0.38 })
    );
    collar.position.set(0, 0.8, 0.02);
    collar.rotation.x = Math.PI / 2;
    root.add(collar);

    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 16, 14),
      makeMat('#FFD23F', { roughness: 0.18, metalness: 0.9, clearcoat: 0.6 })
    );
    bell.position.set(0, 0.74, 0.34);
    root.add(bell);

    // Tay & chân tròn trắng
    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.22, 8, 12), primaryMat);
      arm.position.set(side * 0.4, 0.56, 0.04);
      arm.rotation.z = side * 0.5;
      root.add(arm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), makeMat('#FFFFFF', { roughness: 0.35 }));
      hand.position.set(side * 0.48, 0.43, 0.08);
      root.add(hand);
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), makeMat('#FFFFFF', { roughness: 0.35 }));
      foot.scale.set(0.95, 0.66, 1.3);
      foot.position.set(side * 0.19, 0.1, 0.08);
      root.add(foot);
    });
  } else {
    // Thân người chibi Nendoroid
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.5, 22), primaryMat);
    torso.position.set(0, 0.56, 0);
    torso.castShadow = true;
    root.add(torso);

    // Chi tiết trang phục từng nhân vật
    if (sp === 'gian') {
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.305, 0.09, 20), makeMat('#F5C058', { roughness: 0.55 }));
      stripe.position.set(0, 0.56, 0);
      root.add(stripe);
    } else if (sp === 'shizuka') {
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 0.24, 18), primaryMat);
      skirt.position.set(0, 0.36, 0);
      root.add(skirt);
    } else if (sp === 'goku' || sp === 'goku-ssj' || sp === 'gohan') {
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.33, 0.12, 20), secondaryMat);
      belt.position.set(0, 0.44, 0);
      root.add(belt);
    } else if (sp === 'vegeta') {
      // Giáp ngực Saiyan trắng-vàng
      const armor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.3), makeMat('#FFFFFF', { roughness: 0.35 }));
      armor.position.set(0, 0.6, 0.06);
      root.add(armor);
      [-0.18, 0.18].forEach((ax) => {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.38, 0.32), makeMat('#E8B838', { roughness: 0.4 }));
        strap.position.set(ax, 0.6, 0.06);
        root.add(strap);
      });
    } else if (sp === 'piccolo') {
      // Áo choàng trắng cầu vai rộng
      const cape = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 0.64, 22), makeMat('#FFFFFF', { roughness: 0.5 }));
      cape.position.set(0, 0.5, -0.04);
      root.add(cape);
    } else if (sp === 'frieza') {
      // Ngực tím pha lê + đuôi dài trắng-tím
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), makeMat('#7B3FA8', { roughness: 0.15, clearcoat: 0.9 }));
      gem.scale.set(1.1, 0.9, 0.55);
      gem.position.set(0, 0.62, 0.21);
      root.add(gem);
      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.62, 8, 12), makeMat('#F4F2F8', { roughness: 0.25 }));
      tail.position.set(0, 0.28, -0.44);
      tail.rotation.x = 1.05;
      root.add(tail);
    } else if (sp === 'tanjiro') {
      // Haori caro xanh lá - đen
      for (let i = -1; i <= 1; i += 1) {
        const sq = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.16, 0.34), makeMat(i === 0 ? '#181A1E' : '#2E8A62', { roughness: 0.58 }));
        sq.position.set(i * 0.16, 0.56, 0.06);
        root.add(sq);
        const sq2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.16, 0.34), makeMat(i === 0 ? '#2E8A62' : '#181A1E', { roughness: 0.58 }));
        sq2.position.set(i * 0.16, 0.4, 0.08);
        root.add(sq2);
      }
    } else if (sp === 'giyu') {
      // Haori 2 nửa: trái đỏ đô, phải xanh vàng
      const leftHalf = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.48, 0.34), makeMat('#7A2030', { roughness: 0.6 }));
      leftHalf.position.set(-0.13, 0.54, 0.05);
      root.add(leftHalf);
      const rightHalf = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.48, 0.34), makeMat('#3E8C54', { roughness: 0.6 }));
      rightHalf.position.set(0.13, 0.54, 0.05);
      root.add(rightHalf);
    } else if (sp === 'zenitsu') {
      // Haori vàng họa tiết tam giác trắng
      [-0.14, 0, 0.14].forEach((tx) => {
        const tri = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.11, 3), makeMat('#FFFFFF', { roughness: 0.5 }));
        tri.position.set(tx, 0.44, 0.3);
        root.add(tri);
      });
    } else if (sp === 'rengoku') {
      // Áo choàng trắng viền lửa + 6 ngọn lửa vàng cam xoay quanh
      const cape = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.78, 0.08), makeMat('#FFFFFF', { roughness: 0.45 }));
      cape.position.set(0, 0.54, -0.32);
      cape.rotation.x = 0.24;
      root.add(cape);
      const flameHem = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.16, 0.1), makeMat('#E03B24', { roughness: 0.4 }));
      flameHem.position.set(0, 0.22, -0.4);
      root.add(flameHem);
    } else if (sp === 'nezuko') {
      // Haori nâu phủ ngoài kimono hồng
      [-0.22, 0.22].forEach((sx) => {
        const flap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.32), makeMat('#3D2620', { roughness: 0.62 }));
        flap.position.set(sx, 0.54, 0.04);
        root.add(flap);
      });
    }

    const pantsMap: Partial<Record<CharmSpecies, string>> = {
      nobita: '#2B4C8C',
      gian: '#5C4434',
      suneo: '#2E4868',
      goku: '#F26B1D',
      'goku-ssj': '#F57A1E',
      vegeta: '#2B4E9C',
      piccolo: '#5C4496',
      gohan: '#5A3A94',
      frieza: '#F4F2F8',
      tanjiro: '#1D1E22',
      nezuko: '#F29AB8',
      zenitsu: '#25262E',
      inosuke: '#364458',
      giyu: '#1F2A38',
      rengoku: '#25242C',
    };

    [-1, 1].forEach((side) => {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.24, 8, 12), primaryMat);
      arm.position.set(side * 0.34, 0.58, 0.05);
      arm.rotation.z = side * 0.38;
      root.add(arm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 14), skinMat);
      hand.position.set(side * 0.41, 0.42, 0.08);
      root.add(hand);
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.09, 0.24, 14),
        makeMat(pantsMap[sp] || '#323846', { roughness: 0.7 })
      );
      leg.position.set(side * 0.14, 0.22, 0.02);
      root.add(leg);
      const shoe = new THREE.Mesh(
        new THREE.SphereGeometry(0.125, 14, 12),
        makeMat(sp === 'frieza' ? '#7B3FA8' : '#2C2A2D', { roughness: 0.42 })
      );
      shoe.scale.set(0.92, 0.68, 1.32);
      shoe.position.set(side * 0.14, 0.095, 0.075);
      root.add(shoe);
    });
  }

  // === ĐẦU ===
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.24, 0.02);
  root.add(headGroup);

  const headMat =
    sp === 'inosuke' ? makeMat('#7D8FA3', { roughness: 0.75 }) : skinMat;
  const headCore = new THREE.Mesh(new THREE.SphereGeometry(0.49, 36, 30), headMat);
  headCore.scale.set(1.04, 0.96, 0.96);
  headCore.castShadow = true;
  headGroup.add(headCore);

  const faceTex = createExtraAnimeFaceTexture(charm);
  const facePatchGeo = new THREE.SphereGeometry(
    0.5,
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
      roughness: isRobotCat || sp === 'frieza' ? 0.2 : 0.3,
      metalness: 0.02,
      clearcoat: isRobotCat || sp === 'frieza' ? 0.65 : 0.3,
    })
  );
  facePatch.scale.set(1.04, 0.96, 0.96);
  headGroup.add(facePatch);

  const hairColorMap: Partial<Record<CharmSpecies, string>> = {
    nobita: '#1E1B24',
    shizuka: '#1E1B24',
    gian: '#2A221E',
    suneo: '#1E1B24',
    goku: '#18161C',
    vegeta: '#18161C',
    gohan: '#18161C',
    'goku-ssj': '#FFE14D',
    tanjiro: '#6E1F2A',
    nezuko: '#1D1B22',
    zenitsu: '#F5B82E',
    giyu: '#181A22',
    rengoku: '#F5B82E',
  };
  const hairMat = makeMat(hairColorMap[sp] || '#1D1B24', {
    roughness: sp === 'goku-ssj' ? 0.22 : 0.54,
    metalness: sp === 'goku-ssj' ? 0.35 : 0.05,
    emissive: sp === 'goku-ssj' ? '#FFAE00' : 0x000000,
    emissiveIntensity: sp === 'goku-ssj' ? 0.42 : 0,
  });

  // Cap tóc nền cho các nhân vật có tóc
  if (!isRobotCat && sp !== 'piccolo' && sp !== 'frieza' && sp !== 'inosuke') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.52, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    cap.scale.set(1.06, 1.0, 1.02);
    cap.rotation.x = -0.34;
    cap.castShadow = true;
    headGroup.add(cap);
  }

  let ringTopY = 1.88;
  let orbitGroup: THREE.Group | null = null;

  switch (sp) {
    case 'doraemon': {
      // Chong chóng tre vàng trên đỉnh đầu
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.22, 10),
        makeMat('#F5C83B', { roughness: 0.3 })
      );
      pole.position.set(0, 0.56, 0);
      headGroup.add(pole);
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.03, 0.095),
        makeMat('#F5C83B', { roughness: 0.28 })
      );
      blade.position.set(0, 0.67, 0);
      blade.rotation.y = 0.4;
      headGroup.add(blade);
      ringTopY = 2.02;
      break;
    }

    case 'dorami': {
      // Nơ đỏ tai mèo trên đầu + 6 sao vàng xoay quanh
      [-1, 1].forEach((s) => {
        const earBow = new THREE.Mesh(
          new THREE.ConeGeometry(0.18, 0.32, 10),
          makeMat('#E03B52', { roughness: 0.4 })
        );
        earBow.position.set(s * 0.34, 0.46, 0.02);
        earBow.rotation.z = s * -0.4;
        headGroup.add(earBow);
      });
      orbitGroup = new THREE.Group();
      orbitGroup.position.set(0, 1.05, 0);
      const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.088, 0.036), { depth: 0.02, bevelEnabled: false });
      const starMat = makeMat('#FFE066', { emissive: '#D99B26', emissiveIntensity: 0.55, metalness: 0.85, roughness: 0.2 });
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        const star = new THREE.Mesh(starGeo, starMat);
        star.position.set(Math.cos(a) * 1.02, Math.sin(a * 2) * 0.14, Math.sin(a) * 1.02);
        star.lookAt(0, 0, 0);
        orbitGroup.add(star);
      }
      root.add(orbitGroup);
      ringTopY = 2.0;
      break;
    }

    case 'shizuka': {
      [-1, 1].forEach((s) => {
        const pigtail = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.34, 8, 12), hairMat);
        pigtail.position.set(s * 0.54, 0.1, -0.1);
        pigtail.rotation.z = s * -0.45;
        headGroup.add(pigtail);
      });
      break;
    }

    case 'suneo': {
      // 3 chỏm tóc nhọn vểnh ra phía trước
      addHairSpikes(headGroup, hairMat, [
        [-0.22, 0.38, 0.46, 0.11, 0.38, 0.85, 0.2],
        [0, 0.42, 0.52, 0.12, 0.44, 0.92, 0],
        [0.22, 0.38, 0.46, 0.11, 0.38, 0.85, -0.2],
      ]);
      break;
    }

    case 'goku':
    case 'goku-ssj': {
      addHairSpikes(headGroup, hairMat, [
        [-0.48, 0.36, 0.04, 0.16, 0.5, 0.05, 0.95],
        [-0.42, 0.54, -0.02, 0.17, 0.54, 0.05, 0.58],
        [-0.14, 0.62, 0.02, 0.18, 0.52, 0.08, 0.22],
        [0.14, 0.62, 0.02, 0.18, 0.52, 0.08, -0.22],
        [0.42, 0.54, -0.02, 0.17, 0.54, 0.05, -0.58],
        [0.48, 0.36, 0.04, 0.16, 0.5, 0.05, -0.95],
      ]);

      if (sp === 'goku-ssj') {
        // Vòng 7 viên Ngọc Rồng cam sáng xoay quanh
        orbitGroup = new THREE.Group();
        orbitGroup.position.set(0, 1.06, 0);
        const ballGeo = new THREE.SphereGeometry(0.105, 16, 14);
        const ballMat = makeMat('#FF8C1A', {
          emissive: '#FF5E00',
          emissiveIntensity: 0.65,
          roughness: 0.12,
          clearcoat: 1.0,
        });
        for (let i = 0; i < 7; i += 1) {
          const a = (i / 7) * Math.PI * 2;
          const ball = new THREE.Mesh(ballGeo, ballMat);
          ball.position.set(Math.cos(a) * 1.06, Math.sin(a * 2) * 0.14, Math.sin(a) * 1.06);
          orbitGroup.add(ball);
        }
        root.add(orbitGroup);
      }
      ringTopY = 2.08;
      break;
    }

    case 'vegeta':
    case 'gohan': {
      addHairSpikes(headGroup, hairMat, [
        [-0.28, 0.54, 0, 0.17, 0.52, 0.04, 0.42],
        [-0.1, 0.66, 0, 0.18, 0.58, 0.04, 0.12],
        [0.1, 0.66, 0, 0.18, 0.58, 0.04, -0.12],
        [0.28, 0.54, 0, 0.17, 0.52, 0.04, -0.42],
      ]);
      ringTopY = 2.1;
      break;
    }

    case 'piccolo': {
      // Khăn xếp trắng Namek + 2 râu nhỏ
      const turban = new THREE.Mesh(
        new THREE.SphereGeometry(0.54, 24, 18),
        makeMat('#FFFFFF', { roughness: 0.55 })
      );
      turban.scale.set(1.08, 0.62, 1.04);
      turban.position.set(0, 0.34, 0);
      headGroup.add(turban);
      [-1, 1].forEach((s) => {
        const ant = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.025, 0.24, 6, 8),
          makeMat('#7AC26B', { roughness: 0.5 })
        );
        ant.position.set(s * 0.22, 0.18, 0.48);
        ant.rotation.x = 0.85;
        headGroup.add(ant);
      });
      ringTopY = 2.02;
      break;
    }

    case 'frieza': {
      // Chỏm tím pha lê bóng trên đỉnh đầu
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 24, 18),
        makeMat('#7B3FA8', { roughness: 0.12, clearcoat: 1.0 })
      );
      dome.scale.set(1.05, 0.52, 1.05);
      dome.position.set(0, 0.38, 0.02);
      headGroup.add(dome);
      break;
    }

    case 'tanjiro': {
      // Tóc đỏ tía dựng nhẹ + đôi khuyên tai Hanafuda
      addHairSpikes(headGroup, hairMat, [
        [-0.36, 0.4, 0.12, 0.14, 0.36, 0.2, 0.55],
        [0, 0.52, 0.08, 0.16, 0.38, 0.15, 0],
        [0.36, 0.4, 0.12, 0.14, 0.36, 0.2, -0.55],
      ]);
      [-1, 1].forEach((s) => {
        const earring = new THREE.Mesh(
          new THREE.BoxGeometry(0.06, 0.16, 0.025),
          makeMat('#FFFFFF', { roughness: 0.35 })
        );
        earring.position.set(s * 0.53, -0.14, 0.06);
        headGroup.add(earring);
      });
      break;
    }

    case 'nezuko': {
      // Tóc đen dài đuôi cam + nơ hồng trên tóc
      const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.68, 0.3), hairMat);
      backHair.position.set(0, -0.18, -0.34);
      headGroup.add(backHair);
      const tips = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.24, 0.32),
        makeMat('#E87424', { roughness: 0.55 })
      );
      tips.position.set(0, -0.56, -0.34);
      headGroup.add(tips);
      const bow = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.14, 0.12),
        makeMat('#F57AA2', { roughness: 0.4 })
      );
      bow.position.set(-0.34, 0.38, 0.28);
      bow.rotation.z = 0.35;
      headGroup.add(bow);
      break;
    }

    case 'zenitsu': {
      // Tóc vàng cam cắt vuông xòe quanh
      for (let i = 0; i < 6; i += 1) {
        const a = -0.8 + i * 0.32;
        const lock = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.4, 8), hairMat);
        lock.position.set(Math.sin(a) * 0.44, 0.24, Math.cos(a) * 0.26 - 0.1);
        lock.rotation.z = -a * 0.6;
        headGroup.add(lock);
      }
      break;
    }

    case 'inosuke': {
      // Tai lợn rừng nhỏ hai bên
      [-1, 1].forEach((s) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 10), makeMat('#7D8FA3', { roughness: 0.72 }));
        ear.position.set(s * 0.4, 0.42, -0.02);
        ear.rotation.z = s * -0.45;
        headGroup.add(ear);
      });
      break;
    }

    case 'giyu': {
      // Tóc đen dài buộc sau
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.56, 12), hairMat);
      tail.position.set(0, -0.3, -0.44);
      tail.rotation.x = 0.26;
      headGroup.add(tail);
      break;
    }

    case 'rengoku': {
      // Tóc vàng đuôi đỏ hình ngọn lửa + 6 ngọn lửa xoay quanh
      const redTipMat = makeMat('#E03B24', { emissive: '#FF5E00', emissiveIntensity: 0.4, roughness: 0.35 });
      addHairSpikes(headGroup, hairMat, [
        [-0.4, 0.42, 0.08, 0.16, 0.48, 0.1, 0.65],
        [-0.18, 0.58, 0.06, 0.17, 0.54, 0.1, 0.26],
        [0, 0.62, 0.04, 0.18, 0.56, 0.1, 0],
        [0.18, 0.58, 0.06, 0.17, 0.54, 0.1, -0.26],
        [0.4, 0.42, 0.08, 0.16, 0.48, 0.1, -0.65],
      ]);
      addHairSpikes(headGroup, redTipMat, [
        [-0.36, 0.22, -0.32, 0.14, 0.42, -0.7, 0.5],
        [0, 0.28, -0.38, 0.16, 0.48, -0.75, 0],
        [0.36, 0.22, -0.32, 0.14, 0.42, -0.7, -0.5],
      ]);

      orbitGroup = new THREE.Group();
      orbitGroup.position.set(0, 1.06, 0);
      const flameGeo = new THREE.ConeGeometry(0.085, 0.22, 8);
      const flameMat = makeMat('#FF9E2C', { emissive: '#FF4500', emissiveIntensity: 0.72, roughness: 0.22 });
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        const flame = new THREE.Mesh(flameGeo, flameMat);
        flame.position.set(Math.cos(a) * 1.06, Math.sin(a * 2) * 0.14, Math.sin(a) * 1.06);
        orbitGroup.add(flame);
      }
      root.add(orbitGroup);
      ringTopY = 2.08;
      break;
    }
  }

  addKeychainRing(root, ringTopY, isSecret ? 0xf6cf65 : 0xdcb45a);
  root.userData.orbitGroup = orbitGroup;
  return root;
}

