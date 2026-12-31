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

export interface StructureSceneController {
  setProgress: (progress: number) => void;
  setInteractiveStage: (stageIndex: number) => void;
  destroy: () => void;
}

interface MountOptions {
  onFallback?: () => void;
  initialProgress?: number;
}

interface AnimatedPart {
  object: Group | Mesh | LineSegments;
  startAt: number;
  endAt: number;
  originY?: number;
  dropY?: number;
  scaleY?: boolean;
  targetOpacity?: number;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function setGroupOpacity(root: Group | Mesh | LineSegments, opacity: number): void {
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

function createWireBox(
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
  const lines = new LineSegments(edgesGeo, edgeMat);
  group.add(lines);

  if (fillColor !== undefined && fillOpacity > 0) {
    const fillMat = new MeshBasicMaterial({
      color: fillColor,
      transparent: true,
      opacity: fillOpacity,
      depthWrite: false,
    });
    fillMat.userData.baseOpacity = fillOpacity;
    const mesh = new Mesh(boxGeo, fillMat);
    group.add(mesh);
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
 * Mounts a lightweight, scroll-driven Three.js architectural wireframe assembly
 * representing Bina Project's 4 structural build stages. Renders strictly on demand
 * (no idle infinite RAF loop) and cleans up all GPU resources on destroy().
 */
export function mountStructureScene(
  container: HTMLElement,
  options: MountOptions = {}
): StructureSceneController | null {
  const { onFallback, initialProgress = 0.2 } = options;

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

  const width = Math.max(container.clientWidth, 320);
  const height = Math.max(container.clientHeight, 320);
  renderer.setSize(width, height, false);
  container.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(34, width / height, 0.1, 100);
  const orbitRadius = 16.8;
  const lookTargetY = 2.6;

  const buildingRoot = new Group();
  scene.add(buildingRoot);

  const parts: AnimatedPart[] = [];

  // Building grid coordinates (4x3 structural bays matching real RC frame)
  const xs = [-3.0, -1.0, 1.0, 3.0];
  const zs = [-2.0, 0.0, 2.0];
  const storyHeight = 1.25;
  const stories = 4;

  // STAGE 01 (0.00 - 0.25): Architectural ground grid, footing pads & tie beams
  const grid = new GridHelper(11, 11, 0x345f99, 0x162947);
  grid.position.y = -0.02;
  const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
  gridMats.forEach((m) => {
    m.transparent = true;
    m.opacity = 0.5;
    m.userData.baseOpacity = 0.5;
  });
  buildingRoot.add(grid);
  parts.push({ object: grid as unknown as Group, startAt: 0.0, endAt: 0.18 });

  const foundationGroup = new Group();
  for (const x of xs) {
    for (const z of zs) {
      const pad = createWireBox(0.68, 0.22, 0.68, 0x84acdf, 0.85, 0x162947, 0.45);
      pad.position.set(x, 0.11, z);
      foundationGroup.add(pad);
    }
  }
  const tieLines: number[] = [];
  for (const z of zs) {
    tieLines.push(xs[0], 0.18, z, xs[xs.length - 1], 0.18, z);
  }
  for (const x of xs) {
    tieLines.push(x, 0.18, zs[0], x, 0.18, zs[zs.length - 1]);
  }
  foundationGroup.add(createLineSet(tieLines, 0x84acdf, 0.65));
  buildingRoot.add(foundationGroup);
  parts.push({ object: foundationGroup, startAt: 0.02, endAt: 0.25, originY: 0, dropY: -0.35 });

  // STAGE 02 (0.20 - 0.50): Perimeter & internal columns + horizontal beams
  const totalColH = storyHeight * stories;
  const columnsGroup = new Group();
  for (const x of xs) {
    for (const z of zs) {
      const col = createWireBox(0.18, totalColH, 0.18, 0x84acdf, 0.9, 0x22416d, 0.28);
      col.position.set(x, totalColH / 2, z);
      columnsGroup.add(col);
    }
  }
  buildingRoot.add(columnsGroup);
  parts.push({ object: columnsGroup, startAt: 0.18, endAt: 0.44, scaleY: true });

  const beamsGroup = new Group();
  for (let s = 1; s <= stories; s++) {
    const y = s * storyHeight;
    const beamLines: number[] = [];
    for (const z of zs) {
      beamLines.push(xs[0], y, z, xs[xs.length - 1], y, z);
    }
    for (const x of xs) {
      beamLines.push(x, y, zs[0], x, y, zs[zs.length - 1]);
    }
    const levelGroup = new Group();
    levelGroup.add(createLineSet(beamLines, 0x84acdf, 0.85));
    beamsGroup.add(levelGroup);
    parts.push({
      object: levelGroup,
      startAt: 0.25 + (s - 1) * 0.055,
      endAt: 0.36 + (s - 1) * 0.055,
      originY: 0,
      dropY: 0.28,
    });
  }
  buildingRoot.add(beamsGroup);

  // STAGE 03 (0.45 - 0.76): Cantilevered floor slabs, shear core & diagonal bracing
  const core = createWireBox(1.5, totalColH + 0.35, 1.35, 0x84acdf, 0.9, 0x162947, 0.48);
  core.position.set(-1.0, (totalColH + 0.35) / 2, 0.0);
  buildingRoot.add(core);
  parts.push({ object: core, startAt: 0.42, endAt: 0.65, scaleY: true });

  const slabConfigs = [
    { y: 1.25, w: 6.5, d: 4.5, x: 0.0, z: 0.0 },
    { y: 2.5, w: 6.9, d: 4.75, x: 0.18, z: 0.1 },
    { y: 3.75, w: 6.65, d: 4.55, x: -0.1, z: 0.05 },
    { y: 5.0, w: 7.25, d: 5.0, x: 0.12, z: 0.08 },
  ];

  slabConfigs.forEach((cfg, idx) => {
    const slab = createWireBox(cfg.w, 0.12, cfg.d, 0xbfe0ff, 0.88, 0x345f99, 0.32);
    slab.position.set(cfg.x, cfg.y, cfg.z);
    buildingRoot.add(slab);
    parts.push({
      object: slab,
      startAt: 0.46 + idx * 0.06,
      endAt: 0.59 + idx * 0.06,
      originY: cfg.y,
      dropY: 0.48,
    });
  });

  const braceLines: number[] = [];
  for (let s = 0; s < stories; s++) {
    const y0 = s * storyHeight;
    const y1 = (s + 1) * storyHeight;
    // Right-bay shear bracing (front & rear)
    braceLines.push(1.0, y0, 2.0, 3.0, y1, 2.0);
    braceLines.push(3.0, y0, 2.0, 1.0, y1, 2.0);
    braceLines.push(1.0, y0, -2.0, 3.0, y1, -2.0);
  }
  const braces = createLineSet(braceLines, 0x345f99, 0.9);
  buildingRoot.add(braces);
  parts.push({ object: braces, startAt: 0.52, endAt: 0.76 });

  // STAGE 04 (0.72 - 1.00): Facade architectural louver fins, roof parapet & crown
  const louversGroup = new Group();
  for (let i = 0; i < 12; i++) {
    const xPos = -2.8 + i * 0.52;
    const fin = createWireBox(0.06, 2.45, 0.28, 0x84acdf, 0.78, 0x345f99, 0.2);
    fin.position.set(xPos, 2.52, 2.38);
    louversGroup.add(fin);
    parts.push({
      object: fin,
      startAt: 0.72 + i * 0.014,
      endAt: 0.86 + i * 0.014,
      originY: 2.52,
      dropY: 0.4,
    });
  }
  buildingRoot.add(louversGroup);

  const parapet = createWireBox(7.25, 0.42, 5.0, 0xbfe0ff, 0.94, 0x22416d, 0.32);
  parapet.position.set(0.12, 5.27, 0.08);
  buildingRoot.add(parapet);
  parts.push({ object: parapet, startAt: 0.82, endAt: 0.95, originY: 5.27, dropY: 0.55 });

  const crown = createWireBox(2.4, 0.22, 1.85, 0xd8ecff, 0.96, 0x84acdf, 0.26);
  crown.position.set(-1.0, 5.56, 0.0);
  buildingRoot.add(crown);
  parts.push({ object: crown, startAt: 0.88, endAt: 1.0, originY: 5.56, dropY: 0.6 });

  // Motion & camera state (damped, rendered on demand only)
  let targetProgress = clamp01(initialProgress);
  let currentProgress = targetProgress;

  let userYawOffset = 0;
  let hoverYawOffset = 0;
  let targetPitch = 0.4;
  let currentYaw = 0.62;
  let currentPitch = 0.4;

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
    const scrollYaw = MathUtils.lerp(-0.42, 0.45, currentProgress);
    const targetYaw = 0.62 + scrollYaw + userYawOffset + hoverYawOffset;

    currentYaw = MathUtils.lerp(currentYaw, targetYaw, 0.12);
    currentPitch = MathUtils.lerp(currentPitch, targetPitch, 0.12);
    currentProgress = MathUtils.lerp(currentProgress, targetProgress, 0.14);

    if (Math.abs(currentProgress - targetProgress) < 0.0008) {
      currentProgress = targetProgress;
    }

    applyProgress(currentProgress);

    const cosP = Math.cos(currentPitch);
    camera.position.set(
      Math.sin(currentYaw) * cosP * orbitRadius,
      lookTargetY + Math.sin(currentPitch) * orbitRadius * 0.72,
      Math.cos(currentYaw) * cosP * orbitRadius
    );
    camera.lookAt(0, lookTargetY, 0);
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

  // Drag / hover interaction handlers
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
      userYawOffset = MathUtils.clamp(userYawOffset - dx * 0.006, -0.95, 0.95);
      targetPitch = MathUtils.clamp(targetPitch + dy * 0.004, 0.22, 0.72);
      scheduleRender();
      return;
    }

    if (e.pointerType === 'mouse') {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0) {
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        hoverYawOffset = nx * 0.24;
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
      const w = Math.max(Math.round(entry.contentRect.width), 280);
      const h = Math.max(Math.round(entry.contentRect.height), 280);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      scheduleRender();
    }
  });
  ro.observe(container);

  // Initial synchronous frame
  applyProgress(currentProgress);
  renderFrame();

  return {
    setProgress(progress: number) {
      targetProgress = clamp01(progress);
      scheduleRender();
    },
    setInteractiveStage(stageIndex: number) {
      const targets = [0.18, 0.44, 0.72, 1.0];
      targetProgress = targets[Math.max(0, Math.min(3, stageIndex))] ?? 1.0;
      scheduleRender();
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
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose());
        } else {
          mat?.dispose?.();
        }
      });
      renderer.dispose();
      canvas.remove();
    },
  };
}
