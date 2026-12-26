import * as THREE from 'three';

export const hitRadius = 0.85;
export type SkillAim = () => THREE.Vector3;

export function chest(position: THREE.Vector3) {
  const center = position.clone();
  center.y += 1.25;
  return center;
}

// Resolve the camera's center ray at launch. Keep the lateral offset of the
// reticle even when it overlaps the edge of a fighter.
export function cameraAim(
  camera: THREE.Camera,
  caster: THREE.Vector3,
  enemy: THREE.Vector3,
): SkillAim {
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  return () => {
    const ray = new THREE.Ray(
      camera.position.clone(),
      camera.getWorldDirection(new THREE.Vector3()),
    );
    const center = chest(enemy);
    const point = ray.closestPointToPoint(center, new THREE.Vector3());
    const floor = ray.intersectPlane(ground, new THREE.Vector3());
    const inFront = point.clone().sub(caster).dot(ray.direction) > 0;
    if (
      inFront &&
      point.distanceToSquared(center) <= hitRadius ** 2 &&
      (!floor || point.distanceToSquared(ray.origin) < floor.distanceToSquared(ray.origin))
    )
      return point;
    return floor ?? ray.at(60, point);
  };
}

export function botAim(enemy: THREE.Vector3, reaction: number) {
  const point = chest(enemy);
  return {
    track(dt: number) {
      point.lerp(chest(enemy), 1 - Math.exp(-dt / reaction));
    },
    aim: () => point.clone(),
  };
}
