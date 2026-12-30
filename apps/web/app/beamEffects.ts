import * as THREE from 'three';
import { ray } from './combatStats';

const unit = (x: number) => THREE.MathUtils.clamp(x, 0, 1);
const up = new THREE.Vector3(0, 1, 0);

// All travelling effects use local +Y along the shot. Detached bursts stay in world space.
export function createBeamEffects(scene: THREE.Scene, root: THREE.Group) {
  const axis = new THREE.Group();
  const light = new THREE.PointLight(0x36ccff, 0, 6);
  root.add(axis, light);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const temp = new THREE.Object3D();
  function pool(parent: THREE.Group, count: number, color: number, smoke = false) {
    const mesh = new THREE.InstancedMesh(smoke ? new THREE.IcosahedronGeometry(1, 1) : new THREE.OctahedronGeometry(1),
      new THREE.MeshBasicMaterial({ color, opacity: smoke ? .27 : 1, transparent: true, depthWrite: false, fog: false }), count);
    mesh.frustumCulled = false;
    mesh.renderOrder = 17;
    parent.add(mesh);
    return (draw: (i: number) => void) => {
      for (let i = 0; i < count; i++) {
        temp.rotation.set(0, 0, 0);
        draw(i);
        temp.updateMatrix();
        mesh.setMatrixAt(i, temp.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };
  }
  function ring(parent: THREE.Group, color: number) {
    const mesh = new THREE.Mesh(new THREE.RingGeometry(.94, 1, 48),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false }));
    mesh.rotation.x = Math.PI / 2;
    mesh.renderOrder = 18;
    parent.add(mesh);
    return mesh;
  }
  const bands = [0xffffff, 0x50edff, 0xaaffff].map(c => ring(axis, c));
  const streaks = pool(axis, 48, 0xadffff);
  const arcs = pool(axis, 36, 0xf2ffff);
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  function burst() {
    const group = new THREE.Group();
    group.visible = false;
    scene.add(group);
    const waves = [ring(group, 0xbaffff), ring(group, 0x39ceff)];
    const sparks = pool(group, 32, 0x9affff);
    const dust = pool(group, 18, 0xe0cda8, true);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16),
      new THREE.MeshBasicMaterial({ color: 0x86faff, transparent: true, depthWrite: false }));
    group.add(globe);
    let start = -Infinity, power = 1, ground = false;
    return {
      emit(now: number, pos: THREE.Vector3, dir: THREE.Vector3, strength: number, grounded: boolean) {
        start = now;
        group.position.copy(pos);
        group.rotation.y = Math.atan2(dir.x, dir.z);
        power = strength;
        ground = grounded;
      },
      update(now: number) {
        const t = (now - start) / 510;
        group.visible = t >= 0 && t < 1;
        if (!group.visible) return;
        const spread = 1 - (1 - t) ** 3;
        waves.forEach((wave, i) => {
          wave.visible = !i || power > 1.5;
          wave.rotation.x = i ? Math.PI / 2 : 0;
          wave.scale.setScalar((.45 + spread * 2.2) * power);
          wave.material.opacity = (1 - t) ** 2;
        });
        globe.scale.setScalar(power * (.35 + spread * .85));
        globe.material.opacity = (reduced.matches ? .24 : .78) * (1 - t) ** 3;
        sparks(i => {
          const angle = i * 2.4, r = (.4 + spread * (1 + i % 5 * .33)) * power;
          temp.position.set(Math.cos(angle) * r, Math.sin(angle) * r, -spread * (i % 7) * .42);
          temp.quaternion.setFromUnitVectors(up, a.copy(temp.position).normalize());
          temp.scale.set(.05, .48, .05).multiplyScalar((1 - t) * power);
        });
        dust(i => {
          const side = Math.sin(i * 4.3);
          temp.position.set(side * (.6 + spread * power), .12 + t * (.35 + i % 3 * .22) - group.position.y,
            -spread * (1 + i % 5 * .55) * power);
          temp.scale.set(.44, .26, .38).multiplyScalar(ground ? Math.sin(Math.PI * t) : 0);
        });
      },
    };
  }
  const muzzle = burst(), impact = burst();
  const residue = new THREE.Group();
  scene.add(residue);
  residue.visible = false;
  const fragments = pool(residue, 72, 0x6beaff);
  let end = -Infinity, lastLength = 0, impactAt = -Infinity, final = false;
  return {
    release(now: number, pos: THREE.Vector3, dir: THREE.Vector3, grounded: boolean) {
      muzzle.emit(now, pos, dir, 1.25, grounded);
    },
    hit(now: number, pos: THREE.Vector3, dir: THREE.Vector3, last: boolean, grounded: boolean) {
      final = last;
      impactAt = now;
      impact.emit(now + (last ? 60 : 0), pos, dir, last ? 1.85 : .85, grounded);
    },
    finish(now: number) {
      end = now;
      residue.position.copy(root.position);
      residue.quaternion.copy(axis.quaternion);
    },
    tick(now: number) {
      muzzle.update(now);
      impact.update(now);
      const t = (now - end) / 500;
      residue.visible = t < 1;
      if (residue.visible) fragments(i => {
        const r = .36 + t * (1 + i % 4 * .25);
        temp.position.set(Math.cos(i * 2.4) * r, lastLength * i / 72, Math.sin(i * 2.4) * r);
        temp.scale.set(.06, .22, .06).multiplyScalar(1 - t);
      });
    },
    flow(now: number, dir: THREE.Vector3, length: number, width: number, charge: boolean, hit: boolean) {
      lastLength = length;
      axis.quaternion.setFromUnitVectors(up, dir);
      light.position.copy(dir).multiplyScalar(.95);
      light.intensity = (reduced.matches ? 3 : 8) * width;
      bands.forEach((band, i) => {
        const p = (now / 430 + i / 3) % 1;
        band.position.y = charge ? .95 : length * p;
        band.rotation.set(Math.PI / 2 + (charge ? .75 : 0), 0, 0, 'YXZ');
        if (charge) band.rotation.y = now * .006 * (i ? -1 : 1);
        band.scale.setScalar(width * (charge ? .85 + i * .22 : .52 + p * .34));
        band.material.opacity = charge ? .8 : Math.sin(p * Math.PI) * .7;
      });
      streaks(i => {
        const swirl = hit && i < 14;
        const p = (now / (charge ? 360 : 240) + i * .618) % 1;
        const angle = i * 2.4 + now * (swirl ? .018 : .003);
        const r = charge ? (1 - p) * 2.6 : width * (.48 + (swirl ? .6 : i % 4 * .08));
        temp.position.set(Math.cos(angle) * r, charge ? .95 + Math.sin(i) * r : swirl ? length - p * .65 : length * p, Math.sin(angle) * r);
        if (charge || swirl) temp.quaternion.setFromUnitVectors(up, a.set(-Math.cos(angle), charge ? -Math.sin(i) : .4, -Math.sin(angle)).normalize());
        temp.scale.set(.032, charge || swirl ? .22 : Math.min(.95, length * .08), .032).multiplyScalar(Math.sin(p * Math.PI) * width);
      });
      const seed = Math.floor(now / 68);
      arcs(i => {
        const j = i % 12, base = Math.floor(i / 12) * 2.1 + seed;
        function point(v: THREE.Vector3, n: number) {
          const angle = base + n * (charge ? .42 : .13);
          const r = width * (.67 + .23 * Math.sin(seed * 41 + n * 17 + base));
          return v.set(Math.cos(angle) * r, charge ? .95 + Math.sin(n * .6) * .55 : length * n / 12, Math.sin(angle) * r);
        }
        point(a, j); point(b, j + 1);
        temp.position.lerpVectors(a, b, .5);
        b.sub(a);
        temp.scale.set(.025, b.length() * .72, .025).multiplyScalar(reduced.matches || Math.sin(base * 7) < -.25 ? 0 : 1);
        temp.quaternion.setFromUnitVectors(up, b.normalize());
      });
    },
    react(now: number, elapsed: number, active: boolean, camera: THREE.Camera, player: THREE.Group, opponent: THREE.Group, arms: THREE.Group[], dir: THREE.Vector3) {
      const age = now - impactAt;
      const kick = active && elapsed >= 0 ? unit(1 - elapsed / 240) ** 2 : 0;
      const hit = unit(1 - age / 210) * (final ? 1.6 : 1);
      if (!reduced.matches) {
        const shake = .045 * hit + .065 * kick;
        camera.translateZ(.62 * kick - (active && elapsed < 0 ? .4 * unit(1 + elapsed / ray.chargeMs) : 0));
        camera.translateX(Math.sin(now * .11) * shake);
        camera.translateY(Math.cos(now * .095) * shake);
        opponent.rotation.z = Math.sin(now * .13) * hit * .075;
      }
      opponent.rotation.x -= hit * .15;
      arms.forEach((arm, i) => {
        arm.visible = active;
        if (!active) return;
        const side = i ? 1 : -1;
        const reach = unit((elapsed + 70) / 70);
        arm.position.set(side * (.57 - reach * .17), 1.14, .32 + reach * .27);
        arm.rotation.set(-Math.asin(dir.y), -side * .21, 0);
        arm.scale.setScalar(.68);
      });
      if (active) player.rotation.x = elapsed < 0 ? -.14 : .09 - kick * .32;
    },
  };
}
