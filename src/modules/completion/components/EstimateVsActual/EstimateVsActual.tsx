import { Icon, MoneyText, cx } from '@/modules/ui-core';
import styles from './EstimateVsActual.module.scss';
import type { EstimateVsActualProps } from './EstimateVsActual.type';

/** Thẻ so sánh dự tính với thực tế (mỗi người) của các mốc đã xong */
export function EstimateVsActual({ estimate, actual, remaining, count, checkinCount = 0, onShowCheckin, scope }: EstimateVsActualProps) {
  const diff = actual - estimate;
  const pct = estimate ? Math.round((Math.abs(diff) / estimate) * 1000) / 10 : 0;
  const max = Math.max(estimate, actual, 1);
  const empty = count === 0;
  const tone = diff > 0 ? 'over' : diff < 0 ? 'under' : 'even';

  return (
    <section className={styles.card} aria-label="Dự tính so với thực tế">
      <div className={styles.head}>
        <span className={styles.badge}><Icon name="coin" size={18} /></span>
        <span className={styles.heading}>
          <b>Chi tiêu mỗi người</b>
          <span>{count > 0 ? `${count} mốc chung đã xong` : 'Mốc chung (lịch chính)'}</span>
        </span>
        {!empty && (
          <span className={cx(styles.pill, styles[tone])}>
            <Icon name={tone === 'over' ? 'arrow-up-right' : tone === 'under' ? 'arrow-down-right' : 'check'} size={13} strokeWidth={2.6} />
            {tone === 'even' ? 'Khớp' : `${tone === 'over' ? '+' : '−'}${pct.toLocaleString('vi-VN')}%`}
          </span>
        )}
      </div>

      {empty ? (
        <div className={styles.empty}>
          <Icon name="check-circle" size={20} />
          <span>Chưa có mốc chung nào hoàn thành. Tick mốc ở Lịch trình để bắt đầu so sánh.</span>
        </div>
      ) : (
        <>
          <div className={styles.grid}>
            <div className={styles.tile}>
              <span className={styles.label}><Icon name="list" size={13} /> Dự tính</span>
              <MoneyText value={estimate} size={18} tone="muted" />
            </div>
            <div className={cx(styles.tile, styles.actualTile)}>
              <span className={styles.label}><Icon name="check-circle" size={13} /> Thực tế</span>
              <MoneyText value={actual} size={18} />
            </div>
          </div>

          <div className={styles.meter} aria-hidden>
            <span className={cx(styles.fill, styles[tone])} style={{ width: `${(actual / max) * 100}%` }} />
            <span className={styles.marker} style={{ left: `${(estimate / max) * 100}%` }} />
          </div>

          <p className={cx(styles.status, styles[tone])}>
            {tone === 'even' ? 'Khớp dự tính' : tone === 'over' ? 'Vượt ' : 'Tiết kiệm '}
            {tone !== 'even' && <MoneyText value={Math.abs(diff)} />}
            {tone !== 'even' && ' so với dự tính'}
          </p>
        </>
      )}

      {checkinCount > 0 &&
        (onShowCheckin ? (
          <button type="button" className={cx(styles.checkin, styles.checkinBtn)} onClick={onShowCheckin}>
            <Icon name="camera" size={14} />
            <span>{checkinCount} điểm khám phá đã đi · đang ẩn ở chế độ Thư giãn</span>
            <b>Xem</b>
          </button>
        ) : (
          <p className={styles.checkin}>
            <Icon name="camera" size={14} />
            <span>{checkinCount} điểm khám phá đã đi · tự trả, không tính vào tổng ở trên</span>
          </p>
        ))}

      <div className={styles.foot}>
        <Icon name="calendar" size={14} />
        <span className={styles.footLabel}>Còn lại dự tính</span>
        <span className={styles.remaining}><MoneyText value={remaining} format="k" weight={700} /> / người</span>
        {scope && <span className={styles.scope}>{scope}</span>}
      </div>
    </section>
  );
}
