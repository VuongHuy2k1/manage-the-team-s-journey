'use client';

import Link from 'next/link';
import { ROUTES } from '@/core/config/routes.config';
import { NotificationBell } from '@/modules/announcement/functions/NotificationBell/NotificationBell';
import { Avatar, cx } from '@/modules/ui-core';
import { useCurrentMember } from '../../hooks/useCurrentMember.hook';
import { shortName } from '../../utils/role.utils';
import styles from './AccountMenu.module.scss';
import type { AccountMenuProps } from './AccountMenu.type';

/** Nút avatar góc phải: mở trang Tài khoản của tôi */
export function AccountMenu({ tone = 'onBrand', compact = false }: AccountMenuProps) {
  const { member } = useCurrentMember();
  return (
    <span className={styles.wrap}>
    <NotificationBell tone={tone} />
    <Link href={ROUTES.account} className={cx(styles.trigger, styles[tone], compact && styles.compact)} aria-label={`Tài khoản của tôi: ${member.name}`}>
      <Avatar name={member.name} color={member.color} src={member.avatar} size={28} />
      {!compact && <span className={styles.name}>{shortName(member.name)}</span>}
    </Link>
    </span>
  );
}
