import type { ReactNode } from 'react';
import { AuthGate } from '@/modules/account';
import { PushSync } from '@/modules/announcement';
import { UpdateBanner, WhatsNewDialog } from '@/modules/release';

/** Các màn trong chuyến: phải đăng nhập và vào nhóm trước */
export default function TripLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGate>
      {children}
      <WhatsNewDialog />
      <UpdateBanner />
      <PushSync />
    </AuthGate>
  );
}
