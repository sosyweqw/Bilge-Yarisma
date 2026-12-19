import * as THREE from 'three';

export type SphereState = 'idle' | 'submitting' | 'thinking';

export interface DotSphereSceneOptions {
  container: HTMLDivElement;
  size: number;
  mobile?: boolean;
  isLightMode?: boolean;
  initialState?: SphereState;
  reducedMotion?: boolean;
  onContextLost?: () => void;
}

export interface DotSphereController {
  setState: (state: SphereState) => void;
  setThemeMode: (isLight: boolean) => void;
  setSize: (size: number) => void;
  setPointer: (nx: number, ny: number) => void;
  triggerSubmitPulse: () => void;
  dispose: () => void;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createDotTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.88)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Reusable colors at module scope (zero GC in render loop)
const _white = new THREE.Color();
const _red = new THREE.Color();
const _redBright = new THREE.Color();
const _tempColor = new THREE.Color();

export function createDotSphereScene(options: DotSphereSceneOptions): DotSphereController {
  const {
    container,
    mobile = false,
    reducedMotion = false,
    onContextLost,
  } = options;

  let isLightMode = Boolean(options.isLightMode);
  const isSoftwareGl = detectSoftwareGl();

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2)
  );
  renderer.setSize(options.size, options.size);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.pointerEvents = 'none';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 20);
  camera.position.set(0, 0, 3.65);

  const group = new THREE.Group();
  scene.add(group);

  // Fibonacci Sphere point lattice — purely dots, zero solid surface
  const pointCount = mobile ? 820 : 2100;
  const baseRadius = 1.08;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  const basePositions = new Float32Array(pointCount * 3);
  const currentPositions = new Float32Array(pointCount * 3);
  const colors = new Float32Array(pointCount * 3);
  const isRedDot = new Float32Array(pointCount);
  const phase = new Float32Array(pointCount);
  const jitter = new Float32Array(pointCount);

  for (let i = 0; i < pointCount; i++) {
    const y = 1 - (i / (pointCount - 1)) * 2;
    const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;

    const bx = Math.cos(theta) * rAtY * baseRadius;
    const by = y * baseRadius;
    const bz = Math.sin(theta) * rAtY * baseRadius;

    basePositions[i * 3] = bx;
    basePositions[i * 3 + 1] = by;
    basePositions[i * 3 + 2] = bz;

    currentPositions[i * 3] = bx;
    currentPositions[i * 3 + 1] = by;
    currentPositions[i * 3 + 2] = bz;

    // Deterministic organic distribution (~22% crimson accent dots)
    const hash = Math.abs(Math.sin(i * 12.9898 + 78.233) * 43758.5453) % 1;
    const redFlag = hash > 0.78 || (Math.abs(y) < 0.14 && hash > 0.62) ? 1 : 0;
    isRedDot[i] = redFlag;
    phase[i] = hash * Math.PI * 2;
    jitter[i] = (hash - 0.5) * 0.04;
  }

  const syncPaletteColors = (highlightFactor: number) => {
    _white.setHex(isLightMode ? 0x161616 : 0xf5f5f5);
    _red.setHex(isLightMode ? 0x9e0e19 : 0xc1121f);
    _redBright.setHex(isLightMode ? 0xc1121f : 0xf24e5a);

    for (let i = 0; i < pointCount; i++) {
      if (isRedDot[i] > 0.5) {
        _tempColor.copy(_red).lerp(_redBright, highlightFactor);
      } else {
        const dim = 0.72 + (phase[i] / (Math.PI * 2)) * 0.28;
        _tempColor.copy(_white).multiplyScalar(isLightMode ? 1 : dim);
      }
      colors[i * 3] = _tempColor.r;
      colors[i * 3 + 1] = _tempColor.g;
      colors[i * 3 + 2] = _tempColor.b;
    }
  };

  syncPaletteColors(0);

  const pGeo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(currentPositions, 3);
  const colAttr = new THREE.BufferAttribute(colors, 3);
  pGeo.setAttribute('position', posAttr);
  pGeo.setAttribute('color', colAttr);

  const dotTex = createDotTexture();
  const pMat = new THREE.PointsMaterial({
    size: mobile ? 0.036 : 0.030,
    map: dotTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(pGeo, pMat);
  group.add(points);

  // Sparse, ultra-fine constellation edges between a small sample of nearby surface dots
  const sampleStep = mobile ? 9 : 11;
  const maxDistSq = 0.34 * 0.34;
  const edgeIndices: number[] = [];
  const edgeCap = mobile ? 140 : 280;

  for (let i = 0; i < pointCount && edgeIndices.length / 2 < edgeCap; i += sampleStep) {
    const ix = basePositions[i * 3];
    const iy = basePositions[i * 3 + 1];
    const iz = basePositions[i * 3 + 2];
    let linked = 0;
    for (let j = i + sampleStep; j < pointCount && linked < 2; j += sampleStep) {
      const dx = ix - basePositions[j * 3];
      const dy = iy - basePositions[j * 3 + 1];
      const dz = iz - basePositions[j * 3 + 2];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < maxDistSq && d2 > 0.025) {
        edgeIndices.push(i, j);
        linked++;
      }
    }
  }

  const linePositions = new Float32Array(edgeIndices.length * 3);
  const lGeo = new THREE.BufferGeometry();
  const linePosAttr = new THREE.BufferAttribute(linePositions, 3);
  lGeo.setAttribute('position', linePosAttr);

  const lMat = new THREE.LineBasicMaterial({
    color: isLightMode ? 0x1a1a1a : 0xf5f5f5,
    transparent: true,
    opacity: isLightMode ? 0.11 : 0.085,
    depthWrite: false,
  });
  const lines = new THREE.LineSegments(lGeo, lMat);
  group.add(lines);

  const updateLinePositions = () => {
    for (let k = 0; k < edgeIndices.length; k++) {
      const pIdx = edgeIndices[k];
      linePositions[k * 3] = currentPositions[pIdx * 3];
      linePositions[k * 3 + 1] = currentPositions[pIdx * 3 + 1];
      linePositions[k * 3 + 2] = currentPositions[pIdx * 3 + 2];
    }
    linePosAttr.needsUpdate = true;
  };
  updateLinePositions();

  // Context loss guard
  const handleContextLost = (e: Event) => {
    e.preventDefault();
    onContextLost?.();
  };
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

  // State machine variables (smoothly damped)
  let currentState: SphereState = options.initialState ?? 'idle';
  let energy = 0;
  let condense = 0;
  let pulseTimer = 0;
  let pointerTargetX = 0;
  let pointerTargetY = 0;
  let pointerX = 0;
  let pointerY = 0;
  let lastColorFactor = -1;
  let elapsed = 0;
  let lastTime = performance.now();
  let frameId = 0;
  let disposed = false;

  function renderFrame(dt: number) {
    if (pulseTimer > 0) {
      pulseTimer = Math.max(0, pulseTimer - dt);
    }

    const wantCondense = currentState === 'submitting' || pulseTimer > 0 ? 1 : 0;
    const wantEnergy = currentState === 'thinking' ? 1 : wantCondense ? 0.55 : 0;

    condense = THREE.MathUtils.damp(condense, wantCondense, 6.5, dt);
    energy = THREE.MathUtils.damp(energy, wantEnergy, 4.0, dt);

    pointerX = THREE.MathUtils.damp(pointerX, pointerTargetX, 3.2, dt);
    pointerY = THREE.MathUtils.damp(pointerY, pointerTargetY, 3.2, dt);

    const motionScale = reducedMotion ? 0.08 : 1;
    const spinSpeed = (0.085 + energy * 0.36 + condense * 0.14) * motionScale;
    elapsed += dt * (1 + energy * 2.2) * (reducedMotion ? 0.15 : 1);

    group.rotation.y += dt * spinSpeed;
    group.rotation.x = THREE.MathUtils.damp(
      group.rotation.x,
      pointerY * 0.16 + Math.sin(elapsed * 0.32) * 0.06 * motionScale,
      3.5,
      dt
    );
    group.rotation.z = THREE.MathUtils.damp(group.rotation.z, -pointerX * 0.08, 3.5, dt);

    // Subtle global breathing & submit condensation
    const globalScale = 1 - condense * 0.15 + Math.sin(elapsed * 0.9) * 0.015 * motionScale;

    // Update particle positions organically
    const waveAmp = (0.018 + energy * 0.058) * motionScale;
    for (let i = 0; i < pointCount; i++) {
      const bx = basePositions[i * 3];
      const by = basePositions[i * 3 + 1];
      const bz = basePositions[i * 3 + 2];
      const ph = phase[i];
      const redBoost = isRedDot[i] > 0.5 ? energy * 0.032 : 0;
      const organic =
        1 +
        jitter[i] +
        Math.sin(elapsed * (1.2 + (i % 5) * 0.15) + ph) * waveAmp +
        redBoost * Math.sin(elapsed * 3.1 + ph);
      const scale = globalScale * organic;

      currentPositions[i * 3] = bx * scale;
      currentPositions[i * 3 + 1] = by * scale;
      currentPositions[i * 3 + 2] = bz * scale;
    }
    posAttr.needsUpdate = true;

    // Update sparse constellation chords
    updateLinePositions();
    lMat.opacity = (isLightMode ? 0.09 : 0.075) + energy * 0.07;

    // Update crimson intensity when thinking / submitting
    const colorFactor = Math.min(1, energy * 0.95 + condense * 0.45);
    if (Math.abs(colorFactor - lastColorFactor) > 0.03) {
      lastColorFactor = colorFactor;
      syncPaletteColors(colorFactor);
      colAttr.needsUpdate = true;
    }

    pMat.size = (mobile ? 0.036 : 0.030) * (1 + energy * 0.16);
    renderer.render(scene, camera);
  }

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 85);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.ALREADY_SIGNALED;
      if (status === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 8);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 8);
  }

  function tick() {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    renderFrame(dt);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }
  }

  renderFrame(0.016);
  if (isSoftwareGl) {
    afterDraw(tick);
  } else {
    frameId = window.requestAnimationFrame(tick);
  }

  return {
    setState(state: SphereState) {
      currentState = state;
      if (state === 'submitting') {
        pulseTimer = 0.42;
      }
    },
    setThemeMode(isLight: boolean) {
      isLightMode = isLight;
      lMat.color.setHex(isLightMode ? 0x1a1a1a : 0xf5f5f5);
      lastColorFactor = -1;
    },
    setSize(nextSize: number) {
      const s = Math.max(32, Math.round(nextSize));
      renderer.setSize(s, s);
      camera.aspect = 1;
      camera.updateProjectionMatrix();
    },
    setPointer(nx: number, ny: number) {
      pointerTargetX = Math.max(-1, Math.min(1, nx));
      pointerTargetY = Math.max(-1, Math.min(1, ny));
    },
    triggerSubmitPulse() {
      pulseTimer = 0.42;
    },
    dispose() {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      pGeo.dispose();
      pMat.dispose();
      dotTex.dispose();
      lGeo.dispose();
      lMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
