'use client';

import { useEffect, useState } from 'react';
import { BottomSheet, Icon, cx } from '@/modules/ui-core';
import styles from './HelpSheet.module.scss';
import type { HelpSheetProps } from './HelpSheet.type';

/** Nút "?" + bảng hướng dẫn chi tiết từng tab của một màn */
export function HelpSheet({ title, intro, topics, activeId, isLeader }: HelpSheetProps) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | undefined>(activeId);

  // Mỗi lần mở: mở sẵn mục của tab đang xem
  useEffect(() => {
    if (open) setExpanded(activeId);
  }, [open, activeId]);

  return (
    <>
      <button type="button" className={styles.trigger} onClick={() => setOpen(true)} aria-label={`Hướng dẫn: ${title}`} data-tip="Giải thích các mục" data-tip-align="end">
        ?
      </button>
      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        label={title}
        header={
          <span className={styles.head}>
            <span className={styles.headIcon}><Icon name="book" size={18} /></span>
            <span>
              <b>{title}</b>
              {intro && <span>{intro}</span>}
            </span>
          </span>
        }
      >
        <ul className={styles.list}>
          {topics.map((t) => {
            const on = expanded === t.id;
            const items = [...t.items, ...(isLeader && t.leaderItems ? t.leaderItems : [])];
            return (
              <li key={t.id} className={cx(styles.topic, on && styles.on, t.id === activeId && styles.current)}>
                <button type="button" className={styles.topicHead} aria-expanded={on} onClick={() => setExpanded(on ? undefined : t.id)}>
                  <span className={styles.icon}><Icon name={t.icon} size={16} /></span>
                  <b>{t.title}</b>
                  {t.id === activeId && <span className={styles.here}>Đang xem</span>}
                  <Icon name="back" size={14} className={styles.chev} />
                </button>
                {on && (
                  <ul className={styles.items}>
                    {items.map((line, i) => (
                      <li key={i} className={cx(i >= t.items.length && styles.leader)}>
                        {i >= t.items.length && <span className={styles.leaderTag}>Nhóm trưởng</span>}
                        {line}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </BottomSheet>
    </>
  );
}
