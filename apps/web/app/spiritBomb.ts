import type { SkillAudio } from './skillAudio';
import { spirit } from './combatStats';
import * as THREE from 'three';
import { chest, hitRadius, type SkillAim } from './skillAim';
import { kiPalette } from './energyBlast';

const smooth = THREE.MathUtils.smoothstep;
const growthAt = 1.1;
const holdAt = spirit.hold;
const releaseAt = holdAt + spirit.release;
const orbRadius = 2.8;
const blastRadius = spirit.radius;
const white = '#ffffff';

const vertexShader = `
  varying vec3 local, n, eye;
  void main() {
    vec4 p = modelViewMatrix * vec4(position, 1.);
    local = position;
    n = normalMatrix * normal;
    eye = -p.xyz;
    gl_Position = projectionMatrix * p;
  }
`;

const surface = `
  uniform float time, opacity;
  varying vec3 local, n, eye;
  float hash(vec3 p) {
    p = fract(p * .1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    vec3 x = vec3(1,0,0), y = x.zxy, z = x.yzx;
    return mix(mix(mix(hash(i),hash(i+x),f.x),mix(hash(i+y),hash(i+x+y),f.x),f.y),
               mix(mix(hash(i+z),hash(i+x+z),f.x),mix(hash(i+y+z),hash(i+x+y+z),f.x),f.y),f.z);
  }
  float fbm(vec3 p) {
    float v = 0., a = .54;
    for(int i=0;i<4;i++){
      v += a*noise(p);
      p = p.yzx*2.07+7.1;
      a *= .5;
    }
    return v;
  }
  void main(){
    float facing = abs(dot(normalize(n), normalize(eye)));
    vec3 p = local * 3.2;
    p.y -= time * 1.45;
    float flow = fbm(p + fbm(p.zxy*.85 + time*.65)*2.4);
    float filaments = 1.-smoothstep(.01,.075,abs(flow-.51));
    vec3 color = mix(vec3(.006,.055,.68),vec3(.03,.96,1.),smoothstep(.15,.7,flow+facing*.24));
    color = mix(color,vec3(.87,1.,1.),filaments*.85);
    color = mix(vec3(.008,.035,.48),color,smoothstep(.02,.32,facing));
    gl_FragColor = vec4(color,opacity*(1.-smoothstep(.66,1.,facing+flow*.13)*.92));
    #include <colorspace_fragment>
  }
`;

export function createSpiritBomb(
  scene: THREE.Scene,
  camera: THREE.Camera,
  ambient: THREE.HemisphereLight,
  sun: THREE.DirectionalLight,
  aim: SkillAim,
  audio: Pick<SkillAudio, 'sound'>,
) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const initialAmbient = ambient.intensity;
  const initialSun = sun.intensity;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const light = new THREE.PointLight('#61dfff', 0, 18);
  scene.add(light);
  const sphere = new THREE.SphereGeometry(1, 48, 32);
  const ball = new THREE.Group();
  root.add(ball);
  function unlit(color: string) {
    return new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, fog: false });
  }
  const core = new THREE.Mesh(sphere, unlit(white));
  core.scale.setScalar(0.69);
  const uniforms = { time: { value: 0 }, opacity: { value: 1 } };
  const body = new THREE.Mesh(
    sphere,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: surface,
      transparent: true,
      depthWrite: false,
    }),
  );
  const aura = new THREE.Mesh(
    sphere,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      fragmentShader: `
      varying vec3 n, eye;
      uniform float opacity;
      void main(){
        float rim = 1.-abs(dot(normalize(n),normalize(eye)));
        gl_FragColor = vec4(.012,.14,.99,opacity*pow(rim,2.)*.86);
        #include <colorspace_fragment>
      }`,
    }),
  );
  aura.scale.setScalar(1.14);
  ball.add(aura, core, body);
  core.renderOrder = 2;
  body.renderOrder = 3;
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTexture(),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  halo.scale.setScalar(3.9);
  ball.add(halo);

  // One instanced draw for all converging streaks, another for the lightning.
  const shard = new THREE.OctahedronGeometry();
  function instances(count: number, color: string) {
    const mesh = new THREE.InstancedMesh(shard, unlit(color), count);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    root.add(mesh);
    return mesh;
  }
  const sparks = instances(360, white);
  const bolts = instances(8 * 14, '#cdffff');
  bolts.renderOrder = 4;
  const rocks = new THREE.InstancedMesh(shard, new THREE.MeshStandardMaterial({ color: '#625a58' }), 16);
  rocks.frustumCulled = false;
  root.add(rocks);
  const dust = instances(96, '#ffe6bd');
  const dummy = new THREE.Object3D();
  const axis = new THREE.Vector3(0, 1, 0);
  const delta = new THREE.Vector3();
  const a = new THREE.Vector3(),
    b = new THREE.Vector3();
  function streak(
    mesh: THREE.InstancedMesh,
    i: number,
    from: THREE.Vector3,
    to: THREE.Vector3,
    width: number,
  ) {
    delta.subVectors(to, from);
    dummy.position.lerpVectors(from, to, 0.5);
    dummy.scale.set(width, delta.length() * 0.62, width);
    dummy.quaternion.setFromUnitVectors(axis, delta.normalize());
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  const seeds = Array.from({ length: sparks.count }, (_, i) => {
    sparks.setColorAt(i, new THREE.Color([white, kiPalette.light, '#ffe999', '#83caff'][i % 4]));
    return {
      phase: Math.random(),
      angle: i * 2.4,
      height: Math.random() * 13,
      radius: 5 + Math.random() * 13,
    };
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 96), unlit(kiPalette.light));
  ring.rotation.x = -Math.PI / 2;
  ring.material.side = THREE.DoubleSide;
  root.add(ring);
  const columns = [kiPalette.edge, kiPalette.light, white].map((color, i) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1, 36, 32, 1, true), unlit(color));
    mesh.renderOrder = 5 + i;
    root.add(mesh);
    return mesh;
  });
  const trail = Array.from({ length: 11 }, (_, i) => {
    const mesh = new THREE.Mesh(sphere, unlit(i % 3 ? kiPalette.edge : kiPalette.light));
    root.add(mesh);
    return mesh;
  });
  const flash = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: { power: { value: 0 } },
      vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: 'uniform float power; void main(){ gl_FragColor=vec4(.82,.98,1.,power); }',
    }),
  );
  flash.frustumCulled = false;
  flash.renderOrder = 100;
  root.add(flash);

  let start = 0,
    ready = 0,
    flight = 0,
    impact = -1;
  const origin = new THREE.Vector3(),
    destination = new THREE.Vector3();
  const segment = new THREE.Line3();
  const closest = new THREE.Vector3();
  const travel = (t: number) => Math.pow(THREE.MathUtils.clamp(t / flight, 0, 1), 1.65);

  function gather(t: number, center: THREE.Vector3) {
    sparks.position.copy(center);
    rocks.position.set(center.x, 0, center.z);
    const fade = 1 - smooth(t, holdAt, releaseAt);
    sparks.material.opacity = fade * smooth(t, 0, 0.22);
    seeds.forEach(({ phase, angle, height, radius }, i) => {
      const u = (phase + t * (0.64 + phase * 0.45)) % 1;
      const spin = angle + u * 3.6;
      const r = radius * (1 - u);
      a.set(Math.cos(spin) * r, (height - center.y) * (1 - u), Math.sin(spin) * r);
      b.set(
        Math.cos(spin - 0.09) * (r + 0.24),
        a.y + (height - center.y) * 0.025,
        Math.sin(spin - 0.09) * (r + 0.24),
      );
      streak(sparks, i, a, b, 0.035 * Math.sin(Math.PI * u));
      if (i >= rocks.count) return;
      dummy.position.set(
        Math.cos(angle) * radius * 0.24,
        (0.65 + phase + Math.sin(t * 4 + i) * 0.24) * smooth(t, 0, 0.85) * fade,
        Math.sin(angle) * radius * 0.24,
      );
      dummy.rotation.set(i + t, t * 2, angle);
      dummy.scale.set(0.16, 0.1, 0.13).multiplyScalar((0.4 + phase) * fade);
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
    });
    rocks.instanceMatrix.needsUpdate = sparks.instanceMatrix.needsUpdate = true;
  }

  function lightning(t: number) {
    bolts.position.copy(ball.position);
    bolts.scale.copy(ball.scale);
    const tick = Math.floor(t * 18);
    for (let i = 0; i < 8; i++) {
      const angle = i * 2.4 + t * 0.8;
      for (let j = 0; j <= 14; j++) {
        const u = j / 14;
        const r = 0.96 + Math.sin(u * Math.PI) * (0.25 + 0.14 * Math.sin(j * 431 + i + tick * 31));
        b.setFromSphericalCoords(
          r,
          0.25 + i * 0.31 + 0.5 * u + 0.06 * Math.sin(j * 72 + tick),
          angle + u * 1.4,
        );
        if (j) streak(bolts, i * 14 + j - 1, a, b, 0.016);
        a.copy(b);
      }
    }
    bolts.instanceMatrix.needsUpdate = true;
  }

  return {
    cast(now: number) {
      if (now < ready || root.visible) return;
      audio.sound?.gather(growthAt, holdAt, spirit.release);
      start = now;
      ready = now + spirit.cooldownMs;
      flight = 0;
      impact = -1;
      root.visible = true;
    },
    remaining: (now: number) => Math.max(0, ready - now),
    incoming(position: THREE.Vector3, now: number, reaction: number) {
      // The landing point is only observable once the ball leaves the caster.
      const age = (now - start) / 1000 - releaseAt;
      if (!root.visible || !flight || impact >= 0 || age < reaction) return null;
      const target = chest(position);
      const end = destination.y < orbRadius ? (origin.y - orbRadius) / (origin.y - destination.y) : 1;
      const path = new THREE.Line3(origin, destination);
      const near = Math.min(end, path.closestPointToPointParameter(target, true));
      const contact = path.at(near, new THREE.Vector3()).distanceTo(target) <= hitRadius + orbRadius;
      const fraction = contact ? near : end;
      const offset = target.sub(path.at(fraction, new THREE.Vector3()));
      if (offset.lengthSq() > blastRadius ** 2) return null;
      const seconds = Math.max(0, flight * fraction ** (1 / 1.65) - age);
      return { id: ready, offset, radius: blastRadius, seconds };
    },
    charging: () => root.visible && !flight,
    pullback(now: number) {
      const t = (now - start) / 1000;
      if (!root.visible || reduced) return 0;
      const age = impact < 0 ? 0 : t - impact;
      return (
        (7 * smooth(t, 0, 2.3) + 7 * smooth(t, releaseAt, releaseAt + 0.48)) * (1 - smooth(age, 0.38, 1.25))
      );
    },
    update(
      now: number,
      caster: THREE.Vector3,
      enemy: THREE.Vector3,
      ended: boolean,
      onHit: (point: THREE.Vector3, direction: THREE.Vector3) => void,
    ) {
      if (!root.visible) return;
      const t = (now - start) / 1000;
      if ((ended && impact < 0) || (impact >= 0 && t - impact >= 1.25)) {
        audio.sound?.stopBomb();
        root.visible = false;
        ambient.intensity = initialAmbient;
        sun.intensity = initialSun;
        light.intensity = 0;
        return;
      }
      uniforms.time.value = t;
      const growth = smooth(t, growthAt, holdAt);
      const charging = t < releaseAt;
      const dim = smooth(t, 0, 0.7) * (1 - smooth(t, releaseAt, releaseAt + 0.75));
      ambient.intensity = initialAmbient * (1 - 0.32 * dim);
      sun.intensity = initialSun * (1 - 0.22 * dim);
      rocks.visible = sparks.visible = charging;
      if (!flight) {
        ball.position.copy(caster);
        ball.position.y += 3.2 + growth * (orbRadius - 0.18);
        if (charging) gather(t, ball.position);
        else {
          origin.copy(ball.position);
          destination.copy(aim());
          flight = spirit.delay + origin.distanceTo(destination) / spirit.divisor;
          audio.sound?.throwBomb(flight);
        }
      }
      const airTime = t - releaseAt;
      if (!charging && impact < 0) {
        segment.start.copy(ball.position);
        segment.end.lerpVectors(origin, destination, travel(airTime));
        const target = chest(enemy);
        segment.closestPointToPoint(target, true, closest);
        const contact = closest.distanceTo(target) <= hitRadius + orbRadius;
        ball.position.copy(contact ? closest : segment.end);
        if (contact || airTime >= flight || ball.position.y <= orbRadius) {
          audio.sound?.explosion();
          impact = t;
          if (ball.position.distanceTo(target) <= blastRadius)
            onHit(target, target.clone().sub(origin).normalize());
        }
      }
      const exploding = impact >= 0;
      const age = t - impact;
      const expand = 1 - Math.pow(2, -12 * age);
      const fade = exploding ? 1 - smooth(age, 0.16, 1.15) : 1;
      const pulse = 1 + 0.04 * Math.sin(9 * t) * (1 - smooth(t, holdAt - 0.15, holdAt));
      const radius = (0.48 * smooth(t, 0, growthAt) + growth * (orbRadius - 0.48)) * pulse;
      ball.scale.setScalar(exploding ? THREE.MathUtils.lerp(orbRadius, blastRadius, expand) : radius);
      uniforms.opacity.value = fade;
      core.material.opacity = exploding ? fade * (1 - smooth(age, 0, 0.37)) : 1;
      halo.material.opacity = exploding ? 0 : 0.54;
      light.position.copy(ball.position);
      light.position.y = Math.max(2, light.position.y);
      light.intensity = exploding ? 320 * fade : radius * 42;
      bolts.visible = growth > 0.04 && !exploding;
      if (bolts.visible) lightning(t);
      trail.forEach((mesh, i) => {
        mesh.visible = !charging && !exploding && airTime > i * 0.018;
        if (!mesh.visible) return;
        const weight = 1 - i / trail.length;
        mesh.position.lerpVectors(origin, destination, travel(airTime - (i + 1) * 0.018));
        mesh.scale.setScalar(weight * orbRadius * 0.82);
        mesh.material.opacity = weight * 0.27;
      });
      ring.visible = charging || exploding;
      ring.position.set(ball.position.x, 0.065, ball.position.z);
      const wave = (t / 0.94) % 1;
      ring.scale.setScalar(exploding ? 1 + blastRadius * 1.55 * (1 - Math.exp(-3 * age)) : 0.6 + wave * 4);
      ring.material.opacity = exploding ? fade : (1 - wave) * 0.54;
      dust.visible = flash.visible = exploding;
      columns.forEach((column, i) => {
        column.visible = exploding;
        if (!exploding) return;
        const width = (2.8 - i * 0.92) * expand * fade;
        column.position.copy(ball.position);
        column.position.y += 18 - Math.min(ball.position.y, 2);
        column.scale.set(width, 1, width);
        column.material.opacity = (0.25 + i * 0.28) * fade;
      });
      if (!exploding) return;
      flash.material.uniforms.power.value = reduced ? 0 : 0.67 * (1 - smooth(age, 0, 0.095));
      if (!reduced) {
        const shake = 0.17 * (1 - smooth(age, 0, 0.48));
        camera.position.x += Math.sin(117 * age) * shake;
        camera.position.y += Math.cos(93 * age) * shake;
      }
      dust.position.copy(ring.position);
      dust.material.opacity = fade * 0.62;
      for (let i = 0; i < dust.count; i++) {
        const { angle, phase } = seeds[i];
        const r = ring.scale.x * (0.83 + 0.2 * phase);
        dummy.position.set(Math.cos(angle) * r, phase * expand, Math.sin(angle) * r);
        dummy.rotation.set(i, angle, age);
        dummy.scale.set(0.65, 0.34, 0.5).multiplyScalar(expand * (0.4 + phase));
        dummy.updateMatrix();
        dust.setMatrixAt(i, dummy.matrix);
      }
      dust.instanceMatrix.needsUpdate = true;
    },
  };
}

function haloTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(0.45, '#2aaaff');
  gradient.addColorStop(1, 'rgba(0,65,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}
