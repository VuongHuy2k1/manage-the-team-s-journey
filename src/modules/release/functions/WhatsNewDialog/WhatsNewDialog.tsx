'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTripState } from '@/core/hooks/useTripState.hook';
import { Button, Icon, cx } from '@/modules/ui-core';
import { RELEASES } from '../../data/releases';
import { APP_VERSION, compareVersion } from '../../data/version';
import styles from './WhatsNewDialog.module.scss';

const key = (uid: string) => `dalat.seenVersion.${uid}`;

/**
 * Lần đầu mở app sau khi có phiên bản mới: giới thiệu nhanh từng tính năng, bấm Tiếp để xem lần lượt.
 * Đã xem thì ghi nhớ trên máy, không hiện lại.
 */
export function WhatsNewDialog() {
  const { currentMemberId: uid } = useTripState();
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState(false);
  const release = RELEASES.find((r) => compareVersion(r.version, APP_VERSION) <= 0);

  useEffect(() => {
    if (!uid || !release) return;
    let seen = '';
    try {
      seen = window.localStorage.getItem(key(uid)) ?? '';
    } catch {
      return;
    }
    if (!seen || compareVersion(release.version, seen) > 0) {
      setStep(0);
      // Chờ màn hình tải xong mới hiện cho đỡ rối
      const t = window.setTimeout(() => setOpen(true), 800);
      return () => window.clearTimeout(t);
    }
  }, [uid, release]);

  if (!open || !release) return null;
  const items = release.items;
  const item = items[step];
  const last = step === items.length - 1;

  const close = () => {
    try {
      window.localStorage.setItem(key(uid), release.version);
    } catch {
      // bỏ qua
    }
    setOpen(false);
  };

  return createPortal(
    <div className={styles.overlay} role="presentation">
      <div className={styles.box} role="dialog" aria-modal="true" aria-label={`Có gì mới trong phiên bản ${release.version}`}>
        <div className={styles.head}>
          <span className={styles.badge}>Có gì mới · v{release.version}</span>
          <button type="button" className={styles.skip} onClick={close}>Bỏ qua</button>
        </div>
        <h2 className={styles.title}>{release.title}</h2>

        <div key={step} className={styles.card}>
          <span className={styles.icon}><Icon name={item.icon} size={28} /></span>
          <b className={styles.cardTitle}>{item.title}</b>
          <p className={styles.cardText}>{item.text}</p>
        </div>

        <div className={styles.dots} aria-hidden>
          {items.map((_, i) => (
            <button key={i} type="button" tabIndex={-1} className={cx(styles.dot, i === step && styles.dotOn)} onClick={() => setStep(i)} />
          ))}
        </div>

        <div className={styles.actions}>
          {step > 0 && <Button size="lg" onClick={() => setStep(step - 1)}>Trước</Button>}
          <Button size="lg" variant="primary" block onClick={last ? close : () => setStep(step + 1)}>
            {last ? 'Bắt đầu dùng' : `Tiếp (${step + 1}/${items.length})`}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
