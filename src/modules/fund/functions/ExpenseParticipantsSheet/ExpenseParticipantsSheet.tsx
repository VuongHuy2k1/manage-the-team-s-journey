'use client';

import { useEffect, useState } from 'react';
import { participantsOf } from '@/modules/completion/utils/participants.utils';
import { Avatar, BottomSheet, Button, MoneyText, StatRow, cx, notify } from '@/modules/ui-core';
import styles from './ExpenseParticipantsSheet.module.scss';
import type { ExpenseParticipantsSheetProps } from './ExpenseParticipantsSheet.type';

/** Nhóm trưởng sửa lại ai chịu một khoản chi ngoài lịch đã lưu, để hoá đơn chia đúng người */
export function ExpenseParticipantsSheet({ expense, onClose, onSave, members, payerName }: ExpenseParticipantsSheetProps) {
  const [picked, setPicked] = useState<string[]>([]);

  useEffect(() => {
    if (expense) setPicked(participantsOf(expense, members.map((m) => m.id)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expense]);

  if (!expense) return null;
  const count = picked.length;
  const wholeGroup = count === members.length;
  const perPerson = Math.round(expense.amount / Math.max(1, count));

  const toggle = (id: string) => setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const save = async () => {
    if (await onSave(expense.id, picked)) {
      notify('Đã cập nhật người chịu khoản chi');
      onClose();
    }
  };

  return (
    <BottomSheet
      open
      onClose={onClose}
      label="Sửa người chịu khoản chi"
      header={<span className={styles.heading}>{expense.title}</span>}
      footer={
        <Button size="lg" variant="primary" block onClick={save} disabled={count === 0} loadingText="Đang lưu…">
          Lưu ({count}/{members.length} người)
        </Button>
      }
    >
      <p className={styles.note}>
        Bỏ chọn người <b>không dùng</b> khoản này. Hoá đơn chỉ chia tiền khoản này cho người được chọn.
      </p>
      {!wholeGroup && (
        <div className={styles.actions}>
          <Button size="sm" variant="ghost" onClick={() => setPicked(members.map((m) => m.id))}>Chọn cả nhóm</Button>
        </div>
      )}
      <div className={styles.people}>
        {members.map((m) => {
          const on = picked.includes(m.id);
          return (
            <button key={m.id} type="button" className={cx(styles.person, !on && styles.off)} aria-pressed={on} onClick={() => toggle(m.id)}>
              <Avatar name={m.name} color={m.color} src={m.avatar} size={36} selected={on} />
              <span>{m.name.split(' ').pop()}</span>
            </button>
          );
        })}
      </div>
      <div className={styles.summary}>
        <StatRow label="Tổng khoản chi" value={<MoneyText value={expense.amount} />} />
        <StatRow label={count > 0 ? `Chia ${count} người` : 'Chọn ít nhất 1 người'} value={<><MoneyText value={perPerson} /> / người</>} strong />
        {expense.payMethod === 'advance' && payerName && (
          <p className={styles.note}>Quỹ ghi có cho {payerName}; chỉ người được chọn bị trừ phần mình trong hoá đơn.</p>
        )}
        {expense.payMethod === 'fund' && !wholeGroup && (
          <p className={styles.note}>Người không chịu không bị trừ, số dư của họ trong quỹ còn nhiều hơn (được rút về khi chốt).</p>
        )}
      </div>
    </BottomSheet>
  );
}
