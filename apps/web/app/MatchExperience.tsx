'use client';

import {
  characterInfo, maxHp, punch, dashCooldownSeconds, ki, ray, spirit, stunMs,
  movementDistance, DASH_DURATION_SECONDS,
  JUMP_SPEED_METERS_PER_SECOND, GRAVITY_METERS_PER_SECOND_SQUARED,
} from './combatStats';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowBackRounded, ArrowForwardRounded, CloseRounded, FavoriteRounded, LockRounded } from '@mui/icons-material';
import { botAim, cameraAim } from './skillAim';
import { createTactics } from './aiTactics';
import { createDodge, type ThreatSource } from './aiDodge';
import { createSkillAudio, type SkillAudio } from './skillAudio';
import { createSpiritBomb } from './spiritBomb';
import { beamRange, createBeam, createVolley } from './energyBlast';
import SummonCharacter, { buildCharacter, type CharacterKind } from './SummonCharacter';

type MatchMode = 'ai' | 'training';
type MapKind = 'forest' | 'city';
type Difficulty = 'easy' | 'normal' | 'locked';
type MatchStep = 'mode' | 'arena' | 'characters' | 'fight';

// World scale convention: 1 Three.js world unit represents 1 meter.
const WORLD_UNITS_PER_METER = 1;
function makeFighter(kind: CharacterKind, isOpponent = false) {
  const group = new THREE.Group();
  const avatar = buildCharacter(kind);
  // The main body sphere radius is 1.62 * .43 * 1.48 = about 1.03 meters
  // (about 1.06 meters including its outline). This is a visual estimate, not a physics collider.
  avatar.scale.multiplyScalar(1.48);
  avatar.position.y = 1.04;
  group.add(avatar);
  group.userData.opponent = isOpponent;
  return group;
}

type PunchStyle = 'straight' | 'hook' | 'uppercut';
type PunchSwing = { arm: THREE.Group; side: number; style: PunchStyle; startedAt: number };

function makeOutlinedSphere(radius: number, material: THREE.Material, outlineScale = 1.1) {
  const group = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 12), new THREE.MeshBasicMaterial({ color: '#171321', side: THREE.BackSide }));
  shell.scale.setScalar(outlineScale);
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 12), material);
  group.add(shell, sphere);
  return group;
}

function makePunchArm(kind: CharacterKind) {
  const arm = new THREE.Group();
  const gloveColor = kind === 'naruto' ? '#ffc650' : '#65baff';
  const sleeveColor = kind === 'naruto' ? '#e96525' : '#2456ac';
  const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(.16, .55, 4, 8), new THREE.MeshToonMaterial({ color: sleeveColor }));
  sleeve.rotation.x = Math.PI / 2; sleeve.position.z = .48; sleeve.castShadow = true; arm.add(sleeve);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(.22, .19, .2, 10), new THREE.MeshToonMaterial({ color: kind === 'naruto' ? '#292b40' : '#182c63' }));
  cuff.rotation.x = Math.PI / 2; cuff.position.z = .12; cuff.castShadow = true; arm.add(cuff);
  const fist = makeOutlinedSphere(.34, new THREE.MeshToonMaterial({ color: gloveColor }));
  fist.position.set(0, 0, 1.02); fist.scale.set(.98, .86, 1.08); arm.add(fist);
  const knuckleMat = new THREE.MeshToonMaterial({ color: kind === 'naruto' ? '#ffe08a' : '#b1e7ff' });
  for (let i = 0; i < 4; i++) {
    const knuckle = makeOutlinedSphere(.115, knuckleMat, 1.07);
    knuckle.position.set((i - 1.5) * .145, .105, 1.265); arm.add(knuckle);
  }
  const thumb = makeOutlinedSphere(.15, new THREE.MeshToonMaterial({ color: gloveColor }), 1.08);
  thumb.position.set(.27, -.13, 1.04); thumb.rotation.z = -.45; arm.add(thumb);
  arm.visible = false;
  return arm;
}

type CombatEffect = { root: THREE.Group; startedAt: number; duration: number; kind: 'impact' | 'slash'; materials: THREE.Material[] };

function makeDamageSprite(damage: number) {
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 128;
  const context = canvas.getContext('2d')!;
  context.font = '900 72px system-ui, sans-serif'; context.textAlign = 'center'; context.textBaseline = 'middle';
  context.lineWidth = 12; context.strokeStyle = '#181321'; context.strokeText(`-${damage}`, 128, 66);
  context.fillStyle = '#fff4c5'; context.shadowColor = '#ff643f'; context.shadowBlur = 20; context.fillText(`-${damage}`, 128, 66);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(material); sprite.scale.set(1.1, .55, 1); sprite.position.set(0, .75, .12);
  return { sprite, material };
}

function addForest(scene: THREE.Group) {
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#69472f', roughness: 1 });
  const leafMats = ['#35684a', '#427d50', '#5c9553'].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }));
  const rockMat = new THREE.MeshStandardMaterial({ color: '#6e756b', roughness: 1, flatShading: true });
  for (let i = 0; i < 52; i++) {
    const angle = i / 52 * Math.PI * 2; const radius = 20 + (i % 3) * 3.1;
    const x = Math.cos(angle) * radius; const z = Math.sin(angle) * radius;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.23, .38, 3.2 + (i % 4) * .35, 7), trunkMat);
    trunk.position.set(x, 1.55, z); trunk.castShadow = true; scene.add(trunk);
    for (let crown = 0; crown < 3; crown++) {
      const treeTop = new THREE.Mesh(new THREE.ConeGeometry(1.05 - crown * .09, 2.4, 7), leafMats[(i + crown) % leafMats.length]);
      treeTop.position.set(x, 3.1 + crown * .88, z); treeTop.castShadow = true; scene.add(treeTop);
    }
    if (i % 2 === 0) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(.55 + (i % 3) * .13, 0), rockMat);
      rock.position.set(x + Math.sin(angle) * 1.8, .32, z - Math.cos(angle) * 1.8); rock.rotation.set(.2, i, .4); scene.add(rock);
    }
  }
  const grass = new THREE.MeshStandardMaterial({ color: '#93b76c', roughness: 1 });
  for (let i = 0; i < 90; i++) {
    const x = ((i * 47) % 240) / 10 - 12; const z = ((i * 73) % 240) / 10 - 12;
    if (Math.hypot(x, z) < 7) continue;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(.05, .35, 4), grass);
    blade.position.set(x, .15, z); blade.rotation.z = (i % 5 - 2) * .11; scene.add(blade);
  }
}

function addCity(scene: THREE.Group) {
  const materials = ['#667586', '#a77667', '#526b79', '#b48f67', '#817e91'].map((color) => new THREE.MeshStandardMaterial({ color, roughness: .95, flatShading: true }));
  const windowMat = new THREE.MeshStandardMaterial({ color: '#ffd889', emissive: '#6b4c22', emissiveIntensity: .35 });
  for (let i = 0; i < 44; i++) {
    const angle = i / 44 * Math.PI * 2; const radius = 24 + (i % 3) * 3;
    const height = 5 + (i % 5) * 1.2; const width = 2.5 + (i % 2) * .7;
    const building = new THREE.Mesh(new THREE.BoxGeometry(width, height, 2.4), materials[i % materials.length]);
    building.position.set(Math.cos(angle) * radius, height / 2, Math.sin(angle) * radius); building.rotation.y = -angle + Math.PI / 2; building.castShadow = true; scene.add(building);
    const windows = new THREE.Mesh(new THREE.BoxGeometry(width * .67, .16, .035), windowMat);
    windows.position.set(building.position.x, .7 + (i % 3) * .6, building.position.z + Math.sin(angle) * 1.23); windows.rotation.y = building.rotation.y; scene.add(windows);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(width * .75, .22, .65), new THREE.MeshStandardMaterial({ color: i % 2 ? '#e1ac56' : '#cf6871' }));
    awning.position.set(building.position.x, .48, building.position.z + Math.sin(angle) * 1.2); awning.rotation.y = building.rotation.y; scene.add(awning);
  }
  const lampMat = new THREE.MeshStandardMaterial({ color: '#303b50', roughness: .6 });
  const glowMat = new THREE.MeshStandardMaterial({ color: '#ffdc92', emissive: '#f5a64e', emissiveIntensity: 1.2 });
  for (let i = 0; i < 10; i++) {
    const angle = i / 10 * Math.PI * 2; const x = Math.cos(angle) * 10; const z = Math.sin(angle) * 10;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.07, .1, 2.8, 7), lampMat); pole.position.set(x, 1.4, z); scene.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.19, 8, 6), glowMat); bulb.position.set(x, 2.85, z); scene.add(bulb);
  }
}

function Arena({ map, mode, difficulty, playerKind, aiKind, onExit, onRestart }: {
  map: MapKind; mode: MatchMode; difficulty: Exclude<Difficulty, 'locked'>; playerKind: CharacterKind; aiKind: CharacterKind; onExit: () => void; onRestart: () => void;
}) {
  const mount = useRef<HTMLDivElement>(null);
  const game = useRef({ playerHp: maxHp, aiHp: maxHp, winner: '' });
  const [health, setHealth] = useState({ player: maxHp, ai: maxHp });
  const [winner, setWinner] = useState('');
  const [bombTime, setBombTime] = useState(0);
  const [beamTime, setBeamTime] = useState(0);
  const [kiTime, setKiTime] = useState(0);
  const audioRef = useRef<SkillAudio | null>(null);
  const [muted, setMuted] = useState(false);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    const host = mount.current; if (!host) return;
    const scene = new THREE.Scene();
    const palette = map === 'forest'
      ? { sky: '#a9d5b9', fog: '#a9d5b9', ground: '#789e59', ambient: '#dff6dc', key: '#fff1cb' }
      : { sky: '#c0d2df', fog: '#c0d2df', ground: '#777c83', ambient: '#e2edff', key: '#ffe0bb' };
    scene.background = new THREE.Color(palette.sky); scene.fog = new THREE.Fog(palette.fog, 26, 58);
    const camera = new THREE.PerspectiveCamera(58, 1, .1, 100); camera.position.set(0, 4, -7);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace; host.appendChild(renderer.domElement);
    const ambient = new THREE.HemisphereLight(palette.ambient, map === 'forest' ? '#34432e' : '#3a4050', 2.05);
    scene.add(ambient);
    const sun = new THREE.DirectionalLight(palette.key, 3.1); sun.position.set(-8, 15, -3); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); scene.add(sun);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), new THREE.MeshStandardMaterial({ color: palette.ground, roughness: .96 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const arenaRing = new THREE.Mesh(new THREE.RingGeometry(15.6, 16.1, 64), new THREE.MeshBasicMaterial({ color: map === 'forest' ? '#d7c884' : '#d1b18a', side: THREE.DoubleSide, transparent: true, opacity: .76 }));
    arenaRing.rotation.x = -Math.PI / 2; arenaRing.position.y = .025; scene.add(arenaRing);
    const scenery = new THREE.Group();
    if (map === 'forest') addForest(scenery); else addCity(scenery);
    scenery.scale.setScalar(2);
    scene.add(scenery);

    const player = makeFighter(playerKind); player.position.set(0, 0, -2); scene.add(player);
    const opponent = makeFighter(aiKind, true); opponent.position.set(0, 0, 7); scene.add(opponent);
    const playerAura = new THREE.Mesh(new THREE.CircleGeometry(.75, 24), new THREE.MeshBasicMaterial({ color: '#76dcff', transparent: true, opacity: .35, side: THREE.DoubleSide }));
    playerAura.rotation.x = -Math.PI / 2; playerAura.position.y = .04; player.add(playerAura);
    const aiAura = new THREE.Mesh(new THREE.CircleGeometry(.75, 24), new THREE.MeshBasicMaterial({ color: '#ff6770', transparent: true, opacity: .32, side: THREE.DoubleSide }));
    aiAura.rotation.x = -Math.PI / 2; aiAura.position.y = .04; opponent.add(aiAura);
    const playerArms = [-1, 1].map(() => makePunchArm(playerKind)); playerArms.forEach((arm) => player.add(arm));
    const opponentArms = [-1, 1].map(() => makePunchArm(aiKind)); opponentArms.forEach((arm) => opponent.add(arm));
    const makeHitFlash = (fighter: THREE.Group) => {
      const material = new THREE.MeshBasicMaterial({ color: '#fff2ca', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
      const flash = new THREE.Mesh(new THREE.SphereGeometry(1.08, 16, 12), material);
      flash.position.y = 1.04; flash.scale.set(1, 1.2, 1); flash.renderOrder = 4; fighter.add(flash);
      return material;
    };
    const playerFlash = makeHitFlash(player); const opponentFlash = makeHitFlash(opponent);
    const aim = cameraAim(camera, player.position, opponent.position);
    const bot = botAim(player.position, difficulty === 'easy' ? .32 : .16);
    const audio = createSkillAudio();
    audioRef.current = audio;
    // All equipped attacks expose their danger geometry through incoming().
    const equipped = playerKind === 'goku' ? {
      volley: createVolley(scene, aim, audio),
      beam: createBeam(scene, cameraAim(camera, player.position, opponent.position, beamRange), audio),
      bomb: createSpiritBomb(scene, camera, ambient, sun, cameraAim(camera, player.position, opponent.position, spirit.range), audio),
    } satisfies Record<string, ThreatSource> : null;
    const volley = equipped?.volley;
    const beam = equipped?.beam;
    const bomb = equipped?.bomb;
    const dodge = mode === 'ai' ? createDodge(difficulty === 'easy', Object.values(equipped ?? {})) : null;
    const beamArms = beam ? [-1, 1].map(() => makePunchArm(playerKind)) : [];
    beamArms.forEach(arm => player.add(arm));
    const aiVolley = mode === 'ai' && aiKind === 'goku' ? createVolley(scene, bot.aim, audio.opponent, true) : null;
    const aiBeam = aiVolley ? createBeam(scene, bot.aim, audio.opponent) : null;
    const aiBomb = aiVolley ? createSpiritBomb(scene, camera, ambient, sun, bot.aim, audio.opponent) : null;
    const aiBeamArms = aiBeam ? [-1, 1].map(() => makePunchArm(aiKind)) : [];
    aiBeamArms.forEach(arm => opponent.add(arm));
    const aiSkills = { volley: aiVolley, beam: aiBeam, bomb: aiBomb };
    const casting = () => aiVolley?.firing() || aiBeam?.firing() || aiBomb?.charging();
    const decide = createTactics();
    let rushLeft = 0;
    let counterUntil = 0;
    let orbitSide = 1;
    let aiCastAt = performance.now() + (difficulty === 'easy' ? 1400 : 950);
    let playerStunnedUntil = 0;
    let stunnedUntil = 0;
    const keys = new Set<string>(); const clock = new THREE.Clock();
    let yaw = 0; let pitch = .45; let playerFacing = 0; let attackCooldown = 0; let aiAttackCooldown = 0; let dashCooldown = 0; let dashTime = 0; let jumpVelocity = 0; let attackFlash = 0; let playerHitReact = 0; let opponentHitReact = 0; let punchSequence = 0; let aiPunchSequence = 0; let publishAt = 0; let animationId = 0;
    const swings: PunchSwing[] = []; const effects: CombatEffect[] = [];
    const stats = difficulty === 'easy' ? { trainingSpeed: 2.8, damage: 12, cooldown: 1.35 } : { trainingSpeed: 3.7, damage: 18, cooldown: .95 };
    const makeSwing = (arms: THREE.Group[], sequence: number, startedAt: number) => {
      const sideIndex = sequence % 2; const side = sideIndex === 0 ? -1 : 1;
      const arm = arms[sideIndex];
      arms.forEach((entry) => { entry.visible = false; });
      arm.visible = true;
      swings.push({ arm, side, style: (['straight', 'hook', 'uppercut'] as PunchStyle[])[sequence % 3], startedAt });
    };
    const spawnSlash = (now: number, color: string, facing: number, origin: THREE.Vector3) => {
      const root = new THREE.Group(); root.position.copy(origin); root.rotation.y = facing;
      const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .95, depthWrite: false, side: THREE.DoubleSide });
      const arc = new THREE.Mesh(new THREE.TorusGeometry(.56, .045, 6, 28, Math.PI * 1.38), material);
      arc.rotation.z = -.28; root.add(arc); scene.add(root);
      effects.push({ root, startedAt: now, duration: 260, kind: 'slash', materials: [material] });
    };
    const spawnImpact = (now: number, position: THREE.Vector3, direction: THREE.Vector3, color: string, damage: number) => {
      const root = new THREE.Group(); root.position.copy(position);
      const facing = direction.clone().normalize();
      root.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), facing);
      const materials: THREE.Material[] = [];
      const addRing = (radius: number, tube: number, tint: string, twist: number) => {
        const material = new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide }); materials.push(material);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 32), material); ring.rotation.z = twist; ring.userData.effectPart = 'ring'; root.add(ring);
      };
      addRing(.44, .055, '#fff4d1', 0); addRing(.64, .025, color, .42);
      const coreMaterial = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .92, depthWrite: false }); materials.push(coreMaterial);
      const core = new THREE.Mesh(new THREE.SphereGeometry(.34, 12, 10), coreMaterial); core.userData.effectPart = 'core'; root.add(core);
      for (let i = 0; i < 9; i++) {
        const angle = i / 9 * Math.PI * 2; const material = new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? '#fff6d2' : color, transparent: true, opacity: 1, depthWrite: false }); materials.push(material);
        const spark = new THREE.Mesh(new THREE.ConeGeometry(.055, .28 + (i % 3) * .055, 5), material);
        spark.position.set(Math.cos(angle) * .18, Math.sin(angle) * .18, (i % 2) * .04); spark.rotation.z = angle - Math.PI / 2;
        spark.userData.effectPart = 'spark'; spark.userData.velocity = new THREE.Vector3(Math.cos(angle) * (1.5 + (i % 3) * .35), Math.sin(angle) * (1.5 + (i % 3) * .35), (i % 2 ? 1 : -1) * .35);
        root.add(spark);
      }
      const damageLabel = makeDamageSprite(damage); damageLabel.sprite.userData.effectPart = 'damage'; root.add(damageLabel.sprite); materials.push(damageLabel.material);
      scene.add(root); effects.push({ root, startedAt: now, duration: 430, kind: 'impact', materials });
    };
    const resize = () => { const width = host.clientWidth || innerWidth; const height = host.clientHeight || innerHeight; renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix(); };
    const observer = new ResizeObserver(resize); observer.observe(host); resize();
    const setPointer = () => setLocked(document.pointerLockElement === renderer.domElement);
    const onPointerMove = (event: MouseEvent) => {
      const dragging = event.target === renderer.domElement && (event.buttons & 1);
      if (game.current.winner || (document.pointerLockElement !== renderer.domElement && !dragging)) return;
      yaw = THREE.MathUtils.euclideanModulo(yaw - event.movementX * .0028, Math.PI * 2);
      pitch = THREE.MathUtils.clamp(pitch + event.movementY * .0018, -.1, .85);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.repeat) audio.unlock();
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
      keys.add(event.code.toLowerCase());
      if (performance.now() < playerStunnedUntil) return;
      if (!event.repeat && !game.current.winner && (event.code === 'Digit1' || event.code === 'Numpad1')) {
        if (!bomb?.charging() && !beam?.firing()) volley?.cast(performance.now());
      }
      if (!event.repeat && !game.current.winner && !volley?.firing() && !bomb?.charging() && ['Digit2', 'Numpad2'].includes(event.code)) {
        beam?.cast(performance.now());
        if (beam?.firing()) dashTime = 0;
      }
      if (!event.repeat && !game.current.winner && !volley?.firing() && !beam?.firing() && ['Digit3', 'Numpad3'].includes(event.code)) {
        bomb?.cast(performance.now());
      }
      if (beam?.firing()) return;
      if (event.code === 'Space' && player.position.y <= .001) jumpVelocity = JUMP_SPEED_METERS_PER_SECOND * WORLD_UNITS_PER_METER;
      if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') { if (dashCooldown <= 0) { dashTime = DASH_DURATION_SECONDS; dashCooldown = dashCooldownSeconds; } }
    };
    const onKeyUp = (event: KeyboardEvent) => keys.delete(event.code.toLowerCase());
    const attack = () => {
      if (game.current.winner || performance.now() < playerStunnedUntil || bomb?.charging() || beam?.firing() || attackCooldown > 0) return;
      const now = performance.now(); attackCooldown = punch.cooldown; attackFlash = .26;
      playerFacing = yaw; player.rotation.y = playerFacing;
      makeSwing(playerArms, punchSequence, now); punchSequence++;
      const distance = player.position.distanceTo(opponent.position);
      const toward = opponent.position.clone().sub(player.position); toward.y = 0;
      const forward = new THREE.Vector3(Math.sin(playerFacing), 0, Math.cos(playerFacing));
      if (distance < punch.range && toward.normalize().dot(forward) > -.15) {
        game.current.aiHp = Math.max(0, game.current.aiHp - punch.damage);
        opponentHitReact = .25; opponentFlash.opacity = .5;
        if (!aiBeam?.firing()) opponent.position.addScaledVector(toward, .28);
        const impact = opponent.position.clone().add(new THREE.Vector3(0, 1.18, 0));
        spawnImpact(now, impact, toward, characterInfo[playerKind].color, punch.damage);
        if (game.current.aiHp <= 0) { game.current.winner = 'Bạn thắng!'; setWinner('Bạn thắng!'); document.exitPointerLock?.(); }
      } else {
        const trailOrigin = player.position.clone().addScaledVector(forward, 1.12).add(new THREE.Vector3(0, 1.15, 0));
        spawnSlash(now, characterInfo[playerKind].color, playerFacing, trailOrigin);
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      audio.unlock();
      if (document.pointerLockElement !== renderer.domElement) renderer.domElement.requestPointerLock?.()?.catch(() => { /* Drag still works without pointer lock. */ });
      attack();
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('pointerlockchange', setPointer); document.addEventListener('mousemove', onPointerMove);
    const onBlur = () => keys.clear();
    window.addEventListener('keydown', onKeyDown); window.addEventListener('keyup', onKeyUp); window.addEventListener('blur', onBlur);
    const onExitPointer = () => { if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.(); };
    const syncCamera = () => {
      // Frame in camera space. Tuck the shoulder in on steep downward looks
      // so the center ray reaches melee range without tracking an opponent.
      const closeLook = THREE.MathUtils.smoothstep(pitch, .56, .85);
      const depth = 8.1 + (bomb?.pullback(performance.now()) ?? 0);
      const shoulder = Math.min(1.95 - .18 * closeLook, camera.aspect * 1.65);
      const lift = 2.05 - 1.07 * closeLook;
      const back = depth * Math.cos(pitch) - lift * Math.sin(pitch);
      const height = depth * Math.sin(pitch) + lift * Math.cos(pitch);
      camera.position.set(
        player.position.x - Math.sin(yaw) * back - Math.cos(yaw) * shoulder,
        player.position.y + 1.25 + height,
        player.position.z - Math.cos(yaw) * back + Math.sin(yaw) * shoulder,
      );
      camera.rotation.set(-pitch, yaw + Math.PI, 0, 'YXZ');
    };
    const animate = () => {
      const dt = Math.min(clock.getDelta(), .04); const now = performance.now();
      attackCooldown = Math.max(0, attackCooldown - dt); aiAttackCooldown = Math.max(0, aiAttackCooldown - dt); dashCooldown = Math.max(0, dashCooldown - dt); attackFlash = Math.max(0, attackFlash - dt); playerHitReact = Math.max(0, playerHitReact - dt); opponentHitReact = Math.max(0, opponentHitReact - dt);
      for (let i = swings.length - 1; i >= 0; i--) {
        const swing = swings[i]; const progress = Math.min(1, (now - swing.startedAt) / 430);
        const power = progress < .2 ? progress / .2 : progress < .48 ? 1 : (1 - progress) / .52;
        const punch = THREE.MathUtils.smoothstep(power, 0, 1);
        const hook = swing.style === 'hook'; const uppercut = swing.style === 'uppercut';
        swing.arm.position.set(swing.side * (.49 - (hook ? .18 * punch : 0)), 1.12 + (uppercut ? .34 * punch : 0), .12 + (hook ? .92 : uppercut ? 1.12 : 1.42) * punch);
        swing.arm.rotation.set(uppercut ? -.54 * punch : hook ? -.1 * punch : .03 * punch, hook ? swing.side * .58 * punch : 0, -swing.side * .16 * punch);
        swing.arm.scale.setScalar(1 + punch * .09);
        if (progress >= 1) { swing.arm.visible = false; swings.splice(i, 1); }
      }
      for (let i = effects.length - 1; i >= 0; i--) {
        const effect = effects[i]; const progress = Math.min(1, (now - effect.startedAt) / effect.duration); const remaining = 1 - progress;
        if (effect.kind === 'slash') {
          effect.root.scale.setScalar(.72 + progress * 1.12);
          effect.materials.forEach((material) => { (material as THREE.MeshBasicMaterial).opacity = remaining * .9; });
        } else {
          for (const part of effect.root.children) {
            const mesh = part as THREE.Mesh | THREE.Sprite;
            const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            if (part.userData.effectPart === 'ring') { part.scale.setScalar(.24 + progress * 1.8); materials.forEach((material) => { material.opacity = remaining; }); }
            else if (part.userData.effectPart === 'core') { part.scale.setScalar(.16 + remaining * 1.35); materials.forEach((material) => { material.opacity = remaining * .9; }); }
            else if (part.userData.effectPart === 'spark') {
              const velocity = part.userData.velocity as THREE.Vector3; part.position.addScaledVector(velocity, dt); materials.forEach((material) => { material.opacity = remaining; });
            } else if (part.userData.effectPart === 'damage') {
              part.position.y += dt * 1.05; materials.forEach((material) => { material.opacity = remaining; });
            }
          }
        }
        if (progress >= 1) {
          scene.remove(effect.root);
          const geometries = new Set<THREE.BufferGeometry>(); effect.root.traverse((object) => { if (object instanceof THREE.Mesh) geometries.add(object.geometry); });
          geometries.forEach((geometry) => geometry.dispose()); effect.materials.forEach((material) => { const textured = material as THREE.Material & { map?: THREE.Texture }; textured.map?.dispose(); material.dispose(); });
          effects.splice(i, 1);
        }
      }
      syncCamera();
      if (aiVolley && now >= stunnedUntil && !game.current.winner) bot.track(dt);
      const applyBlast = (toPlayer: boolean, damage = ki.damage) => (point: THREE.Vector3, direction: THREE.Vector3) => {
        if (game.current.winner) return;
        const hp = toPlayer ? 'playerHp' : 'aiHp';
        if (toPlayer) {
          playerStunnedUntil = now + stunMs;
          dashTime = 0;
          playerHitReact = .16;
          playerFlash.opacity = .35;
        } else {
          stunnedUntil = now + stunMs;
          opponentHitReact = .16;
          opponentFlash.opacity = .35;
        }
        game.current[hp] = Math.max(0, game.current[hp] - damage);
        spawnImpact(now, point, direction, '#39dcff', damage);
        if (!game.current[hp]) {
          game.current.winner = toPlayer ? 'Bạn đã thua' : 'Bạn thắng!';
          setWinner(game.current.winner);
          onExitPointer();
        }
      };
      volley?.update(now, dt, player.position, opponent.position, !!game.current.winner, applyBlast(false));
      aiVolley?.update(now, dt, opponent.position, player.position, !!game.current.winner, applyBlast(true));
      opponent.rotation.x = Math.max(0, stunnedUntil - now) * -.0015;
      if (!game.current.winner) {
        const forwardX = Math.sin(yaw), forwardZ = Math.cos(yaw); const rightX = -Math.cos(yaw), rightZ = Math.sin(yaw);
        let moveX = 0, moveZ = 0;
        if (keys.has('keyw') || keys.has('arrowup')) { moveX += forwardX; moveZ += forwardZ; }
        if (keys.has('keys') || keys.has('arrowdown')) { moveX -= forwardX; moveZ -= forwardZ; }
        if (keys.has('keyd') || keys.has('arrowright')) { moveX += rightX; moveZ += rightZ; }
        if (keys.has('keya') || keys.has('arrowleft')) { moveX -= rightX; moveZ -= rightZ; }
        const moving = Math.hypot(moveX, moveZ) > .01;
        const beamLocked = !!beam?.firing();
        if (!beamLocked && moving && now >= playerStunnedUntil) {
          const length = Math.hypot(moveX, moveZ);
          const targetFacing = Math.atan2(moveX, moveZ);
          const turnDelta = Math.atan2(Math.sin(targetFacing - playerFacing), Math.cos(targetFacing - playerFacing));
          playerFacing += turnDelta * (1 - Math.exp(-13 * dt));
          const travel = movementDistance(dt, dashTime) * WORLD_UNITS_PER_METER;
          player.position.x += moveX / length * travel; player.position.z += moveZ / length * travel;
        }
        dashTime = Math.max(0, dashTime - dt);
        player.position.x = THREE.MathUtils.clamp(player.position.x, -68, 68); player.position.z = THREE.MathUtils.clamp(player.position.z, -68, 68);
        if (volley?.firing() || beam?.firing() || bomb?.charging()) playerFacing = yaw;
        player.rotation.y = playerFacing;
        if (!beamLocked && (jumpVelocity !== 0 || player.position.y > 0)) { player.position.y += jumpVelocity * dt; jumpVelocity -= GRAVITY_METERS_PER_SECOND_SQUARED * WORLD_UNITS_PER_METER * dt; if (player.position.y <= 0) { player.position.y = 0; jumpVelocity = 0; } }
        playerAura.material.opacity = .2 + (dashTime > 0 ? .45 : Math.sin(now * .004) * .08);
        opponent.rotation.y = Math.atan2(player.position.x - opponent.position.x, player.position.z - opponent.position.z);
        const delta = player.position.clone().sub(opponent.position); delta.y = 0; const distance = delta.length();
        const aiLocked = !!aiBeam?.firing();
        const evasion = dodge?.update(dt, now, opponent.position, aiLocked || now < stunnedUntil);
        if (!aiLocked) opponent.position.y = Math.sin(now * .0022) * .025 + opponentHitReact * .13;
        aiAura.material.opacity = evasion === 'dash' ? .85 : .32;
        if (mode === 'training' && distance > 3.5) {
          opponent.position.addScaledVector(delta.normalize(), stats.trainingSpeed * .62 * dt);
        }
        if (aiLocked || evasion || now < stunnedUntil) {
          rushLeft = 0;
          if (evasion) counterUntil = now + 500;
        } else if (dodge) {
          const pos = opponent.position;
          const gap = player.position.distanceTo(pos);
          const toward = distance ? delta.normalize() : delta.set(0, 0, 1);
          const space = (at: number, dir: number) => dir ? (68 + Math.sign(dir) * at) / Math.abs(dir) : Infinity;
          const available = !casting() && now >= aiCastAt;
          const plan = decide(now, {
            ranged: !!aiVolley, hp: game.current.aiHp, enemyHp: game.current.playerHp,
            distance: gap, damage: stats.damage, punchIn: aiAttackCooldown,
            dashReady: dodge.dashReady || rushLeft > 0,
            enemyDashing: dashTime > 0, enemyRecovering: dashCooldown > 0 && dashTime <= 0,
            exposed: now < playerStunnedUntil || attackCooldown > .15 || now < counterUntil ||
              !!bomb?.charging() || !!beam?.firing(),
            retreatSpace: Math.min(space(pos.x, toward.x), space(pos.z, toward.z)),
            volley: available && aiVolley?.remaining(now) === 0,
            beam: available && aiBeam?.remaining(now) === 0,
            bomb: available && aiBomb?.remaining(now) === 0,
          });
          if (plan.skill && !rushLeft) {
            aiSkills[plan.skill]?.cast(now);
            aiCastAt = now + (difficulty === 'easy' ? 4500 : 3000);
            aiAttackCooldown = Math.max(aiAttackCooldown, .75);
          }
          const rushing = plan.action === 'rush' && !casting();
          if (!rushing || distance <= punch.range) rushLeft = 0;
          if (rushing && distance > 6 && distance < 18 && dodge.startRush()) {
            rushLeft = DASH_DURATION_SECONDS;
          }
          const stride = movementDistance(dt, rushLeft) * WORLD_UNITS_PER_METER;
          if (rushLeft) aiAura.material.opacity = .85;
          rushLeft = Math.max(0, rushLeft - dt);
          if (rushing) {
            pos.addScaledVector(toward, Math.min(stride, Math.max(0, distance - 3)));
          } else if (!aiBeam?.firing()) {
            const backing = aiBomb?.charging() ? distance < spirit.range - 5 : (plan.action === 'retreat' && distance < plan.target);
            const desired = aiBomb?.charging() ? spirit.range - 5 : plan.target;
            const radial = backing ? -1 : THREE.MathUtils.clamp((distance - desired) / 3, -1, 1);
            const lateral = Math.sqrt(1 - radial * radial);
            const step = (side: number) => new THREE.Vector3(
              radial * toward.x - side * lateral * toward.z, 0,
              radial * toward.z + side * lateral * toward.x);
            const blocked = (v: THREE.Vector3) =>
              Math.abs(pos.x + stride * v.x) > 68 || Math.abs(pos.z + stride * v.z) > 68;
            let direction = step(orbitSide);
            if (blocked(direction)) {
              direction = step(-orbitSide);
              if (!blocked(direction)) orbitSide *= -1;
              else direction.set(-pos.x, 0, -pos.z).normalize();
            }
            pos.addScaledVector(direction, stride);
          }
          pos.x = THREE.MathUtils.clamp(pos.x, -68, 68);
          pos.z = THREE.MathUtils.clamp(pos.z, -68, 68);
        }
        if (!evasion && now >= stunnedUntil && player.position.distanceTo(opponent.position) < punch.range && !casting() && mode === 'ai' && aiAttackCooldown <= 0) {
          aiAttackCooldown = stats.cooldown;
          game.current.playerHp = Math.max(0, game.current.playerHp - stats.damage);
          const now = performance.now(); makeSwing(opponentArms, aiPunchSequence, now); aiPunchSequence++;
          playerHitReact = .22; playerFlash.opacity = .48;
          const towardPlayer = player.position.clone().sub(opponent.position); towardPlayer.y = 0; towardPlayer.normalize();
          if (!beamLocked) player.position.addScaledVector(towardPlayer, .18);
          spawnImpact(now, player.position.clone().add(new THREE.Vector3(0, 1.18, 0)), towardPlayer, '#ff6874', stats.damage);
          if (game.current.playerHp <= 0) { game.current.winner = 'Bạn đã thua'; setWinner('Bạn đã thua'); onExitPointer(); }
        }
      }
      syncCamera();
      beam?.update(now, player.position, opponent.position, !!game.current.winner, applyBlast(false, ray.damage));
      bomb?.update(now, player.position, opponent.position, !!game.current.winner, applyBlast(false, spirit.damage));
      aiBeam?.update(now, opponent.position, player.position, !!game.current.winner, applyBlast(true, ray.damage));
      aiBomb?.update(now, opponent.position, player.position, !!game.current.winner, applyBlast(true, spirit.damage));
      const playerPose = Math.sin(now * .012) * .025; player.rotation.x = attackFlash > 0 ? -.08 : playerPose;
      player.scale.setScalar(1 + playerHitReact * .34); opponent.scale.setScalar(1 + opponentHitReact * .38);
      playerFlash.opacity = Math.min(playerFlash.opacity, playerHitReact * 2.2); opponentFlash.opacity = Math.min(opponentFlash.opacity, opponentHitReact * 2.2);
      beam?.react(now, camera, player, opponent, beamArms);
      aiBeam?.react(now, camera, opponent, player, aiBeamArms);
      renderer.render(scene, camera);
      if (now > publishAt) { publishAt = now + 90; if (bomb) setBombTime(Math.ceil(bomb.remaining(now) / 100) / 10); if (beam) setBeamTime(Math.ceil(beam.remaining(now) / 100) / 10); if (volley) setKiTime(Math.ceil(volley.remaining(now) / 100) / 10); setHealth({ player: game.current.playerHp, ai: game.current.aiHp }); }
      animationId = requestAnimationFrame(animate);
    };
    animate();
    return () => {
      audio.dispose();
      audioRef.current = null;
      cancelAnimationFrame(animationId); observer.disconnect(); renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointerlockchange', setPointer); document.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp); window.removeEventListener('blur', onBlur); onExitPointer();
      const geometries = new Set<THREE.BufferGeometry>(); const materials = new Set<THREE.Material>(); const textures = new Set<THREE.Texture>();
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh) && !(object instanceof THREE.Sprite)) return;
        if (object instanceof THREE.InstancedMesh) object.dispose();
        if (object instanceof THREE.Mesh) geometries.add(object.geometry);
        const mats = Array.isArray(object.material) ? object.material : [object.material];
        mats.forEach((mat) => { materials.add(mat); const textured = mat as THREE.Material & { map?: THREE.Texture; gradientMap?: THREE.Texture }; if (textured.map) textures.add(textured.map); if (textured.gradientMap) textures.add(textured.gradientMap); });
      });
      geometries.forEach((geometry) => geometry.dispose()); materials.forEach((material) => material.dispose()); textures.forEach((texture) => texture.dispose());
      renderer.dispose(); renderer.domElement.remove();
    };
  }, [map, mode, difficulty, playerKind, aiKind]);

  return <div className="arena-shell">
    <div className="arena-canvas" ref={mount} />
    <div className="arena-topline"><button className="arena-exit" onClick={onExit}><CloseRounded /> <span>Thoát trận</span></button><div className="arena-location"><b>{map === 'forest' ? 'RỪNG CỔ THỤ' : 'PHỐ CỔ KAMI'}</b><small>{mode === 'training' ? 'PHÒNG TEST CHIÊU THỨC' : `ĐẤU VỚI AI · ${difficulty === 'easy' ? 'DỄ' : 'THƯỜNG'}`}</small></div><button className="arena-pause-label" style={{ cursor: 'pointer' }} aria-pressed={muted} aria-label="Tắt âm thanh chiêu thức" onClick={() => {
      audioRef.current?.mute(!muted);
      setMuted(!muted);
    }}>{muted ? '🔇 ĐÃ TẮT' : '🔊 ÂM THANH'}</button></div>
    <div className="arena-hud">
      <div className="arena-health-card"><div className="arena-health-heading"><span className="arena-avatar">{characterInfo[playerKind].emoji}</span><span><b>BẠN · {characterInfo[playerKind].name}</b><small>{characterInfo[playerKind].title}</small></span><strong>{health.player}</strong></div><div className="health-track"><span className="health-fill player-health" style={{ width: `${health.player}%` }} /></div></div>
      <div className="arena-vs">VS</div>
      <div className="arena-health-card opponent-health-card"><div className="arena-health-heading"><span className="arena-avatar opponent-avatar">{characterInfo[aiKind].emoji}</span><span><b>{mode === 'training' ? 'HÌNH NỘM' : 'ĐỐI THỦ'} · {characterInfo[aiKind].name}</b><small>{mode === 'training' ? 'Mục tiêu luyện chiêu' : `AI · ${difficulty === 'easy' ? 'Dễ' : 'Thường'}`}</small></span><strong>{health.ai}</strong></div><div className="health-track"><span className="health-fill enemy-health" style={{ width: `${health.ai}%` }} /></div></div>
    </div>
    <div className="arena-controls">{playerKind === 'goku' && <span style={{color: kiTime ? '#bacada' : '#78efff'}}><b>1</b> Ki Blast {kiTime ? kiTime.toFixed(1) + 's' : '×3'}</span>}{playerKind === 'goku' && <span style={{color: beamTime ? '#bacada' : '#78efff'}}><b>2</b> Kamehameha {beamTime ? beamTime.toFixed(1) + 's' : '×5'}</span>}{playerKind === 'goku' && <span style={{color: bombTime ? '#bacada' : '#78efff'}}><b>3</b> Spirit Bomb {bombTime ? bombTime.toFixed(1) + 's' : ''}</span>}<span><b>W A S D</b> Di chuyển</span><span><b>CHUỘT</b> Xoay hướng</span><span><b>CLICK</b> Đánh thường</span><span><b>SPACE</b> Nhảy</span><span><b>SHIFT</b> Lướt</span><em>{locked ? 'Chuột đã điều khiển camera' : 'Click vào đấu trường để điều khiển camera'}</em></div>
    <div className="arena-crosshair" aria-hidden="true">+</div>
    {winner && <div className="arena-result"><div className="result-panel"><span className="result-spark">✦</span><small>TRẬN ĐẤU KẾT THÚC</small><h2>{winner}</h2><p>{winner.includes('thắng') ? 'Bạn đã hạ đối thủ trong trận đấu này.' : 'Hãy chỉnh lại chiến thuật rồi thử thêm lần nữa.'}</p><div><button onClick={onExit}>Về sảnh</button><button className="result-primary" onClick={onRestart}>Chơi tiếp</button></div></div></div>}
  </div>;
}

export default function MatchExperience({ onExit }: { onExit: () => void }) {
  const [step, setStep] = useState<MatchStep>('mode');
  const [round, setRound] = useState(0);
  const [mode, setMode] = useState<MatchMode>('ai');
  const [map, setMap] = useState<MapKind>('forest');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [playerKind, setPlayerKind] = useState<CharacterKind>('naruto');
  const [aiKind, setAiKind] = useState<CharacterKind>('goku');
  const start = () => { if (difficulty !== 'locked') setStep('fight'); };
  if (step === 'fight') return <Arena key={round} map={map} mode={mode} difficulty={difficulty as 'easy' | 'normal'} playerKind={playerKind} aiKind={aiKind} onExit={onExit} onRestart={() => setRound((value) => value + 1)} />;
  return <div className="match-setup">
    <div className="setup-backdrop" />
    <header className="setup-header"><button className="setup-exit" onClick={onExit} aria-label="Về sảnh"><CloseRounded /></button><div><small>KAMI · CHUẨN BỊ VÀO TRẬN</small><b>{step === 'mode' ? 'Chọn chế độ' : step === 'arena' ? 'Chọn chiến trường' : 'Chọn nhân vật'}</b></div><span className="setup-brand">✦ KAMI</span></header>
    <main className="setup-content">
      <div className="setup-stepper"><span className={step === 'mode' ? 'active' : 'done'}>01 <b>CHẾ ĐỘ</b></span><i /><span className={step === 'arena' ? 'active' : step === 'characters' ? 'done' : ''}>02 <b>CHIẾN TRƯỜNG</b></span><i /><span className={step === 'characters' ? 'active' : ''}>03 <b>ĐỘI HÌNH</b></span></div>
      {step === 'mode' && <section className="mode-selection"><div className="setup-eyebrow">CHỌN CÁCH BẠN MUỐN CHƠI</div><h1>Bắt đầu <em>phiêu lưu</em></h1><p>Chọn chế độ để thiết lập trận đấu của bạn.</p><div className="mode-cards">
        <button className={`mode-card mode-ai ${mode === 'ai' ? 'selected' : ''}`} onClick={() => setMode('ai')}><span className="mode-art mode-art-ai"><span className="mode-orbit">✧</span><span className="mode-avatar avatar-orange">🍥</span><b className="mode-vs">VS</b><span className="mode-avatar avatar-blue">☄️</span></span><span className="mode-copy"><small>THỬ THÁCH BẢN THÂN</small><b>Chơi với AI</b><em>Đấu 1 đấu 1, hạ gục đối thủ để giành chiến thắng.</em></span><span className="mode-check">{mode === 'ai' ? '✓' : '○'}</span></button>
        <button className={`mode-card mode-training ${mode === 'training' ? 'selected' : ''}`} onClick={() => setMode('training')}><span className="mode-art mode-art-training"><span className="training-target">◎</span><span className="training-spark">✦</span><span className="training-tag">LUYỆN TẬP</span></span><span className="mode-copy"><small>LUYỆN CHIÊU TỰ DO</small><b>Test chiêu thức</b><em>Thử đánh, di chuyển và luyện thao tác trong đấu trường.</em></span><span className="mode-check">{mode === 'training' ? '✓' : '○'}</span></button>
      </div><button className="setup-primary" onClick={() => setStep('arena')}>Tiếp tục <ArrowForwardRounded /></button></section>}
      {step === 'arena' && <section className="arena-selection"><div className="setup-eyebrow">CHIẾN TRƯỜNG & ĐỐI THỦ</div><h1>Chọn nơi <em>giao chiến</em></h1><p>Chọn bản đồ và thiết lập độ khó của AI.</p><div className="map-cards">
        <button className={`map-card forest-map ${map === 'forest' ? 'selected' : ''}`} onClick={() => setMap('forest')}><span className="map-illustration forest-illustration"><i className="map-sun">☼</i><i className="map-tree tree-one">♠</i><i className="map-tree tree-two">♠</i><i className="map-tree tree-three">♠</i><i className="map-path" /></span><span className="map-label"><b>Rừng cổ thụ</b><small>Ánh nắng len qua tán cây</small></span><span className="map-radio">{map === 'forest' ? '✓' : ''}</span></button>
        <button className={`map-card city-map ${map === 'city' ? 'selected' : ''}`} onClick={() => setMap('city')}><span className="map-illustration city-illustration"><i className="city-building building-one"/><i className="city-building building-two"/><i className="city-building building-three"/><i className="city-lamp">✦</i><i className="city-road" /></span><span className="map-label"><b>Phố cổ Kami</b><small>Đấu trường giữa lòng thành phố</small></span><span className="map-radio">{map === 'city' ? '✓' : ''}</span></button>
      </div><div className="difficulty-block"><div><b>Độ khó AI</b><small>Chọn thử thách phù hợp</small></div><div className="difficulty-options"><button className={difficulty === 'easy' ? 'selected' : ''} onClick={() => setDifficulty('easy')}><span>🌱</span><b>Dễ</b><small>AI thư thả</small></button><button className={difficulty === 'normal' ? 'selected' : ''} onClick={() => setDifficulty('normal')}><span>⚔️</span><b>Thường</b><small>Đối thủ cân bằng</small></button><button className="difficulty-locked" disabled><span><LockRounded /></span><b>Khó</b><small>Sắp mở khóa</small></button></div></div><div className="setup-actions"><button className="setup-secondary" onClick={() => setStep('mode')}><ArrowBackRounded /> Quay lại</button><button className="setup-primary" onClick={() => setStep('characters')}>Chọn nhân vật <ArrowForwardRounded /></button></div></section>}
      {step === 'characters' && <section className="character-selection"><div className="setup-eyebrow">TRƯỚC GIỜ XUẤT PHÁT</div><h1>Sắp xếp <em>đội hình</em></h1><p>Chọn nhân vật của bạn và đối thủ AI.</p><div className="character-picks"><div className="character-pick"><div className="pick-title"><span className="pick-number">01</span><span><small>NHÂN VẬT CỦA BẠN</small><b>Nhà triệu hồi</b></span></div><div className="pick-options">{(['naruto', 'goku'] as CharacterKind[]).map((kind) => <button key={kind} className={`pick-card ${playerKind === kind ? 'selected' : ''}`} onClick={() => setPlayerKind(kind)}><span className="pick-glow" /><SummonCharacter kind={kind} /><b>{characterInfo[kind].name}</b><small>{characterInfo[kind].title}</small><i>{playerKind === kind ? '✓ ĐÃ CHỌN' : 'CHỌN'}</i></button>)}</div></div><div className="character-pick"><div className="pick-title"><span className="pick-number opponent-number">02</span><span><small>NHÂN VẬT ĐỐI THỦ</small><b>{mode === 'training' ? 'Hình nộm luyện tập' : 'Đội hình AI'}</b></span></div><div className="pick-options">{(['naruto', 'goku'] as CharacterKind[]).map((kind) => <button key={kind} className={`pick-card opponent-pick ${aiKind === kind ? 'selected' : ''}`} onClick={() => setAiKind(kind)}><span className="pick-glow" /><SummonCharacter kind={kind} /><b>{characterInfo[kind].name}</b><small>{characterInfo[kind].title}</small><i>{aiKind === kind ? '✓ ĐÃ CHỌN' : 'CHỌN'}</i></button>)}</div></div></div><div className="setup-actions"><button className="setup-secondary" onClick={() => setStep('arena')}><ArrowBackRounded /> Quay lại</button><button className="setup-primary launch-button" onClick={start}>Vào trận <ArrowForwardRounded /></button></div></section>}
    </main>
    <footer className="setup-footer"><span>✧ {map === 'forest' ? 'RỪNG CỔ THỤ' : 'PHỐ CỔ KAMI'}</span><span>01 ĐẤU 01 · {difficulty === 'easy' ? 'AI DỄ' : difficulty === 'normal' ? 'AI THƯỜNG' : 'AI KHÓ'}</span><span>HÃY SẴN SÀNG!</span></footer>
  </div>;
}
