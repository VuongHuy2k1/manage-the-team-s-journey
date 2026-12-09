'use client';

import { useState } from 'react';
import { shortName } from '@/modules/member/utils/role.utils';
import { dayLabel, fillText, rangeText, timeRangeText } from '@/modules/schedule/utils/schedule.utils';
import { Avatar, DiffTag, Icon, MoneyText, cx, formatK } from '@/modules/ui-core';
import { useCheckinCosts, type CheckinDay, type CheckinPayer, type CheckinRow } from '../../hooks/useCheckinCosts.hook';
import { useCheckinPlan } from '../../hooks/useCheckinPlan.hook';
import { CheckinExpenseSheet } from '../CheckinExpenseSheet/CheckinExpenseSheet';
import styles from './CheckinCostPanel.module.scss';
import type { CheckinCostPanelProps } from './CheckinCostPanel.type';

const names = (list: { name: string }[]) => list.map((m) => shortName(m.name)).join(', ');

/**
 * Chi phí nhóm khám phá, tính mỗi người, chỉ cho người có đi; người trả hộ được quỹ ghi có.
 * Dự trù: ai cũng xem đủ. Thực tế: nhóm trưởng xem hết, thành viên chỉ xem khoản mình có đi.
 */
export function CheckinCostPanel({ view }: CheckinCostPanelProps) {
  const c = useCheckinCosts();
  const [detailId, setDetailId] = useState<string | null>(null);
  const detail = c.rowOf(detailId);
  const plan = useCheckinPlan(c.meId);

  // Dự trù theo những hoạt động được tick: tick được mọi điểm, kể cả miễn phí / điểm hẹn
  const choosable = c.days.flatMap((d) => d.rows);
  const picked = choosable.filter((r) => plan.isSelected(r.block.id));
  const sum = (rows: CheckinRow[]): [number, number] =>
    rows.reduce<[number, number]>((a, r) => (r.range ? [a[0] + r.range[0], a[1] + r.range[1]] : a), [0, 0]);
  const extra = sum(picked);
  const total: [number, number] = [c.main[0] + extra[0], c.main[1] + extra[1]];
  const allPicked = picked.length === choosable.length;
  const actualView = view === 'actual';
  const t = (title: string) => fillText(title, c.memberCount);

  /** Một người trả hộ + các khoản gom lại */
  const payerCard = (p: CheckinPayer, mode: 'pay' | 'receive' | 'leader') => {
    const name = p.member?.name ?? 'Ai đó';
    return (
      <li key={p.memberId} className={styles.payer}>
        <div className={styles.payerHead}>
          <Avatar name={name} color={p.member?.color ?? '#A3AEC7'} src={p.member?.avatar} size={36} />
          <span className={styles.text}>
            <span className={styles.title}>{mode === 'pay' ? `${name} trả hộ bạn` : mode === 'receive' ? 'Bạn trả hộ nhóm' : name}</span>
            <span className={styles.meta}>{p.items.length} khoản · {mode === 'pay' ? 'trừ vào số dư quỹ của bạn' : 'quỹ ghi có, rút lại khi chốt'}</span>
          </span>
          <b className={styles.owed}>{formatK(p.owed)}</b>
        </div>
        <ul className={styles.items}>
          {p.items.map((i) => (
            <li key={i.blockId}>
              <button type="button" className={styles.item} onClick={() => setDetailId(i.blockId)}>
                <span>{t(i.title)}</span>
                <span className={styles.itemMoney}>
                  {mode === 'pay' ? formatK(i.perPerson) : `${formatK(i.perPerson)} × ${i.debtors.length}`}
                  <Icon name="arrow-right" size={12} />
                </span>
                {mode !== 'pay' && <span className={styles.itemWho}>{names(i.debtors)}</span>}
              </button>
            </li>
          ))}
        </ul>
      </li>
    );
  };

  const dayList = (days: CheckinDay[]) =>
    days.map((d) => (
      <section key={d.day} className={styles.day} aria-label={dayLabel(d.day)}>
        <div className={styles.dayHead}>
          <h2 className={styles.dayTitle}>{dayLabel(d.day)}</h2>
          <span className={styles.daySum}>
            {actualView ? <><MoneyText value={d.actual} format="k" weight={700} /> / người</> : <><b>{rangeText(sum(d.rows.filter((r) => plan.isSelected(r.block.id))))}</b> / người</>}
          </span>
        </div>
        <ul className={styles.list}>
          {d.rows.map((r) => {
            const meet = r.block.costLabel === 'Điểm hẹn';
            // Dự trù: bấm để tick / bỏ tick hoạt động có phí · Thực tế: bấm để xem chi tiết
            const pickable = !actualView;
            const on = pickable && plan.isSelected(r.block.id);
            const clickable = actualView ? Boolean(r.completion) : pickable;
            return (
              <li key={r.block.id}>
                <button
                  type="button"
                  role={pickable ? 'checkbox' : undefined}
                  aria-checked={pickable ? on : undefined}
                  className={cx(styles.row, meet && styles.meet, clickable && styles.clickable, pickable && !on && styles.skipped)}
                  disabled={!clickable}
                  onClick={() => (pickable ? plan.toggle(r.block.id) : setDetailId(r.block.id))}
                  aria-label={actualView && r.completion ? `Xem chi tiết ${t(r.block.title)}` : undefined}
                >
                {pickable ? (
                  <span className={cx(styles.check, on && styles.checked)} aria-hidden>
                    {on && <Icon name="check" size={13} strokeWidth={3} />}
                  </span>
                ) : (
                  <span className={cx(styles.dot, r.completion && styles.done)} aria-hidden>
                    {r.completion && <Icon name="check" size={12} />}
                  </span>
                )}
                <span className={styles.text}>
                  <span className={styles.title}>{t(r.block.title)}</span>
                  <span className={styles.meta}>
                    {timeRangeText(r.block)}
                    {actualView && r.payer && <> · <b className={styles.who}>{shortName(r.payer.name)} trả</b></>}
                  </span>
                  {actualView && r.participants.length > 0 && (
                    <span className={styles.people}>
                      <Icon name="users" size={12} /> {r.participants.length} người: {names(r.participants)}
                    </span>
                  )}
                </span>
                <span className={styles.money}>
                  {actualView ? (
                    <>
                      <b>{formatK(r.actual ?? 0)}</b>
                      <span className={styles.muted}>dự trù {r.range ? (r.range[1] === 0 ? 'miễn phí' : rangeText(r.range)) : '—'}</span>
                    </>
                  ) : meet ? (
                    <span className={styles.muted}>Điểm hẹn</span>
                  ) : r.range === null ? (
                    <span className={styles.muted}>{r.block.costLabel ?? 'Chưa có giá'}</span>
                  ) : (
                    <>
                      <b>{r.range[1] === 0 ? 'Miễn phí' : rangeText(r.range)}</b>
                      {r.completion && <span className={styles.actual}>Đã đi</span>}
                    </>
                  )}
                </span>
                {actualView && r.completion && <Icon name="arrow-right" size={14} className={styles.chev} />}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    ));

  return (
    <>
      <p className={styles.notice}>
        <Icon name="info" size={16} />
        <span>
          <b>Chỉ tính cho người có đi khám phá.</b> Ai trả hộ thì quỹ ghi có cho người đó, người đi cùng bị trừ phần mình trong hoá đơn; không ai phải chuyển cho ai.
        </span>
      </p>

      {!actualView && (
        <>
          <section className={styles.summary} aria-label="Dự trù nhóm khám phá">
            <span className={styles.label}>Chi thêm cho các hoạt động bạn chọn</span>
            <span className={styles.big}>{rangeText(extra)}</span>
            <div className={styles.split}>
              <div><span>Lịch chính (quỹ)</span><b>{rangeText(c.main)}</b></div>
              <div><span>+ Khám phá (người đi chịu)</span><b>{rangeText(extra)}</b></div>
              <div><span>Tổng / người</span><b className={styles.accent}>{rangeText(total)}</b></div>
            </div>
          </section>
          {choosable.length > 0 && (
            <div className={styles.planBar}>
              <span>
                <Icon name="check-circle" size={15} /> Đã chọn <b>{picked.length}/{choosable.length}</b> hoạt động
              </span>
              <button type="button" className={styles.planAll} onClick={() => plan.setAll(choosable.map((r) => r.block.id), !allPicked)}>
                {allPicked ? 'Bỏ chọn hết' : 'Chọn hết'}
              </button>
            </div>
          )}
          {dayList(c.days)}
          {c.count === 0 && <p className={styles.empty}>Lịch hiện tại chưa có mốc nào của nhóm khám phá.</p>}
        </>
      )}

      {actualView && (
        <>
          <section className={styles.summary} aria-label="Thực tế nhóm khám phá">
            <span className={styles.label}>{c.isLeader ? 'Tất cả khoản khám phá đã ghi' : 'Phần của bạn'}</span>
            <MoneyText value={c.actual} size={28} />
            <span className={styles.sub}>
              {c.isLeader ? `${c.shownCount}/${c.count} điểm đã đi · tính mỗi người` : `${c.shownCount} khoản bạn có đi`}
              {c.shownCount > 0 && c.doneEstimate > 0 && <> · dự trù {formatK(c.doneEstimate)} <DiffTag diff={c.actual - c.doneEstimate} /></>}
            </span>
          </section>

          {!c.isLeader && c.myDebts.length > 0 && (
            <section className={styles.day} aria-label="Người khác trả hộ bạn">
              <div className={styles.dayHead}>
                <h2 className={styles.dayTitle}>Người khác trả hộ bạn</h2>
                <span className={styles.daySum}>tính qua quỹ</span>
              </div>
              <ul className={styles.list}>{c.myDebts.map((p) => payerCard(p, 'pay'))}</ul>
            </section>
          )}

          {!c.isLeader && c.myCredits.length > 0 && (
            <section className={styles.day} aria-label="Bạn trả hộ nhóm">
              <div className={styles.dayHead}>
                <h2 className={styles.dayTitle}>Bạn trả hộ nhóm</h2>
              </div>
              <ul className={styles.list}>{c.myCredits.map((p) => payerCard(p, 'receive'))}</ul>
            </section>
          )}

          {c.isLeader && c.payers.length > 0 && (
            <section className={styles.day} aria-label="Ai trả hộ">
              <div className={styles.dayHead}>
                <h2 className={styles.dayTitle}>Ai trả hộ</h2>
                <span className={styles.daySum}>quỹ ghi có</span>
              </div>
              <ul className={styles.list}>{c.payers.map((p) => payerCard(p, 'leader'))}</ul>
            </section>
          )}

          {dayList(c.actualDays)}

          {c.shownCount === 0 && (
            <p className={styles.empty}>
              {c.isLeader ? 'Chưa ghi khoản khám phá nào. Bấm tick một mốc khám phá ở Lịch trình để ghi ai trả, ai đi.' : 'Bạn chưa có khoản khám phá nào. Khi nhóm trưởng ghi bạn có đi, khoản đó sẽ hiện ở đây.'}
            </p>
          )}
        </>
      )}

      <CheckinExpenseSheet
        row={detail}
        memberCount={c.memberCount}
        meId={c.meId}
        recordedBy={c.nameOf(detail?.completion?.confirmedBy)}
        onClose={() => setDetailId(null)}
      />
    </>
  );
}
