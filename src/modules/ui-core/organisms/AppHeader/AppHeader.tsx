'use client';

import type React from 'react';

import Link from 'next/link';
import type { MouseEvent } from 'react';
import { isUiLocked } from '../../utils/uiLock.utils';

/** Đang gửi dữ liệu thì không cho chuyển trang */
const guard = (event: MouseEvent) => {
  if (isUiLocked()) event.preventDefault();
};
import { Icon } from '../../atoms/Icon/Icon';
import { cx } from '../../utils/classNames.utils';
import styles from './AppHeader.module.scss';
import type { AppHeaderProps } from './AppHeader.type';

export function AppHeader({ title, eyebrow, eyebrowLines, variant = 'brand', backHref, aside, children, decorated = false, titleAction }: AppHeaderProps) {
  return (
    <header className={cx(styles.header, styles[variant])}>
      {decorated && (
        // Lớp cắt riêng cho hình trang trí, để header không cần overflow: hidden (chú thích nút không bị cắt)
        <span className={styles.decor} aria-hidden="true">
          <svg className={styles.hills} viewBox="0 0 180 140">
            <circle cx="110" cy="60" r="70" fill="currentColor" opacity="0.07" />
            <circle cx="150" cy="112" r="40" fill="currentColor" opacity="0.07" />
          </svg>
        </span>
      )}
      <div className={styles.top}>
        {backHref && (
          <Link href={backHref} className={styles.back} aria-label="Quay lại" onClick={guard}>
            <Icon name="back" size={22} strokeWidth={2.2} />
          </Link>
        )}
        <div className={styles.titles}>
          {/* Nền màu: dòng phụ nằm dưới cả hàng (tên + cụm nút) để tên và nút luôn cùng một hàng */}
          {eyebrow && variant !== 'brand' && <span className={styles.eyebrow}>{eyebrow}</span>}
          {titleAction ? (
            <span className={styles.titleRow}>
              <h1 className={styles.title}>{title}</h1>
              {titleAction}
            </span>
          ) : (
            <h1 className={styles.title}>{title}</h1>
          )}
        </div>
        {aside && <div className={styles.aside}>{aside}</div>}
      </div>
      {eyebrow && variant === 'brand' && (
        <p
          className={cx(styles.sub, Boolean(eyebrowLines) && styles.subFixed)}
          style={eyebrowLines ? ({ '--sub-lines': eyebrowLines } as React.CSSProperties) : undefined}
        >
          {eyebrow}
        </p>
      )}
      {children && <div className={styles.bottom}>{children}</div>}
    </header>
  );
}
