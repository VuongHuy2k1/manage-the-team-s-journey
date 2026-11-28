import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Phiên bản web: số version trong package.json + mã commit Vercel (mỗi lần push là một bản build mới)
  env: {
    NEXT_PUBLIC_APP_VERSION: pkg.version,
    NEXT_PUBLIC_BUILD_ID: (process.env.VERCEL_GIT_COMMIT_SHA || 'local').slice(0, 7),
    NEXT_PUBLIC_BUILD_TIME: new Date().toISOString(),
  },
  sassOptions: { includePaths: ['./src/modules/ui-core/styles'] },
  // Cho phép cửa sổ đăng nhập Google báo kết quả về trang (bỏ cảnh báo Cross-Origin-Opener-Policy)
  // Link cũ (đường dẫn tiếng Việt) vẫn dùng được: tự chuyển sang đường dẫn mới
  async redirects() {
    const OLD_TO_NEW = {
      vao: 'enter',
      'tai-khoan': 'account',
      'thanh-vien': 'members',
      'lich-trinh': 'schedule',
      'ban-nhap': 'draft',
      'so-sanh': 'compare',
      'yeu-cau': 'requests',
      'lich-su': 'history',
      'da-xong': 'completed',
      'vi-tri': 'location',
      quy: 'fund',
      'lich-su-quy': 'fund-history',
      'du-tinh': 'estimate',
      'thuc-chi': 'actual',
      'don-du-lieu': 'reset',
    };
    return Object.entries(OLD_TO_NEW).map(([from, to]) => ({ source: `/${from}`, destination: `/${to}`, permanent: true }));
  },
  async headers() {
    return [{ source: '/:path*', headers: [{ key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' }] }];
  },
};

export default nextConfig;
