// Camera, contact shadows and render loop surface. The art carries its own studio light, so there are no scene lights to pay for.
import * as THREE from './vendor/three.module.js';

export function createStage(canvas, { shadow = '#3d5663', dpr = Math.min(Math.max(devicePixelRatio, 1.5), 2) } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' }); renderer.setPixelRatio(dpr); renderer.setClearAlpha(0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60); camera.position.set(0, 1.75, 9.5); camera.lookAt(0, 1.35, 0);
  const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 0.9], [0.25, 0.62], [0.55, 0.22], [0.8, 0.05], [1, 0]].forEach(([k, a]) => g.addColorStop(k, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const pals = [];
  return {
    renderer, scene, camera,
    add(pal, x = 0, z = 0, s = 1) {
      const holder = new THREE.Group(); holder.position.set(x, 0, z); holder.scale.setScalar(s); holder.add(pal.root);
      const patch = (w, d, px, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: soft, color: shadow, transparent: true, opacity: o, depthTest: false, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(px, 0, 0.05); m.userData.o = o; holder.add(m); return m; };
      const f = pal.id === 'ziggy' ? 0.27 : 0.29; const marks = [patch(2.5, 2.3, -0.06, 0.5), patch(0.8, 0.75, -f, 0.75), patch(0.8, 0.75, f, 0.75)]; pals.push({ pal, holder, marks }); scene.add(holder); return holder;
    },
    remove(holder) { scene.remove(holder); pals.splice(pals.findIndex((p) => p.holder === holder), 1); },
    size(w, h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    render() { for (const { pal, holder, marks } of pals) { pal.root.renderOrder = 100 + Math.round(holder.position.z * 10); marks.forEach((m, i) => (m.material.opacity = m.userData.o * (1 - Math.min(1, (pal.lift ?? 0) * (i ? 5 : 2))))); } renderer.render(scene, camera); },
  };
}
