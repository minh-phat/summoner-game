# KAMI — Summoner’s Atelier

Monorepo khởi đầu cho game triệu hồi sinh vật, gồm giao diện Next.js và API NestJS.

## Yêu cầu

- Node.js 20 trở lên
- npm 10 trở lên

## Chạy local

```bash
npm install
npm run dev
```

Trang web chạy tại `http://localhost:3000`; API NestJS chạy tại `http://localhost:3001/api`.

Các lệnh riêng:

```bash
npm run dev:web
npm run dev:api
npm run build
npm run format
```

API hiện có `GET /api/health` và `GET /api/creatures`. Dữ liệu sinh vật trên trang chủ đang là dữ liệu minh họa phía giao diện, sẵn sàng nối với API ở bước phát triển tiếp theo.
