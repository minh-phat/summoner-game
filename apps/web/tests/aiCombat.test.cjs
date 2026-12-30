// Run with node --test apps/web/tests/aiCombat.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const THREE = require('three');
const ts = require('typescript');
require.extensions['.ts'] = (module, file) => {
  const source = require('node:fs').readFileSync(file, 'utf8');
  module._compile(ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }), file);
};
const { createDodge } = require('../app/aiDodge');
const { createVolley, createBeam } = require('../app/energyBlast');
const { createSpiritBomb } = require('../app/spiritBomb');
const { chest } = require('../app/skillAim');

// Skip texture painting, keep real Three.js transforms and collision tests.
global.window = { matchMedia: () => ({ matches: true }) };
global.Path2D = class {};
const ctx = new Proxy({}, { get: () => () => ctx });
global.document = { createElement: () => ({ getContext: () => ctx }) };

for (const kind of ['volley', 'beam', 'bomb']) {
  test(kind + ' hits a stationary target and can be dodged at range', () => {
    function simulate(roll, distance = 22) {
      const scene = new THREE.Scene();
      const caster = new THREE.Vector3();
      const target = new THREE.Vector3(0, 0, distance);
      const point = chest(target);
      const aim = () => point.clone();
      const skill = kind === 'volley' ? createVolley(scene, aim, {}, true)
        : kind === 'beam' ? createBeam(scene, aim, {})
        : createSpiritBomb(scene, new THREE.Camera(), new THREE.HemisphereLight(), new THREE.DirectionalLight(), aim, {});
      const dodge = createDodge(false, [skill], () => roll);
      skill.cast(0);
      let hits = 0;
      for (let frame = 1; frame <= 240; frame++) {
        const now = frame * 1000 / 60;
        const args = [caster, target, false, () => hits++];
        if (kind === 'volley') skill.update(now, 1/60, ...args);
        else skill.update(now, ...args);
        const before = target.clone();
        dodge.update(1/60, now, target, false);
        assert.ok(before.distanceTo(target) <= 32/60 + 1e-9);
      }
      return hits;
    }
    assert.ok(simulate(1) > 0);
    assert.equal(simulate(0), 0);
    if (kind === 'volley') assert.ok(simulate(0, 2) > 0);
  });
}

test('generic area respects difficulty, stun, dash cooldown and walls', () => {
  const source = { incoming: () => ({ id: 1, seconds: .01, radius: 5, offset: new THREE.Vector3() }) };
  const pos = new THREE.Vector3(68,0,0);
  const easy = createDodge(true, [source], () => .6);
  const normal = createDodge(false, [source], () => .6);
  assert.equal(easy.update(.02, 0, pos, false), undefined);
  assert.equal(normal.update(.02, 0, pos, false), 'dash');
  assert.equal(pos.x, 68 - .64);
  normal.update(.02, 20, pos, true);
  assert.equal(pos.x, 68 - .64);
  assert.equal(normal.update(.02, 40, pos, false), 'step');
  assert.ok(Math.abs(pos.x - (68 - .84)) < 1e-8);
});

const { createTactics, evaluate } = require('../app/aiTactics');
const duel = {
  ranged: true, hp: 100, enemyHp: 100, damage: 18, distance: 15, punchIn: 0,
  dashReady: true, enemyDashing: false, enemyRecovering: false, exposed: false,
  retreatSpace: 45, volley: true, beam: true, bomb: true,
};

test('bait a dash, avoid chasing during it, then punish recovery', () => {
  const decide = createTactics();
  assert.equal(decide(0, duel).skill, 'volley');
  assert.equal(decide(50, { ...duel, distance: 8, enemyDashing: true }).action, 'retreat');
  const punish = decide(500, { ...duel, enemyRecovering: true });
  assert.equal(punish.action, 'rush');
  assert.equal(punish.skill, null);
  assert.equal(evaluate({ ...duel, enemyRecovering: true, dashReady: false }).skill, 'beam');
});

test('low health kiting still allows volley and a reachable finisher', () => {
  const weak = { ...duel, hp: 20, beam: false, bomb: false };
  assert.equal(evaluate(weak).action, 'retreat');
  assert.equal(evaluate(weak).target, 17);
  assert.equal(evaluate(weak).skill, 'volley');
  assert.equal(evaluate({ ...weak, enemyHp: 18 }).action, 'rush');
  assert.equal(evaluate({ ...weak, enemyHp: 18, distance: 30 }).action, 'orbit');
});

test('charge only with room to backpedal and within range', () => {
  assert.equal(evaluate({ ...duel, distance: 24 }).skill, 'bomb');
  assert.equal(evaluate({ ...duel, distance: 24, retreatSpace: 2 }).skill, 'beam');
  assert.equal(evaluate({ ...duel, distance: 41 }).skill, null);
});

test('melee fighter closes, disengages during recovery and re-engages', () => {
  const decide = createTactics();
  const melee = { ...duel, ranged: false, hp: 10 };
  assert.equal(decide(0, melee).action, 'rush');
  assert.equal(decide(200, { ...melee, distance: 3, punchIn: .9 }).action, 'retreat');
  assert.equal(decide(450, melee).action, 'retreat');
  assert.equal(decide(1100, melee).action, 'rush');
});

test('offensive dash consumes the same cooldown as evasion', () => {
  const dodge = createDodge(false, []);
  assert.equal(dodge.startRush(), true);
  assert.equal(dodge.startRush(), false);
  assert.equal(dodge.dashReady, false);
  dodge.update(1.2, 1200, new THREE.Vector3(), false);
  assert.equal(dodge.dashReady, true);
});
