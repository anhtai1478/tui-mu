import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Charm } from '../../types';
import { buildCharmModel } from './charmModels';
import { disposeObject } from './bagModel';
import { RARITY_META } from './catalog';

const thumbnailCache = new Map<string, string>();

export function getCharmThumbnails(charms: Charm[]): Map<string, string> {
  const missing = charms.filter((charm) => !thumbnailCache.has(charm.id));
  if (!missing.length) return thumbnailCache;

  let renderer: THREE.WebGLRenderer | null = null;
  let envRenderTarget: THREE.WebGLRenderTarget | null = null;
  try {
    const size = 240;
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(1.5);
    renderer.setSize(size, size);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);

    const pmrem = new THREE.PMREMGenerator(renderer);
    envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRenderTarget.texture;
    scene.environmentIntensity = 0.65;
    pmrem.dispose();

    scene.add(new THREE.HemisphereLight(0xfffdf8, 0xe8d9c8, 1.15));

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.35);
    keyLight.position.set(3.5, 6.0, 5.0);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf3f6ff, 0.55);
    fillLight.position.set(-4.0, 2.5, 3.0);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(0xffd7b8, 2.0, 12);
    rimLight.position.set(-2.4, 2.5, -1.8);
    scene.add(rimLight);

    const box = new THREE.Box3();
    const center = new THREE.Vector3();
    const dims = new THREE.Vector3();

    for (const charm of missing) {
      const meta = RARITY_META[charm.rarity];
      rimLight.color.setHex(meta.rimLight);

      const model = buildCharmModel(charm);
      model.rotation.y = charm.kind === 'card' || charm.species === 'card' ? 0.16 : 0.14;
      scene.add(model);
      model.updateMatrixWorld(true);

      box.setFromObject(model);
      box.getCenter(center);
      box.getSize(dims);

      const maxDim = Math.max(dims.x, dims.y, dims.z, 1);
      const fovRad = (camera.fov * Math.PI) / 180;
      const dist = (maxDim / (2 * Math.tan(fovRad / 2))) * 1.18;

      camera.position.set(center.x, center.y + dims.y * 0.08, center.z + dist);
      camera.lookAt(center);

      renderer.clear();
      renderer.render(scene, camera);

      thumbnailCache.set(charm.id, renderer.domElement.toDataURL('image/png'));

      scene.remove(model);
      disposeObject(model);
    }
  } catch (err) {
    console.warn('Could not render 3D charm thumbnails:', err);
  } finally {
    envRenderTarget?.dispose();
    if (renderer) renderer.dispose();
  }

  return thumbnailCache;
}

export function invalidateCharmThumbnail(charmId: string): void {
  thumbnailCache.delete(charmId);
}
