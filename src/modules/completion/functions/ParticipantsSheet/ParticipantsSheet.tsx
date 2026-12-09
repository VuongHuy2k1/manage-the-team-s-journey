'use client';

import { useEffect, useState } from 'react';
import { editCompletion } from '@/core/store/trip.actions';
import { useTripState } from '@/core/hooks/useTripState.hook';
import { memberName } from '@/modules/member';
import { indexMembers } from '@/modules/member/utils/role.utils';
import { AmountInput, Avatar, BottomSheet, Button, FormField, MoneyText, StatRow, cx } from '@/modules/ui-core';
import { fillText, isExplore } from '@/modules/schedule/utils/schedule.utils';
import styles from './ParticipantsSheet.module.scss';
import type { ParticipantsSheetProps } from './ParticipantsSheet.type';

/** Nhóm trưởng sửa lại mốc đã xong: số tiền thực chi và ai có tham gia, để hoá đơn chính xác */
export function ParticipantsSheet({ row, onClose }: ParticipantsSheetProps) {
  const { members } = useTripState();
  const [picked, setPicked] = useState<string[]>([]);
  const [amount, setAmount] = useState(0);
  const explore = row ? isExplore(row.block) : false;
  const payer = explore ? row?.completion.explorePaidBy : undefined;

  useEffect(() => {
    if (!row) return;
    setPicked(explore ? row.completion.exploreMembers ?? [] : row.participants);
    setAmount(explore ? row.completion.explorePerPerson ?? 0 : row.completion.actualTotal);
  }, [row, explore]);

  if (!row) return null;
  const byId = indexMembers(members);
  const count = picked.length;
  const oldTotal = row.completion.actualTotal;
  const perPerson = Math.round(amount / Math.max(1, count));
  // Trả bằng quỹ: sửa tiền thì quỹ được hoàn lại / trừ thêm phần chênh
  const fundDelta = !explore && row.completion.payMethod === 'fund' ? oldTotal - amount : 0;

  const toggle = (id: string) => {
    if (id === payer) return;
    setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  };
  const save = async () => {
    if (await editCompletion(row.block.id, { memberIds: picked, amount })) onClose();
  };

  return (
    <BottomSheet
      open
      onClose={onClose}
      label="Sửa mốc đã xong"
      header={<span className={styles.heading}>{fillText(row.block.title, members.length)}</span>}
      footer={
        <Button size="lg" variant="primary" block onClick={save} disabled={!explore && count === 0} loadingText="Đang lưu…">
          Lưu ({count}/{members.length} người)
        </Button>
      }
    >
      <FormField
        label={explore ? 'Chi phí mỗi người đi' : 'Tổng thực chi cả nhóm'}
        htmlFor="edit-amount"
        hint={explore ? 'Chỉ để tham khảo, không trừ quỹ.' : 'Bấm xong vội thì sửa lại số đúng ở đây khi tổng kết.'}
      >
        <AmountInput id="edit-amount" value={amount} unit={explore ? 'person' : 'group'} onValueChange={setAmount} fixedUnit groupLabel="Tổng" large />
      </FormField>
      <p className={styles.note}>
        Bỏ chọn người <b>không tham gia</b> (đến muộn, về sớm…). Hoá đơn chỉ tính tiền mốc này cho người được chọn.
      </p>
      <div className={styles.actions}>
        <Button size="sm" variant="ghost" onClick={() => setPicked(members.map((m) => m.id))}>Chọn cả nhóm</Button>
      </div>
      <div className={styles.people}>
        {members.map((m) => {
          const on = picked.includes(m.id);
          return (
            <button key={m.id} type="button" className={cx(styles.person, !on && styles.off)} aria-pressed={on} onClick={() => toggle(m.id)}>
              <Avatar name={m.name} color={m.color} src={m.avatar} size={36} selected={on} />
              <span>{m.name.split(' ').pop()}{m.id === payer ? ' · trả' : ''}</span>
            </button>
          );
        })}
      </div>
      {!explore && (
        <div className={styles.summary}>
          {amount !== oldTotal && <StatRow label="Số cũ" value={<MoneyText value={oldTotal} />} />}
          <StatRow label={count > 0 ? `Chia ${count} người` : 'Chọn ít nhất 1 người'} value={<><MoneyText value={perPerson} /> / người</>} strong />
          {row.completion.payMethod === 'advance' && row.completion.paidBy && (
            <p className={styles.note}>Quỹ ghi có cho {memberName(byId, row.completion.paidBy)}; chỉ người tham gia bị trừ phần mình trong hoá đơn.</p>
          )}
          {fundDelta !== 0 && (
            <StatRow
              label={fundDelta > 0 ? 'Hoàn lại vào quỹ' : 'Trừ thêm từ quỹ'}
              value={<MoneyText value={fundDelta} signed tone={fundDelta < 0 ? 'danger' : 'default'} />}
            />
          )}
        </div>
      )}
    </BottomSheet>
  );
}
