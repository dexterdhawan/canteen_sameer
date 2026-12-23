import * as THREE from 'three';

export type LightingMood = 'morning' | 'golden' | 'evening';
export type CameraMode = 'drift' | 'wide' | 'closeup' | 'pan';

const MOOD_GRADES: Record<
  LightingMood,
  {
    tint: [number, number, number];
    exposure: number;
    contrast: number;
    saturation: number;
    vignette: number;
    glowColor: [number, number, number];
    glowStrength: number;
    steamColor: [number, number, number];
  }
> = {
  morning: {
    tint: [1.03, 1.0, 0.96],
    exposure: 1.05,
    contrast: 1.05,
    saturation: 1.06,
    vignette: 0.22,
    glowColor: [1.0, 0.96, 0.86],
    glowStrength: 0.16,
    steamColor: [1.0, 0.99, 0.97],
  },
  golden: {
    tint: [1.14, 0.95, 0.74],
    exposure: 1.04,
    contrast: 1.12,
    saturation: 1.14,
    vignette: 0.36,
    glowColor: [1.0, 0.68, 0.3],
    glowStrength: 0.3,
    steamColor: [1.0, 0.92, 0.78],
  },
  evening: {
    tint: [0.84, 0.76, 0.68],
    exposure: 0.88,
    contrast: 1.2,
    saturation: 1.02,
    vignette: 0.62,
    glowColor: [1.0, 0.62, 0.26],
    glowStrength: 0.38,
    steamColor: [0.96, 0.88, 0.78],
  },
};

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// Photorealistic culinary motion shader:
// - True aspect-ratio cover fit
// - Noticeable, smooth Ken Burns cinema camera glide (Drift / Wide / Close / Pan)
// - Interactive 3D perspective tilt + parallax following cursor or drag
// - Soft moving sunlight sweep across the dish surface
// - Photo-anchored multi-octave curling FBM steam that stays locked to the cup/bowl
// - Filmic editorial color grading (Morning / Golden / Evening) + subtle grain
const FRAGMENT_SHADER = `
  precision highp float;

  varying vec2 vUv;

  uniform sampler2D uTexA;
  uniform sampler2D uTexB;
  uniform float uMix;
  uniform float uImageAspect;
  uniform float uViewAspect;

  uniform float uTime;
  uniform float uZoom;
  uniform vec2 uPan;
  uniform vec2 uPointer;
  uniform vec2 uTilt;
  uniform float uSteamAmount;
  uniform vec2 uSteamOrigin;

  uniform vec3 uTint;
  uniform float uExposure;
  uniform float uContrast;
  uniform float uSaturation;
  uniform float uVignette;
  uniform vec3 uGlowColor;
  uniform float uGlowStrength;
  uniform vec3 uSteamColor;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.08;
      a *= 0.5;
    }
    return v;
  }

  vec2 coverUv(vec2 uv, float imgAspect, float viewAspect) {
    vec2 c = uv - 0.5;
    if (viewAspect > imgAspect) {
      c.y *= imgAspect / viewAspect;
    } else {
      c.x *= viewAspect / imgAspect;
    }
    return c + 0.5;
  }

  void main() {
    // 1. Perspective cover framing + subtle 3D tilt foreshortening + cinema zoom & pan
    vec2 baseUv = coverUv(vUv, uImageAspect, uViewAspect);
    vec2 centered = baseUv - 0.5;

    // Gentle 3D tilt depth perspective driven by pointer/drag & motion
    float persp = 1.0 + (centered.x * uTilt.x + centered.y * uTilt.y) * 0.14;
    centered /= max(0.82, persp);

    // Subtle lens curvature for tactile 3D presence
    float radial = dot(centered, centered);
    centered *= (1.0 - radial * 0.07);

    vec2 uvA = centered / uZoom + 0.5 + uPan + (uPointer - 0.5) * 0.065;
    vec2 uvSample = clamp(uvA, 0.002, 0.998);

    vec3 colA = texture2D(uTexA, uvSample).rgb;
    vec3 colB = texture2D(uTexB, uvSample).rgb;
    vec3 color = mix(colA, colB, uMix);

    // 2. Photo-anchored rising culinary steam (moves WITH zoom, pan, and tilt!)
    if (uSteamAmount > 0.005) {
      vec2 sp = uvA - uSteamOrigin;
      float heightFade = smoothstep(-0.04, 0.07, sp.y) * smoothstep(0.62, 0.12, sp.y);
      float spread = 0.065 + max(sp.y, 0.0) * 0.36;
      float horizFade = exp(-(sp.x * sp.x) / (spread * spread));

      float sway1 = sin(sp.y * 7.5 - uTime * 1.45) * 0.24;
      float sway2 = cos(sp.y * 6.0 - uTime * 1.15) * 0.2;
      vec2 flow1 = vec2(sp.x * 5.2 + sway1, sp.y * 3.1 - uTime * 0.85);
      vec2 flow2 = vec2(sp.x * 7.4 - sway2, sp.y * 4.4 - uTime * 1.18);

      float wisp = fbm(flow1) * 0.58 + fbm(flow2) * 0.48;
      float plume = smoothstep(0.30, 0.84, wisp) * heightFade * horizFade * uSteamAmount;

      // Soft bright steam tint plus tiny depth shading so wisps read even over bright linen
      color = mix(color, color * 0.94, clamp(plume * 0.22, 0.0, 0.18));
      color = mix(color, uSteamColor, clamp(plume * 0.72, 0.0, 0.62));
    }

    // 3. Moving warm key-light sheen + interactive cursor spotlight
    vec2 sweepCenter = vec2(
      0.5 + sin(uTime * 0.42) * 0.28 + (uPointer.x - 0.5) * 0.42,
      0.52 + cos(uTime * 0.31) * 0.16 + (uPointer.y - 0.5) * 0.36
    );
    float lightDist = length(vUv - sweepCenter);
    float lightSpot = smoothstep(0.92, 0.04, lightDist);
    color += uGlowColor * lightSpot * uGlowStrength * (0.38 + 0.62 * color);

    // 4. Filmic color grading (Morning / Golden Hour / Evening Candle)
    color *= uTint * uExposure;
    float luma = dot(color, vec3(0.299, 0.587, 0.114));
    color = mix(vec3(luma), color, uSaturation);
    color = mix(vec3(0.5), color, uContrast);
    color = max(color, vec3(0.0));

    // 5. Measured cinema edge vignette + micro film grain
    float vig = smoothstep(1.12, 0.34, length((vUv - 0.5) * vec2(1.16, 1.04)));
    color *= mix(1.0 - uVignette, 1.0, vig);

    float grain = (hash(vUv * vec2(960.0, 540.0) + fract(uTime * 1.7) * 43.0) - 0.5) * 0.014;
    color += grain;

    gl_FragColor = vec4(color, 1.0);
  }
`;

export interface StageFrameInfo {
  elapsed: number;
  zoom: number;
  playing: boolean;
  project: (u: number, v: number) => { xPct: number; yPct: number; visible: boolean };
}

export class PhotoStageEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private material: THREE.ShaderMaterial;
  private quad: THREE.Mesh;
  private loader = new THREE.TextureLoader();
  private textureCache = new Map<string, THREE.Texture>();
  private resizeObserver: ResizeObserver | null = null;
  private lastTimestamp = 0;

  private frameId = 0;
  private disposed = false;
  private playing = true;
  private elapsed = 0;
  private currentMood: LightingMood = 'morning';
  private cameraMode: CameraMode = 'drift';
  private steamTarget = 0.85;
  private steamCurrent = 0.85;
  private steamOriginTarget = new THREE.Vector2(0.68, 0.58);
  private steamOriginCurrent = new THREE.Vector2(0.68, 0.58);

  private pointerTarget = new THREE.Vector2(0.5, 0.5);
  private pointerCurrent = new THREE.Vector2(0.5, 0.5);
  private tiltCurrent = new THREE.Vector2(0, 0);
  private isDragging = false;

  private mixProgress = 1;
  private loadSeq = 0;
  private currentUrl = '';
  private onTransformFrame?: (info: StageFrameInfo) => void;

  constructor(
    container: HTMLElement,
    initialUrl: string,
    initialSteamOrigin: [number, number],
    onContextLost?: (lost: boolean) => void,
  ) {
    this.container = container;
    this.steamOriginTarget.set(initialSteamOrigin[0], initialSteamOrigin[1]);
    this.steamOriginCurrent.copy(this.steamOriginTarget);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const placeholder = new THREE.DataTexture(new Uint8Array([38, 28, 21, 255]), 1, 1);
    placeholder.needsUpdate = true;

    const grade = MOOD_GRADES.morning;
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uTexA: { value: placeholder },
        uTexB: { value: placeholder },
        uMix: { value: 1 },
        uImageAspect: { value: 4 / 3 },
        uViewAspect: { value: w / h },
        uTime: { value: 0 },
        uZoom: { value: 1.14 },
        uPan: { value: new THREE.Vector2(0, 0) },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
        uTilt: { value: new THREE.Vector2(0, 0) },
        uSteamAmount: { value: 0.85 },
        uSteamOrigin: { value: this.steamOriginCurrent.clone() },
        uTint: { value: new THREE.Vector3(...grade.tint) },
        uExposure: { value: grade.exposure },
        uContrast: { value: grade.contrast },
        uSaturation: { value: grade.saturation },
        uVignette: { value: grade.vignette },
        uGlowColor: { value: new THREE.Vector3(...grade.glowColor) },
        uGlowStrength: { value: grade.glowStrength },
        uSteamColor: { value: new THREE.Vector3(...grade.steamColor) },
      },
      depthTest: false,
      depthWrite: false,
    });

    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.scene.add(this.quad);

    window.addEventListener('resize', this.handleResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(container);
    }

    container.addEventListener('pointermove', this.handlePointerMove);
    container.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
    container.addEventListener('pointerleave', this.handlePointerLeave);

    if (onContextLost) {
      this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        onContextLost(true);
      });
      this.renderer.domElement.addEventListener('webglcontextrestored', () => {
        onContextLost(false);
      });
    }

    void this.setImage(initialUrl, initialSteamOrigin);
    this.lastTimestamp = performance.now();
    this.frameId = requestAnimationFrame(this.tick);
  }

  private getTexture(url: string): Promise<THREE.Texture> {
    const cached = this.textureCache.get(url);
    if (cached) return Promise.resolve(cached);

    return new Promise((resolve, reject) => {
      this.loader.load(
        url,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
          tex.generateMipmaps = true;
          this.textureCache.set(url, tex);
          resolve(tex);
        },
        undefined,
        reject,
      );
    });
  }

  public async setImage(url: string, steamOrigin: [number, number]) {
    if (!url || url === this.currentUrl) return;
    this.currentUrl = url;
    const seq = ++this.loadSeq;
    this.steamOriginTarget.set(steamOrigin[0], steamOrigin[1]);

    try {
      const nextTex = await this.getTexture(url);
      if (this.disposed || seq !== this.loadSeq) return;

      const img = nextTex.image as HTMLImageElement | undefined;
      if (img && img.width > 0 && img.height > 0) {
        this.material.uniforms.uImageAspect.value = img.width / img.height;
      }

      this.material.uniforms.uTexA.value = this.material.uniforms.uTexB.value;
      this.material.uniforms.uTexB.value = nextTex;
      this.mixProgress = 0;
      this.material.uniforms.uMix.value = 0;
    } catch (error) {
      console.error('Failed to load food stage photo:', error);
    }
  }

  public setMood(mood: LightingMood) {
    this.currentMood = mood;
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
  }

  public setSteamAmount(amount: number) {
    this.steamTarget = THREE.MathUtils.clamp(amount, 0, 1.25);
  }

  public setPlaying(playing: boolean) {
    this.playing = playing;
  }

  public resetView() {
    this.pointerTarget.set(0.5, 0.5);
    this.elapsed = 0;
  }

  public setTransformCallback(cb?: (info: StageFrameInfo) => void) {
    this.onTransformFrame = cb;
  }

  private projectPhotoUv = (u: number, v: number) => {
    const zoom = this.material.uniforms.uZoom.value as number;
    const pan = this.material.uniforms.uPan.value as THREE.Vector2;
    const tilt = this.material.uniforms.uTilt.value as THREE.Vector2;
    const imgAspect = this.material.uniforms.uImageAspect.value as number;
    const viewAspect = this.material.uniforms.uViewAspect.value as number;

    let cx = (u - 0.5 - pan.x - (this.pointerCurrent.x - 0.5) * 0.065) * zoom;
    let cy = (v - 0.5 - pan.y - (this.pointerCurrent.y - 0.5) * 0.065) * zoom;

    const radial = cx * cx + cy * cy;
    cx /= Math.max(0.75, 1 - radial * 0.07);
    cy /= Math.max(0.75, 1 - radial * 0.07);

    const persp = Math.max(0.82, 1 + (cx * tilt.x + cy * tilt.y) * 0.14);
    cx *= persp;
    cy *= persp;

    if (viewAspect > imgAspect) {
      cy /= imgAspect / viewAspect;
    } else {
      cx /= viewAspect / imgAspect;
    }

    const sx = cx + 0.5;
    const sy = cy + 0.5;
    const visible = sx >= 0.05 && sx <= 0.95 && sy >= 0.08 && sy <= 0.92;
    return {
      xPct: sx * 100,
      yPct: (1 - sy) * 100,
      visible,
    };
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h);
    this.material.uniforms.uViewAspect.value = w / h;
  };

  private updatePointerFromEvent(e: PointerEvent) {
    const rect = this.container.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = 1 - (e.clientY - rect.top) / Math.max(1, rect.height);
    this.pointerTarget.set(THREE.MathUtils.clamp(nx, 0, 1), THREE.MathUtils.clamp(ny, 0, 1));
  }

  private handlePointerMove = (e: PointerEvent) => {
    this.updatePointerFromEvent(e);
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.isDragging = true;
    this.updatePointerFromEvent(e);
  };

  private handlePointerUp = () => {
    this.isDragging = false;
  };

  private handlePointerLeave = () => {
    if (!this.isDragging) {
      this.pointerTarget.set(0.5, 0.5);
    }
  };

  private tick = (now: number) => {
    if (this.disposed) return;

    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const dt = THREE.MathUtils.clamp(rawDt, 0.001, 0.05);

    if (this.playing) {
      this.elapsed += dt;
    }

    // Smooth cross-fade between dish photographs
    if (this.mixProgress < 1) {
      this.mixProgress = Math.min(1, this.mixProgress + dt * 2.8);
      const eased = this.mixProgress * this.mixProgress * (3 - 2 * this.mixProgress);
      this.material.uniforms.uMix.value = eased;
    }

    // Smooth pointer parallax & tactile 3D tilt (stronger when actively dragging)
    this.pointerCurrent.x = THREE.MathUtils.damp(this.pointerCurrent.x, this.pointerTarget.x, 6.5, dt);
    this.pointerCurrent.y = THREE.MathUtils.damp(this.pointerCurrent.y, this.pointerTarget.y, 6.5, dt);
    this.material.uniforms.uPointer.value.copy(this.pointerCurrent);

    const autoTiltX = this.playing ? Math.sin(this.elapsed * 0.62) * 0.38 : 0;
    const autoTiltY = this.playing ? Math.cos(this.elapsed * 0.48) * 0.24 : 0;
    const dragGain = this.isDragging ? 1.55 : 0.9;
    const targetTiltX = (this.pointerCurrent.x - 0.5) * dragGain + autoTiltX;
    const targetTiltY = (this.pointerCurrent.y - 0.5) * dragGain + autoTiltY;
    this.tiltCurrent.x = THREE.MathUtils.damp(this.tiltCurrent.x, targetTiltX, 5.5, dt);
    this.tiltCurrent.y = THREE.MathUtils.damp(this.tiltCurrent.y, targetTiltY, 5.5, dt);
    this.material.uniforms.uTilt.value.copy(this.tiltCurrent);

    // Smoothly damp steam parameters
    this.steamCurrent = THREE.MathUtils.damp(this.steamCurrent, this.steamTarget, 6, dt);
    this.steamOriginCurrent.x = THREE.MathUtils.damp(this.steamOriginCurrent.x, this.steamOriginTarget.x, 5, dt);
    this.steamOriginCurrent.y = THREE.MathUtils.damp(this.steamOriginCurrent.y, this.steamOriginTarget.y, 5, dt);
    this.material.uniforms.uSteamAmount.value = this.steamCurrent;
    this.material.uniforms.uSteamOrigin.value.copy(this.steamOriginCurrent);

    // Noticeable, smooth cinema camera presets
    let targetZoom = 1.16;
    let targetPanX = 0;
    let targetPanY = 0;
    if (this.cameraMode === 'drift') {
      targetZoom = 1.17 + Math.sin(this.elapsed * 0.72) * 0.085;
      targetPanX = Math.sin(this.elapsed * 0.48) * 0.048;
      targetPanY = Math.cos(this.elapsed * 0.36) * 0.028;
    } else if (this.cameraMode === 'wide') {
      targetZoom = 1.04 + Math.sin(this.elapsed * 0.45) * 0.018;
      targetPanX = Math.sin(this.elapsed * 0.28) * 0.012;
      targetPanY = 0;
    } else if (this.cameraMode === 'closeup') {
      targetZoom = 1.48 + Math.sin(this.elapsed * 0.58) * 0.05;
      targetPanX = (this.steamOriginTarget.x - 0.5) * 0.22 + Math.sin(this.elapsed * 0.42) * 0.022;
      targetPanY = (this.steamOriginTarget.y - 0.48) * 0.16 + Math.cos(this.elapsed * 0.34) * 0.015;
    } else {
      // Dramatic table-slide pan
      targetZoom = 1.24 + Math.sin(this.elapsed * 0.4) * 0.03;
      targetPanX = Math.sin(this.elapsed * 0.78) * 0.095;
      targetPanY = Math.sin(this.elapsed * 0.39) * 0.024;
    }

    this.material.uniforms.uZoom.value = THREE.MathUtils.damp(
      this.material.uniforms.uZoom.value,
      targetZoom,
      4.5,
      dt,
    );
    const pan = this.material.uniforms.uPan.value as THREE.Vector2;
    pan.x = THREE.MathUtils.damp(pan.x, targetPanX, 4.2, dt);
    pan.y = THREE.MathUtils.damp(pan.y, targetPanY, 4.2, dt);

    // Smooth lighting mood grading
    const grade = MOOD_GRADES[this.currentMood];
    const tint = this.material.uniforms.uTint.value as THREE.Vector3;
    tint.x = THREE.MathUtils.damp(tint.x, grade.tint[0], 5, dt);
    tint.y = THREE.MathUtils.damp(tint.y, grade.tint[1], 5, dt);
    tint.z = THREE.MathUtils.damp(tint.z, grade.tint[2], 5, dt);
    this.material.uniforms.uExposure.value = THREE.MathUtils.damp(
      this.material.uniforms.uExposure.value,
      grade.exposure,
      5,
      dt,
    );
    this.material.uniforms.uContrast.value = THREE.MathUtils.damp(
      this.material.uniforms.uContrast.value,
      grade.contrast,
      5,
      dt,
    );
    this.material.uniforms.uSaturation.value = THREE.MathUtils.damp(
      this.material.uniforms.uSaturation.value,
      grade.saturation,
      5,
      dt,
    );
    this.material.uniforms.uVignette.value = THREE.MathUtils.damp(
      this.material.uniforms.uVignette.value,
      grade.vignette,
      5,
      dt,
    );
    const gc = this.material.uniforms.uGlowColor.value as THREE.Vector3;
    gc.x = THREE.MathUtils.damp(gc.x, grade.glowColor[0], 5, dt);
    gc.y = THREE.MathUtils.damp(gc.y, grade.glowColor[1], 5, dt);
    gc.z = THREE.MathUtils.damp(gc.z, grade.glowColor[2], 5, dt);
    this.material.uniforms.uGlowStrength.value = THREE.MathUtils.damp(
      this.material.uniforms.uGlowStrength.value,
      grade.glowStrength,
      5,
      dt,
    );
    const sc = this.material.uniforms.uSteamColor.value as THREE.Vector3;
    sc.x = THREE.MathUtils.damp(sc.x, grade.steamColor[0], 5, dt);
    sc.y = THREE.MathUtils.damp(sc.y, grade.steamColor[1], 5, dt);
    sc.z = THREE.MathUtils.damp(sc.z, grade.steamColor[2], 5, dt);

    this.material.uniforms.uTime.value = this.elapsed;
    this.renderer.render(this.scene, this.camera);

    if (this.onTransformFrame) {
      this.onTransformFrame({
        elapsed: this.elapsed,
        zoom: this.material.uniforms.uZoom.value as number,
        playing: this.playing,
        project: this.projectPhotoUv,
      });
    }
    this.frameId = requestAnimationFrame(this.tick);
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.container.removeEventListener('pointermove', this.handlePointerMove);
    this.container.removeEventListener('pointerdown', this.handlePointerDown);
    this.container.removeEventListener('pointerleave', this.handlePointerLeave);
    this.quad.geometry.dispose();
    this.material.dispose();
    this.textureCache.forEach((tex) => tex.dispose());
    this.textureCache.clear();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
