import type { MetadataRoute } from 'next';

/** Để "Thêm vào màn hình chính" cài thành app có icon riêng và nhận thông báo */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Sổ tay hành trình',
    short_name: 'Hành trình',
    description: 'Lịch trình, đề xuất đổi lịch, quỹ và chi phí chuyến đi của nhóm.',
    lang: 'vi',
    start_url: '/schedule',
    scope: '/',
    display: 'standalone',
    background_color: '#F2F5F8',
    theme_color: '#E4EBF0',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
