import type { CharacterKind } from './SummonCharacter';

export const maxHp = 100;
export const punch = { damage: 24, range: 4.2, cooldown: .48 };
export const dashCooldownSeconds = 1.15;
export const ki = { count: 3, range: 40, speed: 36, intervalMs: 155, cooldownMs: 3000, damage: 10 };
export const ray = { count: 5, range: 40, speed: 200, chargeMs: 650, durationMs: 3000, cooldownMs: 8000, damage: 10 };
export const spirit = { range: 40, radius: 10.5, hold: 2.6, release: .22, delay: .32, divisor: 56, cooldownMs: 16000, damage: 65 };
export const stunMs = 120;

export const RUN_SPEED_METERS_PER_SECOND = 10;
export const DASH_SPEED_METERS_PER_SECOND = 32;
export const DASH_DURATION_SECONDS = .45;
export const JUMP_SPEED_METERS_PER_SECOND = 12;
export const GRAVITY_METERS_PER_SECOND_SQUARED = 15;

export const characterInfo: Record<CharacterKind, { name: string; title: string; color: string; emoji: string }> = {
  naruto: { name: 'Naruto', title: 'Nhẫn giả Lá', color: '#f59b2a', emoji: '🍥' },
  goku: { name: 'Songoku', title: 'Chiến binh Saiyan', color: '#5d8cff', emoji: '☄️' },
};

// Integrate the last partial dash frame at run speed for both controllers.
export function movementDistance(dt: number, dashLeft: number) {
  const sprint = Math.min(dt, dashLeft);
  return sprint * DASH_SPEED_METERS_PER_SECOND + (dt - sprint) * RUN_SPEED_METERS_PER_SECOND;
}
