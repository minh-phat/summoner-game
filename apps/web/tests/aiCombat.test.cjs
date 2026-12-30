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
