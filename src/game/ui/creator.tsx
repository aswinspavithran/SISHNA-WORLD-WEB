'use client';
// SISHNA WORLD — Character Creator (Avakin-style, original implementation)
// Large live 3D preview + category → subcategory → item galleries. Every
// selection patches the parametric HumanLook and instantly rebuilds the 3D
// character, so what you see is exactly what plays in the worlds.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Human } from '../human';
import { useStore } from '../store';
import { audio } from '../audio';
import { HUMAN_LOOKS, HumanLook } from '../data/characters';
import { CATALOG, CatId, ItemDef, SubCat } from '../data/catalog';
import { BackButton } from './shared';

// ---------- look helpers ----------
export function baseSishnaLook(): HumanLook {
  return JSON.parse(JSON.stringify(HUMAN_LOOKS.sishna)) as HumanLook;
}

/** Shallow merge a catalog item patch onto a look (nested mk/acc aware). */
export function mergeLook(base: HumanLook, patch: Partial<HumanLook>): HumanLook {
  const out: HumanLook = { ...base } as HumanLook;
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue;
    if (k === 'mk' && v && typeof v === 'object') {
      out.mk = { ...(out.mk || {}), ...(v as object) } as HumanLook['mk'];
      // explicit clears encoded as undefined → delete key
      for (const [mk, mv] of Object.entries(v as object)) if (mv === undefined) delete (out.mk as Record<string, unknown>)[mk];
    } else if (k === 'acc' && v && typeof v === 'object') {
      out.acc = { ...(out.acc || {}), ...(v as object) } as HumanLook['acc'];
    } else {
      (out as unknown as Record<string, unknown>)[k] = v;
    }
  }
  return out;
}

function lookMatchesPatch(look: HumanLook, patch: Partial<HumanLook>): boolean {
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue;
    if (k === 'mk' || k === 'acc') {
      const cur = (look as unknown as Record<string, Record<string, unknown>>)[k] || {};
      for (const [k2, v2] of Object.entries(v as Record<string, unknown>)) {
        if (v2 === undefined) continue;
        if (cur[k2] !== v2) return false;
      }
    } else if ((look as unknown as Record<string, unknown>)[k] !== v) return false;
  }
  return true;
}

export interface SavedLook { id: string; name: string; look: HumanLook }

// ---------- live 3D stage with drag / zoom / camera presets ----------
type CamView = 'front' | 'side' | 'back' | 'face';

function CreatorStage({ look, view, onViewApplied }: {
  look: HumanLook;
  view: CamView;
  onViewApplied?: () => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const camRef = useRef({ yaw: 0, pitch: 0.12, dist: 2.95, tYaw: 0, tDist: 2.95, tPitch: 0.12 });
  const humanRef = useRef<Human | null>(null);
  const viewRef = useRef<CamView>('front');
  const [ready, setReady] = useState(false);

  // (re)build the character whenever the look changes
  const lookJson = JSON.stringify(look);
  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    (async () => {
      const canvas = canvasRef.current;
      const wrap = wrapRef.current;
      if (!canvas || !wrap || disposed) return;
      const THREE_OK = true;
      if (!THREE_OK) return;
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      } catch { return; }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      const scene = new THREE.Scene();
      try {
        const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
        const pmrem = new THREE.PMREMGenerator(renderer);
        scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environmentIntensity = 0.5;
        pmrem.dispose();
      } catch { /* optional */ }
      const key = new THREE.DirectionalLight(0xfff2d8, 2.4);
      key.position.set(2.2, 3.2, 3.6);
      key.castShadow = true;
      const fill = new THREE.DirectionalLight(0xa8c8ff, 0.85);
      fill.position.set(-3, 2, 2.4);
      const rim = new THREE.DirectionalLight(0xffd0a0, 1.3);
      rim.position.set(0, 3.4, -4);
      scene.add(key, fill, rim, new THREE.AmbientLight(0xffffff, 0.4));

      // soft podium
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.62, 0.66, 0.045, 40),
        new THREE.MeshStandardMaterial({ color: 0x14303a, roughness: 0.35, metalness: 0.25 })
      );
      disc.position.y = -0.024;
      disc.receiveShadow = true;
      scene.add(disc);

      const cam = new THREE.PerspectiveCamera(34, 1, 0.05, 50);
      scene.add(new THREE.Group());

      const buildHuman = () => {
        if (humanRef.current) {
          scene.remove(humanRef.current.root);
          humanRef.current.dispose();
        }
        const h = new Human(JSON.parse(lookJson) as HumanLook);
        h.play('Idle', 0.1);
        h.setExpression('smile');
        scene.add(h.root);
        humanRef.current = h;
      };
      buildHuman();

      const resize = () => {
        const r = canvas.getBoundingClientRect();
        if (r.width === 0) return;
        renderer.setSize(r.width, r.height, false);
        cam.aspect = r.width / Math.max(1, r.height);
        cam.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);

      // ---- interaction: drag rotate + wheel zoom ----
      let dragging = false;
      let lx = 0, ly = 0;
      const onDown = (e: PointerEvent) => {
        dragging = true; lx = e.clientX; ly = e.clientY;
        canvas.setPointerCapture(e.pointerId);
      };
      const onMove = (e: PointerEvent) => {
        if (!dragging) return;
        const c = camRef.current;
        c.tYaw += (e.clientX - lx) * 0.012;
        c.tPitch = Math.max(-0.25, Math.min(0.55, c.tPitch + (e.clientY - ly) * 0.004));
        lx = e.clientX; ly = e.clientY;
      };
      const onUp = () => { dragging = false; };
      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        const c = camRef.current;
        c.tDist = Math.max(0.85, Math.min(4.2, c.tDist + e.deltaY * 0.0016));
      };
      canvas.addEventListener('pointerdown', onDown);
      canvas.addEventListener('pointermove', onMove);
      canvas.addEventListener('pointerup', onUp);
      canvas.addEventListener('pointercancel', onUp);
      canvas.addEventListener('wheel', onWheel, { passive: false });

      const clock = new THREE.Clock();
      let raf = 0;
      const H = look.height;
      const loop = () => {
        if (disposed) return;
        raf = requestAnimationFrame(loop);
        const dt = Math.min(clock.getDelta(), 0.05);
        humanRef.current?.update(dt);
        const c = camRef.current;
        c.yaw += (c.tYaw - c.yaw) * Math.min(1, dt * 9);
        c.dist += (c.tDist - c.dist) * Math.min(1, dt * 9);
        c.pitch += (c.tPitch - c.pitch) * Math.min(1, dt * 9);
        const v = viewRef.current;
        const focus = v === 'face' ? H * 0.92 : H * 0.58;
        const d = v === 'face' ? Math.min(c.dist, 1.05) : c.dist;
        cam.position.set(
          Math.sin(c.yaw) * d * (1 + c.pitch * 0.35),
          focus + c.pitch * d * 0.7,
          Math.cos(c.yaw) * d * (1 + c.pitch * 0.35)
        );
        cam.lookAt(0, v === 'face' ? H * 0.9 : H * 0.56, 0);
        renderer.render(scene, cam);
      };
      loop();
      setReady(true);

      cleanup = () => {
        disposed = true;
        cancelAnimationFrame(raf);
        ro.disconnect();
        canvas.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerup', onUp);
        canvas.removeEventListener('pointercancel', onUp);
        canvas.removeEventListener('wheel', onWheel);
        humanRef.current?.dispose();
        renderer.dispose();
      };
    })();
    return () => { cleanup(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookJson]);

  // camera preset buttons drive the same smooth target values
  useEffect(() => {
    viewRef.current = view;
    const c = camRef.current;
    if (view === 'front') { c.tYaw = 0; c.tPitch = 0.1; c.tDist = 2.95; }
    if (view === 'side') { c.tYaw = Math.PI / 2; c.tPitch = 0.1; c.tDist = 2.75; }
    if (view === 'back') { c.tYaw = Math.PI; c.tPitch = 0.1; c.tDist = 2.95; }
    if (view === 'face') { c.tYaw = 0; c.tPitch = 0.02; c.tDist = 1.0; }
    onViewApplied?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  return (
    <div ref={wrapRef} className="cc-stage">
      <canvas ref={canvasRef} className="cc-canvas" data-ready={ready ? '1' : '0'} aria-label="Character preview" />
      <div className="cc-stage-hint">Drag to rotate · scroll to zoom</div>
    </div>
  );
}

// ---------- 2D thumbnails (unique per item, drawn from item swatches) ----------
function lighten(n: number, f = 0.55): number {
  const r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255;
  const lr = Math.round(r + (255 - r) * f);
  const lg = Math.round(gg + (255 - gg) * f);
  const lb = Math.round(b + (255 - b) * f);
  return (lr << 16) | (lg << 8) | lb;
}
function thumbFor(cat: CatId, item: ItemDef): string {
  const c = document.createElement('canvas');
  c.width = 96; c.height = 96;
  const g = c.getContext('2d')!;
  const col = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
  // dark swatches are lifted so thumbnails never read as black-on-dark
  const lum = ((item.sw >> 16) & 255) * 0.3 + ((item.sw >> 8) & 255) * 0.6 + (item.sw & 255) * 0.1;
  const hex2 = col(lum < 70 ? lighten(item.sw, 0.62) : item.sw);
  const lum2 = ((item.sw2 ?? item.sw) >> 16 & 255) * 0.3 + ((item.sw2 ?? item.sw) >> 8 & 255) * 0.6 + ((item.sw2 ?? item.sw) & 255) * 0.1;
  const hex3 = col(lum2 < 70 ? lighten(item.sw2 ?? item.sw, 0.62) : (item.sw2 ?? item.sw));
  g.clearRect(0, 0, 96, 96);
  g.lineCap = 'round';
  switch (cat) {
    case 'hair': {
      // head + hair silhouette hint by patch style
      g.fillStyle = '#e8c49a';
      g.beginPath(); g.ellipse(48, 52, 20, 24, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = hex2;
      const st = (item.patch.hairStyle as string) || 'long';
      if (st.startsWith('long')) { g.beginPath(); g.ellipse(48, 44, 26, 22, 0, Math.PI, 0); g.fill(); g.fillRect(22, 44, 52, 42 - (item.patch.hairLength ?? 0.5) * 12); }
      else if (st.includes('bob') || st === 'shoulder') { g.beginPath(); g.ellipse(48, 46, 26, 20, 0, Math.PI, 0); g.fill(); g.fillRect(22, 46, 52, 22); }
      else if (st.includes('pony')) { g.beginPath(); g.ellipse(48, 42, 25, 18, 0, Math.PI, 0); g.fill(); g.beginPath(); g.ellipse(62, 66, 10, 20, 0.4, 0, Math.PI * 2); g.fill(); }
      else if (st.includes('bun') || st === 'juda') { g.beginPath(); g.ellipse(48, 42, 25, 18, 0, Math.PI, 0); g.fill(); g.beginPath(); g.arc(48, 22, 11, 0, Math.PI * 2); g.fill(); }
      else if (st.includes('braid')) { g.beginPath(); g.ellipse(48, 42, 25, 18, 0, Math.PI, 0); g.fill(); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(48, 62 + i * 8, 7 - i, 0, Math.PI * 2); g.fill(); } }
      else if (st === 'buzz') { g.beginPath(); g.ellipse(48, 44, 21, 16, 0, Math.PI, 0); g.fill(); }
      else { g.beginPath(); g.ellipse(48, 44, 24, 16, 0, Math.PI, 0); g.fill(); }
      break;
    }
    case 'eyes': {
      g.strokeStyle = '#3a3230'; g.lineWidth = 3;
      for (const x of [30, 66]) {
        g.beginPath(); g.ellipse(x, 48, 14, 9, 0, 0, Math.PI * 2); g.stroke();
        g.fillStyle = hex2; g.beginPath(); g.arc(x, 48, 6.5, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#141210'; g.beginPath(); g.arc(x, 48, 2.6, 0, Math.PI * 2); g.fill();
      }
      break;
    }
    case 'brows': {
      g.strokeStyle = hex2; g.lineWidth = 6;
      g.beginPath(); g.moveTo(22, 54); g.quadraticCurveTo(38, 36, 52, 50); g.stroke();
      g.beginPath(); g.moveTo(60, 50); g.quadraticCurveTo(72, 36, 88, 54); g.stroke();
      break;
    }
    case 'face': {
      g.strokeStyle = hex2; g.lineWidth = 4;
      g.beginPath(); g.ellipse(48, 48, 24, 30, 0, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#e8c49a'; g.beginPath(); g.ellipse(48, 48, 19, 25, 0, 0, Math.PI * 2); g.fill();
      break;
    }
    case 'sarees': {
      g.fillStyle = hex2;
      g.beginPath(); g.moveTo(48, 18); g.lineTo(78, 78); g.lineTo(18, 78); g.closePath(); g.fill();
      g.fillStyle = hex3; g.fillRect(18, 70, 60, 8);
      if (item.patch.pattern && item.patch.pattern !== 'none') { g.fillStyle = hex3; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(34 + i * 8, 38 + (i % 2) * 10, 3, 0, Math.PI * 2); g.fill(); } }
      break;
    }
    case 'tops': case 'outfits': {
      g.fillStyle = hex2;
      g.beginPath(); g.moveTo(38, 22); g.lineTo(58, 22); g.lineTo(74, 34); g.lineTo(66, 44); g.lineTo(62, 38); g.lineTo(62, 80); g.lineTo(34, 80); g.lineTo(34, 38); g.lineTo(30, 44); g.lineTo(22, 34); g.closePath(); g.fill();
      if (hex3 !== hex2) { g.fillStyle = hex3; g.fillRect(34, 74, 28, 6); }
      break;
    }
    case 'skirts': {
      g.fillStyle = hex2;
      g.beginPath(); g.moveTo(38, 30); g.lineTo(58, 30); g.lineTo(76, 82); g.lineTo(20, 82); g.closePath(); g.fill();
      g.fillStyle = hex3; g.fillRect(20, 76, 56, 6);
      break;
    }
    case 'bottoms': {
      g.fillStyle = hex2;
      g.fillRect(34, 22, 28, 26);
      g.fillRect(34, 44, 11, 40); g.fillRect(51, 44, 11, 40);
      break;
    }
    case 'dresses': {
      g.fillStyle = hex2;
      g.beginPath(); g.moveTo(40, 20); g.lineTo(56, 20); g.lineTo(60, 44); g.lineTo(78, 84); g.lineTo(18, 84); g.lineTo(36, 44); g.closePath(); g.fill();
      g.fillStyle = hex3; g.fillRect(18, 78, 60, 6);
      break;
    }
    case 'makeup': {
      g.fillStyle = hex2;
      g.beginPath(); g.ellipse(48, 52, 24, 13, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.45)';
      g.beginPath(); g.ellipse(40, 46, 7, 3.4, -0.3, 0, Math.PI * 2); g.fill();
      break;
    }
    case 'body': {
      g.fillStyle = '#e8c49a';
      g.beginPath(); g.arc(48, 26, 10, 0, Math.PI * 2); g.fill();
      g.fillRect(40, 38, 16, 26); g.fillRect(38, 66, 9, 20); g.fillRect(50, 66, 9, 20);
      g.strokeStyle = hex2; g.lineWidth = 3;
      g.strokeRect(34, 36, 28, 30);
      break;
    }
    case 'footwear': {
      g.fillStyle = hex2;
      g.beginPath(); g.ellipse(44, 58, 26, 12, 0, 0, Math.PI * 2); g.fill();
      g.fillRect(20, 46, 30, 12);
      g.fillStyle = hex3; g.fillRect(20, 68, 44, 5);
      break;
    }
    case 'accessories': {
      g.strokeStyle = hex2; g.lineWidth = 5;
      g.beginPath(); g.arc(48, 48, 22, 0, Math.PI * 2); g.stroke();
      g.fillStyle = hex3;
      g.beginPath(); g.arc(48, 48, 9, 0, Math.PI * 2); g.fill();
      break;
    }
  }
  return c.toDataURL('image/png');
}

// ---------- main creator screen ----------
export function CharacterCreator() {
  const setScreen = useStore(s => s.setScreen);
  const save = useStore(s => s.save);
  const patchSave = useStore(s => s.patchSave);
  const showToast = useStore(s => s.showToast);

  const [committed, setCommitted] = useState<HumanLook>(() => {
    const c = (save.appearance as { custom?: HumanLook }).custom;
    return c ? JSON.parse(JSON.stringify(c)) : baseSishnaLook();
  });
  const [previewPatch, setPreviewPatch] = useState<Partial<HumanLook> | null>(null);
  const [cat, setCat] = useState<CatId>('hair');
  const [sub, setSub] = useState<string>('long');
  const [view, setView] = useState<CamView>('front');
  const [history, setHistory] = useState<HumanLook[]>([]);
  const [redoStack, setRedoStack] = useState<HumanLook[]>([]);
  const [saveOpen, setSaveOpen] = useState(false);
  const [lookName, setLookName] = useState('');
  const [renaming, setRenaming] = useState<string | null>(null);

  const draft = useMemo(() => (previewPatch ? mergeLook(committed, previewPatch) : committed), [committed, previewPatch]);
  const looks = ((save.appearance as { looks?: SavedLook[] }).looks) || [];

  const persist = useCallback((look: HumanLook) => {
    patchSave(s => {
      (s.appearance as { custom?: HumanLook; outfit?: string; skin?: number; hair?: number; height?: number }).custom = JSON.parse(JSON.stringify(look));
      s.appearance.skin = look.skin;
      s.appearance.hair = look.hairColor;
      s.appearance.height = Math.max(0.92, Math.min(1.08, look.height / 1.62));
    });
  }, [patchSave]);

  const commit = useCallback((patch: Partial<HumanLook>, next?: HumanLook) => {
    const merged = next ?? mergeLook(committed, patch);
    setHistory(h => [...h.slice(-39), committed]);
    setRedoStack([]);
    setCommitted(merged);
    setPreviewPatch(null);
    persist(merged);
    audio.pickup();
  }, [committed, persist]);

  const undo = useCallback(() => {
    setHistory(h => {
      if (!h.length) return h;
      const prev = h[h.length - 1];
      setRedoStack(r => [...r, committed]);
      setCommitted(prev);
      setPreviewPatch(null);
      persist(prev);
      return h.slice(0, -1);
    });
  }, [committed, persist]);

  const redo = useCallback(() => {
    setRedoStack(r => {
      if (!r.length) return r;
      const next = r[r.length - 1];
      setHistory(h => [...h, committed]);
      setCommitted(next);
      setPreviewPatch(null);
      persist(next);
      return r.slice(0, -1);
    });
  }, [committed, persist]);

  const reset = useCallback(() => {
    const base = baseSishnaLook();
    setHistory(h => [...h.slice(-39), committed]);
    setRedoStack([]);
    setCommitted(base);
    setPreviewPatch(null);
    persist(base);
    showToast('Back to the original Sishna look', '🌸');
  }, [committed, persist, showToast]);

  const randomise = useCallback(() => {
    // randomise styles & colours only — facial identity sliders preserved
    const base = JSON.parse(JSON.stringify(committed)) as HumanLook;
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const hairStyles: HumanLook['hairStyle'][] = ['long', 'longWavy', 'longCurly', 'shoulder', 'bob', 'ponytail', 'highPonytail', 'bun', 'juda', 'braid', 'doubleBraid', 'frenchBraid', 'halfUp'];
    base.hairStyle = pick(hairStyles);
    base.hairLength = 0.35 + Math.random() * 0.6;
    base.hairVolume = 0.3 + Math.random() * 0.6;
    base.fringe = pick(['none', 'none', 'side', 'curtain', 'straight'] as const);
    base.hairColor = pick([0x18120e, 0x2e1f18, 0x4a3320, 0x14100c]);
    const outfitItems = CATALOG.find(c => c.id === 'outfits')!.subs.flatMap(s => s.items || []);
    const outfit = pick(outfitItems);
    const withOutfit = mergeLook(base, outfit.patch);
    const shoeCats = CATALOG.find(c => c.id === 'footwear')!.subs.flatMap(s => s.items || []);
    const withShoes = mergeLook(withOutfit, pick(shoeCats).patch);
    const accItems = CATALOG.find(c => c.id === 'accessories')!.subs.flatMap(s => s.items || []);
    const acc = pick(accItems);
    const withAcc = mergeLook(withShoes, acc.patch);
    setHistory(h => [...h.slice(-39), committed]);
    setRedoStack([]);
    setCommitted(withAcc);
    setPreviewPatch(null);
    persist(withAcc);
    audio.reward();
    showToast(`Randomised with ${outfit.name}`, '🎲');
  }, [committed, persist, showToast]);

  // ---------- persistence: saved looks ----------
  const saveLook = () => {
    const name = lookName.trim() || `Look ${looks.length + 1}`;
    const nl: SavedLook[] = [...looks, { id: `lk${Date.now()}`, name, look: JSON.parse(JSON.stringify(draft)) }];
    patchSave(s => { (s.appearance as { looks?: SavedLook[] }).looks = nl; });
    setSaveOpen(false);
    setLookName('');
    audio.reward();
    showToast(`Saved "${name}"`, '💾');
  };
  const loadLook = (l: SavedLook) => {
    setHistory(h => [...h.slice(-39), committed]);
    setRedoStack([]);
    const copy = JSON.parse(JSON.stringify(l.look)) as HumanLook;
    setCommitted(copy);
    setPreviewPatch(null);
    persist(copy);
    audio.pickup();
    showToast(`Loaded "${l.name}"`, '👗');
  };
  const deleteLook = (id: string) => {
    patchSave(s => { (s.appearance as { looks?: SavedLook[] }).looks = looks.filter(l => l.id !== id); });
    showToast('Outfit deleted', '🗑️');
  };
  const renameLook = (id: string, name: string) => {
    patchSave(s => { (s.appearance as { looks?: SavedLook[] }).looks = looks.map(l => l.id === id ? { ...l, name } : l); });
    setRenaming(null);
    showToast('Outfit renamed', '✏️');
  };

  // ---------- derived ----------
  const category = CATALOG.find(c => c.id === cat)!;
  const subCat: SubCat | undefined = category.subs.find(s => s.id === sub) || category.subs[0];
  const selectCat = (id: CatId) => {
    setCat(id);
    const c = CATALOG.find(cc => cc.id === id)!;
    setSub(c.subs[0].id);
    audio.click();
  };

  const getNum = (key: string): number => {
    if (key.includes('.')) {
      const [o, k] = key.split('.');
      return ((draft as unknown as Record<string, Record<string, number>>)[o]?.[k] ?? 0.5);
    }
    return (draft as unknown as Record<string, number>)[key] ?? 0.5;
  };
  const setNum = (key: string, v: number) => {
    if (key.includes('.')) {
      const [o, k] = key.split('.');
      setPreviewPatch(p => ({ ...(p || {}), [o]: { ...(draft as unknown as Record<string, Record<string, number>>)[o], [k]: v } }));
    } else {
      setPreviewPatch(p => ({ ...(p || {}), [key]: v }));
    }
  };
  const commitSliders = () => {
    if (previewPatch) commit(previewPatch);
  };

  const renderGallery = () => {
    if (!subCat) return null;
    const itemBtn = (item: ItemDef) => {
      const selected = lookMatchesPatch(committed, item.patch);
      const previewing = previewPatch && lookMatchesPatch(mergeLook(committed, previewPatch), item.patch);
      return (
        <button
          key={item.id}
          className={`cc-item ${selected ? 'cc-sel' : ''} ${previewing ? 'cc-preview' : ''}`}
          onClick={() => { setPreviewPatch(item.patch); audio.click(); }}
          onDoubleClick={() => commit(item.patch)}
          title={`${item.name} — click to preview, double-click to apply`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={thumbFor(cat, item)} alt="" className="cc-thumb" />
          <span className="cc-item-name">{item.name}</span>
          {selected && <span className="cc-badge">WORN</span>}
          {!selected && previewing && <span className="cc-badge cc-badge-preview">PREVIEW</span>}
        </button>
      );
    };

    if (subCat.items) return <div className="cc-grid">{subCat.items.map(itemBtn)}</div>;

    return (
      <div className="cc-sliders">
        {subCat.sliders?.map(sl => (
          <div key={sl.key} className="cc-slider-row">
            <label htmlFor={`sl-${sl.key}`}>{sl.name}</label>
            <input
              id={`sl-${sl.key}`}
              type="range"
              min={sl.min} max={sl.max} step={sl.step}
              value={sl.isHeight ? (draft.height / 1.62) : getNum(sl.key)}
              onChange={e => setNum(sl.key, sl.isHeight ? Number(e.target.value) : Number(e.target.value))}
              onPointerUp={commitSliders}
              onKeyUp={commitSliders}
            />
            <span className="cc-slider-val">{sl.isHeight ? `${Math.round(draft.height * 100)} cm` : `${Math.round((sl.isHeight ? draft.height / 1.62 : getNum(sl.key)) * 100)}%`}</span>
          </div>
        ))}
        {subCat.swatches?.map(sw => (
          <div key={sw.id} className="cc-swatches">
            <div className="cc-sw-title">{sw.name}</div>
            <div className="cc-sw-row">
              {PALETTE.map(c => (
                <button
                  key={`${sw.id}-${c}`}
                  className={`cc-swatch ${(draft as unknown as Record<string, number>)[sw.key] === c ? 'cc-swatch-sel' : ''}`}
                  style={{ background: `#${c.toString(16).padStart(6, '0')}` }}
                  aria-label={`${sw.name} #${c.toString(16)}`}
                  onClick={() => commit({ [sw.key]: c } as Partial<HumanLook>)}
                />
              ))}
            </div>
          </div>
        ))}
        {subCat.id === 'sareestyle' && (
          <div className="cc-swatches">
            <div className="cc-sw-title">Saree colour</div>
            <div className="cc-sw-row">
              {PALETTE.map(c => (
                <button key={`sc-${c}`} className={`cc-swatch ${draft.bottom === c ? 'cc-swatch-sel' : ''}`} style={{ background: `#${c.toString(16).padStart(6, '0')}` }} aria-label="saree colour" onClick={() => commit({ bottom: c })} />
              ))}
            </div>
            <div className="cc-sw-title">Border colour</div>
            <div className="cc-sw-row">
              {PALETTE.map(c => (
                <button key={`bc-${c}`} className={`cc-swatch ${draft.sareeBorder === c ? 'cc-swatch-sel' : ''}`} style={{ background: `#${c.toString(16).padStart(6, '0')}` }} aria-label="border colour" onClick={() => commit({ sareeBorder: c })} />
              ))}
            </div>
            <div className="cc-sw-title">Blouse colour</div>
            <div className="cc-sw-row">
              {PALETTE.map(c => (
                <button key={`blc-${c}`} className={`cc-swatch ${draft.blouseColor === c ? 'cc-swatch-sel' : ''}`} style={{ background: `#${c.toString(16).padStart(6, '0')}` }} aria-label="blouse colour" onClick={() => commit({ blouseColor: c, top: c })} />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="screen cc-screen" style={{ backgroundImage: "url('/assets/backgrounds/bg_avatar_studio.webp')" }}>
      <div className="screen-veil" />
      <BackButton onClick={() => setScreen('menu')} />
      <h1 className="screen-title">CHARACTER CREATOR</h1>

      <div className="cc-layout">
        {/* category rail */}
        <nav className="cc-cats" aria-label="Customisation categories">
          {CATALOG.map(c => (
            <button key={c.id} className={`cc-cat ${cat === c.id ? 'cc-cat-sel' : ''}`} onClick={() => selectCat(c.id)}>
              <span className="cc-cat-icon">{c.icon}</span>
              <span>{c.name}</span>
            </button>
          ))}
        </nav>

        {/* 3D preview + tools */}
        <section className="cc-center">
          <CreatorStage look={draft} view={view} />
          <div className="cc-views">
            {(['front', 'side', 'back', 'face'] as CamView[]).map(v => (
              <button key={v} className={`gbtn gbtn-secondary cc-view-btn ${view === v ? 'cc-view-sel' : ''}`} onClick={() => setView(v)}>
                {v === 'front' ? 'FRONT' : v === 'side' ? 'SIDE' : v === 'back' ? 'BACK' : 'CLOSE-UP'}
              </button>
            ))}
          </div>
          <div className="cc-tools">
            <button className="gbtn gbtn-secondary" onClick={undo} disabled={!history.length} title="Undo">↩ UNDO</button>
            <button className="gbtn gbtn-secondary" onClick={redo} disabled={!redoStack.length} title="Redo">↪ REDO</button>
            <button className="gbtn gbtn-secondary" onClick={randomise} title="Randomise styles (facial identity preserved)">🎲 RANDOM</button>
            <button className="gbtn gbtn-secondary" onClick={reset} title="Reset to original Sishna appearance">RESET</button>
          </div>
        </section>

        {/* subcategories + gallery */}
        <section className="cc-panel">
          <div className="cc-subs" role="tablist">
            {category.subs.map(s => (
              <button key={s.id} role="tab" aria-selected={sub === s.id} className={`cc-sub ${sub === s.id ? 'cc-sub-sel' : ''}`} onClick={() => { setSub(s.id); audio.click(); }}>
                {s.name}
              </button>
            ))}
          </div>
          <div className="cc-gallery">{renderGallery()}</div>

          {/* apply / cancel bar for item previews */}
          {previewPatch && (
            <div className="cc-applybar">
              <span>Previewing — apply this change?</span>
              <button className="gbtn gbtn-primary" onClick={() => commit(previewPatch)}>✓ APPLY</button>
              <button className="gbtn gbtn-secondary" onClick={() => setPreviewPatch(null)}>✕ CANCEL</button>
            </div>
          )}

          {/* saved looks */}
          <div className="cc-looks">
            <div className="cc-looks-head">
              <span className="cc-looks-title">Saved outfits ({looks.length})</span>
              <button className="gbtn gbtn-secondary cc-small" onClick={() => setSaveOpen(true)}>+ SAVE OUTFIT</button>
            </div>
            <div className="cc-looks-list">
              {looks.length === 0 && <div className="cc-looks-empty">Save your first coordinated look — it will load onto the character in every world.</div>}
              {looks.map(l => (
                <div key={l.id} className="cc-look-chip">
                  {renaming === l.id ? (
                    <input
                      className="login-input cc-rename"
                      value={lookName}
                      autoFocus
                      onChange={e => setLookName(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') renameLook(l.id, lookName.trim() || l.name); }}
                      placeholder="New name"
                    />
                  ) : (
                    <button className="cc-look-name" onClick={() => loadLook(l)} title="Load this outfit">{l.name}</button>
                  )}
                  {renaming === l.id ? (
                    <button className="cc-look-x" onClick={() => renameLook(l.id, lookName.trim() || l.name)} title="Confirm rename">✓</button>
                  ) : (
                    <button className="cc-look-x" onClick={() => { setRenaming(l.id); setLookName(l.name); }} title="Rename">✏️</button>
                  )}
                  <button className="cc-look-x" onClick={() => deleteLook(l.id)} title="Delete">🗑️</button>
                </div>
              ))}
            </div>
            {saveOpen && (
              <div className="cc-save-row">
                <input className="login-input" value={lookName} onChange={e => setLookName(e.target.value)} placeholder="Outfit name (e.g. Onam Kasavu)" autoFocus
                  onKeyDown={e => { if (e.key === 'Enter') saveLook(); }} />
                <button className="gbtn gbtn-primary cc-small" onClick={saveLook}>SAVE</button>
                <button className="gbtn gbtn-secondary cc-small" onClick={() => { setSaveOpen(false); setLookName(''); }}>CANCEL</button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

// shared colour palette for swatch rows
const PALETTE = [
  0xf2f2f0, 0xe8e0cc, 0xd8b84a, 0xe8c85a, 0xe0a83a, 0xc97a1a, 0xa85a2a, 0x8a5a3a,
  0xa8422a, 0xa4243a, 0x8a2a4a, 0x6a1a2a, 0xa83a6a, 0xd87898, 0xe0705a, 0x2fa8a0,
  0x1a6a48, 0x6a7a3a, 0x6a9ad0, 0x4a6a9a, 0x24365e, 0x1c1c20, 0x2e3238, 0x5a5f66,
  0x9a86c0, 0x6a3a7a, 0x3e5a80, 0xc0c4cc
];
