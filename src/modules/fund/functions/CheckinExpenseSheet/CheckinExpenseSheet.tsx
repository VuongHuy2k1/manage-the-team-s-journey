'use client';

import { useEffect, useState } from 'react';
import { formatWhen } from '@/core/utils/time.utils';
import { dayLabel, fillText, rangeText, timeRangeText } from '@/modules/schedule/utils/schedule.utils';
import { Avatar, BottomSheet, Button, Icon, MoneyText, cx, formatK } from '@/modules/ui-core';
import type { CheckinRow } from '../../hooks/useCheckinCosts.hook';
import styles from './CheckinExpenseSheet.module.scss';
import type { CheckinExpenseSheetProps } from './CheckinExpenseSheet.type';

/** Chi tiết một khoản khám phá: ai trả, ai đi, ai cần chuyển bao nhiêu, QR */
export function CheckinExpenseSheet({ row, memberCount, meId, recordedBy, qr, onClose, onOpenQr }: CheckinExpenseSheetProps) {
  // Giữ nội dung khi sheet đang trượt xuống
  const [shown, setShown] = useState<CheckinRow | null>(row);
  useEffect(() => {
    if (row) setShown(row);
  }, [row]);
  const r = shown;
  const per = r?.actual ?? 0;
  const payerId = r?.payer?.id;
  const headcount = r ? Math.max(r.participants.length, r.headcount ?? 1) : 0;
  const iOwe = Boolean(r && payerId !== meId && r.participants.some((p) => p.id === meId) && per > 0);

  return (
    <BottomSheet
      open={Boolean(row)}
      onClose={onClose}
      label={r ? `Chi tiết khoản ${r.block.title}` : 'Chi tiết khoản khám phá'}
      header={r && <span className={styles.tag}>Nhóm khám phá · {dayLabel(r.block.day)} · {timeRangeText(r.block)}</span>}
      footer={
        r && r.payer && qr && per > 0 && payerId !== meId ? (
          <Button size="lg" variant="primary" block onClick={() => onOpenQr(r)}>
            Mở QR chuyển {formatK(per)} cho {r.payer.name}
          </Button>
        ) : undefined
      }
    >
      {r && (
        <div className={styles.body}>
          <h2 className={styles.title}>{fillText(r.block.title, memberCount)}</h2>

          {iOwe && (
            <p className={styles.owe}>
              Bạn cần chuyển <b>{formatK(per)}</b> cho <b>{r.payer?.name}</b>
            </p>
          )}

          <div className={styles.amounts}>
            <div>
              <span>Mỗi người</span>
              <MoneyText value={per} size={22} />
            </div>
            <div>
              <span>Tổng {headcount} người</span>
              <MoneyText value={per * headcount} size={22} />
            </div>
            <div>
              <span>Dự trù / người</span>
              <b>{r.range ? (r.range[1] === 0 ? 'Miễn phí' : rangeText(r.range)) : '—'}</b>
            </div>
          </div>

          {r.payer && (
            <section className={styles.payer}>
              <Avatar name={r.payer.name} color={r.payer.color} src={r.payer.avatar} size={40} />
              <span className={styles.payerText}>
                <span className={styles.caption}>Người trả trước</span>
                <b>{r.payer.name}</b>
                {r.payer.phone && <a href={`tel:${r.payer.phone}`} className={styles.phone}>{r.payer.phone}</a>}
              </span>
              {qr ? (
                <button type="button" className={styles.qrThumb} onClick={() => onOpenQr(r)} aria-label={`Xem QR của ${r.payer.name}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={qr} alt="" />
                </button>
              ) : (
                <span className={styles.noQr}>Chưa có QR</span>
              )}
            </section>
          )}

          <section>
            <h3 className={styles.h3}><Icon name="users" size={14} /> Người đi ({r.participants.length})</h3>
            <ul className={styles.people}>
              {r.participants.map((p) => {
                const isPayer = p.id === payerId;
                return (
                  <li key={p.id} className={cx(styles.person, p.id === meId && styles.me)}>
                    <Avatar name={p.name} color={p.color} src={p.avatar} size={30} />
                    <span className={styles.name}>{p.name}{p.id === meId ? ' (bạn)' : ''}</span>
                    {isPayer ? <span className={styles.paid}>Đã trả</span> : !payerId ? <span className={styles.paid}>Tự trả</span> : <span className={styles.due}>{per > 0 ? `Chuyển ${formatK(per)}` : 'Miễn phí'}</span>}
                  </li>
                );
              })}
              {r.participants.length === 0 && <li className={styles.muted}>Chưa ghi ai đi (khoản ghi trước khi có tính năng này).</li>}
            </ul>
          </section>

          {r.block.note && (
            <section className={styles.note}>
              <span className={styles.caption}><Icon name="info" size={13} /> Ghi chú</span>
              <p>{fillText(r.block.note, memberCount)}</p>
            </section>
          )}

          {r.completion && (
            <p className={styles.meta}>
              Ghi bởi {recordedBy ?? 'nhóm trưởng'} · {formatWhen(r.completion.at)}
            </p>
          )}
        </div>
      )}
    </BottomSheet>
  );
}
