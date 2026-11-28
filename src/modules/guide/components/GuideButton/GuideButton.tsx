'use client';

import Link from 'next/link';
import { ROUTES } from '@/core/config/routes.config';
import { useTripState } from '@/core/hooks/useTripState.hook';
import { Icon, cx } from '@/modules/ui-core';
import { useGuideSeen } from '../../hooks/useGuideSeen.hook';
import styles from './GuideButton.module.scss';
import type { GuideButtonProps } from './GuideButton.type';

/** Nút "Hướng dẫn": rung khi chưa xem hoặc vừa đăng nhập, bấm để mở trang hướng dẫn */
export function GuideButton({ tone = 'onBrand' }: GuideButtonProps) {
  const { currentMemberId } = useTripState();
  const { unseen, nudge, muted } = useGuideSeen(currentMemberId);
  // Đã chọn không nhắc lại: không rung, chỉ còn chấm nhỏ nếu có nội dung mới
  return (
    <Link
      href={ROUTES.guide}
      className={cx(styles.button, styles[tone], unseen && !muted && styles.unseen, nudge && styles.nudge)}
      aria-label={unseen ? 'Hướng dẫn sử dụng, bạn chưa xem' : 'Hướng dẫn sử dụng'}
      data-tip={unseen ? 'Hướng dẫn · có nội dung mới' : 'Hướng dẫn sử dụng'}
    >
      <span className={styles.icon}><Icon name="book" size={16} strokeWidth={2.2} /></span>
      {unseen && <span className={styles.dot} aria-hidden />}
    </Link>
  );
}
