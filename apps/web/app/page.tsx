'use client';

import { useState } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import { AutoAwesomeRounded, ArrowForwardRounded, CloseRounded, MenuRounded } from '@mui/icons-material';

const creatures = [
  { name: 'Bông', type: 'Tinh linh hoa', emoji: '🌼', color: 'rose' },
  { name: 'Bắp', type: 'Linh thú tuyết', emoji: '🐇', color: 'blue' },
  { name: 'Đốm', type: 'Mây con', emoji: '☁️', color: 'gold' },
];

export default function Home() {
  const [dialog, setDialog] = useState<'play' | 'owned' | 'collection' | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const show = (next: 'play' | 'owned' | 'collection') => {
    setMenuOpen(false);
    setDialog(next);
  };

  return (
    <main className="min-h-screen overflow-hidden bg-[#fff9ed] text-[#292344]">
      <div className="paper-grain" aria-hidden="true" />
      <header className="site-header">
        <a className="brand" href="#home" aria-label="Kami trang chủ">
          <span className="brand-mark">✦</span><span>KAMI<span className="brand-dot">.</span></span>
        </a>
        <nav className={`nav-links ${menuOpen ? 'nav-open' : ''}`}>
          <a href="#about" onClick={() => setMenuOpen(false)}>Câu chuyện</a>
          <button onClick={() => show('owned')}>Sinh vật của tôi</button>
          <button onClick={() => show('collection')}>Thư viện</button>
        </nav>
        <Button className="header-play" onClick={() => show('play')} endIcon={<ArrowForwardRounded />}>Vào thế giới</Button>
        <button className="mobile-menu" aria-label="Mở menu" onClick={() => setMenuOpen(!menuOpen)}><MenuRounded /></button>
      </header>

      <section className="hero" id="home">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-burst">✦</span> CHÀO MỪNG ĐẾN VỚI KAMI!</div>
          <h1>Thế giới vui<br />đang <span>vẫy gọi!</span></h1>
          <p className="hero-description">Gặp hội linh thú siêu dễ mến, kết bạn và bắt đầu chuyến phiêu lưu đầy bất ngờ của riêng bạn.</p>
          <div className="hero-actions">
            <Button className="play-button" onClick={() => show('play')} startIcon={<AutoAwesomeRounded />}>Chơi ngay!</Button>
            <button className="text-link" onClick={() => show('collection')}>Gặp các linh thú <ArrowForwardRounded /></button>
          </div>
          <div className="player-note"><div className="avatar-stack"><i>🌼</i><i>🐈</i><i>🍄</i></div><span><b>2,400+</b> nhà thám hiểm đã vào cuộc</span></div>
        </div>

        <div className="hero-art" aria-label="Minh họa linh thú cáo vui nhộn">
          <div className="orbit orbit-one">✦</div><div className="orbit orbit-two">✧</div><div className="orbit orbit-three">✹</div>
          <div className="art-caption"><span>✦</span> ĐỘI LINH THÚ ĐÃ SẴN SÀNG!</div>
          <svg className="character-art" viewBox="0 0 610 580" role="img" aria-label="Cáo con Lumi đang vẫy tay bên cạnh bạn mây">
            <path d="M75 421c24-105 89-173 176-189 116-21 215 26 268 120 35 63 19 134-38 157-81 33-282 35-365 4-39-15-52-49-41-92Z" fill="#a8e7e8" stroke="#292344" strokeWidth="9" strokeLinejoin="round" />
            <path d="M101 430c22-68 78-116 147-120 69-5 118 31 147 85-7 64-64 105-150 107-73 2-124-23-144-72Z" fill="#72d1d2" stroke="#292344" strokeWidth="8" strokeLinejoin="round" />
            <path d="M130 229c-20-54-14-122 18-144 35-23 88 20 116 67 27-51 83-91 117-67 35 24 37 97 10 151l-22 43-218-4Z" fill="#ff9d42" stroke="#292344" strokeWidth="10" strokeLinejoin="round" />
            <path d="M159 207c-9-42-6-73 8-84 19-2 42 21 60 49Zm196-2c12-42 12-72-2-85-20-3-44 18-63 46Z" fill="#ffcf7c" stroke="#292344" strokeWidth="7" strokeLinejoin="round" />
            <path d="M137 228c10-63 59-102 135-102 76 0 127 41 138 102 10 63-39 117-135 119-93 2-149-48-138-119Z" fill="#ffb255" stroke="#292344" strokeWidth="10" />
            <path d="M188 277c19-29 47-43 84-42 37 0 66 16 84 46-15 37-44 61-84 61-40 0-69-25-84-65Z" fill="#fff1d5" stroke="#292344" strokeWidth="6" />
            <ellipse cx="211" cy="238" rx="13" ry="18" fill="#292344"/><ellipse cx="331" cy="238" rx="13" ry="18" fill="#292344"/><circle cx="215" cy="232" r="4" fill="white"/><circle cx="335" cy="232" r="4" fill="white" />
            <ellipse cx="177" cy="264" rx="17" ry="9" fill="#ff7b77" opacity=".82"/><ellipse cx="366" cy="264" rx="17" ry="9" fill="#ff7b77" opacity=".82"/>
            <path d="m258 267 14-10 15 10-15 13Z" fill="#292344" stroke="#292344" strokeWidth="4" strokeLinejoin="round"/><path d="M272 280q-2 19-19 20m19-20q2 19 19 20" fill="none" stroke="#292344" strokeWidth="5" strokeLinecap="round" />
            <path d="M157 354c-8 53-3 105 15 133 27 27 139 33 188 4 25-29 30-82 19-137-53 32-153 35-222 0Z" fill="#6c63d9" stroke="#292344" strokeWidth="9" strokeLinejoin="round" />
            <path d="M197 371c-29-15-50-3-55 18-5 21 5 43 25 49 18 6 34-9 43-28m151-34c33-9 49 8 46 30-2 21-20 38-39 35-17-3-27-22-28-41" fill="#ffb255" stroke="#292344" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M210 480c-24 11-39 30-38 48 1 15 21 22 43 15l49-22m68-38c26 5 46 20 50 38 4 15-14 24-38 21l-53-13" fill="#ffb255" stroke="#292344" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M211 482c22 11 44 15 65 15 23 0 45-5 68-17l-8 33c-39 22-83 21-119 0Z" fill="#ff6d64" stroke="#292344" strokeWidth="7" strokeLinejoin="round" />
            <path d="M428 389c0-22 16-39 36-39 13 0 23 7 29 17 8-7 20-9 30-3 15 9 17 30 4 44 11 15 9 36-6 47-16 12-40 7-48-10-17 1-32-11-32-28-9-7-13-17-13-28Z" fill="#fff1a7" stroke="#292344" strokeWidth="7" />
            <ellipse cx="457" cy="409" rx="4" ry="6" fill="#292344"/><ellipse cx="487" cy="409" rx="4" ry="6" fill="#292344"/><path d="M464 425q8 8 16 0" fill="none" stroke="#292344" strokeWidth="3" strokeLinecap="round"/><path d="m450 392-8-7m52 7 8-7" stroke="#292344" strokeWidth="4" strokeLinecap="round" />
            <path d="m107 185-14-14m33-17-3-21m310 37 15-13m-25-24 5-18" fill="none" stroke="#292344" strokeWidth="7" strokeLinecap="round"/><path d="m93 285-17 3m442-44 18 4" stroke="#292344" strokeWidth="6" strokeLinecap="round"/>
            <path d="M122 454q51 27 102 22m186 2q43-9 71-31" fill="none" stroke="#292344" strokeWidth="5" strokeLinecap="round" strokeDasharray="3 13" opacity=".35" />
          </svg>
          <div className="sticker sticker-top"><span>WOW!</span><span>POW!</span></div>
          <div className="sticker sticker-bottom">♥ <small>BẠN MỚI KÌA!</small></div>
          <div className="art-tag"><span className="tag-pip" /> LUMI · CÁO THÁM HIỂM <span>♡</span></div>
        </div>
        <div className="scroll-cue"><span /> KÉO XUỐNG NÀO!</div>
      </section>

      <section className="discover" id="about">
        <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-burst">✦</span> BẮT ĐẦU CUỘC VUI</div><h2>Chọn chuyến phiêu lưu<br /><em>của riêng bạn!</em></h2></div><p>Ba cách để bước vào thế giới đầy màu sắc và tìm người bạn đồng hành đầu tiên.</p></div>
        <div className="feature-grid">
          <button className="feature-card card-red" onClick={() => show('play')}><div className="feature-icon">✧</div><span className="feature-kicker">01 — BẮT ĐẦU HÀNH TRÌNH</span><h3>Chơi ngay</h3><p>Điều kỳ diệu đầu tiên chỉ cách bạn một cái chạm.</p><span className="feature-arrow"><ArrowForwardRounded /></span><span className="card-doodle">✳</span></button>
          <button className="feature-card card-pink" onClick={() => show('owned')}><div className="feature-icon">♡</div><span className="feature-kicker">02 — NHỮNG NGƯỜI BẠN</span><h3>Sinh vật của tôi</h3><p>Ghé thăm những người bạn nhỏ đang chờ bạn.</p><span className="feature-arrow"><ArrowForwardRounded /></span><span className="card-doodle">✿</span></button>
          <button className="feature-card card-cream" onClick={() => show('collection')}><div className="feature-icon">✿</div><span className="feature-kicker">03 — CẢ THẾ GIỚI RỘNG LỚN</span><h3>Thư viện sinh vật</h3><p>Khám phá những linh thú bạn chưa từng gặp.</p><span className="feature-arrow"><ArrowForwardRounded /></span><span className="card-doodle">☾</span></button>
        </div>
      </section>
      <footer><a className="brand" href="#home"><span className="brand-mark">✦</span><span>KAMI<span className="brand-dot">.</span></span></a><span>Một thế giới nhỏ, ngập tràn phép màu.</span><span>© KAMI STUDIO 2025</span></footer>

      <Dialog open={dialog !== null} onClose={() => setDialog(null)} maxWidth="sm" fullWidth PaperProps={{ className: 'kami-dialog' }}>
        <button className="dialog-close" onClick={() => setDialog(null)} aria-label="Đóng"><CloseRounded /></button>
        <DialogContent className="dialog-content">
          {dialog === 'play' && <><span className="dialog-sparkle">✧</span><div className="eyebrow">CÁNH CỬA ĐANG MỞ</div><h2>Sẵn sàng cho<br /><em>một phép màu?</em></h2><p>Hành trình của bạn sắp bắt đầu. Hãy chọn một cái tên và để những điều kỳ diệu tìm đến nhé.</p><input className="summoner-input" placeholder="Tên nhà triệu hồi của bạn" /><Button className="play-button dialog-action" onClick={() => setDialog('owned')} endIcon={<ArrowForwardRounded />}>Bước vào thế giới</Button></>}
          {dialog === 'owned' && <><div className="eyebrow">NHỮNG NGƯỜI BẠN NHỎ</div><h2>Đội của <em>bạn.</em></h2><p>Những người bạn đang đồng hành trong chuyến phiêu lưu.</p><div className="creature-list">{creatures.map((creature) => <div className={`creature-row ${creature.color}`} key={creature.name}><span className="creature-emoji">{creature.emoji}</span><span><b>{creature.name}</b><small>{creature.type}</small></span><span className="heart">♡</span></div>)}</div><Button className="dialog-link" onClick={() => setDialog('collection')}>Tìm thêm bạn mới <ArrowForwardRounded /></Button></>}
          {dialog === 'collection' && <><div className="eyebrow">CƯ DÂN CỦA KAMI</div><h2>Chào bạn, <em>linh thú!</em></h2><p>Mỗi cuộc gặp gỡ là một mẩu chuyện mới. Ai sẽ là người bạn tiếp theo?</p><div className="collection-grid">{creatures.map((creature) => <div className={`collection-creature ${creature.color}`} key={creature.name}><span>{creature.emoji}</span><b>{creature.name}</b><small>{creature.type}</small></div>)}</div><Button className="dialog-link" onClick={() => setDialog('play')}>Triệu hồi sinh vật <AutoAwesomeRounded /></Button></>}
        </DialogContent>
      </Dialog>
    </main>
  );
}
