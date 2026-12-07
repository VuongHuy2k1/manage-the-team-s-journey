'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { applySeedPatches, loadNewSchedule } from '@/core/store/trip.actions';
import { MAIN_NAV } from '@/core/config/nav.config';
import { ROUTES } from '@/core/config/routes.config';
import { AccountMenu, useIsLeader } from '@/modules/member';
import { AppHeader, BottomNav, Button, ConfirmDialog, DayTabs, Icon, cx, formatK, notify } from '@/modules/ui-core';
import { DayHeader } from '../../components/DayHeader/DayHeader';
import { modeScopeLabel, rangeText } from '../../utils/schedule.utils';
import { ScheduleTemplate } from '../../components/ScheduleTemplate/ScheduleTemplate';
import { ScheduleList } from '../../functions/ScheduleList/ScheduleList';
import { TripDaysButton } from '../../functions/TripDaysButton/TripDaysButton';
import { TripTitleEdit } from '../../functions/TripTitleEdit/TripTitleEdit';
import { useTripInfo } from '../../hooks/useTripInfo.hook';
import { useSchedule } from '../../hooks/useSchedule.hook';
import styles from './ScheduleScreen.module.scss';

export function ScheduleScreen() {
  const s = useSchedule();
  const isLeader = useIsLeader();
  const trip = useTripInfo();
  const [confirmLoad, setConfirmLoad] = useState(false);
  const loaded = s.listBlocks.length > 0 || s.remaining.length > 0;

  // Nhóm trưởng mở lịch: tự vá các mốc lịch mẫu vừa sửa (chỉ chạy khi còn nội dung cũ)
  useEffect(() => {
    if (!isLeader || !loaded) return;
    void applySeedPatches().then((ok) => {
      if (ok) notify('Đã đổi ngày 3 sang Bảo tàng Sinh học');
    });
  }, [isLeader, loaded]);

  return (
    <ScheduleTemplate
      header={
        <AppHeader
          decorated
          eyebrow={[trip.subtitle, `${s.memberCount} người`, `Dự tính ${modeScopeLabel(s.mode === 'explore')} ${rangeText(s.tripRangePerPerson)} / người`, `Quỹ còn ${formatK(s.fundBalance)}`]
            .filter(Boolean)
            .join(' · ')}
          eyebrowLines={2}
          title={trip.name}
          titleAction={<TripTitleEdit />}
          aside={
            <AccountMenu />
          }
        >
          <DayTabs options={s.days} value={s.day} onChange={s.setDay} trailing={<TripDaysButton onAdded={s.setDay} />} />
        </AppHeader>
      }
      notices={
        <>
          {s.needsNewSchedule && (
            isLeader ? (
              <button type="button" className={styles.newSchedule} onClick={() => setConfirmLoad(true)}>
                <span><b>Lịch mới “Nhóm nghỉ & Nhóm khám phá”</b> chưa được nạp cho nhóm</span>
                <span className={styles.newScheduleAction}>Nạp ngay</span>
              </button>
            ) : (
              <div className={styles.newSchedule}>
                <span>Nhóm trưởng chưa nạp lịch mới “Nhóm nghỉ & Nhóm khám phá”</span>
              </div>
            )
          )}
          {s.pendingRequestCount > 0 && (
            <Link href={ROUTES.requests} className={styles.noticeWarn}>
              <span><b>{s.pendingRequestCount} yêu cầu đổi lịch</b> đang chờ nhóm trưởng</span>
              <span className={styles.noticeAction}>Xem</span>
            </Link>
          )}
          {isLeader && s.pendingCompletionCount > 0 && (
            <div className={styles.noticeWarn}>
              <span><b>{s.pendingCompletionCount} mốc</b> có người báo xong, bấm tick để nhập chi phí</span>
            </div>
          )}
          {s.doneCount > 0 && (
            <Link href={ROUTES.completed} className={styles.noticeDone}>
              <span className={styles.row}><Icon name="check" size={16} strokeWidth={2.6} />{s.doneCount} mốc đã xong trong ngày</span>
              <span>Xem thực tế →</span>
            </Link>
          )}
        </>
      }
      fab={
        <Button href={ROUTES.draft} variant="accent" size="md" icon="edit" className={styles.fabBtn}>
          {s.hasDraft ? 'Tiếp tục bản nháp' : 'Đề xuất đổi lịch'}
        </Button>
      }
      nav={<BottomNav items={MAIN_NAV.map((i) => (i.key === 'requests' ? { ...i, badge: s.pendingRequestCount } : i))} activeKey="schedule" />}
    >
      <ConfirmDialog
        open={confirmLoad}
        onClose={() => setConfirmLoad(false)}
        title="Nạp lịch Nhóm nghỉ & Nhóm khám phá?"
        subtitle="Lịch hiện tại của cả nhóm sẽ được thay bằng lịch mới (có lịch phụ cho nhóm khám phá). Lịch cũ vẫn xem lại được trong Lịch sử; các đánh dấu hoàn thành cũ sẽ bị bỏ. Quỹ và chi tiêu giữ nguyên."
        icon="calendar"
        actions={
          <>
            <Button size="lg" onClick={() => setConfirmLoad(false)}>Để sau</Button>
            <Button
              size="lg"
              variant="primary"
              block
              loadingText="Đang nạp…"
              onClick={async () => {
                const ok = await loadNewSchedule();
                setConfirmLoad(false);
                if (ok) {
                  s.setMode('explore');
                  notify('Đã nạp lịch mới cho cả nhóm', 'success');
                }
              }}
            >
              Nạp lịch mới
            </Button>
          </>
        }
      />
      <DayHeader title={s.dayMeta.title} totalText={rangeText(s.dayRangePerPerson)} scope={modeScopeLabel(s.mode === 'explore')} />
      {/* Một khung cố định cho cả hai chế độ để đổi chế độ không làm nội dung nhảy */}
      <button
        type="button"
        className={cx(styles.modeHint, s.exploring && styles.modeHintOn)}
        onClick={() => s.setMode(s.exploring ? 'relax' : 'explore')}
        disabled={!s.exploring && s.exploreCount === 0}
      >
        <span className={styles.modeHintIcon}><Icon name="camera" size={18} /></span>
        <span className={styles.modeHintText}>
          <b>{s.exploreCount > 0 ? `${s.exploreCount} điểm khám phá hôm nay` : 'Hôm nay chỉ có lịch chính'}</b>
          {s.exploring ? (
            <span className={styles.legendRow}>
              <span className={styles.legendMain}>Lịch chính</span>
              <span className={styles.legendSub}>Nhóm khám phá</span>
            </span>
          ) : (
            <span>{s.exploreCount > 0 ? 'Dành cho ai muốn tranh thủ chụp ảnh lúc nhóm nghỉ' : 'Bấm vào mốc để xem chi tiết'}</span>
          )}
        </span>
        {(s.exploring || s.exploreCount > 0) && <span className={styles.modeHintAction}>{s.exploring ? 'Ẩn' : 'Xem'}</span>}
      </button>
      <ScheduleList blocks={s.listBlocks} showExplore={s.exploring} memberCount={s.memberCount} pendingIds={s.pendingIds} emptyText={s.doneCount > 0 ? undefined : 'Ngày này chưa có mốc nào.'} />
    </ScheduleTemplate>
  );
}
