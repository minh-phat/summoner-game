'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export type CharacterKind = 'naruto' | 'goku';

function createToonGradient() {
  const canvas = document.createElement('canvas');
  canvas.width = 4; canvas.height = 1;
  const ctx = canvas.getContext('2d')!;
  ['#5c4b47', '#c4c4c4', '#c4c4c4', '#ffffff'].forEach((color, index) => {
    ctx.fillStyle = color; ctx.fillRect(index, 0, 1, 1);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.NearestFilter; texture.magFilter = THREE.NearestFilter;
  return texture;
}

function createNarutoFaceTexture() {
  const canvas = document.createElement('canvas'); canvas.width = 2048; canvas.height = 1024;
  const ctx = canvas.getContext('2d')!; const w = canvas.width; const h = canvas.height;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#ffaa44'); grad.addColorStop(.45, '#f47b20'); grad.addColorStop(.85, '#c94c0e'); grad.addColorStop(1, '#8a2b06');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  const cx = w / 2; const cy = h * .52;
  const shade = ctx.createRadialGradient(cx, cy, 80, cx, cy, 700);
  shade.addColorStop(0, 'rgba(255,220,140,.25)'); shade.addColorStop(.6, 'rgba(255,120,20,0)'); shade.addColorStop(1, 'rgba(40,10,0,.35)');
  ctx.fillStyle = shade; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#0a0a0a'; ctx.lineCap = 'round';
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    ctx.lineWidth = 10 - i * 1.2; ctx.beginPath();
    ctx.moveTo(cx + side * (135 + i * 6), cy + 72 + i * 32 - i * 4);
    ctx.quadraticCurveTo(cx + side * 195, cy + 72 + i * 32 + 8 + i * 4, cx + side * (255 - i * 8), cy + 72 + i * 32 - 10 + i * 12);
    ctx.stroke();
  }
  for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(cx + side * 112, cy - 12); ctx.scale(side, 1);
    ctx.beginPath(); ctx.moveTo(-68, 4); ctx.quadraticCurveTo(-10, -28, 74, -44); ctx.quadraticCurveTo(86, 12, 46, 36); ctx.quadraticCurveTo(-22, 48, -68, 4); ctx.closePath();
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 11; ctx.strokeStyle = '#000'; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(-72, 2); ctx.quadraticCurveTo(-10, -30, 78, -46); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(cx + side * 116, cy - 48); ctx.scale(side, 1);
    ctx.beginPath(); ctx.moveTo(-88, 22); ctx.lineTo(94, -36); ctx.lineTo(86, -12); ctx.lineTo(-76, 36); ctx.closePath();
    ctx.fillStyle = '#f2c94c'; ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = '#000'; ctx.stroke(); ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8; return texture;
}

function createNarutoPlateTexture() {
  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 256;
  const ctx = canvas.getContext('2d')!; const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#b9c4cc'); grad.addColorStop(.28, '#e8eff5'); grad.addColorStop(.5, '#9eaab3'); grad.addColorStop(.75, '#fff'); grad.addColorStop(1, '#626d75');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 512, 256); ctx.strokeStyle = '#080808'; ctx.lineWidth = 14; ctx.strokeRect(0, 0, 512, 256);
  ctx.save(); ctx.translate(256, 128); ctx.scale(.8, .8); ctx.strokeStyle = '#090909'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); let angle = 0; let radius = 4; ctx.moveTo(0, 0);
  for (let i = 0; i < 62; i++) { angle += .18; radius += 1.65; ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius); } ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-20, 70); ctx.lineTo(90, 70); ctx.moveTo(-65, -20); ctx.lineTo(-95, -82); ctx.lineTo(-28, -62); ctx.stroke(); ctx.restore();
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8; return texture;
}

function createGokuTexture() {
  const canvas = document.createElement('canvas'); canvas.width = 2048; canvas.height = 1024;
  const ctx = canvas.getContext('2d')!; const w = canvas.width; const h = canvas.height; const cx = w / 2; const cy = h / 2;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#ff8e1f'); grad.addColorStop(.45, '#f25c05'); grad.addColorStop(.85, '#c43a00'); grad.addColorStop(1, '#7d1e00');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  const shade = ctx.createRadialGradient(cx, h * .48, 70, cx, h * .48, 720);
  shade.addColorStop(0, 'rgba(255,205,110,.28)'); shade.addColorStop(.58, 'rgba(255,100,10,0)'); shade.addColorStop(1, 'rgba(30,5,0,.42)');
  ctx.fillStyle = shade; ctx.fillRect(0, 0, w, h);
  const beltY = h * .72; const beltH = 88;
  ctx.fillStyle = '#1b55a8'; ctx.fillRect(0, beltY, w, beltH); ctx.fillStyle = '#2d74d6'; ctx.fillRect(0, beltY + 12, w, 24);
  ctx.fillStyle = '#0e3269'; ctx.fillRect(0, beltY + beltH - 22, w, 22); ctx.fillStyle = '#000';
  ctx.fillRect(0, beltY - 12, w, 16); ctx.fillRect(0, beltY + beltH - 4, w, 16);
  ctx.lineWidth = 6; for (let x = 80; x < w; x += 260) { ctx.beginPath(); ctx.moveTo(x, beltY + 14); ctx.lineTo(x + 48, beltY + beltH - 14); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(cx - 190, beltY - 10); ctx.quadraticCurveTo(cx, beltY - 105, cx + 190, beltY - 10); ctx.closePath();
  ctx.fillStyle = '#1b55a8'; ctx.fill(); ctx.lineWidth = 12; ctx.strokeStyle = '#000'; ctx.stroke();
  ctx.lineWidth = 10; ctx.lineCap = 'round';
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + side * 215, beltY - 16); ctx.quadraticCurveTo(cx + side * 135, beltY - 90, cx + side * 52, beltY - 78); ctx.stroke(); }
  for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(cx + side * 124, cy - 20); ctx.scale(side, 1);
    ctx.beginPath(); ctx.moveTo(-78, 12); ctx.lineTo(-42, -26); ctx.lineTo(86, -42); ctx.quadraticCurveTo(92, 16, 48, 42); ctx.lineTo(-64, 34); ctx.closePath();
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 12; ctx.strokeStyle = '#000'; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(-82, 10); ctx.lineTo(-42, -28); ctx.lineTo(90, -44); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(cx + side * 126, cy - 52); ctx.scale(side, 1); ctx.beginPath();
    ctx.moveTo(-98, 30); ctx.lineTo(-22, -6); ctx.lineTo(106, -34); ctx.lineTo(96, -8); ctx.lineTo(-18, 18); ctx.lineTo(-88, 48); ctx.closePath();
    ctx.fillStyle = '#0c0e12'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = '#000'; ctx.stroke(); ctx.restore();
  }
  ctx.strokeStyle = '#000'; ctx.lineCap = 'round'; ctx.lineWidth = 9;
  for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + side * 22, cy - 38); ctx.lineTo(cx + side * 8, cy - 6); ctx.stroke(); }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8; return texture;
}

function buildNarutoCountryball() {
  const root = new THREE.Group();
  const toon = createToonGradient();
  const outline = (mesh: THREE.Mesh, thickness = 1.045) => {
    const shell = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color: '#080808', side: THREE.BackSide }));
    shell.scale.setScalar(thickness); mesh.add(shell);
  };
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.62, 64, 64), new THREE.MeshToonMaterial({ map: createNarutoFaceTexture(), gradientMap: toon }));
  body.rotation.y = -Math.PI / 2; outline(body, 1.025); root.add(body);
  const cloth = new THREE.MeshToonMaterial({ color: '#2b3036', gradientMap: toon, side: THREE.DoubleSide });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.66, .56, 64, 1, true), cloth); band.position.y = .56; band.rotation.x = -.06; root.add(band);
  for (const [radius, y] of [[1.57, .84], [1.66, .28]]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, .045, 10, 64), new THREE.MeshBasicMaterial({ color: '#080808' }));
    rim.rotation.x = Math.PI / 2 - .06; rim.position.y = y; root.add(rim);
  }
  const plateGeo = new THREE.CylinderGeometry(1.69, 1.72, .52, 32, 1, false, -.46, .92);
  const plate = new THREE.Mesh(plateGeo, new THREE.MeshToonMaterial({ map: createNarutoPlateTexture(), gradientMap: toon }));
  plate.position.set(0, .55, .01); plate.rotation.x = -.06; root.add(plate);
  const hair = new THREE.MeshToonMaterial({ color: '#ffd54f', gradientMap: toon });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.58, 32, 24, 0, Math.PI * 2, 0, Math.PI * .44), hair); dome.position.y = .14; outline(dome, 1.025); root.add(dome);
  const spikes: Array<[number, number, number, number, number, number, number, number]> = [
    [0,1.15,-.15,-.22,.2,0,.62,1.25],[-.58,1.05,-.05,-.15,.4,.48,.55,1.18],[.58,1.05,-.05,-.15,-.4,-.48,.55,1.18],[-1.05,.85,.1,.05,.5,.92,.48,1.08],[1.05,.85,.1,.05,-.5,-.92,.48,1.08],
    [-.45,.95,-.82,-.95,.2,.45,.58,1.22],[.45,.95,-.82,-.95,-.2,-.45,.58,1.22],[0,.72,-1.15,-1.35,0,0,.62,1.15],[-.85,.62,-.92,-1.1,.6,.85,.52,1.02],[.85,.62,-.92,-1.1,-.6,-.85,.52,1.02],
    [-1.42,.45,.62,2.75,-.35,-.38,.26,.68],[1.42,.45,.62,2.75,.35,.38,.26,.68],[-1.38,.72,-.28,-.35,.4,1.42,.42,.88],[1.38,.72,-.28,-.35,-.4,-1.42,.42,.88],[-.38,.82,1.36,.65,.2,.42,.24,.52],[.32,.84,1.38,.62,-.15,-.32,.22,.48],
  ];
  for (const [x,y,z,rx,ry,rz,r,h] of spikes) {
    const geo = new THREE.ConeGeometry(r, h, 5); geo.translate(0, h * .42, 0);
    const spike = new THREE.Mesh(geo, hair); spike.position.set(x,y,z); spike.rotation.set(rx,ry,rz); outline(spike, 1.065); root.add(spike);
  }
  const tailMat = new THREE.MeshToonMaterial({ color: '#262b30', gradientMap: toon });
  for (const [x,y,z,rx,ry,rz,r,h] of [[-.22,.52,-1.62,-.55,.15,-.32,.18,1.05],[.22,.5,-1.6,-.62,-.2,.35,.16,.92]] as Array<[number,number,number,number,number,number,number,number]>) {
    const geo = new THREE.ConeGeometry(r,h,4); geo.translate(0,-h*.42,0); const tail = new THREE.Mesh(geo,tailMat);
    tail.position.set(x,y,z); tail.rotation.set(rx,ry,rz); outline(tail,1.07); root.add(tail);
  }
  root.scale.setScalar(.43); root.position.y = -.06;
  return root;
}

function buildGokuCountryball() {
  const root = new THREE.Group(); const toon = createToonGradient();
  const outline = (mesh: THREE.Mesh, thickness = 1.045) => {
    const shell = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color: '#080808', side: THREE.BackSide }));
    shell.scale.setScalar(thickness); mesh.add(shell);
  };
  const body = new THREE.Mesh(new THREE.SphereGeometry(1.62, 64, 64), new THREE.MeshToonMaterial({ map: createGokuTexture(), gradientMap: toon }));
  body.rotation.y = -Math.PI / 2; outline(body, 1.025); root.add(body);
  const beltMat = new THREE.MeshToonMaterial({ color: '#1b55a8', gradientMap: toon });
  const knot = new THREE.Mesh(new THREE.BoxGeometry(.46, .34, .24), beltMat); knot.position.set(0, -1.04, 1.24); knot.rotation.x = .68; outline(knot, 1.1); root.add(knot);
  for (const [x, rz, r, h] of [[-.18, -.45, .16, .52], [.18, .45, .16, .52]]) {
    const geo = new THREE.ConeGeometry(r, h, 4); geo.translate(0, -.22, 0);
    const ribbon = new THREE.Mesh(geo, beltMat); ribbon.position.set(x, -1.16, 1.18); ribbon.rotation.set(.55, x < 0 ? .1 : -.1, rz); outline(ribbon, 1.1); root.add(ribbon);
  }
  const hair = new THREE.MeshToonMaterial({ color: '#181c24', gradientMap: toon });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.6, 32, 24, 0, Math.PI * 2, 0, Math.PI * .46), hair);
  dome.position.set(0, .12, -.04); dome.rotation.x = -.18; outline(dome, 1.025); root.add(dome);
  const spikes: Array<[number,number,number,number,number,number,number,number]> = [
    [-1.15,1.02,-.05,.08,.25,.88,.56,1.65],[-1.28,.62,.05,.12,.18,1.38,.5,1.52],[-1.18,.22,.02,.1,.1,1.78,.42,1.18],[-.78,1.24,-.12,-.12,.2,.48,.54,1.48],
    [1.02,1.1,-.05,.05,-.2,-.82,.58,1.72],[1.25,.58,.02,.12,-.2,-1.42,.48,1.48],[1.12,.15,-.04,.05,-.1,-1.85,.4,1.12],
    [-.12,1.28,-.1,-.18,.1,.12,.62,1.42],[.48,1.25,-.14,-.22,-.15,-.35,.54,1.38],
    [-.12,1.22,1.05,2.38,.08,-.15,.32,.88],[.42,1.14,1.08,2.48,-.18,.22,.28,.78],[-.78,1.02,1.06,2.52,.28,-.38,.28,.76],
    [0,.88,-1.12,-1.12,0,0,.68,1.38],[-.68,.78,-.98,-.98,.45,.62,.56,1.28],[.68,.78,-.98,-.98,-.45,-.62,.56,1.28],
    [0,.32,-1.32,-1.52,0,0,.58,1.12],[-.82,.24,-1.08,-1.35,.38,.92,.48,1.05],[.82,.24,-1.08,-1.35,-.38,-.92,.48,1.05],
  ];
  for (const [x,y,z,rx,ry,rz,r,h] of spikes) {
    const geo = new THREE.ConeGeometry(r,h,5); geo.translate(0,h*.44,0);
    const spike = new THREE.Mesh(geo,hair); spike.position.set(x,y,z); spike.rotation.set(rx,ry,rz); outline(spike,1.055); root.add(spike);
  }
  root.scale.setScalar(.43); root.position.y = -.08; return root;
}

function makeEye(lean: number, x: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.22, -0.12);
  shape.quadraticCurveTo(0, -0.25, 0.23, -0.12);
  shape.lineTo(0.2, 0.12);
  shape.quadraticCurveTo(0, 0.19, -0.18, 0.13);
  shape.closePath();
  const group = new THREE.Group();
  const outline = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: '#17131b', side: THREE.DoubleSide }));
  outline.scale.set(1.14, 1.18, 1);
  const white = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: '#fffaf0', side: THREE.DoubleSide }));
  white.position.z = 0.006;
  group.add(outline, white);
  group.position.set(x, 0.23, 0.73);
  group.rotation.z = lean;
  return group;
}

export function buildCharacter(kind: CharacterKind) {
  if (kind === 'naruto') return buildNarutoCountryball();
  if (kind === 'goku') return buildGokuCountryball();
  const root = new THREE.Group();
  const material = (color: string, roughness = 0.86) => new THREE.MeshStandardMaterial({ color, roughness, flatShading: true });
  const addSphere = (parent: THREE.Group, color: string, pos: [number, number, number], scale: [number, number, number]) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.68, 32, 24), material(color));
    mesh.position.set(...pos); mesh.scale.set(...scale); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  };

  // One continuous ball silhouette gives the countryball body and face.
  addSphere(root, kind === 'naruto' ? '#f26b20' : '#ed6b1d', [0, 0, 0], [1, 1, 0.88]);
  // Painted gi panels keep the rounded silhouette while giving each hero a clear costume cue.
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.69, 32, 24, 0, Math.PI * 2, 0.94, 1.62), material(kind === 'naruto' ? '#ff8b28' : '#f18a27'));
  belly.scale.set(1.01, 1.02, 0.89); belly.position.z = 0.015; root.add(belly);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.085, 8, 32), material('#164b9b'));
  collar.position.set(0, 0.43, 0.57); collar.rotation.x = 0.45; collar.scale.set(1.18, 0.7, 1); root.add(collar);

  root.add(makeEye(-0.26, -0.25), makeEye(0.26, 0.25));
  // Dark angular brows make the shared angry-eye design readable at a distance.
  for (const side of [-1, 1]) {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.075, 0.07), material('#17131b'));
    brow.position.set(side * 0.25, 0.43, 0.75); brow.rotation.z = side * -0.32; root.add(brow);
  }
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.04), material('#5a1e23'));
  mouth.position.set(0, -0.13, 0.77); root.add(mouth);

  if (kind === 'naruto') {
    // Leaf village headband, plate, and chunky hand-painted hair spikes.
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.09, 8, 32, Math.PI), material('#263b5c'));
    band.position.set(0, 0.48, 0.36); band.rotation.z = Math.PI; band.scale.set(1.3, 0.66, 1); root.add(band);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.06), material('#b9c8cc'));
    plate.position.set(0, 0.48, 0.78); root.add(plate);
    const mark = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 12), material('#31526a'));
    mark.position.set(0, 0.48, 0.82); root.add(mark);
    for (let i = 0; i < 9; i++) {
      const angle = Math.PI * (0.13 + i * 0.092);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.48 + (i % 3) * 0.06, 5), material(i % 2 ? '#ffcf39' : '#ffd94c'));
      spike.position.set(Math.cos(angle) * 0.49, 0.62 + Math.sin(angle) * 0.38, 0.02);
      spike.rotation.z = -angle + Math.PI / 2; spike.rotation.x = -0.18; root.add(spike);
    }
    // Three whisker marks on each cheek.
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.025, 0.025), material('#9d3e20'));
      line.position.set(side * 0.49, -0.04 - i * 0.07, 0.66); line.rotation.z = side * -0.12; root.add(line);
    }
  } else {
    // Goku's unmistakable upward black hair silhouette.
    for (let i = 0; i < 7; i++) {
      const angle = Math.PI * (0.13 + i * 0.115);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.65 + (i % 2) * 0.15, 5), material('#171823'));
      spike.position.set(Math.cos(angle) * 0.44, 0.57 + Math.sin(angle) * 0.32, 0.02);
      spike.rotation.z = -angle + Math.PI / 2; root.add(spike);
    }
    // Blue gi ties at the neckline and a small chest emblem.
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), material('#1e55a6'));
    knot.position.set(0, 0.39, 0.72); root.add(knot);
    const badge = new THREE.Mesh(new THREE.CircleGeometry(0.12, 16), material('#f7d34c'));
    badge.position.set(0.42, -0.34, 0.58); root.add(badge);
    const symbol = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.02), material('#d84b24'));
    symbol.position.set(0.42, -0.34, 0.6); root.add(symbol);
  }
  return root;
}

export default function SummonCharacter({ kind }: { kind: CharacterKind }) {
  const mount = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
    camera.position.set(0, 0.08, 4.8);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight('#fff1da', '#45346e', 2.1));
    const key = new THREE.DirectionalLight('#fff3cb', 3.2); key.position.set(-3, 4, 5); key.castShadow = true; scene.add(key);
    const rim = new THREE.PointLight(kind === 'naruto' ? '#ff873f' : '#6b8dff', 16, 5); rim.position.set(1.8, 0.8, -1.2); scene.add(rim);
    const character = buildCharacter(kind); scene.add(character);
    const resize = () => { const width = host.clientWidth || 1; const height = host.clientHeight || 1; renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix(); };
    const observer = new ResizeObserver(resize); observer.observe(host); resize();
    let frame = 0;
    let animation = 0;
    const animate = () => { frame += 0.018; character.position.y = Math.sin(frame) * 0.035; character.rotation.y = Math.sin(frame * 0.6) * 0.045; renderer.render(scene, camera); animation = requestAnimationFrame(animate); };
    animate();
    return () => { cancelAnimationFrame(animation); observer.disconnect(); scene.traverse((object) => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); const mats = Array.isArray(object.material) ? object.material : [object.material]; mats.forEach((mat) => { const textured = mat as THREE.Material & { map?: THREE.Texture; gradientMap?: THREE.Texture }; textured.map?.dispose(); textured.gradientMap?.dispose(); mat.dispose(); }); } }); renderer.dispose(); renderer.domElement.remove(); };
  }, [kind]);
  return <div className={`summon-3d summon-3d-${kind}`} ref={mount} aria-label={kind === 'naruto' ? 'Naruto 3D' : 'Songoku 3D'} />;
}
