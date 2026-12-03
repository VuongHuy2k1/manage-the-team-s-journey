'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ROUTES } from '@/core/config/routes.config';
import { useTripState } from '@/core/hooks/useTripState.hook';
import { useIsLeader } from '@/modules/member';
import { AppHeader, Icon, cx, useMouseScroll } from '@/modules/ui-core';
import { GUIDE_SECTIONS } from '../../data/guide.data';
import { useGuideSeen } from '../../hooks/useGuideSeen.hook';
import styles from './GuideScreen.module.scss';

/** Hướng dẫn sử dụng: mỗi chức năng một mục, bấm để mở / thu gọn */
export function GuideScreen() {
  const { currentMemberId } = useTripState();
  const isLeader = useIsLeader();
  const { markSeen, muted, setMuted } = useGuideSeen(currentMemberId);
  const sections = GUIDE_SECTIONS.filter((s) => !s.leaderOnly || isLeader);
  const [open, setOpen] = useState<string | null>('start');
  const chipsRef = useRef<HTMLElement>(null);
  useMouseScroll(chipsRef);

  // Mở trang là coi như đã xem: nút Hướng dẫn thôi rung
  useEffect(() => {
    markSeen();
  }, [markSeen]);

  return (
    <>
      <AppHeader variant="plain" backHref={ROUTES.schedule} title="Hướng dẫn sử dụng" eyebrow={`${sections.length} chức năng`} />
      <main className={styles.main}>
        <section className={styles.hero}>
          <span className={styles.heroIcon}><Icon name="book" size={26} /></span>
          <div>
            <h2 className={styles.heroTitle}>Chào mừng tới sổ tay Đà Lạt</h2>
            <p className={styles.heroText}>Bấm vào từng mục để xem cách dùng. Có nút mở thẳng tới màn tương ứng.</p>
          </div>
        </section>

        <label className={styles.mute}>
          <input type="checkbox" checked={muted} onChange={(e) => setMuted(e.target.checked)} />
          <span>
            <b>Không nhắc lại</b>
            <span>Nút Hướng dẫn sẽ không rung nữa, kể cả khi đăng nhập lại</span>
          </span>
        </label>

        <nav ref={chipsRef} className={styles.chips} aria-label="Đi tới mục">
          {sections.map((s) => (
            <button key={s.id} type="button" className={cx(styles.chip, open === s.id && styles.chipOn)} onClick={() => {
              setOpen(s.id);
              document.getElementById(`guide-${s.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}>
              <Icon name={s.icon} size={13} /> {s.title}
            </button>
          ))}
        </nav>

        <ol className={styles.list}>
          {sections.map((s, i) => {
            const isOpen = open === s.id;
            return (
              <li key={s.id} id={`guide-${s.id}`} className={cx(styles.item, isOpen && styles.open, s.leaderOnly && styles.leader)}>
                <button type="button" className={styles.head} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : s.id)}>
                  <span className={styles.icon}><Icon name={s.icon} size={18} /></span>
                  <span className={styles.headText}>
                    <span className={styles.title}>
                      <span className={styles.num}>{i + 1}</span>
                      {s.title}
                    </span>
                    <span className={styles.summary}>{s.summary}</span>
                  </span>
                  <Icon name="back" size={16} className={styles.chev} />
                </button>
                {isOpen && (
                  <div className={styles.body}>
                    <ul className={styles.steps}>
                      {s.steps.map((step, k) => (
                        <li key={k}>{step}</li>
                      ))}
                    </ul>
                    {s.tip && (
                      <p className={styles.tip}>
                        <Icon name="info" size={14} /> {s.tip}
                      </p>
                    )}
                    {s.link && (
                      <Link href={s.link.href} className={styles.link}>
                        {s.link.label} <Icon name="arrow-right" size={14} />
                      </Link>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        <p className={styles.foot}>Còn thắc mắc? Hỏi nhóm trưởng hoặc xem thông báo trong chuông 🔔.</p>
      </main>
    </>
  );
}
