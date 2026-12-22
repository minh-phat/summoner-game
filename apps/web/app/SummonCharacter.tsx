'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

type CharacterKind = 'naruto' | 'goku';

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

function buildCharacter(kind: CharacterKind) {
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
    return () => { cancelAnimationFrame(animation); observer.disconnect(); scene.traverse((object) => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); const mats = Array.isArray(object.material) ? object.material : [object.material]; mats.forEach((mat) => mat.dispose()); } }); renderer.dispose(); renderer.domElement.remove(); };
  }, [kind]);
  return <div className={`summon-3d summon-3d-${kind}`} ref={mount} aria-label={kind === 'naruto' ? 'Naruto 3D' : 'Songoku 3D'} />;
}
