'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { LANDMARK_NAMES, LOADER_BACK_SVG, LOADER_FRONT_SVG, LOADER_GLOBE_SVG } from './tripLoader.art';
import styles from './TripLoader.module.scss';
import type { TripLoaderProps } from './TripLoader.type';

/** useLayoutEffect chỉ chạy ở trình duyệt; phía server dùng useEffect để khỏi cảnh báo */
const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/**
 * Mốc thời gian chung của mọi màn chờ trong phiên: lấy đúng lúc animation đầu tiên bắt đầu
 * (kể cả khi HTML từ server đã chạy trước khi JS tải xong).
 * Màn chờ mount lại (đổi màn, đổi bước tải) được gán cùng mốc nên quay tiếp, không nhảy về đầu.
 */
let sharedStart: CSSNumberish | null = null;

function syncToSharedClock(root: HTMLElement) {
  if (typeof root.getAnimations !== 'function') return;
  const anims = root.getAnimations({ subtree: true });
  if (sharedStart === null) {
    const globe = anims.find((a) => (a as CSSAnimation).animationName === 'tl-globe');
    const now = document.timeline.currentTime;
    // Mốc = bây giờ trừ đi đoạn quả cầu đã quay (HTML từ server có thể đã quay vài giây trước khi JS chạy)
    if (globe && typeof now === 'number') sharedStart = now - Number(globe.currentTime ?? 0);
    return;
  }
  for (const a of anims) a.startTime = sharedStart;
}

/** Màn chờ: xe của nhóm chạy vòng quanh trái đất qua các địa danh Đà Lạt */
export function TripLoader({ label, size = 300, fullscreen = false }: TripLoaderProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useIsoLayoutEffect(() => {
    if (rootRef.current) syncToSharedClock(rootRef.current);
  }, []);

  return (
    <div ref={rootRef} className={fullscreen ? styles.screen : styles.inline} role="status" aria-live="polite">
      <div
        className={styles.art}
        style={{ width: size, height: size }}
        role="img"
        aria-label="Xe của nhóm chạy vòng quanh trái đất, đi qua Ga Đà Lạt, Nhà thờ Con Gà, Quảng trường Lâm Viên, núi Langbiang, Hồ Xuân Hương và Thiền viện Trúc Lâm"
      >
        <div className={styles.layer} dangerouslySetInnerHTML={{ __html: LOADER_BACK_SVG }} />
        <div className={`${styles.layer} tl-globe`} dangerouslySetInnerHTML={{ __html: LOADER_GLOBE_SVG }} />
        <div className={styles.layer} dangerouslySetInnerHTML={{ __html: LOADER_FRONT_SVG }} />
      </div>
      <div className={styles.texts}>
        <span className={styles.title}>
          Cả nhóm đang lên đường<span className={styles.dots}><span>.</span><span>.</span><span>.</span></span>
        </span>
        <div className="tl-lm-names" aria-hidden="true">
          {LANDMARK_NAMES.map((name, i) => (
            <span key={name} className={`tl-lm-name tl-n${i} ${styles.landmark}`}>{name}</span>
          ))}
        </div>
        {label && <span className={styles.label}>{label}</span>}
      </div>
    </div>
  );
}
