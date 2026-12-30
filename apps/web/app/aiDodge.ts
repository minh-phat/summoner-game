import * as THREE from 'three';
import { dashCooldownSeconds, DASH_DURATION_SECONDS, movementDistance } from './combatStats';

// Each skill reports its own collision geometry. Offset points from the
// closest dangerous point to the defender. Omit direction for radial areas.
export interface ThreatSource {
  incoming(position: THREE.Vector3, now: number, reaction: number): {
    id: number;
    seconds: number;
    radius: number;
    offset: THREE.Vector3;
    direction?: THREE.Vector3;
  } | null;
}

export function createDodge(easy: boolean, sources: ThreatSource[], random = Math.random) {
  const decisions = new Map<ThreatSource, { id: number; evade: boolean }>();
  const side = new THREE.Vector3();
  let remaining = 0;
  let dashLeft = 0;
  let cooldown = 0;
  const clamp = (v: number) => THREE.MathUtils.clamp(v, -68, 68);

  return {
    get active() { return remaining > 0; },
    get dashReady() { return cooldown <= 0; },
    startRush() {
      if (cooldown || remaining) return false;
      cooldown = dashCooldownSeconds;
      return true;
    },
    update(dt: number, now: number, position: THREE.Vector3, stunned: boolean) {
      cooldown = Math.max(0, cooldown - dt);
      if (stunned) {
        remaining = dashLeft = 0;
        return;
      }
      let danger: ReturnType<ThreatSource['incoming']> = null;
      for (const source of sources) {
        const threat = source.incoming(position, now, easy ? .22 : .105);
        if (!threat) continue;
        let decision = decisions.get(source);
        if (decision?.id !== threat.id) {
          decision = { id: threat.id, evade: random() < (easy ? .45 : .8) };
          decisions.set(source, decision);
        }
        if (decision.evade && (!danger || threat.seconds < danger.seconds)) danger = threat;
      }
      if (danger && !dashLeft) {
        const { direction, offset, radius, seconds } = danger;
        const escape = direction
          ? new THREE.Vector3(direction.z, 0, -direction.x)
          : offset.clone().setY(0);
        if (escape.lengthSq() < .0001) escape.set(1, 0, 0);
        escape.normalize();
        // Commit to one side while crossing a tracking beam.
        if (!remaining || !direction) {
          const reach = radius + 1;
          const clearance = (sign: number) => {
            const x = clamp(position.x + sign * escape.x * reach) - position.x;
            const z = clamp(position.z + sign * escape.z * reach) - position.z;
            return direction ? Math.abs((offset.x + x) * escape.x + (offset.z + z) * escape.z)
              : Math.hypot(offset.x + x, offset.z + z);
          };
          if (clearance(-1) > clearance(1)) escape.negate();
          side.copy(escape);
        }
        const needed = radius + .35 - side.dot(offset);
        if (!cooldown && needed > movementDistance(seconds, 0)) {
          dashLeft = DASH_DURATION_SECONDS;
          cooldown = dashCooldownSeconds;
        }
        remaining = Math.max(remaining, dashLeft, .25, direction ? 0 : seconds + .06);
      }
      if (!remaining) return;
      const action = dashLeft ? 'dash' : 'step';
      position.addScaledVector(side, movementDistance(Math.min(dt, remaining), dashLeft));
      position.x = clamp(position.x);
      position.z = clamp(position.z);
      remaining = Math.max(0, remaining - dt);
      dashLeft = Math.max(0, dashLeft - dt);
      return action;
    },
  };
}
