// hero-scene.js - 写实雷雨场景（Three.js + WebGL）
// - 实例化公告板雨丝（贴图 + 运动模糊拉伸 + 景深衰减）
// - 分层积雨云背景（噪声云 + 闪电照亮云层）
// - 白炽闪电通道 + 分叉 + 辉光 + Bloom 后期
// - 合成雷声（近处炸雷 / 远处闷雷）
// - 鼠标风场交互 + 点击落雷

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

// 屏幕玻璃：写实水珠（透镜折射 + 高光 + 暗边 + 下滑水痕 + 淡雾气）
const GlassShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(1, 1) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    precision highp float;

    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec2 uResolution;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    // 一层玻璃水珠：稀疏分布，大颗会缓缓下滑并留下水痕
    void addDroplets(
      vec2 sp,
      float density,
      vec2 seedOffset,
      float presence,
      float sliding,
      inout vec2 offset,
      inout float spec,
      inout float rim,
      inout float glow,
      inout float wet
    ) {
      vec2 gp = sp * density + seedOffset;
      vec2 cell = floor(gp);
      vec2 f = fract(gp) - 0.5;

      float h = hash(cell + seedOffset * 11.0);
      // 只有少量格子里附着水珠，避免满屏都是
      if (h < presence) return;

      float rad = mix(0.10, 0.21, hash(cell + 4.3));
      float elong = mix(0.94, 1.10, hash(cell + 6.1));

      // 下滑进度：每颗水珠速度与相位都不同
      float speed = 0.006 + 0.020 * hash(cell + 8.7);
      float t = fract(uTime * speed + h * 19.0);
      float cy = sliding > 0.5
        ? 0.46 - t * 0.92
        : (hash(cell + 2.4) - 0.5) * 0.20;
      vec2 center = vec2((hash(cell + 1.9) - 0.5) * 0.26, cy);

      vec2 d = f - center;
      d.y /= elong;
      float dist = length(d);
      float rn = dist / rad;

      if (rn < 1.0) {
        // 边缘轻微抖动，避免完美圆形
        float wob = (noise(f * 16.0 + cell * 2.3) - 0.5) * 0.10;
        float mask = smoothstep(1.0, 0.80, rn + wob);

        // 透镜折射：中心轻微放大，越靠近边缘弯折越强
        vec2 dir = d / max(dist, 1e-4);
        float lens = smoothstep(0.0, 0.45, rn) * pow(clamp(rn, 0.0, 1.0), 1.5);
        offset += dir * lens * 0.016 * mask;

        // 边缘暗环：水与玻璃的接触边，底部更沉，避免出现"肥皂泡"感
        float rimDir = 0.45 + 0.55 * smoothstep(0.2, -0.9, dir.y);
        rim += smoothstep(0.68, 0.97, rn) * smoothstep(1.05, 0.90, rn) * mask * rimDir;

        // 底部焦散亮边
        glow += smoothstep(0.50, 0.95, rn) * smoothstep(0.0, 0.85, -dir.y) * mask;

        // 左上镜面高光
        vec2 hp = (d - vec2(-0.28, 0.30) * rad) / (rad * 0.30);
        spec += smoothstep(1.0, 0.10, length(hp)) * mask;

        // 下滑水痕
        if (sliding > 0.5) {
          float trailLen = 0.48 - center.y;
          float along = (f.y - center.y) / max(trailLen, 0.001);
          float taper = smoothstep(1.0, 0.0, along);
          float tx = abs(f.x - center.x) / max(rad * 0.34, 0.015);
          float trail = smoothstep(1.0, 0.0, tx)
                      * step(0.0, along) * step(along, 1.0)
                      * taper;
          wet += trail;
          offset.x += (f.x - center.x) * trail * 0.03;
        }
      }
    }

    void main() {
      vec2 uv = vUv;
      float aspect = uResolution.x / max(uResolution.y, 1.0);
      vec2 sp = vec2(uv.x * aspect, uv.y);

      vec2 offset = vec2(0.0);
      float spec = 0.0;
      float rim = 0.0;
      float glow = 0.0;
      float wet = 0.0;

      // 大颗水珠：稀疏，缓慢下滑
      addDroplets(sp, 5.2, vec2(0.0), 0.86, 1.0, offset, spec, rim, glow, wet);
      // 小颗水珠：静止附着，数量同样克制
      addDroplets(sp, 10.0, vec2(3.7, 7.1), 0.92, 0.0, offset, spec, rim, glow, wet);

      // 极淡的玻璃雾气
      float fogN = noise(uv * vec2(2.0 * aspect, 2.0) + uTime * 0.006);
      float mist = smoothstep(0.55, 1.0, fogN) * 0.10;

      // 采样：轻微色散，模拟水的折射
      vec2 baseUv = uv + offset;
      vec3 color;
      color.r = texture2D(tDiffuse, baseUv + offset * 0.10).r;
      color.g = texture2D(tDiffuse, baseUv).g;
      color.b = texture2D(tDiffuse, baseUv - offset * 0.10).b;

      color = mix(color, color * 0.94 + vec3(0.04, 0.05, 0.075), mist);

      color *= 1.0 - rim * 0.30;
      color += vec3(0.32, 0.42, 0.60) * glow * 0.10;
      color += vec3(0.92, 0.96, 1.0) * spec * 0.55;
      color += vec3(0.28, 0.36, 0.52) * wet * 0.05;

      gl_FragColor = vec4(color, 1.0);
    }
  `,
};

export function createHeroScene(container) {
  if (!container) return () => {};

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.matchMedia('(max-width: 768px)').matches;

  const RAIN_COUNT = reducedMotion ? 700 : isMobile ? 900 : 2000;

  let renderer, scene, camera, composer, bloomPass, glassPass, rain, clouds, ground;
  let rafId = 0;
  let destroyed = false;
  let elapsed = 0;
  let autoStrikeTimer = 0;
  let resizeObserver = null;
  let lastStrikeX = 0;

  // 视角半高/半宽（z = 0 平面）
  let halfH = 5.77;
  let halfW = 10.25;

  // 相机抖动
  let shakeAmount = 0;

  // 闪电闪光强度（驱动云层与雨丝受光）
  let flashLevel = 0;
  let flashTarget = 0;
  let exposurePulse = 0;

  // 指针状态
  const pointerNdc = new THREE.Vector2(0, 0);
  const pointerWorld = new THREE.Vector2(0, 0);
  const smoothPointerWorld = new THREE.Vector2(0, 0);
  let pointerActive = 0;
  let pointerTargetActive = 0;

  const bolts = [];
  const splashes = [];
  const tmpVector = new THREE.Vector3();
  const tmpNdc = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  const planeZ0 = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

  // ---------- 纹理 ----------
  function createGlowTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const c = size / 2;
    const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.18, 'rgba(220,235,255,0.75)');
    grad.addColorStop(0.45, 'rgba(140,180,255,0.22)');
    grad.addColorStop(0.75, 'rgba(70,110,220,0.05)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    return texture;
  }

  const glowTexture = createGlowTexture();

  // ---------- 云层背景 ----------
  const cloudVertexShader = /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  const cloudFragmentShader = /* glsl */ `
    precision highp float;

    varying vec2 vUv;
    uniform float uTime;
    uniform float uFlash;
    uniform vec2 uFlashPos;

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
      float value = 0.0;
      float amplitude = 0.5;
      for (int i = 0; i < 5; i++) {
        value += amplitude * noise(p);
        p *= 2.03;
        amplitude *= 0.5;
      }
      return value;
    }

    void main() {
      vec2 uv = vUv;
      vec2 p = uv * vec2(4.6, 3.0);
      p.x += uTime * 0.010;
      p.y += uTime * 0.004;

      float n = fbm(p);
      float n2 = fbm(p * 2.4 + vec2(12.0, 4.0));

      vec3 base = vec3(0.016, 0.022, 0.040);
      vec3 cloud = vec3(0.095, 0.115, 0.170);
      vec3 color = mix(base, cloud, smoothstep(0.34, 0.82, n * 0.72 + n2 * 0.28));

      // 天顶略亮，地平线更暗
      color += vec3(0.030, 0.042, 0.070) * smoothstep(0.30, 1.0, uv.y);
      color *= 0.7 + 0.3 * smoothstep(0.0, 0.35, uv.y);
      // 地平线附近的城市光污染，增加层次感
      color += vec3(0.045, 0.040, 0.055) * smoothstep(0.30, 0.0, uv.y);

      // 闪电照亮云层（局部扩散）
      float d = distance(uv * vec2(1.5, 1.0), uFlashPos * vec2(1.5, 1.0));
      float flash = exp(-d * 2.6) * uFlash;
      color += vec3(0.55, 0.66, 0.95) * flash;

      // 云内细节被闪电勾出
      color += vec3(0.35, 0.45, 0.7) * flash * smoothstep(0.45, 0.9, n2);

      gl_FragColor = vec4(color, 1.0);
    }
  `;

  function createClouds() {
    const geometry = new THREE.PlaneGeometry(180, 100);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uFlash: { value: 0 },
        uFlashPos: { value: new THREE.Vector2(0.5, 0.8) },
      },
      vertexShader: cloudVertexShader,
      fragmentShader: cloudFragmentShader,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(0, 8, -30);
    mesh.frustumCulled = false;
    return mesh;
  }

  // ---------- 湿地面与雨滴涟漪 ----------
  const groundVertexShader = /* glsl */ `
    varying vec3 vWorld;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorld = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;

  const groundFragmentShader = /* glsl */ `
    precision highp float;

    varying vec3 vWorld;
    uniform float uTime;
    uniform float uFlash;
    uniform float uFlashX;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    void main() {
      vec2 wp = vWorld.xz;

      // 湿沥青底色
      float wet = noise(wp * 0.25 + uTime * 0.02);
      vec3 color = vec3(0.015, 0.018, 0.026) * (0.72 + 0.56 * wet);

      // 远处融入雨雾
      float dist = length(vWorld - vec3(0.0, 0.0, 12.0));
      float fog = smoothstep(18.0, 72.0, dist);
      color = mix(color, vec3(0.035, 0.045, 0.075), fog);

      // 雨滴涟漪：细分网格内随机扩散的小圆环
      vec2 g = wp * 1.6;
      vec2 cell = floor(g);
      vec2 f = fract(g) - 0.5;
      float h = hash(cell);
      float t = fract(uTime * 0.9 + h);
      float r = length(f);
      float ring = smoothstep(0.05, 0.0, abs(r - t * 0.34)) * (1.0 - t);
      ring *= step(0.78, h) * (1.0 - fog);
      color += vec3(0.30, 0.38, 0.55) * ring * 0.12;

      // 湿地面反射闪电
      float streak = exp(-abs(vWorld.x - uFlashX) * 0.10) * uFlash;
      float band = smoothstep(16.0, 0.0, abs(vWorld.z + 6.0));
      color += vec3(0.45, 0.55, 0.85) * streak * (0.25 + 0.75 * band) * 0.35;

      gl_FragColor = vec4(color, 1.0);
    }
  `;

  function createGround() {
    const geometry = new THREE.PlaneGeometry(160, 100);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uFlash: { value: 0 },
        uFlashX: { value: 0 },
      },
      vertexShader: groundVertexShader,
      fragmentShader: groundFragmentShader,
      depthWrite: true,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0, -3.8, -6);
    mesh.frustumCulled = false;
    return mesh;
  }

  // ---------- 雨丝 ----------
  const rainVertexShader = /* glsl */ `
    attribute vec3 aOffset;
    attribute float aSpeed;
    attribute float aScale;
    attribute float aSeed;

    uniform float uTime;
    uniform vec2 uWind;
    uniform vec2 uMouse;
    uniform float uMouseActive;
    uniform float uFlash;
    uniform float uHeight;
    uniform float uBottom;

    varying float vAlpha;
    varying vec3 vNormal;
    varying vec3 vViewDir;
    varying float vFlash;

    void main() {
      vec3 p = aOffset;

      // 循环下落（每滴速度不同 → 视差层次）
      float fall = mod(aOffset.y - uTime * aSpeed + aSeed * uHeight, uHeight);
      p.y = uBottom + fall;
      float prog = 1.0 - fall / uHeight;

      // 风：下落过程中被吹斜
      p.x += uWind.x * prog * 1.2;
      p.z += uWind.y * prog * 1.0;

      // 鼠标局部气流扰动
      vec2 d = p.xz - uMouse;
      float dist = length(d) + 0.001;
      float push = smoothstep(2.8, 0.0, dist) * uMouseActive;
      p.xz += (d / dist) * push * 0.7;

      // 雨滴是真正的 3D 几何体：迎风微倾，并沿速度方向拉长成冰锥
      float ang = uWind.x * 0.1 + push * 0.25;
      float ca = cos(ang);
      float sa = sin(ang);
      mat3 rot = mat3(ca, sa, 0.0, -sa, ca, 0.0, 0.0, 0.0, 1.0);

      float stretch = 6.0 + aSeed * 3.0;
      vec3 local = position * vec3(aScale, aScale * stretch, aScale);
      vec3 world = rot * local + p;

      vec4 mv = modelViewMatrix * vec4(world, 1.0);
      gl_Position = projectionMatrix * mv;

      // 光照
      vNormal = normalize(mat3(viewMatrix) * (rot * normal));
      vViewDir = normalize(-mv.xyz);

      float depth = -mv.z;
      vAlpha = smoothstep(46.0, 7.0, depth);
      vFlash = uFlash;
    }
  `;

  const rainFragmentShader = /* glsl */ `
    precision highp float;

    varying float vAlpha;
    varying vec3 vNormal;
    varying vec3 vViewDir;
    varying float vFlash;

    void main() {
      vec3 N = normalize(vNormal);
      vec3 V = normalize(vViewDir);
      vec3 L = normalize(vec3(-0.4, 0.85, 0.55));
      vec3 H = normalize(L + V);

      float diff = max(dot(N, L), 0.0);
      float spec = pow(max(dot(N, H), 0.0), 28.0);
      float rim = pow(1.0 - max(dot(N, V), 0.0), 2.5);

      vec3 color = vec3(0.24, 0.34, 0.55) * (0.35 + 0.65 * diff);
      color += vec3(1.0) * spec * 1.1;
      color += vec3(0.55, 0.70, 1.0) * rim * 0.7;
      color += vec3(0.50, 0.62, 0.90) * vFlash * (0.4 + 0.6 * diff + rim);

      float alpha = vAlpha * (0.12 + 0.28 * diff + rim * 0.35 + spec * 0.55);
      gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.95));
    }
  `;

  function createRain() {
    // 低面数 3D 冰锥雨滴（圆锥尖端朝下）
    const base = new THREE.ConeGeometry(0.5, 1, 5, 1);
    base.rotateX(Math.PI);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = base.index;
    geometry.setAttribute('position', base.attributes.position);
    geometry.setAttribute('normal', base.attributes.normal);

    const offsets = new Float32Array(RAIN_COUNT * 3);
    const speeds = new Float32Array(RAIN_COUNT);
    const scales = new Float32Array(RAIN_COUNT);
    const seeds = new Float32Array(RAIN_COUNT);

    for (let i = 0; i < RAIN_COUNT; i++) {
      // 近处更密：z 用幂分布，让大量雨滴靠近相机
      const zRand = Math.pow(Math.random(), 1.75);
      const z = 2 - zRand * 26;

      const spreadX = THREE.MathUtils.clamp(halfW * 2.6, 14, 30);
      offsets[i * 3] = THREE.MathUtils.randFloatSpread(spreadX);
      offsets[i * 3 + 1] = Math.random() * 26;
      offsets[i * 3 + 2] = z;

      speeds[i] = THREE.MathUtils.randFloat(9.0, 15.0);
      scales[i] = THREE.MathUtils.randFloat(0.022, 0.05);
      seeds[i] = Math.random();
    }

    geometry.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3));
    geometry.setAttribute('aSpeed', new THREE.InstancedBufferAttribute(speeds, 1));
    geometry.setAttribute('aScale', new THREE.InstancedBufferAttribute(scales, 1));
    geometry.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    geometry.instanceCount = RAIN_COUNT;

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uWind: { value: new THREE.Vector2(0, 0) },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uMouseActive: { value: 0 },
        uFlash: { value: 0 },
        uHeight: { value: 26 },
        uBottom: { value: -8 },
      },
      vertexShader: rainVertexShader,
      fragmentShader: rainFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    return mesh;
  }

  // ---------- 闪电 ----------
  const ribbonVertexShader = /* glsl */ `
    attribute float aEdge;
    varying float vEdge;
    void main() {
      vEdge = aEdge;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  const ribbonFragmentShader = /* glsl */ `
    uniform vec3 uColor;
    uniform float uOpacity;
    varying float vEdge;
    void main() {
      gl_FragColor = vec4(uColor, uOpacity * (1.0 - vEdge));
    }
  `;

  function makeRibbon(points, width, color, opacity) {
    const positions = [];
    const edges = [];
    const indices = [];

    // 每个点用 4 个顶点横截面，做出"中间亮、边缘透明"的光带
    const cross = [-1, -0.32, 0.32, 1];
    const edgeValues = [1, 0, 0, 1];

    for (let i = 0; i < points.length; i++) {
      const prev = points[Math.max(0, i - 1)];
      const next = points[Math.min(points.length - 1, i + 1)];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const taper = 1 - 0.6 * (i / points.length);
      const w = width * taper;
      const p = points[i];

      for (let k = 0; k < 4; k++) {
        positions.push(p.x + nx * cross[k] * w, p.y + ny * cross[k] * w, p.z ?? 0);
        edges.push(edgeValues[k]);
      }
    }

    for (let i = 0; i < points.length - 1; i++) {
      for (let k = 0; k < 3; k++) {
        const a = i * 4 + k;
        const b = a + 1;
        const c = (i + 1) * 4 + k;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('aEdge', new THREE.Float32BufferAttribute(edges, 1));
    geometry.setIndex(indices);

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: opacity },
      },
      vertexShader: ribbonVertexShader,
      fragmentShader: ribbonFragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    material.userData.baseOpacity = opacity;

    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    return mesh;
  }

  function makeGlow(size, opacity) {
    const material = new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0xcfe2ff,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      opacity,
    });
    material.userData.baseOpacity = opacity;

    const sprite = new THREE.Sprite(material);
    sprite.scale.set(size, size, 1);
    return sprite;
  }

  // 中点位移 + 低频弯曲：生成形态自然、不规则的闪电路径
  function generatePath(x0, y0, x1, y1, displace, iterations = 7) {
    // 整体先做一个随机弯曲的骨架，避免出现笔直的主干
    const bend = (Math.random() - 0.5) * Math.abs(y1 - y0) * 0.35;
    let points = [
      { x: x0, y: y0, z: -7.5 },
      { x: (x0 + x1) / 2 + bend, y: (y0 + y1) / 2, z: -7.5 },
      { x: x1, y: y1, z: -7.5 },
    ];

    let d = displace;
    for (let iter = 0; iter < iterations; iter++) {
      const next = [];
      for (let i = 0; i < points.length - 1; i++) {
        const a = points[i];
        const b = points[i + 1];
        next.push(a);

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);

        if (len > 0.03) {
          const nx = -dy / len;
          const ny = dx / len;
          // 偏移量随线段长度变化，避免规则的等幅锯齿
          const offset = (Math.random() - 0.5) * Math.min(d, len * 1.4);
          next.push({
            x: (a.x + b.x) / 2 + nx * offset,
            y: (a.y + b.y) / 2 + ny * offset,
            z: -7.5 + (Math.random() - 0.5) * 0.32,
          });
        }
      }
      next.push(points[points.length - 1]);
      points = next;
      d *= 0.58;
    }

    return points;
  }

  // 闪电闪烁包络：多次再闪，更接近真实
  function boltEnvelope(age) {
    const p1 = Math.max(0, 1 - age / 0.1);
    const p2 = age > 0.075 ? Math.max(0, 1 - (age - 0.075) / 0.075) : 0;
    const p3 = age > 0.19 ? Math.max(0, 1 - (age - 0.19) / 0.34) : 0;
    return Math.min(1, p1 + 0.72 * p2 + 0.45 * p3);
  }

  // 击地溅射粒子
  function spawnSplash(x, y) {
    const count = 30;
    const positions = new Float32Array(count * 3);
    const velocities = [];

    for (let i = 0; i < count; i++) {
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = 0.6;

      const angle = Math.PI * (0.15 + Math.random() * 0.7);
      const speed = 1.6 + Math.random() * 3.6;
      velocities.push(
        new THREE.Vector3(
          Math.cos(angle) * speed * (Math.random() > 0.5 ? 1 : -1),
          Math.abs(Math.sin(angle)) * speed * 1.5,
          (Math.random() - 0.5) * 0.8
        )
      );
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      size: 0.07 + Math.random() * 0.04,
      map: glowTexture,
      color: 0xcfe4ff,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      sizeAttenuation: true,
    });

    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    scene.add(points);
    splashes.push({ points, velocities, age: 0, life: 0.75 });
  }

  function strike(targetX, _targetY, byUser = false) {
    if (destroyed) return;

    // 落点贴近地面
    const endX = targetX;
    const endY = -3.35 + Math.random() * 0.35;

    // 起点在画面顶部之上的云层底部
    const topY = halfH * 1.9 + 3.0;
    const startX = endX + THREE.MathUtils.randFloat(-2.8, 2.8);
    const points = generatePath(startX, topY, endX, endY, 3.2, 8);

    const group = new THREE.Group();

    // 三层通道：外层辉光 / 中层蓝白 / 内层白炽核心（主通道占绝对主导）
    group.add(makeRibbon(points, 0.3, 0x3355cc, 0.05));
    group.add(makeRibbon(points, 0.1, 0x9fc0ff, 0.22));
    group.add(makeRibbon(points, 0.03, 0xffffff, 0.72));

    // 真实闪电：一条强主通道 + 少量短小、向下的小分支
    const branchCount = Math.random() < 0.3 ? 0 : 1 + Math.floor(Math.random() * 2); // 0~2 条
    const mainAngle = Math.atan2(endY - topY, endX - startX);

    for (let i = 0; i < branchCount; i++) {
      const idx = Math.floor(points.length * THREE.MathUtils.randFloat(0.08, 0.5));
      const origin = points[idx];

      const side = Math.random() > 0.5 ? 1 : -1;
      const angle = mainAngle + side * THREE.MathUtils.randFloat(0.12, 0.45);

      const remaining = Math.max(0.5, origin.y - endY);
      const len = THREE.MathUtils.clamp(
        remaining * THREE.MathUtils.randFloat(0.08, 0.26),
        0.4,
        2.0
      );

      // 分支终点强制朝下，避免横向的"树杈"
      const ex = origin.x + Math.cos(angle) * len;
      const ey = Math.min(origin.y + Math.sin(angle) * len, origin.y - len * 0.4);

      const branch = generatePath(origin.x, origin.y, ex, ey, len * 0.3, 5);

      group.add(makeRibbon(branch, THREE.MathUtils.randFloat(0.018, 0.035), 0xb7d0ff, 0.35));
      group.add(makeRibbon(branch, THREE.MathUtils.randFloat(0.006, 0.012), 0xffffff, 0.55));

      // 偶尔再分出一小截，长度很短，不会形成树状
      if (Math.random() < 0.3) {
        const subIdx = Math.floor(branch.length * THREE.MathUtils.randFloat(0.35, 0.7));
        const subOrigin = branch[subIdx];
        const subAngle =
          angle + (Math.random() > 0.5 ? 1 : -1) * THREE.MathUtils.randFloat(0.2, 0.5);
        const subLen = len * THREE.MathUtils.randFloat(0.25, 0.45);

        const sub = generatePath(
          subOrigin.x,
          subOrigin.y,
          subOrigin.x + Math.cos(subAngle) * subLen,
          Math.min(subOrigin.y + Math.sin(subAngle) * subLen, subOrigin.y - subLen * 0.4),
          subLen * 0.35,
          4
        );
        group.add(makeRibbon(sub, 0.008, 0xffffff, 0.4));
      }
    }

    // 落点光晕 + 云底光晕
    const groundGlow = makeGlow(4.5, 0.35);
    groundGlow.position.set(endX, endY, -7.0);
    group.add(groundGlow);

    const cloudGlow = makeGlow(16, 0.05);
    cloudGlow.position.set(startX, topY - 2, -8.5);
    group.add(cloudGlow);

    // 湿地面积水倒影：镜像复制一份闪电并压暗
    const reflection = group.clone(true);
    reflection.traverse((child) => {
      if (!child.material) return;
      const mat = (child.material = child.material.clone());
      const base = mat.userData.baseOpacity ?? mat.uniforms?.uOpacity?.value ?? mat.opacity ?? 1;
      mat.userData.baseOpacity = base * 0.22;
      if (mat.uniforms?.uOpacity) mat.uniforms.uOpacity.value = base * 0.22;
      if (mat.opacity !== undefined) mat.opacity = base * 0.22;
    });
    reflection.scale.y = -1;
    reflection.position.y = -7.6; // 以地面 y = -3.8 镜像
    group.add(reflection);

    scene.add(group);
    bolts.push({ group, age: 0, life: 0.62 });
    lastStrikeX = endX;

    // 击地溅射粒子
    spawnSplash(endX, endY);

    // 云层与环境受光
    if (clouds) {
      clouds.material.uniforms.uFlashPos.value.set(
        THREE.MathUtils.clamp(startX / 180 + 0.5, 0, 1),
        THREE.MathUtils.clamp((topY + 2 - 8) / 100 + 0.5, 0, 1)
      );
    }
    flashTarget = byUser ? 0.45 : 0.3;
    exposurePulse = byUser ? 0.4 : 0.25;

    // 全屏闪光（双闪）
    const xPct = ((endX / halfW) * 0.5 + 0.5) * 100;
    flashEl.style.background = `radial-gradient(circle at ${xPct.toFixed(1)}% 10%, rgba(225,238,255,0.6), rgba(140,175,255,0.22) 36%, rgba(70,110,210,0.06) 66%, transparent 80%)`;
    if (flashEl.animate) {
      flashEl.animate(
        [
          { opacity: 0 },
          { opacity: 0.5, offset: 0.025 },
          { opacity: 0.12, offset: 0.08 },
          { opacity: 0.42, offset: 0.13 },
          { opacity: 0.06, offset: 0.28 },
          { opacity: 0.22, offset: 0.38 },
          { opacity: 0 },
        ],
        { duration: byUser ? 620 : 900, easing: 'ease-out' }
      );
    } else {
      flashEl.style.opacity = '0.85';
      setTimeout(() => (flashEl.style.opacity = '0'), 220);
    }

    // 近处落雷 → 相机震动
    if (byUser) shakeAmount = 0.06;

    // 雷声：近处炸雷 / 远处闷雷
    if (audioCtx && audioCtx.state === 'running') {
      if (byUser) {
        thunder(0.35 + Math.random() * 0.2, 0.5);
      } else {
        thunder(1.2 + Math.random() * 2.2, THREE.MathUtils.randFloat(0.1, 0.28));
      }
    }
  }

  // ---------- 雷声合成 ----------
  let audioCtx = null;
  let noiseBuffer = null;

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      try {
        audioCtx = new Ctx();
      } catch {
        return;
      }
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  }

  function getNoiseBuffer() {
    if (noiseBuffer || !audioCtx) return noiseBuffer;
    const seconds = 4;
    const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * seconds, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    // 布朗噪声：低频更沉，更像雷声
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.018 * white) / 1.018;
      data[i] = last * 3.6;
    }
    noiseBuffer = buffer;
    return buffer;
  }

  function thunder(delay, intensity) {
    if (!audioCtx) return;
    setTimeout(() => {
      if (!audioCtx || destroyed) return;
      const now = audioCtx.currentTime;
      const buffer = getNoiseBuffer();
      if (!buffer) return;

      const master = audioCtx.createGain();
      master.gain.value = 0.9 * intensity;
      master.connect(audioCtx.destination);

      // 主体：低沉滚雷
      const source = audioCtx.createBufferSource();
      source.buffer = buffer;

      const lowpass = audioCtx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(900, now);
      lowpass.frequency.exponentialRampToValueAtTime(70, now + 3.2);

      const bodyGain = audioCtx.createGain();
      bodyGain.gain.setValueAtTime(0.0001, now);
      bodyGain.gain.exponentialRampToValueAtTime(0.55, now + 0.08);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);

      source.connect(lowpass);
      lowpass.connect(bodyGain);
      bodyGain.connect(master);
      source.start(now);
      source.stop(now + 3.8);

      // 近处炸雷：短促高频爆裂
      if (intensity > 0.6) {
        const crack = audioCtx.createBufferSource();
        crack.buffer = buffer;
        const highpass = audioCtx.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.value = 1200;
        const crackGain = audioCtx.createGain();
        crackGain.gain.setValueAtTime(0.5, now);
        crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        crack.connect(highpass);
        highpass.connect(crackGain);
        crackGain.connect(master);
        crack.start(now, Math.random(), 0.3);
      }

      // 回声：延迟一次的闷响
      const echo = audioCtx.createBufferSource();
      echo.buffer = buffer;
      const echoFilter = audioCtx.createBiquadFilter();
      echoFilter.type = 'lowpass';
      echoFilter.frequency.value = 220;
      const echoGain = audioCtx.createGain();
      echoGain.gain.setValueAtTime(0.0001, now);
      echoGain.gain.setValueAtTime(0.0001, now + 0.5);
      echoGain.gain.exponentialRampToValueAtTime(0.16, now + 0.72);
      echoGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
      echo.connect(echoFilter);
      echoFilter.connect(echoGain);
      echoGain.connect(master);
      echo.start(now + 0.5);
      echo.stop(now + 3.5);
    }, delay * 1000);
  }

  // ---------- 闪光遮罩 ----------
  const flashEl = document.createElement('div');
  flashEl.className = 'hero-lightning-flash';
  flashEl.style.cssText = [
    'position:absolute',
    'inset:0',
    'pointer-events:none',
    'opacity:0',
    'z-index:1',
    'mix-blend-mode:screen',
    'background:radial-gradient(circle at 50% 10%, rgba(225,238,255,0.95), rgba(140,175,255,0.40) 36%, rgba(70,110,210,0.10) 66%, transparent 80%)',
  ].join(';');
  container.appendChild(flashEl);

  // ---------- 坐标转换 ----------
  function screenToWorld(ndcX, ndcY, out) {
    raycaster.setFromCamera(tmpNdc.set(ndcX, ndcY), camera);
    const hit = raycaster.ray.intersectPlane(planeZ0, tmpVector);
    if (hit) out.set(tmpVector.x, tmpVector.y);
    else out.set(ndcX * halfW, ndcY * halfH);
    return out;
  }

  // ---------- 事件 ----------
  function onPointerMove(e) {
    const rect = container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    pointerTargetActive = 1;
  }

  function onPointerLeave() {
    pointerTargetActive = 0;
  }

  function onTouchMove(e) {
    if (!e.touches || e.touches.length === 0) return;
    const t = e.touches[0];
    const rect = container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerNdc.x = ((t.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((t.clientY - rect.top) / rect.height) * 2 + 1;
    pointerTargetActive = 1;
  }

  function onPointerDown(e) {
    if (e.target && e.target.closest && e.target.closest('a, button, input, textarea, select')) return;

    ensureAudio();

    const rect = container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    const world = screenToWorld(ndcX, ndcY, new THREE.Vector2());
    strike(world.x, world.y, true);
  }

  // ---------- 初始化 ----------
  function init() {
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.setClearColor(0x04060c, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    container.appendChild(renderer.domElement);

    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 200);
    camera.position.set(0, 0, 12);
    camera.lookAt(0, 0, 0);
    scene.add(camera);

    updateViewport();

    clouds = createClouds();
    scene.add(clouds);

    ground = createGround();
    scene.add(ground);

    // 雨量体积依赖当前视口宽度
    rain = createRain();
    scene.add(rain);

    // 后期：Bloom 让闪电与雨丝高光产生真实辉光
    composer = new EffectComposer(renderer);
    composer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.25 : 1.75));
    composer.addPass(new RenderPass(scene, camera));

    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      isMobile ? 0.25 : 0.4, // strength
      0.45, // radius
      0.5 // threshold
    );
    composer.addPass(bloomPass);

    // 屏幕玻璃层：雨滴折射、拖痕与雾气
    glassPass = new ShaderPass(GlassShader);
    glassPass.uniforms.uResolution.value.set(width, height);
    composer.addPass(glassPass);

    composer.addPass(new OutputPass());
    composer.setSize(width, height);

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('resize', onResize);

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(onResize);
      resizeObserver.observe(container);
    }

    animate();

    if (!reducedMotion) scheduleAutoStrike();
  }

  function updateViewport() {
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    if (renderer) renderer.setSize(width, height);
    if (composer) {
      composer.setSize(width, height);
      if (bloomPass) bloomPass.setSize(width, height);
    }
    if (camera) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
      halfW = halfH * camera.aspect;

      if (glassPass) {
        glassPass.uniforms.uResolution.value.set(width, height);
      }
    }
  }

  function onResize() {
    if (destroyed) return;
    updateViewport();
  }

  function scheduleAutoStrike() {
    clearTimeout(autoStrikeTimer);
    autoStrikeTimer = window.setTimeout(
      () => {
        if (destroyed) return;
        if (!document.hidden) {
          const x = THREE.MathUtils.randFloat(-halfW * 0.8, halfW * 0.8);
          const y = THREE.MathUtils.randFloat(-halfH * 0.45, halfH * 0.1);
          strike(x, y, false);
        }
        scheduleAutoStrike();
      },
      THREE.MathUtils.randFloat(25000, 45000)
    );
  }

  // ---------- 渲染循环 ----------
  function animate() {
    rafId = requestAnimationFrame(animate);

    const delta = Math.min(clockDelta(), 0.05);
    elapsed += delta;

    // 指针 → 世界坐标
    screenToWorld(pointerNdc.x, pointerNdc.y, pointerWorld);
    smoothPointerWorld.x += (pointerWorld.x - smoothPointerWorld.x) * 0.1;
    smoothPointerWorld.y += (pointerWorld.y - smoothPointerWorld.y) * 0.1;
    pointerActive += (pointerTargetActive - pointerActive) * 0.05;

    // 闪光强度衰减
    flashLevel += (flashTarget - flashLevel) * Math.min(1, delta * 22);
    flashTarget *= Math.max(0, 1 - delta * 2.2);

    // 爆闪：短暂抬高整体曝光
    exposurePulse *= Math.max(0, 1 - delta * 4.5);
    if (renderer) renderer.toneMappingExposure = 1.35 + exposurePulse * 0.25;

    if (clouds) {
      clouds.material.uniforms.uTime.value = elapsed;
      clouds.material.uniforms.uFlash.value = flashLevel;
    }

    if (ground) {
      const g = ground.material.uniforms;
      g.uTime.value = elapsed;
      g.uFlash.value = flashLevel;
      g.uFlashX.value = lastStrikeX;
    }

    if (glassPass) {
      glassPass.uniforms.uTime.value = elapsed;
    }

    if (rain) {
      const u = rain.material.uniforms;
      u.uTime.value = elapsed;
      u.uMouse.value.set(smoothPointerWorld.x, smoothPointerWorld.y);
      u.uMouseActive.value = pointerActive;
      u.uWind.value.set(
        0.14 + smoothPointerWorld.x * 0.05 + Math.sin(elapsed * 0.18) * 0.1,
        0.02 + Math.cos(elapsed * 0.15) * 0.05
      );
      u.uFlash.value = flashLevel * 0.3;
    }

    // 相机：视差 + 震动
    if (camera) {
      const shakeX = (Math.random() - 0.5) * shakeAmount;
      const shakeY = (Math.random() - 0.5) * shakeAmount;
      shakeAmount *= Math.max(0, 1 - delta * 6);

      camera.position.x = smoothPointerWorld.x * 0.035 + shakeX;
      camera.position.y = smoothPointerWorld.y * 0.03 + shakeY;
      camera.position.z = 12 + Math.sin(elapsed * 0.7) * 0.02;
      camera.lookAt(0, 0, 0);
    }

    // 闪电淡出
    for (let i = bolts.length - 1; i >= 0; i--) {
      const bolt = bolts[i];
      bolt.age += delta;
      const fade = boltEnvelope(bolt.age);

      bolt.group.traverse((child) => {
        const mat = child.material;
        if (mat && mat.uniforms && mat.uniforms.uOpacity !== undefined) {
          mat.uniforms.uOpacity.value = (mat.userData.baseOpacity ?? 1) * fade;
        } else if (mat && mat.transparent) {
          mat.opacity = (mat.userData.baseOpacity ?? 1) * fade;
        }
      });

      if (bolt.age >= bolt.life) {
        scene.remove(bolt.group);
        bolt.group.traverse((child) => {
          if (child.geometry) child.geometry.dispose();
          if (child.material) child.material.dispose();
        });
        bolts.splice(i, 1);
      }
    }

    // 溅射粒子
    for (let i = splashes.length - 1; i >= 0; i--) {
      const splash = splashes[i];
      splash.age += delta;

      const attr = splash.points.geometry.attributes.position;
      for (let j = 0; j < splash.velocities.length; j++) {
        const v = splash.velocities[j];
        v.y -= 9.8 * delta;
        attr.array[j * 3] += v.x * delta;
        attr.array[j * 3 + 1] += v.y * delta;
        attr.array[j * 3 + 2] += v.z * delta;
      }
      attr.needsUpdate = true;

      splash.points.material.opacity = Math.max(0, 1 - splash.age / splash.life) * 0.4;

      if (splash.age >= splash.life) {
        scene.remove(splash.points);
        splash.points.geometry.dispose();
        splash.points.material.dispose();
        splashes.splice(i, 1);
      }
    }

    if (composer) composer.render(delta);
  }

  // ---------- 时钟 ----------
  let lastTimestamp = 0;
  function clockDelta() {
    const now = performance.now();
    const delta = lastTimestamp ? (now - lastTimestamp) / 1000 : 0.016;
    lastTimestamp = now;
    return delta;
  }

  // ---------- 销毁 ----------
  function destroy() {
    destroyed = true;
    cancelAnimationFrame(rafId);
    clearTimeout(autoStrikeTimer);

    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerdown', onPointerDown);
    document.removeEventListener('pointerleave', onPointerLeave);
    window.removeEventListener('touchmove', onTouchMove);
    window.removeEventListener('resize', onResize);

    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }

    bolts.forEach((bolt) => {
      bolt.group.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
    });
    bolts.length = 0;

    splashes.forEach((splash) => {
      if (scene) scene.remove(splash.points);
      splash.points.geometry.dispose();
      splash.points.material.dispose();
    });
    splashes.length = 0;

    if (rain) {
      rain.geometry.dispose();
      rain.material.dispose();
      rain = null;
    }

    if (clouds) {
      clouds.geometry.dispose();
      clouds.material.dispose();
      clouds = null;
    }

    if (ground) {
      ground.geometry.dispose();
      ground.material.dispose();
      ground = null;
    }

    glowTexture.dispose();

    if (composer) {
      composer.dispose();
      composer = null;
    }

    if (renderer) {
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      renderer = null;
    }

    if (flashEl.parentNode) flashEl.parentNode.removeChild(flashEl);

    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
  }

  try {
    init();
  } catch (err) {
    console.warn('[hero-scene] WebGL 初始化失败:', err);
    return () => {};
  }

  return destroy;
}
