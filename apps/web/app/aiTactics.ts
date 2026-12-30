import { ki, maxHp, punch, ray, spirit, DASH_DURATION_SECONDS, DASH_SPEED_METERS_PER_SECOND, RUN_SPEED_METERS_PER_SECOND } from './combatStats';

type Situation = {
  ranged: boolean;
  hp: number;
  enemyHp: number;
  damage: number;
  distance: number;
  punchIn: number;
  dashReady: boolean;
  enemyDashing: boolean;
  enemyRecovering: boolean;
  exposed: boolean;
  retreatSpace: number;
  volley: boolean;
  beam: boolean;
  bomb: boolean;
};

const reach = punch.range + DASH_DURATION_SECONDS * DASH_SPEED_METERS_PER_SECOND;

export function evaluate(s: Situation) {
  const d = s.distance;
  const weak = s.hp <= .3 * maxHp && s.hp < s.enemyHp;
  const opening = !s.enemyDashing && (s.enemyRecovering || s.exposed);
  const canReach = d < punch.range || (s.dashReady && d < reach - 1);
  const finish = s.enemyHp <= s.damage && canReach && s.punchIn <= .15 && !s.enemyDashing;
  const ready = s.punchIn <= .15;
  const pressure = s.hp > s.enemyHp + 20;
  const target = !s.ranged ? 5 :
    s.bomb && !s.beam && !s.volley && s.retreatSpace > 28 ? 22 :
    weak ? (s.volley && !s.beam && !s.bomb ? 17 : 20) : 15;
  const noShots = !s.volley && !s.beam && !s.bomb;
  const scores = {
    rush: finish ? 100 : opening && canReach && ready ? 95 :
      !s.ranged ? (ready ? 80 : 35) :
      ready && !weak && d < 12 && (pressure || noShots) ? 72 : 20,
    retreat: d < target && (s.enemyDashing || !ready || (s.ranged && (weak || !s.dashReady))) ? 85 :
      s.ranged && d < 10 ? 65 : 0,
    orbit: 50,
  };
  const action = scores.rush > Math.max(scores.retreat, scores.orbit) ? 'rush'
    : scores.retreat > scores.orbit ? 'retreat' : 'orbit';

  // During the windup we can backpedal, but a wall limits that escape.
  const windupTravel = (spirit.hold + spirit.release) * RUN_SPEED_METERS_PER_SECOND;
  const dashGain = DASH_DURATION_SECONDS * (DASH_SPEED_METERS_PER_SECOND - RUN_SPEED_METERS_PER_SECOND);
  const safeBomb = d - Math.max(0, windupTravel - s.retreatSpace) - dashGain > punch.range;
  const skill = !s.ranged || finish || d < punch.range || s.enemyDashing ? null
    : s.bomb && d >= 20 && d <= Math.min(35, spirit.range) && safeBomb ? 'bomb'
    : s.beam && d >= 10 && d <= Math.min(25, ray.range) && (opening || d > 18 || !s.volley) ? 'beam'
    : s.volley && d >= 5 && d <= Math.min(18, ki.range) ? 'volley'
    : null;
  return { action, target, skill, urgent: finish || (opening && canReach && ready) || s.enemyDashing } as const;
}

export function createTactics() {
  let next = 0, holdUntil = 0;
  let action: ReturnType<typeof evaluate>['action'] = 'orbit';
  let target = 15;
  let urgent = false;
  return (now: number, s: Situation) => {
    const interrupt = s.enemyDashing || s.exposed || s.enemyRecovering || s.enemyHp <= s.damage;
    if (now < next && !(interrupt && !urgent)) return { action, target, skill: null };
    next = now + 150;
    urgent = interrupt;
    const plan = evaluate(s);
    target = plan.target;
    if (now >= holdUntil || plan.urgent || (action === 'rush' && s.punchIn > .15)) {
      if (action !== plan.action) holdUntil = now + 600;
      action = plan.action;
    }
    return { action, target, skill: action === 'rush' ? null : plan.skill };
  };
}
