import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Charm, PouchDesign, Rarity } from '../../types';
import { RARITY_META } from './catalog';
import { buildBlindBag, disposeObject } from './bagModel';
import { buildCharmModel } from './charmModels';

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function easeOutCubic(x: number): number {
  return 1 - Math.pow(1 - x, 3);
}

interface ConfettiParticle {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  life: number;
  maxLife: number;
}

interface OpenAnimState {
  time: number;
  duration: number;
  confettiFired: boolean;
  charm: Charm;
  onRevealed?: () => void;
  targetCam: THREE.Vector3;
  targetLook: THREE.Vector3;
}

export class BlindBoxStage {
  private container: HTMLElement;
  private width: number;
  private height: number;
  private mode: 'bag' | 'opening' | 'charm' = 'bag';
  private tearProgress = 0;
  private elapsed = 0;
  private openAnim: OpenAnimState | null = null;
  private confetti: ConfettiParticle[] = [];
  private currentBag: THREE.Group | null = null;
  private currentCharm: THREE.Group | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private rimLight: THREE.PointLight;
  private stageRoot: THREE.Group;
  private confettiGroup: THREE.Group;
  private controls: OrbitControls;
  private lastTime: number;
  private resizeObserver: ResizeObserver;
  private rafId = 0;

  constructor(container: HTMLElement) {
    this.container = container;
    this.width = container.clientWidth || 640;
    this.height = container.clientHeight || 420;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(36, this.width / this.height, 0.1, 100);
    this.camera.position.set(0, 1.55, 5.4);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.width, this.height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    this.scene.environmentIntensity = 0.65;
    pmrem.dispose();

    this.scene.add(new THREE.HemisphereLight(0xfffdf8, 0xe8d9c8, 1.15));

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.35);
    keyLight.position.set(3.5, 6.0, 5.0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    const d = 3.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf3f6ff, 0.55);
    fillLight.position.set(-4.0, 2.5, 3.0);
    this.scene.add(fillLight);

    this.rimLight = new THREE.PointLight(0xffd7b8, 2.2, 12);
    this.rimLight.position.set(-2.6, 2.8, -1.8);
    this.scene.add(this.rimLight);

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.68, 0.16, 48),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.04 })
    );
    plinth.position.set(0, -0.08, 0);
    plinth.receiveShadow = true;
    this.scene.add(plinth);

    const plinthRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.58, 0.022, 12, 64),
      new THREE.MeshStandardMaterial({ color: 0xe6d9c6, roughness: 0.45, metalness: 0.15 })
    );
    plinthRing.position.set(0, 0, 0);
    plinthRing.rotation.x = Math.PI / 2;
    this.scene.add(plinthRing);

    this.stageRoot = new THREE.Group();
    this.scene.add(this.stageRoot);

    this.confettiGroup = new THREE.Group();
    this.scene.add(this.confettiGroup);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.9;
    this.controls.maxDistance = 7.2;
    this.controls.minPolarAngle = Math.PI * 0.18;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.target.set(0, 1.05, 0);
    this.controls.update();

    this.lastTime = performance.now();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.animate = this.animate.bind(this);
    this.rafId = requestAnimationFrame(this.animate);
  }

  handleResize(): void {
    const w = this.container.clientWidth || 320;
    const h = this.container.clientHeight || 320;
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private clearStageObjects(): void {
    if (this.currentBag) {
      this.stageRoot.remove(this.currentBag);
      disposeObject(this.currentBag);
      this.currentBag = null;
    }
    if (this.currentCharm) {
      this.stageRoot.remove(this.currentCharm);
      disposeObject(this.currentCharm);
      this.currentCharm = null;
    }
  }

  private clearConfetti(): void {
    this.confetti.forEach((p) => {
      this.confettiGroup.remove(p.mesh);
      p.mesh.geometry.dispose();
      p.mesh.material.dispose();
    });
    this.confetti = [];
  }

  private spawnConfetti(rarity: Rarity = 'common'): void {
    this.clearConfetti();
    const meta = RARITY_META[rarity];
    const count = meta.confettiCount;

    for (let i = 0; i < count; i += 1) {
      const color = meta.confettiColors[i % meta.confettiColors.length];
      const geo = new THREE.PlaneGeometry(0.11, 0.065);
      const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        (Math.random() - 0.5) * 0.6,
        1.4 + Math.random() * 0.3,
        (Math.random() - 0.5) * 0.4
      );
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.6 + Math.random() * 2.8;
      this.confettiGroup.add(mesh);
      this.confetti.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: 2.2 + Math.random() * 3.0,
        vz: Math.sin(angle) * speed,
        rx: (Math.random() - 0.5) * 10,
        ry: (Math.random() - 0.5) * 10,
        rz: (Math.random() - 0.5) * 10,
        life: 0,
        maxLife: 2.1 + Math.random() * 0.8,
      });
    }
  }

  showBag(design: PouchDesign, packaging: 'pouch' | 'box' = 'pouch'): void {
    this.openAnim = null;
    this.mode = 'bag';
    this.tearProgress = 0;
    this.clearStageObjects();
    this.clearConfetti();

    this.rimLight.color.setHex(0xffd7b8);
    this.currentBag = buildBlindBag(design, packaging);
    this.stageRoot.add(this.currentBag);

    this.camera.position.set(0, packaging === 'box' ? 1.85 : 1.55, packaging === 'box' ? 5.85 : 5.4);
    this.controls.target.set(0, 1.1, 0);
    this.controls.autoRotate = false;
    this.controls.update();
  }

  setPouchDesign(design: PouchDesign, packaging: 'pouch' | 'box' = 'pouch'): void {
    if (this.mode !== 'bag') {
      this.showBag(design, packaging);
      return;
    }
    this.clearStageObjects();
    this.currentBag = buildBlindBag(design, packaging);
    this.stageRoot.add(this.currentBag);
    this.setTearProgress(this.tearProgress);
  }

  setTearProgress(value: number): void {
    this.tearProgress = Math.max(0, Math.min(1, value));
    if (!this.currentBag || this.mode !== 'bag') return;
    const strip = this.currentBag.userData.tearStrip as THREE.Group | undefined;
    const baseX = (this.currentBag.userData.stripBaseX as number | undefined) ?? -0.86;
    const baseY = (this.currentBag.userData.stripBaseY as number | undefined) ?? 2.15;
    if (strip) {
      strip.rotation.z = this.tearProgress * 0.58;
      strip.position.y = baseY + this.tearProgress * 0.34;
      strip.position.x = baseX + this.tearProgress * 0.14;
    }
    if (this.tearProgress > 0.02) {
      this.currentBag.rotation.z = Math.sin(this.elapsed * 34) * 0.06 * this.tearProgress;
    } else {
      this.currentBag.rotation.z = 0;
    }
  }

  playOpenSequence(charm: Charm, onRevealed?: () => void): void {
    if (this.mode === 'opening') return;
    this.mode = 'opening';
    this.controls.autoRotate = false;

    if (this.currentCharm) {
      this.stageRoot.remove(this.currentCharm);
      disposeObject(this.currentCharm);
      this.currentCharm = null;
    }

    const meta = RARITY_META[charm.rarity];
    this.rimLight.color.setHex(meta.rimLight);

    const charmModel = buildCharmModel(charm);
    charmModel.scale.set(0.01, 0.01, 0.01);
    charmModel.position.set(0, 0.85, 0);
    this.stageRoot.add(charmModel);
    this.currentCharm = charmModel;

    this.openAnim = {
      time: 0,
      duration: 1.15,
      confettiFired: false,
      charm,
      onRevealed,
      targetCam: new THREE.Vector3(0, 1.45, 3.65),
      targetLook: new THREE.Vector3(0, 0.95, 0),
    };
  }

  inspectCharm(charm: Charm): void {
    this.openAnim = null;
    this.mode = 'charm';
    this.clearStageObjects();
    this.clearConfetti();

    const meta = RARITY_META[charm.rarity];
    this.rimLight.color.setHex(meta.rimLight);

    this.currentCharm = buildCharmModel(charm);
    this.currentCharm.scale.set(1.12, 1.12, 1.12);
    this.currentCharm.position.set(0, 0, 0);
    this.stageRoot.add(this.currentCharm);

    this.camera.position.set(0, 1.45, 3.65);
    this.controls.target.set(0, 0.95, 0);
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 1.6;
    this.controls.update();
  }

  private animate(now: number): void {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += dt;

    if (this.mode === 'bag' && this.currentBag) {
      this.currentBag.position.y = Math.sin(this.elapsed * 2.2) * 0.045;
      if (this.tearProgress <= 0.02) {
        this.currentBag.rotation.y = Math.sin(this.elapsed * 0.9) * 0.14;
      }
    }

    if (this.openAnim) {
      this.openAnim.time += dt;
      const t = this.openAnim.time;

      if (this.currentBag) {
        const p = Math.min(1, t / 0.42);
        const strip = this.currentBag.userData.tearStrip as THREE.Group | undefined;
        const baseX = (this.currentBag.userData.stripBaseX as number | undefined) ?? -0.86;
        const baseY = (this.currentBag.userData.stripBaseY as number | undefined) ?? 2.15;
        if (strip) {
          strip.position.y = baseY + p * 2.6;
          strip.position.x = baseX + p * 1.4;
          strip.rotation.z = 0.55 + p * 2.4;
          strip.rotation.x = p * 1.1;
        }
        const shrink = Math.max(0.01, 1 - easeOutCubic(Math.max(0, (t - 0.18) / 0.34)));
        this.currentBag.scale.set(shrink, shrink, shrink);
        this.currentBag.position.y = -0.25 * (1 - shrink);
        if (t > 0.54) {
          this.stageRoot.remove(this.currentBag);
          disposeObject(this.currentBag);
          this.currentBag = null;
        }
      }

      if (!this.openAnim.confettiFired && t >= 0.24) {
        this.openAnim.confettiFired = true;
        this.spawnConfetti(this.openAnim.charm.rarity);
      }

      if (this.currentCharm && t >= 0.22) {
        const p = Math.min(1, (t - 0.22) / 0.72);
        const s = Math.max(0.01, easeOutBack(p) * 1.12);
        this.currentCharm.scale.set(s, s, s);
        this.currentCharm.position.y = (1 - easeOutCubic(p)) * 0.9;
        this.currentCharm.rotation.y = (1 - easeOutCubic(p)) * Math.PI * 1.8;

        this.camera.position.lerp(this.openAnim.targetCam, Math.min(1, dt * 4.5));
        this.controls.target.lerp(this.openAnim.targetLook, Math.min(1, dt * 4.5));
      }

      if (t >= this.openAnim.duration) {
        const { onRevealed, targetCam, targetLook } = this.openAnim;
        this.openAnim = null;
        this.mode = 'charm';
        if (this.currentCharm) this.currentCharm.scale.set(1.12, 1.12, 1.12);
        this.camera.position.copy(targetCam);
        this.controls.target.copy(targetLook);
        this.controls.autoRotate = true;
        this.controls.autoRotateSpeed = 1.6;
        this.controls.update();
        if (onRevealed) onRevealed();
      }
    }

    if (this.mode === 'charm' && this.currentCharm) {
      this.currentCharm.position.y = Math.sin(this.elapsed * 2.1) * 0.035;
      const orbitGroup = this.currentCharm.userData.orbitGroup as THREE.Group | null;
      if (orbitGroup) orbitGroup.rotation.y += dt * 1.35;
    }

    for (let i = this.confetti.length - 1; i >= 0; i -= 1) {
      const p = this.confetti[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.confettiGroup.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        this.confetti.splice(i, 1);
        continue;
      }
      p.vy -= 5.2 * dt;
      p.vx *= 0.985;
      p.vz *= 0.985;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.rx * dt;
      p.mesh.rotation.y += p.ry * dt;
      p.mesh.rotation.z += p.rz * dt;
      if (p.life > p.maxLife * 0.65) {
        p.mesh.material.opacity = Math.max(0, 1 - (p.life - p.maxLife * 0.65) / (p.maxLife * 0.35));
        p.mesh.material.transparent = true;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.clearStageObjects();
    this.clearConfetti();
    this.controls.dispose();
    this.envRenderTarget?.dispose();
    this.envRenderTarget = null;
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

