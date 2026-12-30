'use client';

import { useState } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import { AutoAwesomeRounded, CloseRounded, SettingsRounded, EmailRounded, DiamondRounded } from '@mui/icons-material';
import './sky.css';
import Roster from './Roster';
import MatchExperience from './MatchExperience';

function Icon({ cell }: { cell: number }) {
  return <span aria-hidden="true" className="sky-icon" style={{ backgroundPosition: `${cell % 3 * 50}% ${Math.floor(cell / 3) * 50}%` }} />;
}

type Panel = 'roster' | 'shop' | 'summon' | 'account' | 'info' | null;

export default function Home() {
  const [panel, setPanel] = useState<Panel>(null);
  const [notice, setNotice] = useState('');
  const [matchOpen, setMatchOpen] = useState(false);

  const open = (next: Panel) => { setNotice(''); setPanel(next); };
  const openPlay = () => { setPanel(null); setMatchOpen(true); };
  const comingSoon = (message: string) => { setNotice(message); setPanel('info'); };

  return (
    <main className="sky-home" id="home">
      <header className="sky-header">
        <button className="sky-profile" onClick={() => open('account')}>
          <Icon cell={7} /><span>Minh Anh<small>Lv.12</small></span>
        </button>
        <h1>KAMI</h1>
        <div className="sky-wallet">
          <button onClick={() => open('shop')} aria-label="12,480 vàng"><i>✦</i>12,480</button>
          <button onClick={() => open('shop')} aria-label="320 đá phép"><DiamondRounded />320</button>
          <button onClick={() => comingSoon('Hòm thư sẽ sớm có mặt.')} aria-label="Hòm thư"><EmailRounded /></button>
          <button onClick={() => open('account')} aria-label="Cài đặt"><SettingsRounded /></button>
        </div>
      </header>

      <aside className="sky-rail">
        <button onClick={() => comingSoon('Bạch Kim II · Thông tin xếp hạng sẽ sớm có mặt.')}><Icon cell={0} /><span>Xếp hạng</span></button>
        <button onClick={() => comingSoon('Quà tặng sẽ sớm có mặt.')}><Icon cell={1} /><span>Quà tặng</span></button>
        <button onClick={openPlay}><Icon cell={2} /><span>Nhiệm vụ</span></button>
        <button className="sky-event" onClick={() => comingSoon('Sự kiện mới sẽ sớm được công bố.')}><Icon cell={8} /><span>Sự kiện</span></button>
      </aside>

      <section aria-label="Linh thú" className="sky-pair">
        <button aria-label="Rồng xanh" onClick={() => comingSoon('Thông tin Rồng xanh sẽ sớm có mặt.')} />
        <button aria-label="Cáo lửa" onClick={() => comingSoon('Thông tin Cáo lửa sẽ sớm có mặt.')} />
      </section>
      <button className="sky-power" aria-label="Sức mạnh đội hình 2,550" onClick={openPlay}>⚔　2,550</button>
      <nav className="sky-nav" aria-label="Điều hướng game">
        <div>
          <button onClick={() => open('roster')}><Icon cell={3} />Nhân vật</button>
          <button onClick={openPlay}><Icon cell={4} />Đội hình</button>
          <button onClick={() => open('summon')}><Icon cell={5} />Triệu hồi</button>
          <button onClick={() => open('shop')}><Icon cell={6} />Shop</button>
        </div>
        <button className="sky-play" onClick={openPlay}>VÀO TRẬN</button>
      </nav>

      {panel === 'roster' && <Roster onClose={() => setPanel(null)} />}
      <Dialog open={panel !== null && panel !== 'roster'} onClose={() => setPanel(null)} maxWidth="sm" fullWidth PaperProps={{ className: 'kami-dialog' }}>
        <button className="dialog-close" onClick={() => setPanel(null)} aria-label="Đóng"><CloseRounded /></button>
        <DialogContent className="dialog-content">
          {panel === 'shop' && <><span className="dialog-sparkle">✧</span><div className="eyebrow">GÓC MUA SẮM KAMI</div><h2>Shop <em>nhà mình.</em></h2><p>Số dư hiện tại: <b>12,480 vàng</b> · <b>320 đá phép</b></p><div className="shop-placeholder"><span>🛍️</span><b>Cửa hàng đang chuẩn bị</b><small>Vật phẩm và gói quà sẽ sớm được cập nhật.</small></div></>}
          {panel === 'summon' && <><span className="dialog-sparkle">✧</span><div className="eyebrow">CÁNH CỬA TRIỆU HỒI</div><h2>Ai sẽ là người<br /><em>bạn tiếp theo?</em></h2><p>Bạn đang có <b>320 đá phép</b>. Những cuộc gặp gỡ mới đang chờ phía trước.</p><div className="summon-preview"><span>🌟</span><span>🐣</span><span>🌙</span></div><Button className="play-button dialog-action" onClick={() => comingSoon('Tính năng triệu hồi sẽ sớm được mở.')} startIcon={<AutoAwesomeRounded />}>Triệu hồi ngay</Button></>}
          {panel === 'account' && <><span className="dialog-sparkle">✧</span><div className="eyebrow">HỒ SƠ NHÀ TRIỆU HỒI</div><h2>Xin chào, <em>Minh Anh!</em></h2><div className="sky-portrait"><Icon cell={7} /></div><div className="account-details"><span>Tên tài khoản<b>Minh Anh</b></span><span>Cấp độ<b>12</b></span><span>Ngày tham gia<b>12/06/2025</b></span><span>Mã người chơi<b>KAMI-02481</b></span></div></>}
          {panel === 'info' && <><span className="dialog-sparkle">✧</span><div className="eyebrow">SẢNH KAMI</div><h2>Đang được<br /><em>chuẩn bị!</em></h2></>}
          {notice && <div className="dialog-notice" role="status">✦ {notice}</div>}
        </DialogContent>
      </Dialog>
      {matchOpen && <MatchExperience onExit={() => setMatchOpen(false)} />}
    </main>
  );
}
