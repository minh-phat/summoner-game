import { ki, ray as beamStats } from './combatStats';
import { chest, hitRadius, type SkillAim } from './skillAim';
import * as THREE from 'three';

export const kiPalette = { ink: '#1637ac', edge: '#008eff', light: '#60f8ff' };

// Layered cel shapes shared by the projectile and its impact.
function paintEnergy(palette: typeof kiPalette, burst: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(128, 128);
  const { ink, edge, light } = palette;
  for (const [i, color] of [ink, edge, light, '#fff'].entries()) {
    ctx.fillStyle = color;
    ctx.beginPath();
    const count = burst ? 13 : 7;
    const radius = (burst ? 45 : 84) - i * 10;
    ctx.moveTo(radius, 0);
    for (let j = 0; j < count; j++) {
      const angle = (2 * Math.PI) / count;
      const tip = (burst ? 124 - ((j * 37) % 49) : 107 - (j % 3) * 9) - i * 15;
      ctx.quadraticCurveTo(radius, radius * angle * 0.29, tip, tip * angle * 0.32);
      ctx.rotate(angle);
      ctx.quadraticCurveTo(radius * 0.94, -radius * angle * 0.55, radius, 0);
    }
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(-4, -4, burst ? 23 : 52, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.rotate(1.257);
    ctx.fillStyle = i % 2 ? light : '#fff';
    ctx.fill(new Path2D('M 103 -52 Q 131 -6 92 44 Q 116 -2 103 -52'));
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const speed = ki.speed;
const flightTime = ki.range / speed;

export function createVolley(scene: THREE.Scene, aim: SkillAim, palette = kiPalette) {
  const orb = paintEnergy(palette, false);
  const burst = paintEnergy(palette, true);
  // Keep the sprites in the scene pool so arena teardown disposes their maps.
  const shots = Array.from({ length: ki.count }, () => {
    const root = new THREE.Group();
    scene.add(root);
    root.visible = false;
    const parts = Array.from({ length: 10 }, (_, i) => {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: orb,
          depthWrite: false,
          fog: false,
          opacity: 1 - i * 0.085,
        }),
      );
      sprite.renderOrder = 15 - i;
      root.add(sprite);
      return sprite;
    });
    return { root, parts, velocity: new THREE.Vector3(), age: 0, hit: false };
  });
  let readyAt = 0,
    nextAt = 0,
    index = shots.length;

  return {
    cast(now: number) {
      if (now < readyAt) return;
      readyAt = now + ki.cooldownMs;
      nextAt = now;
      index = 0;
    },
    // Only expose a threat when an actual projectile is on a collision course.
    incoming(position: THREE.Vector3, reaction: number) {
      const center = chest(position);
      for (const { root, velocity, hit, age } of shots) {
        if (!root.visible || hit || age < reaction) continue;
        const offset = center.clone().sub(root.position);
        const along = offset.dot(velocity);
        if (along <= 0 || along > speed * Math.min(0.42, flightTime - age)) continue;
        offset.addScaledVector(velocity, -along);
        if (offset.lengthSq() > hitRadius ** 2) continue;
        return { volleyId: readyAt, direction: velocity, offset, seconds: along / speed };
      }
      return null;
    },
    firing: () => index < shots.length,
    remaining: (now: number) => Math.max(0, readyAt - now),
    update(
      now: number,
      dt: number,
      player: THREE.Vector3,
      enemy: THREE.Vector3,
      ended: boolean,
      onHit: (point: THREE.Vector3, direction: THREE.Vector3) => void,
    ) {
      const target = chest(enemy);
      if (ended) index = shots.length;
      if (index < shots.length && now >= nextAt) {
        const destination = aim();
        const shot = shots[index];
        shot.root.position.copy(player);
        shot.root.position.y += 1.45;
        const dx = destination.x - player.x,
          dz = destination.z - player.z;
        const offset = (index % 2 ? -0.64 : 0.64) / (Math.hypot(dx, dz) || 1);
        shot.root.position.x += dz * offset;
        shot.root.position.z -= dx * offset;
        shot.velocity.subVectors(destination, shot.root.position).normalize();
        shot.age = 0;
        shot.hit = false;
        shot.root.visible = true;
        nextAt = now + ki.intervalMs;
        index++;
      }
      for (const shot of shots) {
        const { root, parts, velocity } = shot;
        if (ended) root.visible = false;
        if (!root.visible) continue;
        shot.age += dt;
        if (!shot.hit) {
          const step = Math.min(dt, flightTime - (shot.age - dt)) * speed;
          const segment = new THREE.Line3(
            root.position,
            root.position.clone().addScaledVector(velocity, step),
          );
          const groundHit = segment.end.y <= 0;
          if (groundHit)
            segment.at(root.position.y / (root.position.y - segment.end.y), segment.end);
          const closest = segment.closestPointToPoint(target, true, new THREE.Vector3());
          if (closest.distanceToSquared(target) <= hitRadius ** 2) {
            root.position.copy(closest).addScaledVector(velocity, -0.55);
            shot.hit = true;
            shot.age = 0;
            onHit(root.position, velocity);
          } else {
            root.position.copy(segment.end);
            if (groundHit) {
              shot.hit = true;
              shot.age = 0;
            }
          }
        }
        const head = parts[0].material;
        head.map = shot.hit ? burst : orb;
        head.rotation = Math.floor(now / 55) * 0.39;
        head.opacity = shot.hit ? Math.min(1, (0.26 - shot.age) * 6) : 1;
        parts[0].scale.setScalar(shot.hit ? 1.45 + Math.sqrt(shot.age) * 5 : 1.08);
        for (let i = 1; i < parts.length; i++) {
          const tail = parts[i];
          tail.visible = !shot.hit && shot.age * speed >= i * 0.24;
          tail.position.copy(velocity).multiplyScalar(-i * 0.24);
          tail.position.y += Math.sin(i + now * 0.03) * 0.045;
          tail.scale.setScalar(0.85 - i * 0.083);
          tail.material.rotation = i * 1.7;
        }
        if (shot.age >= (shot.hit ? 0.26 : flightTime)) root.visible = false;
      }
    },
  };
}

export const beamRange = beamStats.range;

export function createBeam(scene: THREE.Scene, aim: SkillAim) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const orb = paintEnergy(kiPalette, false);
  const burst = paintEnergy(kiPalette, true);
  function flare(map: THREE.Texture) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthWrite: false, fog: false }));
    sprite.renderOrder = 16;
    root.add(sprite);
    return sprite;
  }
  const source = flare(orb);
  const tip = flare(burst);
  const shaft = new THREE.Group();
  root.add(shaft);
  // Draw the nested shells outside-in so the white core stays visible from either side.
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true).translate(0, .5, 0);
  [kiPalette.ink, kiPalette.edge, kiPalette.light, '#fff'].forEach((color, i) => {
    const layer = new THREE.Mesh(cylinder, new THREE.MeshBasicMaterial({
      color, transparent: true, depthWrite: false, fog: false,
    }));
    layer.renderOrder = 10 + i;
    layer.scale.set(.46 - i * .085, 1, .46 - i * .085);
    shaft.add(layer);
  });
  const up = new THREE.Vector3(0, 1, 0);
  const direction = new THREE.Vector3();
  const ray = new THREE.Ray(root.position, direction);
  const contact = new THREE.Vector3();
  let readyAt = 0;
  let releaseAt = 0;
  let nextHit = 0;
  const charge = beamStats.chargeMs;
  const duration = beamStats.durationMs;
  const hitInterval = duration / beamStats.count;
  return {
    cast(now: number) {
      if (now < readyAt) return;
      readyAt = now + beamStats.cooldownMs;
      releaseAt = now + charge;
      nextHit = releaseAt;
      root.visible = true;
      shaft.visible = tip.visible = false;
    },
    firing: () => root.visible,
    remaining: (now: number) => Math.max(0, readyAt - now),
    update(now: number, caster: THREE.Vector3, enemy: THREE.Vector3, ended: boolean,
      onHit: (point: THREE.Vector3, direction: THREE.Vector3) => void) {
      const elapsed = now - releaseAt;
      if (ended || elapsed >= duration) root.visible = false;
      if (!root.visible) return;
      root.position.copy(chest(caster));
      direction.subVectors(aim(), root.position).normalize();
      const frame = Math.floor(now / 55);
      source.material.rotation = frame * .39;
      source.position.copy(direction).multiplyScalar(.95);
      if (elapsed < 0) {
        source.scale.setScalar(.35 + 1.65 * (1 + elapsed / charge) ** 2);
        return;
      }
      shaft.visible = tip.visible = true;
      shaft.quaternion.setFromUnitVectors(up, direction);
      const width = (1 + .06 * Math.sin(frame * 2)) * Math.min(1, (duration - elapsed) / 140);
      source.scale.setScalar(2.1 * width);
      const range = direction.y < 0 ? -root.position.y / direction.y : Infinity;
      let length = Math.min(beamRange, range, 2 + elapsed * beamStats.speed / 1000);
      const target = chest(enemy);
      ray.closestPointToPoint(target, contact);
      const distance = contact.distanceTo(root.position);
      const hit = distance <= length && contact.distanceToSquared(target) <= (hitRadius + .2) ** 2;
      if (hit) {
        length = distance;
        if (now >= nextHit) {
          nextHit = now + hitInterval;
          onHit(contact, direction);
        }
      }
      shaft.scale.set(width, length, width);
      source.position.setLength(Math.min(.95, length));
      tip.position.copy(direction).multiplyScalar(length);
      tip.material.rotation = -frame * .39;
      tip.scale.setScalar((hit || length === range ? 3.3 : 1.65) * width);
    },
  };
}
