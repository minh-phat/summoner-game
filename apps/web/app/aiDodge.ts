import * as THREE from 'three';
import type { createVolley } from './energyBlast';

type Volley = ReturnType<typeof createVolley>;

export function createDodge(easy: boolean, random = Math.random) {
  const side = new THREE.Vector3();
  let lastVolley = -1;
  let remaining = 0;
  let elapsed = 0;
  let action: 'jump' | 'dash' | 'step' | null = null;
  return {
    get active() {
      return action !== null;
    },
    update(dt: number, position: THREE.Vector3, volley: Volley, stunned: boolean) {
      if (stunned && action !== 'jump') action = null;
      if (!action && !stunned) {
        const threat = volley.incoming(position, easy ? 0.135 : 0.075);
        if (!threat || lastVolley === threat.volleyId) return;
        // One decision per burst, independent of frame rate.
        lastVolley = threat.volleyId;
        if (random() >= (easy ? 0.45 : 0.8)) return;
        const { direction, offset, seconds } = threat;
        side.set(direction.z, 0, -direction.x).normalize();
        const separation = side.dot(offset);
        if (Math.abs(separation) < 0.08 ? random() < 0.5 : separation < 0) side.negate();
        if (Math.abs(position.x + side.x * 5) > 68 || Math.abs(position.z + side.z * 5) > 68)
          side.negate();
        const roll = random();
        action = seconds < 0.095 ? 'dash' : roll < 0.33 ? 'jump' : roll < 0.66 ? 'step' : 'dash';
        remaining = action === 'jump' ? 0.8 : action === 'dash' ? 0.15 : 0.36;
        elapsed = 0;
      }
      if (!action) return;
      const step = Math.min(dt, remaining);
      remaining -= step;
      elapsed += step;
      if (action === 'jump') {
        // Short evasive hop, peak 2.4 m, with a continuous landing.
        position.y = Math.max(0, elapsed * (12 - 15 * elapsed));
      } else {
        position.addScaledVector(side, step * (action === 'dash' ? 32 : 10));
        position.x = THREE.MathUtils.clamp(position.x, -68, 68);
        position.z = THREE.MathUtils.clamp(position.z, -68, 68);
      }
      const current = action;
      if (remaining <= 0) action = null;
      return current;
    },
  };
}
