'use client';

import { useState } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import { ArrowForwardRounded, AutoAwesomeRounded, CloseRounded, LocalMallRounded, MenuRounded } from '@mui/icons-material';

const creatures = [
  { name: 'Lumi', type: 'Cáo thám hiểm', emoji: '🦊', color: 'rose', rarity: 'HIẾM', level: 12, power: 860 },
  { name: 'Bông', type: 'Tinh linh hoa', emoji: '🌼', color: 'gold', rarity: 'THƯỜNG', level: 8, power: 540 },
  { name: 'Bắp', type: 'Linh thú tuyết', emoji: '🐰', color: 'blue', rarity: 'HIẾM', level: 10, power: 720 },
  { name: 'Mây', type: 'Mây con', emoji: '☁️', color: 'lilac', rarity: 'THƯỜNG', level: 6, power: 430 },
];

type Panel = 'play' | 'shop' | 'summon' | 'account' | 'info' | null;

export default function Home() {
  const [panel, setPanel] = useState<Panel>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState('');

  const open = (next: Panel) => { setMenuOpen(false); setNotice(''); setPanel(next); };
  const comingSoon = (message: string) => { setNotice(message); setPanel('info'); };

  return (
    <main className="dashboard-page">
      <header className="game-topbar" id="home">
        <button className="game-player" onClick={() => open('account')}><span className="game-player-avatar">🧑🏻‍🚀</span><span className="game-player-copy"><b>MINH ANH</b><small>NHÀ TRIỆU HỒI · CẤP 12</small></span><span className="game-level">12</span></button>
        <div className="game-resources"><button onClick={() => open('shop')}><span className="hud-coin">✦</span><b>12,480</b><i>+</i></button><button onClick={() => open('shop')}><span className="hud-gem">◆</span><b>320</b><i>+</i></button><button className="hud-icon-button" onClick={() => open('account')} aria-label="Thông báo">♟<em>1</em></button><button className="hud-icon-button" onClick={() => comingSoon('Hòm thư sẽ sớm có mặt.')} aria-label="Hòm thư">✉</button><button className="hud-icon-button" onClick={() => open('account')} aria-label="Cài đặt">⚙</button></div>
        <button className="mobile-menu game-menu-button" aria-label="Mở menu" onClick={() => setMenuOpen(!menuOpen)}><MenuRounded /></button>
      </header>

      <section className="game-lobby">
        <aside className={`game-rail ${menuOpen ? 'game-rail-open' : ''}`}>
          <button className="rank-card" onClick={() => comingSoon('Thông tin xếp hạng sẽ sớm có mặt.')}><small>✦ MÙA GIẢI · 08 NGÀY 18 GIỜ</small><span className="rank-emblem">Ⅱ</span><b>BẠCH KIM II</b><span className="rank-alert">!</span></button>
          <button className="rail-shop" onClick={() => open('shop')}><LocalMallRounded /><b>SHOP</b><span>!</span></button>
          <button className="rail-summon" onClick={() => open('summon')}><AutoAwesomeRounded /><b>TRIỆU HỒI</b></button>
        </aside>

        <div className="lobby-stage">
          <div className="lobby-sky" aria-hidden="true"><span className="lobby-moon">✹</span><span className="lobby-cloud cloud-one" /><span className="lobby-cloud cloud-two" /><span className="lobby-star star-one">✦</span><span className="lobby-star star-two">✧</span><span className="lobby-star star-three">✦</span></div>
          <div className="stage-title"><span>ĐỘI HÌNH SẴN SÀNG</span><small>4 / 4 NHÂN VẬT</small></div>
          <div className="stage-team">{creatures.slice(0, 3).map((creature, index) => <button className={`stage-character stage-char-${index + 1} ${creature.color}`} key={creature.name} onClick={() => comingSoon(`Thông tin chi tiết của ${creature.name} sẽ sớm có mặt.`)}><span className="stage-character-aura" /><span className="stage-character-emoji">{creature.emoji}</span><span className="stage-character-name"><b>{creature.name}</b><small>LV. {creature.level} · {creature.type}</small></span></button>)}</div>
          <div className="stage-platform"><span className="platform-gem">✦</span></div>
          <button className="event-banner" onClick={() => comingSoon('Sự kiện mới sẽ sớm được công bố.')}><span className="event-illustration">🎆</span><span><small>ĐANG DIỄN RA</small><b>SỰ KIỆN KAMI</b><em>Khám phá phần thưởng giới hạn</em></span><ArrowForwardRounded /></button>
          <div className="stage-power"><span>✧</span><b>ĐỘI HÌNH 2,550</b><small>POWER</small></div>
        </div>

        <nav className={`game-bottom-nav ${menuOpen ? 'bottom-nav-open' : ''}`} aria-label="Điều hướng game">
          <button onClick={() => open('play')}><span>⌂</span><b>SẢNH</b></button><button onClick={() => open('play')}><span>▣</span><b>NHIỆM VỤ</b></button><button onClick={() => open('summon')}><span>✥</span><b>TRIỆU HỒI</b></button><button onClick={() => open('account')}><span>♙</span><b>NHÂN VẬT</b></button>
          <div className="bottom-spacer" />
          <button className="game-play-button" onClick={() => open('play')}><small>ĐỘI HÌNH 2,550 POWER</small><b>VÀO TRẬN!</b><span>CHỌN CHẾ ĐỘ CHƠI <ArrowForwardRounded /></span></button>
        </nav>
      </section>

      <div className="lobby-below"><span>✦ KAMI · THẾ GIỚI LINH THÚ</span><button onClick={() => open('summon')}>Bộ sưu tập <ArrowForwardRounded /></button></div>

      <Dialog open={panel !== null} onClose={() => setPanel(null)} maxWidth="sm" fullWidth PaperProps={{ className: 'kami-dialog' }}>
        <button className="dialog-close" onClick={() => setPanel(null)} aria-label="Đóng"><CloseRounded /></button>
        <DialogContent className="dialog-content">
          {panel === 'play' && <><span className="dialog-sparkle">✧</span><div className="eyebrow">CHUYẾN PHIÊU LƯU TIẾP THEO</div><h2>Đường chân trời<br /><em>đang chờ bạn!</em></h2><p>Đội của bạn đã sẵn sàng. Hãy tiếp tục hành trình khám phá thế giới Kami.</p><Button className="play-button dialog-action" onClick={() => comingSoon('Chế độ chơi sẽ sớm được mở.')} endIcon={<ArrowForwardRounded />}>Vào màn chơi</Button></>}
          {panel === 'shop' && <><span className="dialog-sparkle">✧</span><div className="eyebrow">GÓC MUA SẮM KAMI</div><h2>Shop <em>nhà mình.</em></h2><p>Số dư hiện tại: <b>12,480 vàng</b> · <b>320 đá phép</b></p><div className="shop-placeholder"><span>🛍️</span><b>Cửa hàng đang chuẩn bị</b><small>Vật phẩm và gói quà sẽ sớm được cập nhật.</small></div></>}
          {panel === 'summon' && <><span className="dialog-sparkle">✧</span><div className="eyebrow">CÁNH CỬA TRIỆU HỒI</div><h2>Ai sẽ là người<br /><em>bạn tiếp theo?</em></h2><p>Bạn đang có <b>320 đá phép</b>. Những cuộc gặp gỡ mới đang chờ phía trước.</p><div className="summon-preview"><span>🌟</span><span>🐣</span><span>🌙</span></div><Button className="play-button dialog-action" onClick={() => comingSoon('Tính năng triệu hồi sẽ sớm được mở.')} startIcon={<AutoAwesomeRounded />}>Triệu hồi ngay</Button></>}
          {panel === 'account' && <><span className="dialog-sparkle">✧</span><div className="eyebrow">HỒ SƠ NHÀ TRIỆU HỒI</div><h2>Xin chào, <em>Minh Anh!</em></h2><div className="account-dialog-avatar">🧑🏻‍🚀</div><div className="account-details"><span>Tên tài khoản<b>Minh Anh</b></span><span>Cấp độ<b>12</b></span><span>Ngày tham gia<b>12/06/2025</b></span><span>Mã người chơi<b>KAMI-02481</b></span></div></>}
          {panel === 'info' && <><span className="dialog-sparkle">✧</span><div className="eyebrow">SẢNH KAMI</div><h2>Đang được<br /><em>chuẩn bị!</em></h2></>}
          {notice && <div className="dialog-notice" role="status">✦ {notice}</div>}
        </DialogContent>
      </Dialog>
    </main>
  );
}
