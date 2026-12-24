/** Draws pals at exact places on the page, in CSS pixels, so the live pal lands on top of its waiting picture. */
import * as THREE from 'three';
import type { Pal } from './rig';

/** How many character units fit in the height of a pal's box. The pictures in public/pals/*-poster.webp use the same frame. */
export const FRAME = { height: 2.86, width: 2.86, below: 0.12 } as const;
export interface Place { readonly x: number; readonly floor: number; readonly height: number; readonly depth?: number; readonly fade?: number }

export function createStage(canvas: HTMLCanvasElement, { shadow = '#3d5663' } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' }); renderer.setClearAlpha(0);
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(0, 1, 0, -1, -9000, 9000);
  const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [k, a] of [[0, 0.9], [0.25, 0.62], [0.55, 0.22], [0.8, 0.05], [1, 0]] as const) g.addColorStop(k, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const plane = new THREE.PlaneGeometry(1, 1), actors = new Map<Pal, { holder: THREE.Group; marks: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] }>(); let ratio = 0;
  return {
    add(pal: Pal) {
      const holder = new THREE.Group(), f = pal.id === 'ziggy' ? 0.27 : 0.29; const patch = (w: number, h: number, x: number, o: number) => { const m = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: soft, color: shadow, transparent: true, opacity: o, depthTest: false, depthWrite: false })); m.scale.set(w, h, 1); m.position.set(x, 0.01, 0); m.userData.o = o; holder.add(m); return m; };
      actors.set(pal, { holder, marks: [patch(2.4, 0.34, -0.04, 0.5), patch(0.8, 0.12, -f, 0.75), patch(0.8, 0.12, f, 0.75)] }); holder.add(pal.root); scene.add(holder);
    },
    remove(pal: Pal) { const a = actors.get(pal); if (!a) return; scene.remove(a.holder); a.marks.forEach((m) => m.material.dispose()); actors.delete(pal); pal.dispose(); },
    place(pal: Pal, { x, floor, height, depth = 0 }: Place) { const a = actors.get(pal); if (!a) return; const s = height / FRAME.height; a.holder.position.set(x, -floor, 0); a.holder.scale.setScalar(s); pal.root.renderOrder = 100 + Math.round(depth * 10); },
    size(w: number, h: number) { const r = Math.min(Math.max(devicePixelRatio, 1.5), w * h > 1_500_000 ? 1.75 : 2.5); if (r !== ratio) renderer.setPixelRatio((ratio = r)); renderer.setSize(w, h, false); camera.right = w; camera.bottom = -h; camera.updateProjectionMatrix(); },
    render() { for (const [pal, { marks }] of actors) marks.forEach((m, i) => { m.material.opacity = (m.userData.o as number) * (1 - Math.min(1, pal.lift * (i ? 5 : 2))); }); renderer.render(scene, camera); },
    dispose() { for (const pal of [...actors.keys()]) this.remove(pal); plane.dispose(); soft.dispose(); renderer.dispose(); },
  };
}
export type Stage = ReturnType<typeof createStage>;
