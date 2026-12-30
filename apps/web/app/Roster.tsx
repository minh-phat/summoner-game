import { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import { ArrowBackRounded, CloseRounded, ChevronRightRounded } from '@mui/icons-material';
import type { CharacterKind } from './SummonCharacter';
import {
  characterInfo, maxHp, punch, ki, ray, spirit, stunMs,
  RUN_SPEED_METERS_PER_SECOND as run,
  JUMP_SPEED_METERS_PER_SECOND as jump,
} from './combatStats';
import './roster.css';

const number = (value: number) => value.toLocaleString('vi-VN');
const seconds = (value: number) => number(value) + ' s';
const meters = (value: number) => number(value) + ' m';
const speed = (value: number) => meters(value) + '/s';
const basic = [
  {
    key: 'Chuột trái', name: 'Đánh thường',
    description: 'Đấm mục tiêu phía trước và đẩy lùi khi trúng đòn.',
    damage: punch.damage, range: '< ' + meters(punch.range), cooldown: punch.cooldown, speed: 'Tức thì',
  },
];

const skills = {
  naruto: basic,
  goku: [
    {
      key: '1', name: 'Ki Blast',
      description: `Bắn ${ki.count} quả cầu liên tiếp, cách nhau ${ki.intervalMs} ms. Mỗi quả trúng gây choáng ${stunMs} ms.`,
      damage: `${ki.damage} × ${ki.count} = ${ki.damage * ki.count}`, range: meters(ki.range),
      cooldown: ki.cooldownMs / 1000, speed: speed(ki.speed),
    },
    {
      key: '2', name: 'Kamehameha',
      description: `Tụ lực ${seconds(ray.chargeMs / 1000)}, sau đó duy trì tia trong ${seconds(ray.durationMs / 1000)}. Gây sát thương mỗi ${seconds(ray.durationMs / ray.count / 1000)} và làm choáng ${stunMs} ms mỗi lần trúng.`,
      damage: `${ray.damage} × ${ray.count} = ${ray.damage * ray.count}`, range: meters(ray.range),
      cooldown: ray.cooldownMs / 1000, speed: speed(ray.speed),
    },
    {
      key: '3', name: 'Spirit Bomb',
      description: `Tụ lực ${seconds(spirit.hold + spirit.release)} rồi ném cầu. Bán kính nổ ${meters(spirit.radius)}. Thời gian bay đến điểm ngắm bằng ${seconds(spirit.delay)} + quãng đường (m) / ${spirit.divisor}. Trúng đòn gây choáng ${stunMs} ms.`,
      damage: spirit.damage, range: meters(spirit.range), cooldown: spirit.cooldownMs / 1000, speed: 'Tăng dần',
    },
    ...basic,
  ],
};

export default function Roster({ onClose }: { onClose: () => void }) {
  const [selected, select] = useState<CharacterKind | null>(null);
  const hero = selected && characterInfo[selected];
  return (
    <Dialog open onClose={onClose} maxWidth="md" fullWidth aria-labelledby="roster-title"
      PaperProps={{ className: 'roster' }}>
      <header>
        {hero && <button aria-label="Về danh sách" onClick={() => select(null)}><ArrowBackRounded /></button>}
        <h2 id="roster-title">{hero ? hero.name : 'Danh sách nhân vật'}</h2>
        <button aria-label="Đóng" onClick={onClose}><CloseRounded /></button>
      </header>
      <section key={selected ?? 'list'} className="roster-body">
        {hero && selected ? <>
          <div className="hero-summary">
            <span aria-hidden="true">{hero.emoji}</span>
            <strong>{hero.title}</strong>
            <dl>
              <div><dt>Máu tối đa</dt><dd>{maxHp} HP</dd></div>
              <div><dt>Di chuyển</dt><dd>{speed(run)}</dd></div>
              <div><dt>Tốc độ nhảy</dt><dd>{speed(jump)}</dd></div>
            </dl>
          </div>
          <h3>Chiêu thức</h3>
          {selected === 'naruto' ? <p>Naruto hiện chỉ có đòn đánh thường.</p> :
            <p>Sát thương tối đa khi trúng đủ các đòn. Hồi chiêu tính từ lúc kích hoạt.</p>}
          {skills[selected].map(skill => (
            <article key={skill.key}>
              <h4><kbd>{skill.key}</kbd>{skill.name}</h4>
              <p>{skill.description}</p>
              <dl>
                <div><dt>Sát thương</dt><dd>{skill.damage}</dd></div>
                <div><dt>Phạm vi</dt><dd>{skill.range}</dd></div>
                <div><dt>Hồi chiêu</dt><dd>{seconds(skill.cooldown)}</dd></div>
                <div><dt>Tốc độ chiêu</dt><dd>{skill.speed}</dd></div>
              </dl>
            </article>
          ))}
        </> : <div className="roster-grid">
          {(Object.keys(characterInfo) as CharacterKind[]).map(kind => {
            const item = characterInfo[kind];
            return <button key={kind} onClick={() => select(kind)} style={{ borderColor: item.color }}>
              <span aria-hidden="true">{item.emoji}</span>
              <strong>{item.name}</strong>{item.title}
              <small>{maxHp} HP · {speed(run)}</small>
              <b>Xem {skills[kind].length} chiêu thức <ChevronRightRounded /></b>
            </button>;
          })}
        </div>}
      </section>
    </Dialog>
  );
}
