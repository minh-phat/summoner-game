'use client';

import { useState } from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import CloseRounded from '@mui/icons-material/CloseRounded';
import AutoAwesomeRounded from '@mui/icons-material/AutoAwesomeRounded';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import MenuRounded from '@mui/icons-material/MenuRounded';

const creatures = [
  { name: 'Haru', type: 'Tinh linh hoa', emoji: '🌸', color: 'rose' },
  { name: 'Mochi', type: 'Linh thú tuyết', emoji: '🐇', color: 'blue' },
  { name: 'Kumo', type: 'Mây con', emoji: '☁️', color: 'gold' },
];

export default function Home() {
  const [dialog, setDialog] = useState<'play' | 'owned' | 'collection' | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const show = (next: 'play' | 'owned' | 'collection') => {
    setMenuOpen(false);
    setDialog(next);
  };

  return (
    <main className="min-h-screen overflow-hidden bg-[#fffdf9] text-[#29262a]">
      <div className="paper-grain" />
      <header className="site-header">
        <a className="brand" href="#home" aria-label="Kami trang chủ">
          <span className="brand-mark">✳</span><span>KAMI<span className="brand-dot">.</span></span>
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
          <div className="eyebrow"><span className="eyebrow-line" /> MỘT THẾ GIỚI NHỎ ĐANG CHỜ <span className="eyebrow-star">✦</span></div>
          <h1>Nơi phép màu<br />gọi <span>tên bạn.</span></h1>
          <p className="hero-description">Mở cánh cửa đến miền đất của những linh thú đáng yêu. Gặp gỡ, kết bạn và cùng nhau viết nên câu chuyện của riêng bạn.</p>
          <div className="hero-actions">
            <Button className="play-button" onClick={() => show('play')} startIcon={<AutoAwesomeRounded />}>Bắt đầu chơi</Button>
            <button className="text-link" onClick={() => show('collection')}>Khám phá sinh vật <ArrowForwardRounded /></button>
          </div>
          <div className="player-note"><div className="avatar-stack"><i>🌼</i><i>🐈</i><i>🍄</i></div><span><b>2,400+</b> nhà triệu hồi đã bắt đầu</span></div>
        </div>

        <div className="hero-art" aria-label="Minh họa nhà triệu hồi và linh thú">
          <div className="art-sun" />
          <div className="orbit orbit-one">✦</div><div className="orbit orbit-two">✧</div><div className="orbit orbit-three">·</div>
          <div className="art-caption"><span>✳</span> GẶP GỠ NHỮNG NGƯỜI BẠN MỚI</div>
          <svg className="character-art" viewBox="0 0 610 580" role="img" aria-label="Cô bé triệu hồi và linh thú cáo nhỏ">
            <defs>
              <filter id="paper" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .08"/></feComponentTransfer><feBlend in="SourceGraphic" mode="multiply"/></filter>
            </defs>
            <path d="M95 443c39-129 94-183 185-192 110-11 201 54 240 187 10 36-3 71-35 86-92 42-278 46-368 8-31-13-33-53-22-89Z" fill="#f7e7df" stroke="#342d32" strokeWidth="3" />
            <path d="M136 430c-4-103 34-190 119-226 83-35 167 5 196 82 21 55 13 154-2 208l-46 46-246-24Z" fill="#fffdf8" stroke="#342d32" strokeWidth="4" />
            <path d="M173 239c-18-66 3-112 45-128 30-12 58 3 70 26 27-40 81-47 111-15 29 31 25 81-4 122-30 42-70 63-119 60-47-2-87-26-103-65Z" fill="#352c34" stroke="#342d32" strokeWidth="4" />
            <path d="M181 229c-1-54 27-83 64-80 26 2 46 20 55 47 11-30 37-48 66-41 35 8 47 41 36 84-13 53-58 81-110 77-67-4-109-37-111-87Z" fill="#f4d1be" stroke="#342d32" strokeWidth="3" />
            <path d="M178 195c33-1 49 13 63 31-34-2-55 13-65 37-9-23-9-48 2-68Zm213-4c-30 5-46 21-54 42 31-9 54 3 67 24 5-24 0-48-13-66Z" fill="#352c34" stroke="#342d32" strokeWidth="3" />
            <ellipse cx="234" cy="258" rx="6" ry="8" fill="#382d31"/><ellipse cx="335" cy="258" rx="6" ry="8" fill="#382d31"/><path d="M272 276q10 9 19 0" fill="none" stroke="#bd696a" strokeWidth="3" strokeLinecap="round"/><path d="M213 273q12 9 26 1m75 0q13 8 27-2" stroke="#e6a39a" strokeWidth="6" strokeLinecap="round" opacity=".7" />
            <path d="M158 338c39 15 73 20 115 18 38-2 79-13 115-31l54 91c-36 25-82 42-133 46-65 5-123-8-166-37Z" fill="#c7474d" stroke="#342d32" strokeWidth="4" />
            <path d="m218 359 23 128m112-148-12 148" stroke="#342d32" strokeWidth="3"/><path d="M267 353v93m48-101v99" stroke="#fff7ef" strokeWidth="4" strokeDasharray="5 9" opacity=".8" />
            <path d="M421 347c17-27 20-65 4-89-11-17-29-20-42-8-15-16-37-13-47 5-15 26 0 65 26 83-1 26 12 48 30 48 17 0 29-16 29-39Z" fill="#d98c61" stroke="#342d32" strokeWidth="3" />
            <path d="m352 270-4-43 37 27m18-5 27-38 7 58" fill="#d98c61" stroke="#342d32" strokeWidth="3"/><path d="m360 261-2-20 18 13m35-1 12-17 3 28" fill="#f6c9b6" stroke="#342d32" strokeWidth="2"/><ellipse cx="372" cy="296" rx="3" ry="4" fill="#342d32"/><ellipse cx="402" cy="296" rx="3" ry="4" fill="#342d32"/><path d="m384 307 5 4 5-4m-7 5q2 7 8 0" fill="none" stroke="#342d32" strokeWidth="2" strokeLinecap="round"/><path d="M390 317c-2 16-10 19-20 19-12 1-20-10-20-19 12-5 27-5 40 0Zm5 0c2 16 10 19 20 19 12 1 20-10 20-19-12-5-27-5-40 0Z" fill="#fff4e9" stroke="#342d32" strokeWidth="2"/>
            <path d="M201 418c-17 26-16 50-5 65m165-76c23 15 37 33 40 56" fill="none" stroke="#342d32" strokeWidth="3" strokeLinecap="round"/><path d="M252 117q11-18 26-15m-70 18q12-8 22-6" fill="none" stroke="#f8e9de" strokeWidth="3" strokeLinecap="round"/>
            <path d="M112 476q75 27 140 22m88 2q54-7 91-24" fill="none" stroke="#d8aaa0" strokeWidth="2" strokeDasharray="3 8" />
          </svg>
          <div className="sticker sticker-top"><span>✦</span> こころの<br />ままに！</div>
          <div className="sticker sticker-bottom">♥ <small>your story starts here</small></div>
          <div className="art-tag"><span className="tag-pip" /> LUMI, THE LITTLE FOX <span>♡</span></div>
        </div>
        <div className="scroll-cue"><span /> CUỘN XUỐNG ĐỂ KHÁM PHÁ</div>
      </section>

      <section className="discover" id="about">
        <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> NHỮNG ĐIỀU KỲ DIỆU NHỎ BÉ</div><h2>Thế giới của bạn,<br /><em>theo cách của bạn.</em></h2></div><p>Mỗi sinh vật đều có câu chuyện riêng. Còn bạn sẽ tạo nên câu chuyện nào?</p></div>
        <div className="feature-grid">
          <button className="feature-card card-red" onClick={() => show('play')}><div className="feature-icon">✧</div><span className="feature-kicker">01 — BẮT ĐẦU HÀNH TRÌNH</span><h3>Chơi ngay</h3><p>Điều kỳ diệu đầu tiên chỉ cách bạn một cái chạm.</p><span className="feature-arrow"><ArrowForwardRounded /></span><span className="card-doodle">✳</span></button>
          <button className="feature-card card-pink" onClick={() => show('owned')}><div className="feature-icon">♡</div><span className="feature-kicker">02 — NHỮNG NGƯỜI BẠN</span><h3>Sinh vật của tôi</h3><p>Ghé thăm những người bạn nhỏ đang chờ bạn.</p><span className="feature-arrow"><ArrowForwardRounded /></span><span className="card-doodle">✿</span></button>
          <button className="feature-card card-cream" onClick={() => show('collection')}><div className="feature-icon">✿</div><span className="feature-kicker">03 — CẢ THẾ GIỚI RỘNG LỚN</span><h3>Thư viện sinh vật</h3><p>Khám phá những linh thú bạn chưa từng gặp.</p><span className="feature-arrow"><ArrowForwardRounded /></span><span className="card-doodle">☾</span></button>
        </div>
      </section>
      <footer><a className="brand" href="#home"><span className="brand-mark">✳</span><span>KAMI<span className="brand-dot">.</span></span></a><span>Một thế giới nhỏ, ngập tràn phép màu.</span><span>© KAMI STUDIO 2025</span></footer>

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
