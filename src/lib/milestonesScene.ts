import {
  BoxGeometry,
  BufferGeometry,
  EdgesGeometry,
  Float32BufferAttribute,
  GridHelper,
  Group,
  LineBasicMaterial,
  LineSegments,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';

export interface MilestonesSceneController {
  setProgress: (progress: number) => void;
  setPaused: (paused: boolean) => void;
  destroy: () => void;
}

interface MountOptions {
  onFallback?: () => void;
  initialProgress?: number;
}

interface AnimatedPart {
  object: Group | LineSegments;
  startAt: number;
  endAt: number;
  originY?: number;
  dropY?: number;
  scaleY?: boolean;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function setGroupOpacity(root: Group | LineSegments, opacity: number): void {
  root.traverse((node) => {
    const mat = (node as Mesh | LineSegments).material;
    if (!mat) return;
    const materials = Array.isArray(mat) ? mat : [mat];
    for (const m of materials) {
      if ('opacity' in m) {
        const base = (m.userData.baseOpacity as number | undefined) ?? 1;
        m.opacity = base * opacity;
        m.visible = m.opacity > 0.01;
      }
    }
  });
}

function createGlassBox(
  w: number,
  h: number,
  d: number,
  edgeColor: number,
  edgeOpacity: number,
  fillColor?: number,
  fillOpacity = 0
): Group {
  const group = new Group();
  const boxGeo = new BoxGeometry(w, h, d);
  const edgesGeo = new EdgesGeometry(boxGeo);
  const edgeMat = new LineBasicMaterial({
    color: edgeColor,
    transparent: true,
    opacity: edgeOpacity,
  });
  edgeMat.userData.baseOpacity = edgeOpacity;
  group.add(new LineSegments(edgesGeo, edgeMat));

  if (fillColor !== undefined && fillOpacity > 0) {
    const fillMat = new MeshBasicMaterial({
      color: fillColor,
      transparent: true,
      opacity: fillOpacity,
      depthWrite: false,
    });
    fillMat.userData.baseOpacity = fillOpacity;
    group.add(new Mesh(boxGeo, fillMat));
  } else {
    boxGeo.dispose();
  }

  return group;
}

function createLineSet(points: number[], color: number, opacity: number): LineSegments {
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(points, 3));
  const mat = new LineBasicMaterial({
    color,
    transparent: true,
    opacity,
  });
  mat.userData.baseOpacity = opacity;
  return new LineSegments(geo, mat);
}

/**
 * Panoramic 3-zone Three.js architectural glass wireframe complex matching
 * CounterBlueprintVisual's silhouette: 2-story Villa + Courtyard Pavilion +
 * 3-story Commercial Tower & Tower Crane. Renders strictly on demand.
 */
export function mountMilestonesScene(
  container: HTMLElement,
  options: MountOptions = {}
): MilestonesSceneController | null {
  const { onFallback, initialProgress = 0.45 } = options;

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'default',
    });
  } catch {
    onFallback?.();
    return null;
  }

  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.touchAction = 'pan-y';
  canvas.style.cursor = 'grab';

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);

  const width = Math.max(container.clientWidth, 640);
  const height = Math.max(container.clientHeight, 220);
  renderer.setSize(width, height, false);
  container.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(28, width / height, 0.1, 120);
  const orbitRadius = 20.2;
  const lookTargetY = 1.65;

  const root = new Group();
  scene.add(root);

  const parts: AnimatedPart[] = [];

  // Ground grid & calibrated panoramic datum
  const grid = new GridHelper(22, 22, 0x345f99, 0x162947);
  grid.position.y = -0.02;
  const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
  gridMats.forEach((m) => {
    m.transparent = true;
    m.opacity = 0.44;
    m.userData.baseOpacity = 0.44;
  });
  root.add(grid);
  parts.push({ object: grid as unknown as Group, startAt: 0.0, endAt: 0.18 });

  // Zone 1 (Left x = -6.8 .. -2.6): Two-story cantilevered tropical villa
  const villaBase = createGlassBox(4.4, 0.18, 3.0, 0x84acdf, 0.85, 0x162947, 0.42);
  villaBase.position.set(-4.7, 0.09, 0);
  root.add(villaBase);
  parts.push({ object: villaBase, startAt: 0.02, endAt: 0.22, originY: 0.09, dropY: -0.3 });

  const villaCols = new Group();
  for (const x of [-6.6, -4.7, -2.8]) {
    for (const z of [-1.25, 1.25]) {
      const col = createGlassBox(0.14, 2.25, 0.14, 0x84acdf, 0.88, 0x22416d, 0.28);
      col.position.set(x, 1.22, z);
      villaCols.add(col);
    }
  }
  root.add(villaCols);
  parts.push({ object: villaCols, startAt: 0.12, endAt: 0.42, scaleY: true });

  const villaSlab1 = createGlassBox(4.65, 0.12, 3.25, 0xbfe0ff, 0.88, 0x345f99, 0.3);
  villaSlab1.position.set(-4.65, 1.28, 0.1);
  root.add(villaSlab1);
  parts.push({ object: villaSlab1, startAt: 0.26, endAt: 0.52, originY: 1.28, dropY: 0.4 });

  const villaRoof = createGlassBox(5.1, 0.15, 3.55, 0xd8ecff, 0.94, 0x84acdf, 0.22);
  villaRoof.position.set(-4.6, 2.42, 0.08);
  root.add(villaRoof);
  parts.push({ object: villaRoof, startAt: 0.42, endAt: 0.68, originY: 2.42, dropY: 0.45 });

  // Vertical timber/aluminum louver screen on villa facade
  const villaLouvers = new Group();
  for (let i = 0; i < 6; i++) {
    const fin = createGlassBox(0.05, 1.05, 0.2, 0xbfe0ff, 0.78, 0x345f99, 0.2);
    fin.position.set(-6.2 + i * 0.34, 1.84, 1.48);
    villaLouvers.add(fin);
  }
  root.add(villaLouvers);
  parts.push({ object: villaLouvers, startAt: 0.56, endAt: 0.8 });

  // Zone 2 (Center x = -2.2 .. +1.2): Courtyard pavilion glass link
  const pavilionBase = createGlassBox(3.4, 0.16, 2.2, 0x84acdf, 0.76, 0x162947, 0.34);
  pavilionBase.position.set(-0.5, 0.08, 0.15);
  root.add(pavilionBase);
  parts.push({ object: pavilionBase, startAt: 0.08, endAt: 0.3 });

  const pavilionFrame = createGlassBox(3.0, 1.22, 1.85, 0xbfe0ff, 0.8, 0x345f99, 0.22);
  pavilionFrame.position.set(-0.5, 0.77, 0.15);
  root.add(pavilionFrame);
  parts.push({ object: pavilionFrame, startAt: 0.32, endAt: 0.62, scaleY: true });

  const pavilionRoof = createGlassBox(3.55, 0.11, 2.4, 0xd8ecff, 0.9, 0x84acdf, 0.22);
  pavilionRoof.position.set(-0.5, 1.44, 0.15);
  root.add(pavilionRoof);
  parts.push({ object: pavilionRoof, startAt: 0.48, endAt: 0.72, originY: 1.44, dropY: 0.32 });

  // Zone 3 (Right x = +1.8 .. +6.4): 3-story commercial frame + glass core
  const towerPad = createGlassBox(4.8, 0.2, 3.4, 0x84acdf, 0.86, 0x162947, 0.45);
  towerPad.position.set(4.1, 0.1, -0.05);
  root.add(towerPad);
  parts.push({ object: towerPad, startAt: 0.05, endAt: 0.26, originY: 0.1, dropY: -0.32 });

  const towerCols = new Group();
  const tXs = [2.0, 3.4, 4.8, 6.2];
  const tZs = [-1.45, 0.0, 1.45];
  const tH = 3.55;
  for (const x of tXs) {
    for (const z of tZs) {
      const col = createGlassBox(0.15, tH, 0.15, 0x84acdf, 0.9, 0x22416d, 0.26);
      col.position.set(x, 0.2 + tH / 2, z);
      towerCols.add(col);
    }
  }
  root.add(towerCols);
  parts.push({ object: towerCols, startAt: 0.18, endAt: 0.5, scaleY: true });

  // Commercial core & diagonal bracing
  const core = createGlassBox(1.25, tH + 0.32, 1.25, 0xbfe0ff, 0.88, 0x162947, 0.48);
  core.position.set(3.4, 0.2 + (tH + 0.32) / 2, -0.15);
  root.add(core);
  parts.push({ object: core, startAt: 0.32, endAt: 0.65, scaleY: true });

  [1.36, 2.54, 3.75].forEach((y, idx) => {
    const slab = createGlassBox(4.95 + idx * 0.12, 0.12, 3.45 + idx * 0.08, 0xbfe0ff, 0.88, 0x345f99, 0.32);
    slab.position.set(4.1, y, -0.05);
    root.add(slab);
    parts.push({
      object: slab,
      startAt: 0.36 + idx * 0.1,
      endAt: 0.56 + idx * 0.1,
      originY: y,
      dropY: 0.38,
    });
  });

  const bracePts: number[] = [
    4.8, 0.2, 1.45, 6.2, 1.36, 1.45,
    6.2, 0.2, 1.45, 4.8, 1.36, 1.45,
    4.8, 1.36, 1.45, 6.2, 2.54, 1.45,
    4.8, 2.54, -1.45, 6.2, 3.75, -1.45,
  ];
  const braces = createLineSet(bracePts, 0x84acdf, 0.72);
  root.add(braces);
  parts.push({ object: braces, startAt: 0.55, endAt: 0.84 });

  const parapet = createGlassBox(5.2, 0.28, 3.62, 0xd8ecff, 0.94, 0x84acdf, 0.24);
  parapet.position.set(4.1, 3.96, -0.05);
  root.add(parapet);
  parts.push({ object: parapet, startAt: 0.7, endAt: 0.95, originY: 3.96, dropY: 0.4 });

  // Zone 4 (Far right x = +7.9): Minimalist tower crane wireframe jib
  const cranePts: number[] = [
    7.8, 0, 0.2, 7.8, 4.85, 0.2,
    8.06, 0, 0.2, 8.06, 4.85, 0.2,
    7.8, 0, -0.06, 7.8, 4.85, -0.06,
    7.8, 4.85, 0.2, 7.93, 5.35, 0.08,
    8.06, 4.85, 0.2, 7.93, 5.35, 0.08,
    // Cantilever jib extending left over commercial tower
    4.9, 4.82, 0.08, 9.15, 4.82, 0.08,
    7.93, 5.35, 0.08, 5.1, 4.82, 0.08,
    7.93, 5.35, 0.08, 9.05, 4.82, 0.08,
    // Hoist line
    6.4, 4.82, 0.08, 6.4, 3.95, 0.08,
  ];
  for (let y = 0; y < 4.5; y += 0.65) {
    cranePts.push(7.8, y, 0.2, 8.06, y + 0.65, 0.2);
    cranePts.push(8.06, y, 0.2, 7.8, y + 0.65, 0.2);
  }
  const crane = createLineSet(cranePts, 0xd8ecff, 0.85);
  root.add(crane);
  parts.push({ object: crane, startAt: 0.62, endAt: 0.98, scaleY: true });

  // Motion & camera state (damped, strictly on-demand rendering)
  let targetProgress = clamp01(initialProgress);
  let currentProgress = targetProgress;
  let userYawOffset = 0;
  let hoverYawOffset = 0;
  let targetPitch = 0.28;
  let currentYaw = -0.14;
  let currentPitch = 0.28;

  let paused = false;
  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let rafId = 0;
  let destroyed = false;

  const applyProgress = (p: number) => {
    for (const part of parts) {
      const t = smoothstep(part.startAt, part.endAt, p);
      if (part.scaleY) {
        part.object.scale.y = Math.max(0.001, t);
      }
      if (part.originY !== undefined && part.dropY !== undefined) {
        part.object.position.y = part.originY + part.dropY * (1 - t);
      }
      setGroupOpacity(part.object, t);
    }
  };

  const renderFrame = () => {
    const scrollYaw = MathUtils.lerp(-0.18, 0.16, currentProgress);
    const targetYaw = scrollYaw + userYawOffset + hoverYawOffset;

    currentYaw = MathUtils.lerp(currentYaw, targetYaw, 0.12);
    currentPitch = MathUtils.lerp(currentPitch, targetPitch, 0.12);
    currentProgress = MathUtils.lerp(currentProgress, targetProgress, 0.14);

    if (Math.abs(currentProgress - targetProgress) < 0.0008) {
      currentProgress = targetProgress;
    }

    applyProgress(currentProgress);

    const cosP = Math.cos(currentPitch);
    camera.position.set(
      Math.sin(currentYaw) * cosP * orbitRadius + 1.15,
      lookTargetY + Math.sin(currentPitch) * orbitRadius * 0.52,
      Math.cos(currentYaw) * cosP * orbitRadius
    );
    camera.lookAt(1.15, lookTargetY, 0);
    renderer.render(scene, camera);

    const settled =
      Math.abs(currentProgress - targetProgress) < 0.0008 &&
      Math.abs(currentYaw - targetYaw) < 0.0008 &&
      Math.abs(currentPitch - targetPitch) < 0.0008;

    if (!settled && !destroyed) {
      rafId = window.requestAnimationFrame(renderFrame);
    } else {
      rafId = 0;
    }
  };

  const scheduleRender = () => {
    if (destroyed || rafId !== 0) return;
    rafId = window.requestAnimationFrame(renderFrame);
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    isDragging = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    canvas.style.cursor = 'grabbing';
    canvas.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (isDragging) {
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      userYawOffset = MathUtils.clamp(userYawOffset - dx * 0.005, -0.65, 0.65);
      targetPitch = MathUtils.clamp(targetPitch + dy * 0.003, 0.14, 0.52);
      scheduleRender();
      return;
    }

    if (paused) return;
    if (e.pointerType === 'mouse') {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0) {
        hoverYawOffset = ((e.clientX - rect.left) / rect.width - 0.5) * 0.18;
        scheduleRender();
      }
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!isDragging) return;
    isDragging = false;
    canvas.style.cursor = 'grab';
    canvas.releasePointerCapture?.(e.pointerId);
  };

  const onPointerLeave = () => {
    if (!isDragging) {
      hoverYawOffset = 0;
      scheduleRender();
    }
  };

  const onContextLost = (e: Event) => {
    e.preventDefault();
    onFallback?.();
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('webglcontextlost', onContextLost);

  const ro = new ResizeObserver((entries) => {
    if (destroyed) return;
    for (const entry of entries) {
      const w = Math.max(Math.round(entry.contentRect.width), 320);
      const h = Math.max(Math.round(entry.contentRect.height), 180);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      scheduleRender();
    }
  });
  ro.observe(container);

  applyProgress(currentProgress);
  renderFrame();

  return {
    setProgress(progress: number) {
      if (paused) return;
      targetProgress = clamp01(progress);
      scheduleRender();
    },
    setPaused(nextPaused: boolean) {
      paused = nextPaused;
      if (paused) {
        hoverYawOffset = 0;
      }
    },
    destroy() {
      destroyed = true;
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('webglcontextlost', onContextLost);

      scene.traverse((obj) => {
        const mesh = obj as Mesh | LineSegments;
        mesh.geometry?.dispose?.();
        const mat = mesh.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat?.dispose?.();
      });
      renderer.dispose();
      canvas.remove();
    },
  };
}
