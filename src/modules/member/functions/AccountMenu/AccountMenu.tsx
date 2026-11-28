'use client';

import Link from 'next/link';
import { ROUTES } from '@/core/config/routes.config';
import { NotificationBell } from '@/modules/announcement/functions/NotificationBell/NotificationBell';
import { GuideButton } from '@/modules/guide/components/GuideButton/GuideButton';
import { ModeToggle } from '@/modules/schedule/components/ModeToggle/ModeToggle';
import { useTripMode } from '@/modules/schedule/hooks/useTripMode.hook';
import { Avatar, cx } from '@/modules/ui-core';
import { useCurrentMember } from '../../hooks/useCurrentMember.hook';
import styles from './AccountMenu.module.scss';
import type { AccountMenuProps } from './AccountMenu.type';

/**
 * Cụm nút góc phải dùng chung cho mọi màn, luôn một hàng, cùng thứ tự:
 * chế độ · hướng dẫn · thông báo · tài khoản.
 */
export function AccountMenu({ tone = 'onBrand', showMode = true }: AccountMenuProps) {
  const { member } = useCurrentMember();
  const { mode, setMode } = useTripMode();
  return (
    <span className={styles.wrap}>
      {showMode && <ModeToggle mode={mode} onChange={setMode} />}
      <GuideButton tone={tone} />
      <NotificationBell tone={tone} />
      <Link href={ROUTES.account} className={cx(styles.trigger, styles[tone])} aria-label={`Tài khoản của tôi: ${member.name}`} data-tip={`Tài khoản · ${member.name}`} data-tip-align="end">
        <Avatar name={member.name} color={member.color} src={member.avatar} size={30} />
      </Link>
    </span>
  );
}
