import * as THREE from 'three';

export const hitRadius = 0.85;
export type SkillAim = () => THREE.Vector3;

export function chest(position: THREE.Vector3) {
  const center = position.clone();
  center.y += 1.25;
  return center;
}

// Resolve the camera's center ray when sampled. Keep the lateral offset of the
// reticle even when it overlaps the edge of a fighter.
export function cameraAim(
  camera: THREE.Camera,
  caster: THREE.Vector3,
  enemy: THREE.Vector3,
  maxRange?: number,
): SkillAim {
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  return () => {
    const ray = new THREE.Ray(
      camera.position.clone(),
      camera.getWorldDirection(new THREE.Vector3()),
    );
    const center = chest(enemy);
    const point = ray.closestPointToPoint(center, new THREE.Vector3());
    let limit = ray.intersectPlane(ground, new THREE.Vector3());
    // With an over-the-shoulder camera, converge at the actual end of the beam.
    if (maxRange !== undefined) {
      const end = ray.intersectSphere(new THREE.Sphere(chest(caster), maxRange), new THREE.Vector3());
      if (end && (!limit || end.distanceToSquared(ray.origin) < limit.distanceToSquared(ray.origin)))
        limit = end;
    }
    const inFront = point.clone().sub(caster).dot(ray.direction) > 0;
    if (
      inFront &&
      point.distanceToSquared(center) <= hitRadius ** 2 &&
      (!limit || point.distanceToSquared(ray.origin) < limit.distanceToSquared(ray.origin))
    )
      return point;
    return limit ?? ray.at(60, point);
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
