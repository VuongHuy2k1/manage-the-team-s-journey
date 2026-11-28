'use client';

import Link from 'next/link';
import { useState } from 'react';
import { loadNewSchedule } from '@/core/store/trip.actions';
import { MAIN_NAV } from '@/core/config/nav.config';
import { ROUTES } from '@/core/config/routes.config';
import { AccountMenu, useIsLeader } from '@/modules/member';
import { AppHeader, BottomNav, Button, ConfirmDialog, DayTabs, Icon, MoneyText, cx, notify } from '@/modules/ui-core';
import { DayHeader } from '../../components/DayHeader/DayHeader';
import { ModeToggle } from '../../components/ModeToggle/ModeToggle';
import { rangeText } from '../../utils/schedule.utils';
import { ScheduleTemplate } from '../../components/ScheduleTemplate/ScheduleTemplate';
import { ScheduleList } from '../../functions/ScheduleList/ScheduleList';
import { TripTitleEdit } from '../../functions/TripTitleEdit/TripTitleEdit';
import { useTripInfo } from '../../hooks/useTripInfo.hook';
import { useSchedule } from '../../hooks/useSchedule.hook';
import type { DayNumber } from '../../schedule.type';
import styles from './ScheduleScreen.module.scss';

export function ScheduleScreen() {
  const s = useSchedule();
  const isLeader = useIsLeader();
  const trip = useTripInfo();
  const [confirmLoad, setConfirmLoad] = useState(false);

  return (
    <ScheduleTemplate
      header={
        <AppHeader
          decorated
          eyebrow={[trip.subtitle, `${s.memberCount} người`].filter(Boolean).join(' · ')}
          title={trip.name}
          titleAction={<TripTitleEdit />}
          aside={
            <div className={styles.aside}>
              <ModeToggle mode={s.mode} onChange={s.setMode} />
              <AccountMenu compact />
            </div>
          }
        >
          <div className={styles.headBottom}>
            <p className={styles.summary}>
              Dự tính {rangeText(s.tripRangePerPerson)} / người · Quỹ còn <MoneyText value={s.fundBalance} format="k" />
            </p>
            <DayTabs options={s.days} value={s.day} onChange={(d) => s.setDay(d as Exclude<DayNumber, 0>)} />
          </div>
        </AppHeader>
      }
      notices={
        <>
          {s.needsNewSchedule && (
            isLeader ? (
              <button type="button" className={styles.newSchedule} onClick={() => setConfirmLoad(true)}>
                <span><b>Lịch mới “Nhóm nghỉ & Nhóm check-in”</b> chưa được nạp cho nhóm</span>
                <span className={styles.newScheduleAction}>Nạp ngay</span>
              </button>
            ) : (
              <div className={styles.newSchedule}>
                <span>Nhóm trưởng chưa nạp lịch mới “Nhóm nghỉ & Nhóm check-in”</span>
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
        <Button href={ROUTES.draft} variant="accent" size="lg" icon="edit">
          {s.hasDraft ? 'Tiếp tục bản nháp' : 'Đề xuất đổi lịch'}
        </Button>
      }
      nav={<BottomNav items={MAIN_NAV.map((i) => (i.key === 'requests' ? { ...i, badge: s.pendingRequestCount } : i))} activeKey="schedule" />}
    >
      <ConfirmDialog
        open={confirmLoad}
        onClose={() => setConfirmLoad(false)}
        title="Nạp lịch Nhóm nghỉ & Nhóm check-in?"
        subtitle="Lịch hiện tại của cả nhóm sẽ được thay bằng lịch mới (có lịch phụ cho nhóm check-in). Lịch cũ vẫn xem lại được trong Lịch sử; các đánh dấu hoàn thành cũ sẽ bị bỏ. Quỹ và chi tiêu giữ nguyên."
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
      <DayHeader title={s.dayMeta.title} totalText={rangeText(s.dayRangePerPerson)} />
      {s.mode === 'explore' ? (
        <div className={styles.legend}>
          <span className={styles.legendMain}>Lịch chính</span>
          <span className={styles.legendSub}>Nhóm check-in</span>
          <span className={styles.legendHint}>Bấm vào mốc để xem chi tiết</span>
        </div>
      ) : (
        s.exploreCount > 0 && (
          <button type="button" className={styles.modeHint} onClick={() => s.setMode('explore')}>
            <span className={styles.modeHintIcon}><Icon name="camera" size={18} /></span>
            <span className={styles.modeHintText}>
              <b>{s.exploreCount} điểm check-in hôm nay</b>
              <span>Dành cho ai muốn tranh thủ chụp ảnh lúc nhóm nghỉ</span>
            </span>
            <span className={styles.modeHintAction}>Xem</span>
          </button>
        )
      )}
      <ScheduleList blocks={s.remaining} memberCount={s.memberCount} pendingIds={s.pendingIds} />
    </ScheduleTemplate>
  );
}
