'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { useTripState } from '@/core/hooks/useTripState.hook';
import { submitImportedSchedule } from '@/core/store/trip.actions';
import { ChangeItem } from '@/modules/proposal/components/ChangeItem/ChangeItem';
import { breakdownText, costDeltaPerPerson, diffSchedules, requestTitle } from '@/modules/proposal/utils/diff.utils';
import { BottomSheet, Button, FormField, Input, notify } from '@/modules/ui-core';
import { useTripDays } from '../../hooks/useTripDays.hook';
import { downloadSchedule, mergeImported, readScheduleFile, type ParsedSchedule } from '../../utils/scheduleExcel.utils';
import styles from './ScheduleExcel.module.scss';

/** Ai cũng xuất và nhập được Excel. Nhập chỉ tạo yêu cầu đổi lịch: cả nhóm bình chọn, nhóm trưởng duyệt. */
export function ScheduleExcel() {
  const { schedule, completions, members } = useTripState();
  const days = useTripDays();
  const inputRef = useRef<HTMLInputElement>(null);
  const [reason, setReason] = useState('');
  const [parsed, setParsed] = useState<(ParsedSchedule & { fileName: string }) | null>(null);

  const exportFile = async () => {
    try {
      await downloadSchedule(schedule);
    } catch (e) {
      console.error('[excel]', e);
      notify('Không tạo được file Excel, thử lại sau', 'error');
    }
  };

  const pickFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Xoá giá trị để chọn lại cùng một file vẫn được
    e.target.value = '';
    if (!file) return;
    setReason('');
    setParsed({ ...(await readScheduleFile(file, schedule, days.length)), fileName: file.name });
  };

  const close = () => setParsed(null);
  const ok = parsed !== null && parsed.errors.length === 0;
  const next = ok ? mergeImported(schedule, parsed.blocks, new Set(Object.keys(completions))) : schedule;
  const changes = ok ? diffSchedules(schedule, next, members.length) : [];
  const kept = ok ? next.length - parsed.blocks.length : 0;

  const submit = async () => {
    const id = await submitImportedSchedule(
      {
        title: `Excel · ${requestTitle(changes, schedule, next)}`,
        reason,
        changes,
        costDeltaPerPerson: costDeltaPerPerson(schedule, next, members.length),
      },
      next,
    );
    if (!id) return;
    close();
    notify('Đã gửi yêu cầu, chờ nhóm trưởng duyệt');
  };

  return (
    <>
      <div className={styles.actions}>
        <Button size="md" icon="arrow-down-right" onClick={exportFile} loadingText="Đang tạo file…">Xuất Excel</Button>
        <Button size="md" icon="arrow-up-right" onClick={() => inputRef.current?.click()}>Nhập Excel</Button>
      </div>
      <input
        ref={inputRef}
        className={styles.file}
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        aria-label="Chọn file Excel lịch trình"
        onChange={pickFile}
      />

      <BottomSheet
        open={parsed !== null}
        onClose={close}
        label="Nhập lịch từ Excel"
        header={
          <span className={styles.header}>
            <span className={styles.heading}>Nhập lịch từ Excel</span>
            <span className={styles.sub}>{parsed?.fileName}</span>
          </span>
        }
        footer={
          changes.length > 0 ? (
            <>
              <Button size="lg" onClick={close}>Huỷ</Button>
              <Button
                size="lg"
                variant="primary"
                block
                loadingText="Đang gửi yêu cầu…"
                onClick={submit}
              >
                Gửi yêu cầu đổi lịch
              </Button>
            </>
          ) : (
            <Button size="lg" block onClick={close}>Đóng</Button>
          )
        }
      >
        {parsed && !ok && (
          <>
            <p className={styles.summary}>File có {parsed.errors.length} lỗi, lịch chưa thay đổi</p>
            <ul className={styles.errors}>{parsed.errors.map((e) => <li key={e}>{e}</li>)}</ul>
          </>
        )}
        {ok && changes.length === 0 && <p className={styles.summary}>File giống lịch hiện tại, không có gì thay đổi.</p>}
        {changes.length > 0 && (
          <>
            <p className={styles.summary}>{changes.length} thay đổi: {breakdownText(changes)}</p>
            <p className={styles.warn}>
              Lịch chưa đổi ngay. Cả nhóm sẽ xem và bình chọn, nhóm trưởng duyệt thì lịch mới cập nhật.
              {kept > 0 && ` Giữ lại ${kept} mốc đã hoàn thành không có trong file.`}
            </p>
            <FormField label="Lý do gửi kèm" htmlFor="excel-reason">
              <Input id="excel-reason" multiline rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ví dụ: đổi giờ ngày 2 cho đỡ gấp." />
            </FormField>
            <ul className={styles.list}>{changes.map((c) => <li key={c.blockId}><ChangeItem change={c} /></li>)}</ul>
          </>
        )}
      </BottomSheet>
    </>
  );
}
