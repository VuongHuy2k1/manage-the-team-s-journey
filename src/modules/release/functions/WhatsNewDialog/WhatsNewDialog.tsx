'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTripState } from '@/core/hooks/useTripState.hook';
import { Button, Icon, cx } from '@/modules/ui-core';
import { releasesSince, type ReleaseNote } from '../../data/releases';
import { APP_VERSION } from '../../data/version';
import styles from './WhatsNewDialog.module.scss';

const ITEMS_PER_STEP = 4;

/** Đổi tên khoá này thì mọi người thấy lại toàn bộ danh sách từ đầu (đã đổi ngày 03/12/2026) */
const key = (uid: string) => `dalat.lastSeenRelease2.${uid}`;

/**
 * Giới thiệu mọi phiên bản ra từ sau lần cuối người này dùng app, mới nhất trước.
 * Mỗi trang tối đa ITEMS_PER_STEP mục; bản nhiều mục hơn thì chia thành nhiều trang.
 * Đã xem thì ghi nhớ trên máy, không hiện lại.
 */
export function WhatsNewDialog() {
  const { currentMemberId: uid } = useTripState();
  const [step, setStep] = useState(0);
  const [releases, setReleases] = useState<ReleaseNote[]>([]);

  useEffect(() => {
    if (!uid) return;
    let seen: string | null;
    try {
      seen = window.localStorage.getItem(key(uid));
    } catch {
      return;
    }
    const unseen = releasesSince(seen, APP_VERSION);
    if (unseen.length === 0) return;
    // Chờ màn hình tải xong mới hiện cho đỡ rối
    const t = window.setTimeout(() => {
      setStep(0);
      setReleases(unseen);
    }, 800);
    return () => window.clearTimeout(t);
  }, [uid]);

  const steps = releases.flatMap((release) =>
    Array.from({ length: Math.ceil(release.items.length / ITEMS_PER_STEP) }, (_, i) => ({
      release,
      items: release.items.slice(i * ITEMS_PER_STEP, (i + 1) * ITEMS_PER_STEP),
    })),
  );
  const current = steps[step];
  if (!current) return null;
  const { release, items } = current;
  const last = step === steps.length - 1;

  const close = () => {
    try {
      window.localStorage.setItem(key(uid), releases[0].version);
    } catch {
      // bỏ qua
    }
    setReleases([]);
  };

  return createPortal(
    <div className={styles.overlay} role="presentation">
      <div className={styles.box} role="dialog" aria-modal="true" aria-label={`Có gì mới trong phiên bản ${release.version}`}>
        <div className={styles.head}>
          <span className={styles.badge}>Có gì mới · v{release.version} · {release.date.split('-').reverse().slice(0, 2).join('/')}</span>
          <button type="button" className={styles.skip} onClick={close}>Bỏ qua</button>
        </div>
        <h2 className={styles.title}>{release.title}</h2>

        <ul key={step} className={styles.items}>
          {items.map((item) => (
            <li key={item.title} className={styles.item}>
              <span className={styles.icon}><Icon name={item.icon} size={18} /></span>
              <span className={styles.itemText}>
                <b>{item.title}</b>
                <span>{item.text}</span>
              </span>
            </li>
          ))}
        </ul>

        {steps.length > 1 && (
          <div className={styles.dots} aria-hidden>
            {steps.map((_, i) => (
              <button key={i} type="button" tabIndex={-1} className={cx(styles.dot, i === step && styles.dotOn)} onClick={() => setStep(i)} />
            ))}
          </div>
        )}

        <div className={styles.actions}>
          {step > 0 && <Button size="lg" onClick={() => setStep(step - 1)}>Trước</Button>}
          <Button size="lg" variant="primary" block onClick={last ? close : () => setStep(step + 1)}>
            {last ? 'Bắt đầu dùng' : `Tiếp (${step + 1}/${steps.length})`}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
