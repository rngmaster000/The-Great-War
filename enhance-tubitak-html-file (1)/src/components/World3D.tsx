import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CLASSES, CLASS_POS, BUILD_SLOTS } from '../data/lessons';

export interface MoveVec { x: number; y: number; jump: boolean }

interface Props {
  built: string[];
  placed: Record<string, Record<number, string>>;
  look: { shirt: string; pants: string; hair: string; skin: string; guideColor: string };
  paused: boolean;
  moveRef: React.MutableRefObject<MoveVec>;
  onInteract: (classId: string) => void;
  onNearChange: (classId: string | null) => void;
}

const BLOCK_COLORS: Record<string, number> = {
  tugla: 0xff9a62, cam: 0x7fd4ff, kapi: 0xb07a4a, kiremit: 0xff6b6b,
};

// ---------- Sokak ızgarası ----------
const ROAD_W = 5;          // yol genişliği
const WALK_W = 1.3;        // kaldırım genişliği
const VROADS = [-13, 0, 13];   // dikey yol merkezleri (x)
const HROADS = [-7, 7];        // yatay yol merkezleri (z)
const WORLD = 95;              // zemin boyutu
const LIMIT = 33;              // oyuncu sınırı

function seededRand(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

function drawStar(g: CanvasRenderingContext2D, cx: number, cy: number, spikes: number, outerR: number, innerR: number) {
  let rot = -Math.PI / 2;
  const step = Math.PI / spikes;
  g.beginPath();
  g.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    g.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    g.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  g.closePath(); g.fill();
}

function makeFlagTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 300; c.height = 200;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e30a17'; g.fillRect(0, 0, 300, 200);
  g.fillStyle = '#ffffff';
  g.beginPath(); g.arc(118, 100, 56, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e30a17';
  g.beginPath(); g.arc(134, 100, 46, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff';
  drawStar(g, 188, 100, 5, 27, 11);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSignTexture(text: string, sub: string, bg: string, fg = '#fff'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const g = c.getContext('2d')!;
  g.fillStyle = bg;
  g.beginPath(); g.roundRect(6, 6, 500, 148, 26); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 8; g.stroke();
  g.fillStyle = fg; g.textAlign = 'center';
  g.font = '900 52px Nunito, sans-serif';
  g.fillText(text, 256, sub ? 74 : 100);
  if (sub) {
    g.font = '800 30px Nunito, sans-serif';
    g.fillStyle = 'rgba(255,255,255,.92)';
    g.fillText(sub, 256, 122);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStreetSignTexture(text: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  g.beginPath(); g.roundRect(4, 4, 504, 120, 18); g.fill();
  g.strokeStyle = '#22304a'; g.lineWidth = 7; g.stroke();
  g.fillStyle = '#22304a'; g.textAlign = 'center';
  g.font = '900 48px Nunito, sans-serif';
  g.fillText(text, 256, 82);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStripeTexture(a: string, b: string, n = 8): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 32;
  const g = c.getContext('2d')!;
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect((i * 128) / n, 0, 128 / n, 32); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function World3D({ built, placed, look, paused, moveRef, onInteract, onNearChange }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ built, placed, look, paused, onInteract, onNearChange });
  stateRef.current = { built, placed, look, paused, onInteract, onNearChange };
  const rebuildRef = useRef<((b: string[], p: Record<string, Record<number, string>>) => void) | null>(null);
  const lookRef = useRef<((lk: Props['look']) => void) | null>(null);

  useEffect(() => {
    const mount = mountRef.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdff3ff);
    scene.fog = new THREE.Fog(0xdff3ff, 75, 165);

    const camera = new THREE.PerspectiveCamera(55, mount.clientWidth / mount.clientHeight, 0.1, 400);

    // ----- gradyan gökyüzü kubbesi -----
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x2f7fd0) },
        midColor: { value: new THREE.Color(0x8fd0f5) },
        botColor: { value: new THREE.Color(0xeaf8ff) },
      },
      vertexShader: 'varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: [
        'uniform vec3 topColor; uniform vec3 midColor; uniform vec3 botColor; varying vec3 vPos;',
        'void main(){',
        '  float h = normalize(vPos).y;',
        '  vec3 c = h > 0.18 ? mix(midColor, topColor, pow((h - 0.18) / 0.82, 0.75)) : mix(botColor, midColor, pow(max(h, 0.0) / 0.18, 0.9));',
        '  gl_FragColor = vec4(c, 1.0);',
        '}',
      ].join('\n'),
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(240, 32, 20), skyMat);
    scene.add(sky);

    // ----- güneş diski -----
    const sunCanvas = document.createElement('canvas');
    sunCanvas.width = sunCanvas.height = 128;
    {
      const g = sunCanvas.getContext('2d')!;
      const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
      grd.addColorStop(0, 'rgba(255,255,245,1)');
      grd.addColorStop(0.25, 'rgba(255,246,200,0.95)');
      grd.addColorStop(0.55, 'rgba(255,236,170,0.35)');
      grd.addColorStop(1, 'rgba(255,236,170,0)');
      g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    }
    const sunTex = new THREE.CanvasTexture(sunCanvas);
    sunTex.colorSpace = THREE.SRGBColorSpace;
    const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, transparent: true, depthWrite: false, fog: false }));
    sunSprite.position.set(95, 120, 70);
    sunSprite.scale.set(70, 70, 1);
    scene.add(sunSprite);

    // ----- ışıklandırma -----
    scene.add(new THREE.HemisphereLight(0xdcf1ff, 0x6fae5a, 0.85));
    scene.add(new THREE.AmbientLight(0xffffff, 0.22));
    const sun = new THREE.DirectionalLight(0xfff4e0, 2.15);
    sun.position.set(30, 46, 20);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -46; sun.shadow.camera.right = 46;
    sun.shadow.camera.top = 46; sun.shadow.camera.bottom = -46;
    sun.shadow.camera.far = 160;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.025;
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0xbfe0ff, 0.35);
    fill.position.set(-25, 18, -30);
    scene.add(fill);

    const colliders: { x: number; z: number; r: number }[] = [];
    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(o: T): T => { disposables.push(o); return o; };
    const rnd = seededRand(7);
    const flagTex = makeFlagTexture();
    const std = (color: number, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
      track(new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...opts }));
    const box = (w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0, shadow = true) => {
      const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
      m.position.set(x, y, z);
      m.castShadow = shadow; m.receiveShadow = shadow;
      return m;
    };
    const cyl = (rt: number, rb: number, h: number, seg: number, mat: THREE.Material, x = 0, y = 0, z = 0) => {
      const m = new THREE.Mesh(track(new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
      m.position.set(x, y, z); m.castShadow = true;
      return m;
    };
    const addCollider = (x: number, z: number, r: number) => colliders.push({ x, z, r });

    // ----- prosedürel dokular (dış dosya yok) -----
    const noiseTex = (base: string, spots: string[], repeat: number, count = 1400, size = 128) => {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d')!;
      g.fillStyle = base; g.fillRect(0, 0, size, size);
      for (let i = 0; i < count; i++) {
        g.fillStyle = spots[Math.floor(rnd() * spots.length)];
        g.globalAlpha = 0.18 + rnd() * 0.45;
        const r = 0.8 + rnd() * 2.6;
        g.beginPath(); g.arc(rnd() * size, rnd() * size, r, 0, Math.PI * 2); g.fill();
      }
      g.globalAlpha = 1;
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeat, repeat);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      return track(t);
    };
    const grassTex = noiseTex('#79c268', ['#8ed37a', '#63ad55', '#a5dd8d', '#5aa04e'], 26, 2600);
    const asphaltTex = noiseTex('#5b6370', ['#6b7480', '#4e5661', '#767f8c', '#454d57'], 14, 2200);
    const walkTex = noiseTex('#dcd6c8', ['#e8e2d4', '#cfc8b8', '#f0eadc', '#c6bfaf'], 10, 1100);
    const wallTex = noiseTex('#ffffff', ['#f2f2f2', '#e8e8e8', '#fafafa'], 3, 700);

    // ortak malzemeler
    const roadMat = std(0xffffff, { roughness: 0.95, map: asphaltTex });
    const walkMat = std(0xffffff, { roughness: 1, map: walkTex });
    const curbMat = std(0xbdb6a6, { roughness: 1 });
    const lineMat = std(0xfff6d8, { roughness: 1 });
    const railMat = std(0x8a93a3, { metalness: 0.4, roughness: 0.5 });
    const winMat = std(0xbfe8ff, { emissive: 0x9fd8ff, emissiveIntensity: 0.22, roughness: 0.3 });
    const frameMat = std(0xffffff, { roughness: 0.7 });
    const woodMat = std(0x8a5a3b, { roughness: 1 });
    const trunkMat = std(0x7a5236, { roughness: 1 });

    // ================= ZEMİN =================
    const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(WORLD, WORLD)), std(0xffffff, { roughness: 1, map: grassTex }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // ================= UZAK TEPELER (ufuk derinliği) =================
    const hillMats = [
      std(0x6fae7a, { roughness: 1, flatShading: true }),
      std(0x82bd8c, { roughness: 1, flatShading: true }),
      std(0x5f9e6e, { roughness: 1, flatShading: true }),
    ];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + rnd() * 0.25;
      const dist = 108 + rnd() * 40;
      const r = 18 + rnd() * 18;
      const h = 10 + rnd() * 14;
      const hill = new THREE.Mesh(
        track(new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
        hillMats[i % 3]
      );
      hill.position.set(Math.cos(a) * dist, -r * 0.4, Math.sin(a) * dist);
      hill.scale.y = h / r;
      scene.add(hill);
    }

    // ================= YOLLAR + KALDIRIMLAR =================
    for (const x of VROADS) {
      const road = box(ROAD_W, 0.06, WORLD, roadMat, x, 0.03, 0, false);
      road.receiveShadow = true;
      scene.add(road);
      for (const side of [-1, 1]) {
        const wx = x + side * (ROAD_W / 2 + WALK_W / 2);
        const walk = box(WALK_W, 0.14, WORLD, walkMat, wx, 0.07, 0, false);
        walk.receiveShadow = true;
        scene.add(walk);
        const curb = box(0.16, 0.2, WORLD, curbMat, x + side * (ROAD_W / 2 + 0.08), 0.1, 0, false);
        scene.add(curb);
      }
      // orta çizgi
      for (let z = -WORLD / 2 + 3; z < WORLD / 2; z += 4.5) {
        if (HROADS.some((hz) => Math.abs(z - hz) < 4)) continue;
        scene.add(box(0.2, 0.02, 2.0, lineMat, x, 0.07, z, false));
      }
    }
    for (const z of HROADS) {
      const road = box(WORLD, 0.06, ROAD_W, roadMat, 0, 0.03, z, false);
      road.receiveShadow = true;
      scene.add(road);
      for (const side of [-1, 1]) {
        const wz = z + side * (ROAD_W / 2 + WALK_W / 2);
        const walk = box(WORLD, 0.14, WALK_W, walkMat, 0, 0.07, wz, false);
        walk.receiveShadow = true;
        scene.add(walk);
        const curb = box(WORLD, 0.2, 0.16, curbMat, 0, 0.1, z + side * (ROAD_W / 2 + 0.08), false);
        scene.add(curb);
      }
      for (let x = -WORLD / 2 + 3; x < WORLD / 2; x += 4.5) {
        if (VROADS.some((vx) => Math.abs(x - vx) < 4)) continue;
        scene.add(box(2.0, 0.02, 0.2, lineMat, x, 0.07, z, false));
      }
    }
    // yaya geçitleri (kavşaklar)
    for (const vx of VROADS) {
      for (const hz of HROADS) {
        for (let i = -2; i <= 2; i++) {
          scene.add(box(0.5, 0.02, ROAD_W - 0.6, lineMat, vx + i * 0.95, 0.075, hz, false));
          scene.add(box(ROAD_W - 0.6, 0.02, 0.5, lineMat, vx, 0.075, hz + i * 0.95, false));
        }
      }
    }

    // ================= APARTMAN MODELİ (geliştirilmiş) =================
    const aptColors = [0xf7e8c9, 0xcfe8f7, 0xf7d6d6, 0xd6f0e0, 0xe6ddf5, 0xfdf3d8, 0xf3e2d0];
    const roofColors = [0xb5654a, 0x9e5a44, 0xc2704f, 0x8f5a46];
    const shutterMat = std(0x6f8fa8, { roughness: 0.8 });
    const acMat = std(0xe8eef4, { roughness: 0.6, metalness: 0.2 });

    function makeApartment(x: number, z: number, rotY: number, colorIdx: number, floors: number) {
      const g = new THREE.Group();
      const w = 6.4 + rnd() * 1.2;
      const d = 4.6;
      const fh = 2.5;
      const h = floors * fh;
      const wallColor = aptColors[colorIdx % aptColors.length];

      g.add(box(w, h, d, std(wallColor, { roughness: 0.95, map: wallTex }), 0, h / 2, 0));
      // kat ayırıcı bantlar
      for (let f = 1; f < floors; f++) {
        g.add(box(w + 0.08, 0.1, d + 0.08, std(0xffffff, { roughness: 0.9 }), 0, f * fh, 0, false));
      }
      // kiremit çatı (iki eğimli)
      const roofH = 1.7;
      for (const half of [1, -1]) {
        const slope = box(w + 0.9, 0.16, d * 0.62, std(roofColors[Math.floor(rnd() * roofColors.length)], { roughness: 0.9, flatShading: true }), 0, h + roofH / 2, half * d * 0.26);
        slope.rotation.x = half * 0.52;
        g.add(slope);
      }
      g.add(box(w + 0.9, 0.14, 0.3, std(0x8f5a46, { roughness: 0.9 }), 0, h + roofH, 0));
      // çatı anteni
      g.add(cyl(0.03, 0.03, 1.1, 5, railMat, w * 0.28, h + roofH + 0.5, 0));
      for (let i = 0; i < 3; i++) g.add(box(0.6 - i * 0.12, 0.03, 0.03, railMat, w * 0.28, h + roofH + 0.3 + i * 0.25, 0, false));
      // uydu anteni
      const dish = new THREE.Mesh(track(new THREE.SphereGeometry(0.34, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.6)), acMat);
      dish.position.set(-w * 0.3, h + roofH + 0.35, 0.2);
      dish.rotation.x = -0.9;
      g.add(dish);

      // pencereler, panjurlar, balkonlar, klimalar
      const cols = Math.max(2, Math.floor(w / 1.9));
      for (let f = 0; f < floors; f++) {
        for (let c = 0; c < cols; c++) {
          const wx = -w / 2 + (w / cols) * (c + 0.5);
          const wy = 1.5 + f * fh;
          // çerçeve + cam
          g.add(box(1.12, 1.32, 0.06, frameMat, wx, wy, d / 2 + 0.02, false));
          g.add(box(0.96, 1.16, 0.08, winMat, wx, wy, d / 2 + 0.06, false));
          g.add(box(0.05, 1.16, 0.1, frameMat, wx, wy, d / 2 + 0.08, false));
          // panjur (yanlarda)
          if (rnd() > 0.45) {
            g.add(box(0.26, 1.2, 0.07, shutterMat, wx - 0.72, wy, d / 2 + 0.05, false));
            g.add(box(0.26, 1.2, 0.07, shutterMat, wx + 0.72, wy, d / 2 + 0.05, false));
          }
          // balkon
          if (f > 0 && c % 2 === 0) {
            g.add(box(1.6, 0.12, 0.8, std(0xe8e2d4, { roughness: 0.9 }), wx, wy - 0.78, d / 2 + 0.42));
            // parmaklık
            for (let i = 0; i < 7; i++) {
              g.add(box(0.05, 0.55, 0.05, railMat, wx - 0.72 + i * 0.24, wy - 0.45, d / 2 + 0.8, false));
            }
            g.add(box(1.6, 0.06, 0.06, railMat, wx, wy - 0.18, d / 2 + 0.8, false));
            g.add(box(0.06, 0.55, 0.8, railMat, wx - 0.78, wy - 0.45, d / 2 + 0.42, false));
            g.add(box(0.06, 0.55, 0.8, railMat, wx + 0.78, wy - 0.45, d / 2 + 0.42, false));
            // balkon saksısı
            const pot = cyl(0.13, 0.1, 0.2, 8, std(0xc2704f, { roughness: 0.9 }), wx + 0.5, wy - 0.62, d / 2 + 0.72);
            g.add(pot);
            const flower = new THREE.Mesh(track(new THREE.SphereGeometry(0.14, 8, 6)), std(rnd() > 0.5 ? 0xff8fb1 : 0xffd166, { roughness: 0.7 }));
            flower.position.set(wx + 0.5, wy - 0.46, d / 2 + 0.72);
            g.add(flower);
          }
          // klima ünitesi
          if (f > 0 && rnd() > 0.72) {
            g.add(box(0.62, 0.42, 0.3, acMat, wx + 0.9, wy + 0.5, d / 2 + 0.18));
          }
        }
      }
      // giriş: merdiven + saçak + kapı + numara
      for (let s = 0; s < 3; s++) {
        g.add(box(1.9 - s * 0.0, 0.16, 0.42, std(0xd8d2c4, { roughness: 1 }), 0, 0.08 + s * 0.16, d / 2 + 0.85 - s * 0.4));
      }
      g.add(box(1.5, 0.12, 0.9, std(0xb5654a, { roughness: 0.9 }), 0, 2.35, d / 2 + 0.42));
      g.add(box(1.1, 1.95, 0.1, std(0x6e4527, { roughness: 0.8 }), 0, 0.98, d / 2 + 0.05));
      g.add(box(0.08, 0.08, 0.06, railMat, 0.38, 1.0, d / 2 + 0.12, false));
      const num = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.5, 0.3)),
        track(new THREE.MeshBasicMaterial({ map: makeStreetSignTexture(String(1 + Math.floor(rnd() * 40))), transparent: true }))
      );
      num.position.set(0.85, 2.05, d / 2 + 0.06);
      g.add(num);
      // çamaşır ipi (bazı balkonlarda)
      if (rnd() > 0.6) {
        g.add(box(1.4, 0.02, 0.02, std(0xeeeeee, { roughness: 1 }), 0, h - 0.4, d / 2 + 0.9, false));
        for (let i = 0; i < 3; i++) {
          g.add(box(0.3, 0.4, 0.02, std([0xff8fb1, 0x5aa9e6, 0xffd166][i], { roughness: 0.9 }), -0.45 + i * 0.45, h - 0.62, d / 2 + 0.9, false));
        }
      }
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      scene.add(g);
      addCollider(x, z, Math.max(w, d) * 0.6);
    }

    // ================= DÜKKÂN MODELİ =================
    interface ShopOpts { w?: number; d?: number; color: number; roof: number; name: string; sub: string; sign: string; awning?: [string, string]; }
    function makeShop(x: number, z: number, rotY: number, o: ShopOpts) {
      const g = new THREE.Group();
      const w = o.w ?? 5.2, d = o.d ?? 4.0, h = 3.0;
      g.add(box(w, h, d, std(o.color, { roughness: 0.95 }), 0, h / 2, 0));
      g.add(box(w + 0.5, 0.25, d + 0.5, std(o.roof, { roughness: 0.9 }), 0, h + 0.12, 0));
      // vitrin + kapı
      g.add(box(w * 0.6, 1.35, 0.08, winMat, -w * 0.16, 1.2, d / 2 + 0.03, false));
      g.add(box(w * 0.6 + 0.14, 1.5, 0.05, frameMat, -w * 0.16, 1.2, d / 2 + 0.01, false));
      g.add(box(0.95, 1.95, 0.09, std(0x3b82c4, { roughness: 0.7 }), w * 0.32, 0.98, d / 2 + 0.04));
      // tente
      if (o.awning) {
        const tex = makeStripeTexture(o.awning[0], o.awning[1]);
        const awn = new THREE.Mesh(
          track(new THREE.BoxGeometry(w + 0.3, 0.08, 1.5)),
          track(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }))
        );
        awn.position.set(0, 2.4, d / 2 + 0.7);
        awn.rotation.x = 0.34;
        awn.castShadow = true;
        g.add(awn);
      }
      // tabela
      const sign = new THREE.Mesh(
        track(new THREE.PlaneGeometry(Math.min(w + 0.4, 4.6), 1.05)),
        track(new THREE.MeshBasicMaterial({ map: makeSignTexture(o.name, o.sub, o.sign), transparent: true, side: THREE.DoubleSide }))
      );
      sign.position.set(0, h + 0.85, d / 2 + 0.12);
      g.add(sign);
      g.add(box(0.08, 0.7, 0.08, railMat, -w * 0.35, h + 0.4, d / 2 + 0.1, false));
      g.add(box(0.08, 0.7, 0.08, railMat, w * 0.35, h + 0.4, d / 2 + 0.1, false));
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      scene.add(g);
      addCollider(x, z, Math.max(w, d) * 0.6);
      return g;
    }

    // ---- apartman yerleşimi ----
    makeApartment(-6.5, -14, 0, 0, 4);
    makeApartment(-6.5, -23, Math.PI, 1, 5);
    makeApartment(6.5, -13.5, 0, 2, 4);
    makeApartment(-6.5, 14, Math.PI, 3, 5);
    makeApartment(6.5, 22, 0, 4, 4);
    makeApartment(-26, -22, Math.PI / 2, 5, 5);
    makeApartment(-26, 14, Math.PI / 2, 6, 4);
    makeApartment(-26, 23, Math.PI / 2, 1, 5);
    makeApartment(26, -22, -Math.PI / 2, 2, 4);
    makeApartment(26, 14, -Math.PI / 2, 0, 5);
    makeApartment(26, 23, -Math.PI / 2, 3, 4);
    makeApartment(19, 29, Math.PI, 4, 4);

    // ---- dükkânlar ----
    // bakkal (merkez batı adası)
    const bakkal = makeShop(-6.5, 0, Math.PI / 2, {
      color: 0xfdf6e3, roof: 0xb5654a, name: 'BAKKAL', sub: 'her şey var!', sign: '#e30a17', awning: ['#e30a17', '#ffffff'],
    });
    // dışarıda meyve kasaları
    for (let i = 0; i < 3; i++) {
      const crate = box(0.7, 0.35, 0.5, std(0xc9a06a, { roughness: 1 }), -0.9 + i * 0.85, 0.18, 2.5);
      bakkal.add(crate);
      for (let j = 0; j < 5; j++) {
        const fruit = new THREE.Mesh(track(new THREE.SphereGeometry(0.09, 7, 6)), std([0xff7a45, 0xffd166, 0x3ec9a7][i], { roughness: 0.6 }));
        fruit.position.set(-0.9 + i * 0.85 + (j % 3) * 0.18 - 0.18, 0.4, 2.5 + Math.floor(j / 3) * 0.16 - 0.08);
        bakkal.add(fruit);
      }
    }
    // fırın (güney batı)
    makeShop(-6.5, 22, Math.PI, {
      color: 0xf7e8c9, roof: 0x9e5a44, name: 'FIRIN', sub: 'sıcak ekmek', sign: '#c2704f', awning: ['#f2b134', '#ffffff'],
    });
    // eczane (güney doğu)
    const eczane = makeShop(6.5, 13, 0, {
      color: 0xe4fbf3, roof: 0x24a98a, name: 'ECZANE', sub: 'nöbetçi', sign: '#24a98a',
    });
    // yeşil çapraz
    const crossMat = std(0x24a98a, { emissive: 0x24a98a, emissiveIntensity: 0.25, roughness: 0.6 });
    eczane.add(box(0.22, 0.8, 0.06, crossMat, 1.8, 2.5, 2.06, false));
    eczane.add(box(0.8, 0.22, 0.06, crossMat, 1.8, 2.5, 2.06, false));
    // berber (kuzey doğu)
    makeShop(6.5, -22, 0, {
      color: 0xe6ddf5, roof: 0x7c6cf0, name: 'BERBER', sub: 'tıraş 30₺', sign: '#7c6cf0', awning: ['#7c6cf0', '#ffffff'],
    });
    // muhtarlık (doğu dış)
    makeShop(26, 3, -Math.PI / 2, {
      color: 0xfff6dd, roof: 0xf2b134, name: 'MUHTARLIK', sub: 'mahalle evi', sign: '#f2b134',
    });

    // ================= ÇAY BAHÇESİ =================
    {
      const g = new THREE.Group();
      const sign = new THREE.Mesh(
        track(new THREE.PlaneGeometry(3.4, 1.05)),
        track(new THREE.MeshBasicMaterial({ map: makeSignTexture('ÇAY BAHÇESİ', 'çay 5 lira!', '#24a98a'), transparent: true, side: THREE.DoubleSide }))
      );
      sign.position.set(0, 2.5, 0);
      g.add(sign);
      g.add(cyl(0.07, 0.07, 2.1, 6, woodMat, 0, 1.05, 0));
      const tableMat = std(0xffffff, { roughness: 0.6 });
      const chairMat = std(0x5aa9e6, { roughness: 0.8 });
      const spots: [number, number][] = [[-2.2, 0.6], [0.4, -1.2], [2.4, 0.8], [-0.6, 2.2], [2.6, -1.8]];
      for (const [tx, tz] of spots) {
        g.add(cyl(0.55, 0.55, 0.07, 14, tableMat, tx, 0.75, tz));
        g.add(cyl(0.06, 0.06, 0.75, 6, railMat, tx, 0.37, tz));
        // çay bardağı + kaşık
        g.add(cyl(0.07, 0.05, 0.14, 8, std(0xe30a17, { roughness: 0.4 }), tx + 0.15, 0.86, tz));
        g.add(box(0.16, 0.02, 0.03, railMat, tx + 0.15, 0.95, tz, false));
        for (const [cx, cz] of [[tx + 0.85, tz], [tx - 0.85, tz]] as [number, number][]) {
          const chair = box(0.42, 0.42, 0.42, chairMat, cx, 0.21, cz);
          g.add(chair);
          g.add(box(0.42, 0.4, 0.06, chairMat, cx, 0.6, cz - 0.18));
        }
        addCollider(6.5 + tx, 0 + tz, 0.45);
      }
      // şemsiyeler
      for (const [ux, uz] of [[-1.2, 1.4], [2.0, -0.4]] as [number, number][]) {
        g.add(cyl(0.05, 0.05, 2.2, 6, railMat, ux, 1.1, uz));
        const umb = new THREE.Mesh(track(new THREE.ConeGeometry(1.25, 0.55, 10)), std(0x24a98a, { roughness: 0.8, flatShading: true }));
        umb.position.set(ux, 2.35, uz);
        umb.castShadow = true;
        g.add(umb);
      }
      g.position.set(6.5, 0, 0);
      scene.add(g);
    }

    // ================= SİMİT ARABASI =================
    {
      const g = new THREE.Group();
      g.add(box(1.9, 0.9, 1.1, std(0xe30a17, { roughness: 0.6 }), 0, 0.85, 0));
      g.add(box(1.8, 0.55, 1.0, std(0xbfe8ff, { roughness: 0.2, metalness: 0.1 }), 0, 1.55, 0));
      const simitMat = std(0xd9a05b, { roughness: 0.8 });
      for (let i = 0; i < 6; i++) {
        const simit = new THREE.Mesh(track(new THREE.TorusGeometry(0.11, 0.05, 8, 14)), simitMat);
        simit.position.set(-0.6 + (i % 3) * 0.6, 1.62, -0.25 + Math.floor(i / 3) * 0.5);
        simit.rotation.x = Math.PI / 2;
        g.add(simit);
      }
      const umb = new THREE.Mesh(track(new THREE.ConeGeometry(1.5, 0.7, 10)), std(0xe30a17, { roughness: 0.8, flatShading: true }));
      umb.position.y = 2.5; umb.castShadow = true;
      g.add(umb);
      g.add(cyl(0.05, 0.05, 1.6, 6, railMat, 0, 1.9, 0));
      for (const wx of [-0.7, 0.7]) {
        const wheel = cyl(0.32, 0.32, 0.1, 12, std(0x22304a, { roughness: 0.8 }), wx, 0.32, 0);
        wheel.rotation.z = Math.PI / 2;
        g.add(wheel);
      }
      const sign = new THREE.Mesh(
        track(new THREE.PlaneGeometry(1.7, 0.55)),
        track(new THREE.MeshBasicMaterial({ map: makeSignTexture('SİMİT', '', '#e30a17'), transparent: true, side: THREE.DoubleSide }))
      );
      sign.position.set(0, 1.05, 0.57);
      g.add(sign);
      g.position.set(-6.5, 0, -18);
      g.rotation.y = Math.PI / 2;
      scene.add(g);
      addCollider(-6.5, -18, 1.1);
    }

    // ================= MESCİT + MİNARE =================
    {
      const g = new THREE.Group();
      g.add(box(5, 3.2, 5, std(0xf3ead8, { roughness: 0.95 }), 0, 1.6, 0));
      const dome = new THREE.Mesh(track(new THREE.SphereGeometry(2.6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2)), std(0x3f9142, { roughness: 0.6 }));
      dome.position.y = 3.2; dome.castShadow = true;
      g.add(dome);
      g.add(cyl(0.55, 0.75, 13, 10, std(0xf3ead8, { roughness: 0.9 }), 3.4, 6.5, 0));
      g.add(cyl(1.05, 0.85, 0.5, 10, std(0x3f9142, { roughness: 0.7 }), 3.4, 10.2, 0));
      const cone = new THREE.Mesh(track(new THREE.ConeGeometry(0.7, 2.4, 10)), std(0x3f9142, { roughness: 0.7, flatShading: true }));
      cone.position.set(3.4, 11.7, 0); cone.castShadow = true;
      g.add(cone);
      // hilal
      const crescent = new THREE.Mesh(track(new THREE.TorusGeometry(0.16, 0.05, 6, 12, Math.PI * 1.4)), std(0xffd166, { metalness: 0.6, roughness: 0.3 }));
      crescent.position.set(3.4, 13.1, 0);
      g.add(crescent);
      // giriş
      g.add(box(1.3, 2.0, 0.12, std(0x6e4527, { roughness: 0.8 }), 0, 1.0, 2.52));
      for (const wx of [-1.5, 1.5]) {
        g.add(box(0.7, 1.1, 0.1, winMat, wx, 1.9, 2.52, false));
      }
      g.position.set(6.5, 0, -27);
      scene.add(g);
      addCollider(6.5, -27, 3.2);
    }

    // ================= OYUN PARKı =================
    {
      const g = new THREE.Group();
      // kaydırak
      const slide = box(0.7, 0.1, 3.2, std(0xff8a5c, { roughness: 0.6 }), -2, 1.0, 0);
      slide.rotation.x = -0.5;
      g.add(slide);
      const ladder = box(0.6, 1.8, 0.08, std(0x5aa9e6, { roughness: 0.6 }), -2, 0.9, 1.7);
      ladder.rotation.x = 0.25;
      g.add(ladder);
      // salıncak
      const swMat = std(0x3ec9a7, { roughness: 0.6 });
      for (const fx of [-1.2, 1.2]) g.add(cyl(0.06, 0.06, 2.2, 6, swMat, fx, 1.1, -2.5));
      const bar = cyl(0.06, 0.06, 2.6, 6, swMat, 0, 2.2, -2.5);
      bar.rotation.z = Math.PI / 2;
      g.add(bar);
      for (const sx of [-0.6, 0.6]) {
        g.add(box(0.5, 0.07, 0.25, std(0xffd166, { roughness: 0.7 }), sx, 0.9, -2.5));
        for (const rx of [-0.2, 0.2]) g.add(cyl(0.02, 0.02, 1.3, 4, std(0x22304a, { roughness: 0.8 }), sx + rx, 1.55, -2.5));
      }
      // kum havuzu
      const sand = box(2.4, 0.25, 2.4, std(0xf2dd9e, { roughness: 1 }), 2.5, 0.12, 1.5, false);
      g.add(sand);
      // tahterevalli
      const see = box(2.6, 0.1, 0.4, std(0xff8fb1, { roughness: 0.7 }), 0, 0.55, 2.8);
      see.rotation.z = 0.18;
      g.add(see);
      g.add(box(0.3, 0.5, 0.5, std(0x5aa9e6, { roughness: 0.7 }), 0, 0.25, 2.8));
      g.position.set(6.5, 0, 27);
      scene.add(g);
      addCollider(4.5, 27, 1.2);
      addCollider(6.5, 24.5, 1.2);
    }

    // ================= ARABA MODELİ (geliştirilmiş) =================
    function makeCar(x: number, z: number, rotY: number, color: number) {
      const g = new THREE.Group();
      const bodyMat = std(color, { roughness: 0.35, metalness: 0.35 });
      g.add(box(2.7, 0.55, 1.3, bodyMat, 0, 0.5, 0));
      g.add(box(1.5, 0.55, 1.15, std(0x2b3445, { roughness: 0.25, metalness: 0.3 }), -0.1, 1.0, 0));
      g.add(box(1.6, 0.1, 1.2, bodyMat, -0.1, 1.3, 0));
      // farlar + stop
      const headMat = std(0xfff3b0, { emissive: 0xffe28a, emissiveIntensity: 0.6, roughness: 0.3 });
      const tailMat = std(0xff3b3b, { emissive: 0xff2222, emissiveIntensity: 0.5, roughness: 0.3 });
      for (const hz of [-0.42, 0.42]) {
        g.add(box(0.1, 0.18, 0.26, headMat, 1.36, 0.55, hz, false));
        g.add(box(0.1, 0.16, 0.24, tailMat, -1.36, 0.55, hz, false));
      }
      // aynalar + plaka
      for (const mz of [-0.68, 0.68]) g.add(box(0.16, 0.1, 0.12, std(0x22304a, { roughness: 0.5 }), 0.55, 0.95, mz, false));
      g.add(box(0.06, 0.18, 0.5, std(0xffffff, { roughness: 0.6 }), 1.38, 0.36, 0, false));
      for (const [wx, wz] of [[-0.85, -0.64], [0.85, -0.64], [-0.85, 0.64], [0.85, 0.64]] as [number, number][]) {
        const wheel = cyl(0.29, 0.29, 0.17, 12, std(0x1a1a1a, { roughness: 0.9 }), wx, 0.29, wz);
        wheel.rotation.x = Math.PI / 2;
        g.add(wheel);
        const hub = cyl(0.12, 0.12, 0.19, 8, railMat, wx, 0.29, wz);
        hub.rotation.x = Math.PI / 2;
        g.add(hub);
      }
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      scene.add(g);
      addCollider(x, z, 1.5);
    }
    makeCar(-13, 3.2, 0, 0xf5f5f5);
    makeCar(13, -3.2, Math.PI, 0xe30a17);
    makeCar(3.2, -18, Math.PI / 2, 0x5aa9e6);
    makeCar(-3.2, 16, -Math.PI / 2, 0xffd166);
    makeCar(13, 18, 0, 0x3ec9a7);

    // ================= TRAFİK IŞIĞI =================
    function makeTrafficLight(x: number, z: number, rotY: number) {
      const g = new THREE.Group();
      g.add(cyl(0.07, 0.09, 3.0, 8, std(0x3a4356, { roughness: 0.6, metalness: 0.4 }), 0, 1.5, 0));
      g.add(box(0.42, 1.1, 0.36, std(0x22304a, { roughness: 0.6 }), 0, 3.3, 0));
      const cols = [0xff3b3b, 0xffd166, 0x3ec9a7];
      cols.forEach((c, i) => {
        const lamp = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.13, 10, 8)),
          std(c, { emissive: c, emissiveIntensity: i === 2 ? 0.9 : 0.15, roughness: 0.4 })
        );
        lamp.position.set(0, 3.62 - i * 0.32, 0.2);
        g.add(lamp);
      });
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      scene.add(g);
      addCollider(x, z, 0.3);
    }
    makeTrafficLight(-3.6, -9.9, 0);
    makeTrafficLight(3.6, 9.9, Math.PI);
    makeTrafficLight(-9.9, 3.6, Math.PI / 2);
    makeTrafficLight(9.9, -3.6, -Math.PI / 2);

    // ================= OTOBÜS DURAĞI =================
    {
      const g = new THREE.Group();
      g.add(box(2.6, 0.12, 1.2, std(0x5aa9e6, { roughness: 0.7 }), 0, 2.3, 0));
      for (const px of [-1.2, 1.2]) g.add(cyl(0.05, 0.05, 2.3, 6, railMat, px, 1.15, -0.5));
      g.add(box(2.4, 1.1, 0.06, std(0xbfe8ff, { roughness: 0.2, metalness: 0.1 }), 0, 1.5, -0.5, false));
      g.add(box(1.6, 0.1, 0.4, woodMat, 0, 0.55, -0.2));
      for (const px of [-0.6, 0.6]) g.add(box(0.08, 0.5, 0.35, railMat, px, 0.28, -0.2));
      const sign = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.9, 0.9)),
        track(new THREE.MeshBasicMaterial({ map: makeSignTexture('DURAK', '', '#5aa9e6'), transparent: true, side: THREE.DoubleSide }))
      );
      sign.position.set(1.5, 2.6, 0);
      g.add(sign);
      g.add(cyl(0.05, 0.05, 2.2, 6, railMat, 1.5, 1.1, 0));
      g.position.set(4.2, 0, -10.15);
      g.rotation.y = 0;
      scene.add(g);
      addCollider(4.2, -10.15, 0.7);
    }

    // ================= ÇÖP KONTEYNERİ + POSTA KUTUSU =================
    function makeBin(x: number, z: number) {
      const g = new THREE.Group();
      g.add(box(0.8, 0.9, 0.7, std(0x3f9142, { roughness: 0.8 }), 0, 0.55, 0));
      g.add(box(0.86, 0.12, 0.76, std(0x2f7a34, { roughness: 0.8 }), 0, 1.05, 0));
      for (const wx of [-0.3, 0.3]) {
        const w = cyl(0.1, 0.1, 0.08, 8, std(0x22304a, { roughness: 0.9 }), wx, 0.1, 0.3);
        w.rotation.x = Math.PI / 2;
        g.add(w);
      }
      g.position.set(x, 0, z);
      scene.add(g);
      addCollider(x, z, 0.55);
    }
    makeBin(-10, 4);
    makeBin(10, 4);
    makeBin(-4.5, 10.5);
    {
      const g = new THREE.Group();
      g.add(cyl(0.16, 0.2, 1.1, 10, std(0xe30a17, { roughness: 0.6 }), 0, 0.55, 0));
      g.add(box(0.4, 0.12, 0.06, std(0xffd166, { roughness: 0.5 }), 0, 0.95, 0.18, false));
      g.position.set(-4.5, 0, -10.1);
      scene.add(g);
      addCollider(-4.5, -10.1, 0.3);
    }

    // ================= SOKAK TABELALARI =================
    function makeStreetSign(x: number, z: number, text: string, rotY: number) {
      const g = new THREE.Group();
      g.add(cyl(0.06, 0.06, 2.6, 6, railMat, 0, 1.3, 0));
      const sign = new THREE.Mesh(
        track(new THREE.PlaneGeometry(2.6, 0.65)),
        track(new THREE.MeshBasicMaterial({ map: makeStreetSignTexture(text), side: THREE.DoubleSide, transparent: true }))
      );
      sign.position.y = 2.45;
      g.add(sign);
      g.position.set(x, 0, z);
      g.rotation.y = rotY;
      scene.add(g);
      addCollider(x, z, 0.3);
    }
    makeStreetSign(-3.9, -9.9, 'Atatürk Cd.', 0);
    makeStreetSign(3.9, 9.9, 'Cumhuriyet Sk.', 0);
    makeStreetSign(-9.9, -3.9, 'İnönü Sk.', Math.PI / 2);
    makeStreetSign(9.9, 3.9, '23 Nisan Sk.', Math.PI / 2);
    makeStreetSign(-16.3, 9.9, 'Okul Sk.', 0);
    makeStreetSign(16.3, -9.9, 'Bahçelievler Cd.', 0);

    // ================= TÜRK BAYRAĞI DİREKLERİ =================
    const flagPoleMat = std(0xcccccc, { metalness: 0.5, roughness: 0.4 });
    const plazaFlags: THREE.Mesh[] = [];
    for (const [fx, fz] of [[-16.3, -3.9], [16.3, 3.9], [-3.9, 18.5]] as [number, number][]) {
      const pole = cyl(0.07, 0.09, 5.2, 8, flagPoleMat, fx, 2.6, fz);
      scene.add(pole);
      const flag = new THREE.Mesh(
        track(new THREE.PlaneGeometry(1.5, 1.0)),
        track(new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.8 }))
      );
      flag.position.set(fx + 0.78, 4.6, fz);
      scene.add(flag);
      plazaFlags.push(flag);
      addCollider(fx, fz, 0.3);
    }

    // ================= AĞAÇLAR =================
    const leafMats = [0x4da34d, 0x5cb85c, 0x3f9142, 0x6bbf59].map((c) => std(c, { roughness: 1, flatShading: true }));
    function makeTree(x: number, z: number, scale = 1, fruit = false) {
      const tree = new THREE.Group();
      const h = (1.8 + rnd() * 0.9) * scale;
      tree.add(cyl(0.3 * scale, 0.42 * scale, h, 8, trunkMat, 0, h / 2, 0));
      const lm = leafMats[Math.floor(rnd() * leafMats.length)];
      const s1 = (1.5 + rnd() * 0.6) * scale;
      const c1 = new THREE.Mesh(track(new THREE.IcosahedronGeometry(s1, 1)), lm);
      c1.position.y = h + s1 * 0.55; c1.scale.y = 0.75; c1.castShadow = true;
      tree.add(c1);
      const c2 = new THREE.Mesh(track(new THREE.IcosahedronGeometry(s1 * 0.6, 1)), lm);
      c2.position.set(0.8 * scale, h + s1 * 0.95, 0.4 * scale); c2.scale.y = 0.7; c2.castShadow = true;
      tree.add(c2);
      if (fruit) {
        for (let i = 0; i < 6; i++) {
          const f = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 7, 6)), std(0xff7a45, { roughness: 0.6 }));
          const a = rnd() * Math.PI * 2;
          f.position.set(Math.cos(a) * s1 * 0.8, h + s1 * 0.5 + rnd() * s1 * 0.4, Math.sin(a) * s1 * 0.8);
          tree.add(f);
        }
      }
      tree.position.set(x, 0, z);
      tree.rotation.y = rnd() * Math.PI * 2;
      scene.add(tree);
      addCollider(x, z, 0.6 * scale);
    }
    const treeSpots: [number, number, number, boolean][] = [];
    let guard = 0;
    const schoolSpots = CLASSES.map((c) => CLASS_POS[c.id]);
    const blocked = (x: number, z: number) => {
      if (VROADS.some((vx) => Math.abs(x - vx) < ROAD_W / 2 + WALK_W + 0.6)) return true;
      if (HROADS.some((hz) => Math.abs(z - hz) < ROAD_W / 2 + WALK_W + 0.6)) return true;
      if (schoolSpots.some((s) => Math.hypot(s.x - x, s.z - z) < 6.5)) return true;
      return colliders.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 1.6);
    };
    while (treeSpots.length < 26 && guard++ < 900) {
      const x = (rnd() - 0.5) * 62, z = (rnd() - 0.5) * 62;
      if (blocked(x, z)) continue;
      if (treeSpots.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 4.5)) continue;
      treeSpots.push([x, z, 0.85 + rnd() * 0.5, rnd() > 0.75]);
    }
    for (const [x, z, s, fruit] of treeSpots) makeTree(x, z, s, fruit);

    // çiçekler (kaldırım kenarları ve bahçeler)
    const flowerCols = [0xff8fb1, 0xffd166, 0xff7a45, 0xc9a7eb, 0xffffff, 0xe30a17];
    for (let i = 0; i < 90; i++) {
      const x = (rnd() - 0.5) * 62, z = (rnd() - 0.5) * 62;
      if (VROADS.some((vx) => Math.abs(x - vx) < ROAD_W / 2 + 0.2)) continue;
      if (HROADS.some((hz) => Math.abs(z - hz) < ROAD_W / 2 + 0.2)) continue;
      if (colliders.some((c) => Math.hypot(c.x - x, c.z - z) < c.r)) continue;
      if (schoolSpots.some((s) => Math.hypot(s.x - x, s.z - z) < 5.5)) continue;
      const f = new THREE.Mesh(track(new THREE.SphereGeometry(0.13, 8, 6)), std(flowerCols[Math.floor(rnd() * flowerCols.length)], { roughness: 0.7 }));
      f.position.set(x, 0.15, z);
      scene.add(f);
    }

    // ================= BANKLAR =================
    const benchMat = std(0xb07a4a, { roughness: 0.9 });
    function makeBench(x: number, z: number, ry: number) {
      const b = new THREE.Group();
      b.add(box(1.8, 0.12, 0.55, benchMat, 0, 0.5, 0));
      b.add(box(1.8, 0.5, 0.1, benchMat, 0, 0.85, -0.24));
      for (const sx of [-0.7, 0.7]) {
        b.add(box(0.12, 0.5, 0.45, railMat, sx, 0.25, 0));
        b.add(box(0.1, 0.55, 0.1, railMat, sx, 0.72, -0.24));
      }
      b.position.set(x, 0, z);
      b.rotation.y = ry;
      scene.add(b);
      addCollider(x, z, 0.9);
    }
    makeBench(-4.6, -3.9, Math.PI / 4);
    makeBench(4.6, 3.9, -Math.PI * 0.75);
    makeBench(-10.0, 2.0, Math.PI / 2);
    makeBench(10.0, -2.0, -Math.PI / 2);
    makeBench(2.0, 17.5, 0);
    makeBench(-2.0, -17.5, Math.PI);
    makeBench(8.0, 20.5, -Math.PI / 2);

    // ================= SOKAK LAMBALARI =================
    const poleMat = std(0x3a4356, { roughness: 0.6, metalness: 0.4 });
    const lampMat = std(0xfff3b0, { emissive: 0xffdf7e, emissiveIntensity: 0.7, roughness: 0.4 });
    function makeLamp(x: number, z: number) {
      const l = new THREE.Group();
      l.add(cyl(0.09, 0.13, 2.8, 8, poleMat, 0, 1.4, 0));
      l.add(box(0.5, 0.08, 0.08, poleMat, 0.2, 2.8, 0, false));
      const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.26, 12, 10)), lampMat);
      bulb.position.set(0.42, 2.7, 0);
      l.add(bulb);
      l.position.set(x, 0, z);
      scene.add(l);
      addCollider(x, z, 0.3);
    }
    for (const [x, z] of [[-3.6, 3.6], [3.6, -3.6], [-9.9, -9.9], [9.9, 9.9], [-16.3, 3.6], [16.3, -3.6], [-3.6, -17.5], [3.6, 16.3], [-10.2, 12.0], [10.2, -12.0]] as [number, number][]) {
      makeLamp(x, z);
    }

    // ================= BULUTLAR (yumuşak sprite) =================
    const cloudCanvas = document.createElement('canvas');
    cloudCanvas.width = 256; cloudCanvas.height = 128;
    {
      const g = cloudCanvas.getContext('2d')!;
      for (let i = 0; i < 16; i++) {
        const x = 45 + rnd() * 166;
        const y = 52 + rnd() * 38;
        const r = 20 + rnd() * 32;
        const grd = g.createRadialGradient(x, y, 0, x, y, r);
        grd.addColorStop(0, 'rgba(255,255,255,0.92)');
        grd.addColorStop(0.55, 'rgba(255,255,255,0.55)');
        grd.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = grd;
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
    }
    const cloudTex = new THREE.CanvasTexture(cloudCanvas);
    cloudTex.colorSpace = THREE.SRGBColorSpace;
    const clouds: THREE.Sprite[] = [];
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, opacity: 0.9, fog: false });
      const sp = new THREE.Sprite(mat);
      const s = 16 + rnd() * 16;
      sp.scale.set(s, s * 0.5, 1);
      sp.position.set((rnd() - 0.5) * 150, 26 + rnd() * 16, (rnd() - 0.5) * 150);
      scene.add(sp);
      clouds.push(sp);
    }

    // ================= OKUL BİNALARI (geliştirilmiş) =================
    const buildingGroups = new Map<string, THREE.Group>();
    const flagMeshes: THREE.Mesh[] = [];

    function buildClassroom(clsId: string, isBuilt: boolean, placedMap: Record<number, string>) {
      const old = buildingGroups.get(clsId);
      if (old) {
        scene.remove(old);
        for (let i = flagMeshes.length - 1; i >= 0; i--) {
          if (flagMeshes[i].parent === old) flagMeshes.splice(i, 1);
        }
      }
      const cls = CLASSES.find((c) => c.id === clsId)!;
      const pos = CLASS_POS[clsId];
      const g = new THREE.Group();
      g.position.set(pos.x, 0, pos.z);
      g.rotation.y = pos.rotY;

      if (isBuilt) {
        const wallColor = new THREE.Color(cls.wall).getHex();
        const roofColor = new THREE.Color(cls.roof).getHex();
        // temel + duvarlar
        g.add(box(7.0, 0.3, 5.0, std(0xd8d2c4, { roughness: 1 }), 0, 0.15, 0));
        g.add(box(6.4, 3.2, 4.4, std(wallColor, { roughness: 0.9 }), 0, 1.75, 0));
        // kiremit çatı (iki eğimli)
        for (const half of [1, -1]) {
          const slope = box(7.2, 0.18, 2.9, std(roofColor, { roughness: 0.85, flatShading: true }), 0, 4.15, half * 1.15);
          slope.rotation.x = half * 0.55;
          g.add(slope);
        }
        g.add(box(7.2, 0.16, 0.3, std(roofColor, { roughness: 0.9 }), 0, 4.85, 0));
        // çan kulesi
        g.add(box(1.0, 1.2, 1.0, std(wallColor, { roughness: 0.9 }), 0, 5.4, 0));
        const bellRoof = new THREE.Mesh(track(new THREE.ConeGeometry(0.85, 0.7, 4)), std(roofColor, { roughness: 0.8, flatShading: true }));
        bellRoof.position.set(0, 6.35, 0); bellRoof.rotation.y = Math.PI / 4;
        g.add(bellRoof);
        const bell = new THREE.Mesh(track(new THREE.SphereGeometry(0.22, 10, 8, 0, Math.PI * 2, 0, Math.PI / 1.6)), std(0xffd166, { metalness: 0.6, roughness: 0.3 }));
        bell.position.set(0, 5.35, 0.42);
        g.add(bell);
        // giriş merdiveni + kapı + saçak
        for (let s = 0; s < 3; s++) g.add(box(2.2, 0.16, 0.42, std(0xd8d2c4, { roughness: 1 }), 0, 0.08 + s * 0.16, 2.5 + (2 - s) * 0.38));
        g.add(box(1.5, 0.12, 1.0, std(roofColor, { roughness: 0.9 }), 0, 2.6, 2.7));
        g.add(box(1.2, 2.0, 0.12, std(0x8a5a3b, { roughness: 0.8 }), 0, 1.3, 2.24));
        g.add(box(0.09, 0.09, 0.07, railMat, 0.42, 1.3, 2.32, false));
        // pencereler (çerçeveli)
        for (const wx of [-2.1, 2.1]) {
          g.add(box(1.4, 1.3, 0.06, frameMat, wx, 2.0, 2.24, false));
          g.add(box(1.2, 1.1, 0.1, winMat, wx, 2.0, 2.28, false));
          g.add(box(0.06, 1.1, 0.12, frameMat, wx, 2.0, 2.3, false));
        }
        // tabela
        const sign = new THREE.Mesh(
          track(new THREE.PlaneGeometry(4.6, 1.44)),
          track(new THREE.MeshBasicMaterial({ map: makeSignTexture(cls.name, '', cls.roof), transparent: true, side: THREE.DoubleSide }))
        );
        sign.position.set(0, 3.55, 2.36);
        g.add(sign);
        // Türk bayrağı
        g.add(cyl(0.05, 0.05, 2.4, 6, flagPoleMat, 3.5, 5.4, 0));
        const flag = new THREE.Mesh(
          track(new THREE.PlaneGeometry(1.3, 0.87)),
          track(new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.8 }))
        );
        flag.position.set(4.18, 6.1, 0);
        g.add(flag);
        flagMeshes.push(flag);
        // bahçe çiti (beyaz)
        const fenceMat = std(0xffffff, { roughness: 0.8 });
        for (let i = -4; i <= 4; i++) {
          if (Math.abs(i) <= 1) continue;
          g.add(box(0.1, 0.7, 0.1, fenceMat, i * 0.8, 0.35, 3.4, false));
        }
        // kapıdan sokağa taş patika
        const pathMat = std(0xd8d2c4, { roughness: 1 });
        for (let i = 0; i < 5; i++) {
          g.add(box(1.5, 0.06, 0.42, pathMat, 0, 0.05, 2.6 + i * 0.5, false));
        }
        g.add(box(6.6, 0.08, 0.08, fenceMat, 0, 0.6, 3.4, false));
        g.add(box(6.6, 0.08, 0.08, fenceMat, 0, 0.3, 3.4, false));
        // okul bahçesi çizgileri (oyun alanı)
        const courtMat = std(0xff8a5c, { roughness: 1 });
        for (let i = 0; i < 4; i++) g.add(box(0.08, 0.02, 2.4, courtMat, -2.4 + i * 1.6, 0.04, 5.6, false));
      } else {
        // inşaat iskelesi
        const scafMat = std(0xc9a06a, { roughness: 1 });
        for (const [px, pz] of [[-2.6, -1.8], [2.6, -1.8], [-2.6, 1.8], [2.6, 1.8]] as [number, number][]) {
          g.add(cyl(0.12, 0.12, 3.4, 6, scafMat, px, 1.7, pz));
        }
        for (let i = 0; i < 3; i++) {
          g.add(box(5.6, 0.14, 0.5, scafMat, 0, 0.9 + i * 0.9, -1.8));
          g.add(box(5.6, 0.14, 0.5, scafMat, 0, 0.9 + i * 0.9, 1.8));
        }
        for (const [idxStr, type] of Object.entries(placedMap)) {
          const slot = BUILD_SLOTS[Number(idxStr)];
          if (!slot) continue;
          const bm = box(0.92, 0.92, 0.92, std(BLOCK_COLORS[type] ?? 0xff9a62, { roughness: 0.85 }), slot.x, slot.y, slot.z);
          if (slot.tilt) bm.rotation.x = slot.tilt;
          g.add(bm);
        }
        const sign = new THREE.Mesh(
          track(new THREE.PlaneGeometry(4.6, 1.44)),
          track(new THREE.MeshBasicMaterial({ map: makeSignTexture('İNŞAAT', cls.name, '#ef6b38'), transparent: true, side: THREE.DoubleSide }))
        );
        sign.position.set(0, 3.9, 0);
        g.add(sign);
        g.add(cyl(0.08, 0.08, 1.6, 6, scafMat, 0, 2.4, 0));
        // inşaat malzemeleri
        for (let i = 0; i < 4; i++) {
          g.add(box(0.5, 0.3, 0.35, std(0xff9a62, { roughness: 0.9 }), -2.2 + i * 0.55, 0.15, 2.6));
        }
      }
      scene.add(g);
      buildingGroups.set(clsId, g);
    }

    for (const cls of CLASSES) {
      buildClassroom(cls.id, stateRef.current.built.includes(cls.id), stateRef.current.placed[cls.id] ?? {});
      const pos = CLASS_POS[cls.id];
      addCollider(pos.x, pos.z, 3.6);
    }
    rebuildRef.current = (b: string[], p: Record<string, Record<number, string>>) => {
      for (const cls of CLASSES) buildClassroom(cls.id, b.includes(cls.id), p[cls.id] ?? {});
    };

    // ================= OYUNCU (çocuk) =================
    const player = new THREE.Group();
    const mats = {
      shirt: std(0xff8a5c, { roughness: 0.8 }),
      pants: std(0x4a6fa5, { roughness: 0.8 }),
      hair: std(0x5b3a29, { roughness: 0.9 }),
      skin: std(0xf3c39a, { roughness: 0.7 }),
    };
    const shoeMat = std(0x2b3445, { roughness: 0.7 });
    const legL = box(0.34, 0.62, 0.36, mats.pants, -0.22, 0.38, 0);
    legL.add(box(0.37, 0.17, 0.52, shoeMat, 0, -0.31, 0.07));
    player.add(legL);
    const legR = legL.clone(); legR.position.x = 0.22; player.add(legR);
    // gövde + fermuar + çanta kayışları
    player.add(box(0.85, 0.75, 0.5, mats.shirt, 0, 1.0, 0));
    player.add(box(0.07, 0.68, 0.53, std(0xffffff, { roughness: 0.8 }), 0, 1.0, 0, false));
    for (const sx of [-0.25, 0.25]) player.add(box(0.1, 0.7, 0.06, std(0xffd166, { roughness: 0.8 }), sx, 1.02, 0.26, false));
    // kollar + eller
    const armL = box(0.24, 0.6, 0.28, mats.shirt, -0.56, 1.02, 0);
    const handL = new THREE.Mesh(track(new THREE.SphereGeometry(0.13, 10, 8)), mats.skin);
    handL.position.set(0, -0.36, 0);
    handL.castShadow = true;
    armL.add(handL);
    player.add(armL);
    const armR = armL.clone(); armR.position.x = 0.56; player.add(armR);
    // yuvarlak kafa
    const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.36, 20, 16)), mats.skin);
    head.position.set(0, 1.72, 0);
    head.castShadow = true;
    player.add(head);
    // saç (kafa üstü) + kakül
    const hairCap = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.385, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      mats.hair
    );
    hairCap.position.set(0, 1.73, -0.02);
    hairCap.castShadow = true;
    player.add(hairCap);
    player.add(box(0.46, 0.13, 0.16, mats.hair, 0, 1.95, 0.26, false));
    // gözler
    const eyeMat = std(0x22304a, { roughness: 0.35 });
    const eyeWhite = std(0xffffff, { roughness: 0.4 });
    for (const ex of [-0.13, 0.13]) {
      const w = new THREE.Mesh(track(new THREE.SphereGeometry(0.075, 10, 8)), eyeWhite);
      w.position.set(ex, 1.75, 0.29); w.scale.z = 0.5;
      player.add(w);
      const pupil = new THREE.Mesh(track(new THREE.SphereGeometry(0.042, 8, 8)), eyeMat);
      pupil.position.set(ex, 1.75, 0.34);
      player.add(pupil);
    }
    // yanaklar + gülümseme
    const blushMat = std(0xff9aa8, { roughness: 0.8 });
    for (const ex of [-0.22, 0.22]) {
      const b = new THREE.Mesh(track(new THREE.SphereGeometry(0.06, 8, 6)), blushMat);
      b.position.set(ex, 1.63, 0.27); b.scale.z = 0.4;
      player.add(b);
    }
    const mouth = new THREE.Mesh(track(new THREE.TorusGeometry(0.07, 0.018, 6, 12, Math.PI)), eyeMat);
    mouth.position.set(0, 1.62, 0.32);
    mouth.rotation.z = Math.PI;
    player.add(mouth);
    // sırt çantası
    player.add(box(0.6, 0.55, 0.24, std(0xffd166, { roughness: 0.8 }), 0, 1.05, -0.36));
    player.add(box(0.3, 0.16, 0.1, std(0xef6b38, { roughness: 0.8 }), 0, 0.95, -0.5, false));
    player.position.set(0, 0, 7);
    scene.add(player);

    // ================= PİKO ROBOT =================
    const piko = new THREE.Group();
    const pikoMat = std(0x7c6cf0, { roughness: 0.5, metalness: 0.2 });
    piko.add(box(0.55, 0.5, 0.42, pikoMat, 0, 0, 0));
    piko.add(box(0.5, 0.42, 0.4, pikoMat, 0, 0.48, 0));
    // gövde ekranı + düğmeler
    piko.add(box(0.34, 0.24, 0.04, std(0x22304a, { roughness: 0.4 }), 0, 0.02, 0.22, false));
    piko.add(box(0.22, 0.03, 0.02, std(0x7ff3ff, { emissive: 0x7ff3ff, emissiveIntensity: 0.9 }), 0, 0.06, 0.25, false));
    piko.add(box(0.14, 0.03, 0.02, std(0x7ff3ff, { emissive: 0x7ff3ff, emissiveIntensity: 0.9 }), -0.04, -0.02, 0.25, false));
    for (const bx of [-0.14, 0, 0.14]) {
      piko.add(new THREE.Mesh(track(new THREE.SphereGeometry(0.035, 8, 6)), std(0xffd166, { emissive: 0xffd166, emissiveIntensity: 0.4 })));
      const btn = piko.children[piko.children.length - 1] as THREE.Mesh;
      btn.position.set(bx, -0.16, 0.23);
    }
    // kafa yüz paneli
    piko.add(box(0.42, 0.3, 0.03, std(0x22304a, { roughness: 0.4 }), 0, 0.5, 0.2, false));
    const pikoEyeMat = std(0x7ff3ff, { emissive: 0x7ff3ff, emissiveIntensity: 1.2 });
    for (const ex of [-0.12, 0.12]) piko.add(box(0.1, 0.1, 0.04, pikoEyeMat, ex, 0.5, 0.21, false));
    piko.add(cyl(0.03, 0.03, 0.3, 6, pikoMat, 0, 0.85, 0));
    const antBall = new THREE.Mesh(track(new THREE.SphereGeometry(0.09, 10, 8)), pikoEyeMat);
    antBall.position.y = 1.02;
    piko.add(antBall);
    for (const sx of [-0.36, 0.36]) piko.add(box(0.12, 0.34, 0.12, pikoMat, sx, -0.05, 0));
    piko.position.set(1.2, 0.9, 8);
    scene.add(piko);
    lookRef.current = (lk: Props['look']) => {
      mats.shirt.color.set(lk.shirt);
      mats.pants.color.set(lk.pants);
      mats.hair.color.set(lk.hair);
      mats.skin.color.set(lk.skin);
      pikoMat.color.set(lk.guideColor);
    };

    // ================= KONTROL =================
    const keys = new Set<string>();
    let camYaw = Math.PI, camPitch = 0.42, camDist = 10;
    let vy = 0, onGround = true;
    let walkPhase = 0;
    let nearId: string | null = null;
    let dragging = false, lastPX = 0, lastPY = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      keys.add(e.key.toLowerCase());
      if (e.key.toLowerCase() === 'e' && nearId && !stateRef.current.paused) stateRef.current.onInteract(nearId);
      if (e.key === ' ' && onGround && !stateRef.current.paused) { vy = 7.5; onGround = false; }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const el = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => { dragging = true; lastPX = e.clientX; lastPY = e.clientY; el.setPointerCapture(e.pointerId); };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      camYaw -= (e.clientX - lastPX) * 0.006;
      camPitch = Math.max(0.12, Math.min(1.2, camPitch + (e.clientY - lastPY) * 0.005));
      lastPX = e.clientX; lastPY = e.clientY;
    };
    const onPointerUp = () => { dragging = false; };
    const onWheel = (e: WheelEvent) => { e.preventDefault(); camDist = Math.max(5, Math.min(18, camDist + e.deltaY * 0.01)); };
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('wheel', onWheel, { passive: false });

    const onResize = () => {
      const w = mount.clientWidth, h = mount.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let raf = 0;
    let disposed = false;

    const animate = () => {
      if (disposed) return;
      raf = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const st = stateRef.current;

      let mx = 0, mz = 0;
      if (!st.paused) {
        if (keys.has('w') || keys.has('arrowup')) mz += 1;
        if (keys.has('s') || keys.has('arrowdown')) mz -= 1;
        if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
        if (keys.has('d') || keys.has('arrowright')) mx += 1;
        const mv = moveRef.current;
        if (mv) { mx += mv.x; mz += mv.y; if (mv.jump && onGround) { vy = 7.5; onGround = false; mv.jump = false; } }
      }
      const len = Math.hypot(mx, mz);
      const moving = len > 0.01;
      if (moving) {
        const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw);
        const rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
        const nx = mx / Math.max(len, 1), nz = mz / Math.max(len, 1);
        let dx = fx * nz + rx * nx;
        let dz = fz * nz + rz * nx;
        const dl = Math.hypot(dx, dz) || 1;
        dx /= dl; dz /= dl;
        const speed = 5.4;
        let px = player.position.x + dx * speed * dt;
        let pz = player.position.z + dz * speed * dt;
        for (const c of colliders) {
          const ddx = px - c.x, ddz = pz - c.z;
          const d = Math.hypot(ddx, ddz);
          const min = c.r + 0.45;
          if (d < min && d > 0.0001) {
            px = c.x + (ddx / d) * min;
            pz = c.z + (ddz / d) * min;
          }
        }
        px = Math.max(-LIMIT, Math.min(LIMIT, px));
        pz = Math.max(-LIMIT, Math.min(LIMIT, pz));
        player.position.x = px;
        player.position.z = pz;
        const targetRot = Math.atan2(dx, dz);
        let diff = targetRot - player.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        player.rotation.y += diff * Math.min(1, dt * 12);
        walkPhase += dt * 11;
      }
      const swing = moving ? Math.sin(walkPhase) * 0.55 : 0;
      legL.rotation.x = swing; legR.rotation.x = -swing;
      armL.rotation.x = -swing * 0.8; armR.rotation.x = swing * 0.8;
      player.position.y = onGround ? (moving ? Math.abs(Math.sin(walkPhase)) * 0.07 : 0) : player.position.y;
      if (!onGround) {
        player.position.y += vy * dt;
        vy -= 22 * dt;
        if (player.position.y <= 0) { player.position.y = 0; vy = 0; onGround = true; }
      }

      const backX = player.position.x - Math.sin(player.rotation.y) * 1.3;
      const backZ = player.position.z - Math.cos(player.rotation.y) * 1.3;
      const sideX = Math.cos(player.rotation.y) * 0.9;
      const sideZ = -Math.sin(player.rotation.y) * 0.9;
      piko.position.x += (backX + sideX - piko.position.x) * Math.min(1, dt * 3.2);
      piko.position.z += (backZ + sideZ - piko.position.z) * Math.min(1, dt * 3.2);
      piko.position.y = 0.85 + Math.sin(t * 2.4) * 0.1;
      piko.rotation.y = Math.atan2(player.position.x - piko.position.x, player.position.z - piko.position.z);

      let best: string | null = null; let bestD = 5.6;
      for (const cls of CLASSES) {
        const pos = CLASS_POS[cls.id];
        const d = Math.hypot(player.position.x - pos.x, player.position.z - pos.z);
        if (d < bestD) { bestD = d; best = cls.id; }
      }
      if (best !== nearId) { nearId = best; st.onNearChange(best); }

      const target = new THREE.Vector3(player.position.x, player.position.y + 1.6, player.position.z);
      const off = new THREE.Vector3(
        Math.sin(camYaw) * Math.cos(camPitch),
        Math.sin(camPitch),
        Math.cos(camYaw) * Math.cos(camPitch)
      ).multiplyScalar(camDist);
      const desired = target.clone().add(off);
      camera.position.lerp(desired, Math.min(1, dt * 6));
      camera.lookAt(target);

      for (const cl of clouds) {
        cl.position.x += dt * 0.7;
        if (cl.position.x > 60) cl.position.x = -60;
      }
      for (const f of flagMeshes) f.rotation.y = Math.sin(t * 3) * 0.25;
      for (const f of plazaFlags) f.rotation.y = Math.sin(t * 2.5 + f.position.x) * 0.3;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('wheel', onWheel);
      for (const d of disposables) d.dispose();
      renderer.dispose();
      mount.removeChild(el);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { rebuildRef.current?.(built, placed); }, [built, placed]);
  useEffect(() => { lookRef.current?.(look); }, [look]);

  return <div ref={mountRef} className="absolute inset-0" style={{ touchAction: 'none' }} />;
}
