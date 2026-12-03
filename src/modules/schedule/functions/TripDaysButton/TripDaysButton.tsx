'use client';

import { useState } from 'react';
import { useTripState } from '@/core/hooks/useTripState.hook';
import { addTripDay, removeLastTripDay } from '@/core/store/trip.actions';
import { useIsLeader } from '@/modules/member/hooks/useIsLeader.hook';
import { BottomSheet, Button, FormField, Icon, Input, notify, useDisclosure } from '@/modules/ui-core';
import { useTripDays } from '../../hooks/useTripDays.hook';
import { MAX_TRIP_DAYS, canRemoveLastDay } from '../../utils/schedule.utils';
import styles from './TripDaysButton.module.scss';
import type { TripDaysButtonProps } from './TripDaysButton.type';

/** Nút + cạnh các ngày, chỉ hiện với nhóm trưởng: thêm ngày mới hoặc bỏ ngày cuối còn trống */
export function TripDaysButton({ onAdded }: TripDaysButtonProps) {
  const isLeader = useIsLeader();
  const { schedule } = useTripState();
  const days = useTripDays();
  const sheet = useDisclosure();
  const [title, setTitle] = useState('');
  if (!isLeader) return null;

  const next = days.length + 1;
  const full = days.length >= MAX_TRIP_DAYS;

  const add = async () => {
    if (!(await addTripDay(title, next))) return;
    notify(`Đã thêm Ngày ${next}`);
    setTitle('');
    sheet.close();
    onAdded(next);
  };

  const remove = async () => {
    if (!(await removeLastTripDay(days.length))) return;
    notify(`Đã bỏ Ngày ${days.length}`);
    sheet.close();
  };

  return (
    <>
      <button type="button" className={styles.add} onClick={sheet.open} aria-label="Thêm ngày">
        <Icon name="plus" size={18} />
      </button>
      <BottomSheet
        open={sheet.isOpen}
        onClose={sheet.close}
        label="Thêm ngày"
        header={
          <span className={styles.header}>
            <span className={styles.heading}>Thêm Ngày {next}</span>
            <span className={styles.sub}>Chỉ nhóm trưởng thêm được · cả nhóm thấy ngay</span>
          </span>
        }
        footer={
          <>
            <Button size="lg" onClick={sheet.close}>Huỷ</Button>
            <Button size="lg" variant="primary" icon="plus" block disabled={full} onClick={add} loadingText="Đang thêm…">
              Thêm Ngày {next}
            </Button>
          </>
        }
      >
        <FormField label="Tên ngày (không bắt buộc)" htmlFor="day-title" hint={full ? `Tối đa ${MAX_TRIP_DAYS} ngày.` : 'Sau khi thêm, tạo mốc bằng Đề xuất đổi lịch hoặc Nhập Excel.'}>
          <Input id="day-title" value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} placeholder="Ví dụ: Thác Datanla, cà phê đồi thông" />
        </FormField>
        {canRemoveLastDay(days, schedule) && (
          <div className={styles.remove}>
            <span>Ngày {days.length} chưa có mốc nào</span>
            <Button size="sm" variant="danger" icon="trash" onClick={remove} loadingText="Đang bỏ…">Bỏ Ngày {days.length}</Button>
          </div>
        )}
      </BottomSheet>
    </>
  );
}
