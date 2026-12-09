'use client';

import { useState } from 'react';
import { ROUTES } from '@/core/config/routes.config';
import { useTripState } from '@/core/hooks/useTripState.hook';
import { formatWhen } from '@/core/utils/time.utils';
import { memberName } from '@/modules/member/utils/role.utils';
import { useTripMode } from '@/modules/schedule/hooks/useTripMode.hook';
import { dayLabel, fillText } from '@/modules/schedule/utils/schedule.utils';
import { AppHeader, Avatar, Button, DiffTag, Icon, MoneyText, StatRow, cx, formatK } from '@/modules/ui-core';
import { ActualRow } from '../../components/ActualRow/ActualRow';
import { PayerRow } from '../../components/PayerRow/PayerRow';
import { BillSheet } from '../../functions/BillSheet/BillSheet';
import { ACTUAL_HELP } from '@/modules/guide/data/fundHelp.data';
import { HelpSheet } from '@/modules/guide/functions/HelpSheet/HelpSheet';
import { CheckinCostPanel } from '../../functions/CheckinCostPanel/CheckinCostPanel';
import { useActual } from '../../hooks/useActual.hook';
import { useBills } from '../../hooks/useBills.hook';
import { contributedTotal } from '../../utils/fund.utils';
import styles from './ActualScreen.module.scss';

type Tab = 'bill' | 'fund' | 'group' | 'checkin';

const TABS: { value: Tab; label: string; icon: 'list' | 'coin' | 'users' | 'camera' }[] = [
  { value: 'bill', label: 'Hoá đơn', icon: 'list' },
  { value: 'fund', label: 'Quỹ chung', icon: 'coin' },
  { value: 'group', label: 'Chi chung', icon: 'users' },
  { value: 'checkin', label: 'Khám phá', icon: 'camera' },
];

/**
 * Tổng kết chi phí thực tế.
 * Nhóm trưởng xem được mọi thứ; thành viên xem quỹ chung, chi phí chung và hoá đơn / khám phá của riêng mình.
 */
export function ActualScreen() {
  const a = useActual();
  const b = useBills();
  const { fund } = useTripState();
  const { isExplore } = useTripMode();
  const [tab, setTab] = useState<Tab>(isExplore ? 'checkin' : 'bill');
  const [billOf, setBillOf] = useState<string | null>(null);
  const per = (v: number) => Math.round(v / a.memberCount);
  const payText = (method: string, paidBy?: string) =>
    method === 'fund' ? 'Trừ quỹ' : method === 'advance' ? `${memberName(a.membersById, paidBy)} trả hộ` : 'Ai nấy trả';

  // Quỹ chung: thu vào, chi ra từ quỹ
  const collected = contributedTotal(fund);
  const fundRows = [
    ...a.days.flatMap((d) =>
      d.rows
        .filter((r) => r.completion.payMethod === 'fund')
        .map((r) => ({ id: r.block.id, title: fillText(r.block.title, a.memberCount), meta: `${dayLabel(d.day)}${r.block.time ? ` · ${r.block.time}` : ''}`, amount: r.completion.actualTotal, estimate: r.estimate })),
    ),
    ...a.expenses
      .filter((e) => e.expense.payMethod === 'fund')
      .map((e) => ({ id: e.expense.id, title: e.expense.title, meta: `Ngoài lịch · ${formatWhen(e.expense.at)}`, amount: e.expense.amount, estimate: e.estimate })),
  ];
  const fundSpent = fundRows.reduce((s, r) => s + r.amount, 0);

  const my = b.myBill;

  return (
    <>
      <AppHeader
        variant="plain"
        backHref={ROUTES.fund}
        title="Tổng kết thực chi"
        eyebrow={`Cả nhóm ${a.memberCount} người${b.isLeader ? ' · bạn là nhóm trưởng' : ''}`}
        aside={<HelpSheet title="Tổng kết thực chi" intro="Đã tiêu gì, cần thanh toán gì" topics={ACTUAL_HELP} activeId={tab} isLeader={b.isLeader} />}
      />
      <main className={styles.main}>
        <div className={styles.tabs} role="tablist" aria-label="Mục tổng kết">
          {TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={tab === t.value}
              className={cx(styles.tab, tab === t.value && styles.tabOn, t.value === 'checkin' && styles.tabCheckin)}
              onClick={() => setTab(t.value)}
            >
              <Icon name={t.icon} size={16} />
              {t.label}
            </button>
          ))}
        </div>

        {/* ---------- Hoá đơn ---------- */}
        {tab === 'bill' && (
          <>
            {my && (
              <section className={styles.billCard} aria-label="Hoá đơn của bạn">
                <div className={styles.billHead}>
                  <span className={styles.totalLabel}>Hoá đơn của bạn</span>
                  <button type="button" className={styles.linkBtn} onClick={() => setBillOf(b.me)}>
                    Xem chi tiết <Icon name="arrow-right" size={13} />
                  </button>
                </div>
                <div className={styles.billStats}>
                  <div>
                    <span>Chi phí chuyến</span>
                    <MoneyText value={my.total} size={24} />
                    <small>chung {formatK(my.groupTotal)}{my.checkinTotal > 0 ? ` · khám phá ${formatK(my.checkinTotal)}` : ''}{my.selfPaid > 0 ? ` · gồm ${formatK(my.selfPaid)} tự trả` : ''}</small>
                  </div>
                  <div className={cx(my.toDeposit > 0 ? styles.pay : styles.ok)}>
                    <span>{my.toDeposit > 0 ? 'Cần nộp quỹ' : my.toWithdraw > 0 ? 'Được rút về' : 'Với quỹ'}</span>
                    {my.toDeposit > 0 ? (
                      <MoneyText value={my.toDeposit} size={24} />
                    ) : my.toWithdraw > 0 ? (
                      <MoneyText value={my.toWithdraw} size={24} />
                    ) : (
                      <b className={styles.okText}><Icon name="check" size={16} strokeWidth={2.6} /> Đã khớp</b>
                    )}
                    <small>số dư trong quỹ {formatK(my.net)}</small>
                  </div>
                </div>
              </section>
            )}

            {b.isLeader && (
              <section className={styles.card} aria-label="Hoá đơn từng người">
                <div className={styles.cardHead}>
                  <h2 className={styles.cardTitle}>Hoá đơn từng người</h2>
                  <span className={styles.cardSum}>bấm để xem và ghi nộp / rút</span>
                </div>
                <div className={styles.settleSum}>
                  <StatRow label="Tổng cần nộp thêm" value={<MoneyText value={b.totalDeposit} />} />
                  <StatRow label="Tổng được rút về" value={<MoneyText value={b.totalWithdraw} />} />
                  <StatRow label="Quỹ còn sau khi chốt" value={<MoneyText value={b.balanceAfterSettle} tone={b.balanceAfterSettle < 0 ? 'danger' : 'default'} />} strong divider />
                </div>
                <ul className={styles.list}>
                  {b.members.map((m) => {
                    const bill = b.bills[m.id];
                    if (!bill) return null;
                    return (
                      <li key={m.id}>
                        <button type="button" className={styles.memberRow} onClick={() => setBillOf(m.id)}>
                          <Avatar name={m.name} color={m.color} src={m.avatar} size={34} />
                          <span className={styles.memberText}>
                            <b>{m.name}{m.id === b.me ? ' (bạn)' : ''}</b>
                            <span>Chi phí chuyến {formatK(bill.total)}{bill.checkinItems.length > 0 ? ` · ${bill.checkinItems.length} khám phá` : ''}</span>
                          </span>
                          {bill.toDeposit > 0 ? (
                            <span className={cx(styles.badge, styles.badgePay)}>Nộp {formatK(bill.toDeposit)}</span>
                          ) : bill.toWithdraw > 0 ? (
                            <span className={cx(styles.badge, styles.badgeGet)}>Rút {formatK(bill.toWithdraw)}</span>
                          ) : (
                            <span className={cx(styles.badge, styles.badgeOk)}>Xong</span>
                          )}
                          <Icon name="arrow-right" size={14} className={styles.chev} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {!b.isLeader && (
              <p className={styles.hint}>
                Mọi khoản đều tính qua quỹ nhóm: bạn chỉ nộp thêm vào quỹ hoặc được rút tiền thừa về, không phải chuyển cho ai khác.
              </p>
            )}
          </>
        )}

        {/* ---------- Quỹ chung ---------- */}
        {tab === 'fund' && (
          <>
            <section className={styles.total} aria-label="Quỹ chung">
              <span className={styles.totalLabel}>Quỹ còn</span>
              <MoneyText value={a.fundBalance} size={28} tone={a.fundBalance < 0 ? 'danger' : 'default'} />
              <div className={styles.split}>
                <div><span>Đã thu</span><MoneyText value={collected} format="k" /></div>
                <div><span>Đã chi từ quỹ</span><MoneyText value={fundSpent} format="k" /></div>
                <div><span>Số khoản</span><b>{fundRows.length}</b></div>
              </div>
            </section>
            <section className={styles.card} aria-label="Các khoản chi từ quỹ">
              <div className={styles.cardHead}>
                <h2 className={styles.cardTitle}>Chi từ quỹ chung</h2>
                <span className={styles.cardSum}><MoneyText value={fundSpent} weight={700} /></span>
              </div>
              {fundRows.length === 0 ? (
                <p className={styles.empty}>Chưa có khoản nào trừ vào quỹ.</p>
              ) : (
                <ul className={styles.list}>
                  {fundRows.map((r) => (
                    <li key={r.id}>
                      <ActualRow title={r.title} meta={r.meta} actual={r.amount} perPerson={per(r.amount)} estimate={r.estimate} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <Button href={ROUTES.fundHistory} block icon="history">Lịch sử cộng / trừ quỹ</Button>
          </>
        )}

        {/* ---------- Chi phí chung ---------- */}
        {tab === 'group' && (
          <>
            <section className={styles.total} aria-label="Tổng chi phí chung">
              <span className={styles.totalLabel}>Tổng chi phí chung</span>
              <MoneyText value={a.total} size={28} />
              <span className={styles.totalPer}>
                ≈ <MoneyText value={a.perPerson} weight={700} /> mỗi người
              </span>
              <div className={styles.split}>
                <div><span>Lịch trình</span><MoneyText value={a.scheduleTotal} format="k" /></div>
                <div><span>Ngoài lịch</span><MoneyText value={a.extraTotal} format="k" /></div>
                <div><span>Quỹ còn</span><MoneyText value={a.fundBalance} format="k" tone={a.fundBalance < 0 ? 'danger' : 'default'} /></div>
              </div>
              {a.comparedEstimate > 0 && (
                <div className={styles.compare}>
                  <span>So với dự tính các mục đã chi ({formatK(a.comparedEstimate)})</span>
                  <DiffTag diff={a.comparedDiff} />
                </div>
              )}
            </section>

            {a.count === 0 ? (
              <section className={styles.card}>
                <p className={styles.empty}>Chưa có khoản chung nào được chi. Khi nhóm trưởng xác nhận mốc hoàn thành hoặc ghi khoản chi, tổng kết sẽ hiện ở đây.</p>
                <Button href={ROUTES.estimate} block>Xem bảng dự tính</Button>
              </section>
            ) : (
              <>
                <section className={styles.card} aria-label="Theo cách trả">
                  <h2 className={styles.cardTitle}>Theo cách trả</h2>
                  <StatRow label="Trừ quỹ chung" value={<MoneyText value={a.byMethod.fund} />} />
                  <StatRow label="Có người trả hộ" value={<MoneyText value={a.byMethod.advance} />} />
                  <StatRow label="Ai nấy tự trả" value={<MoneyText value={a.byMethod.self} />} />
                </section>

                {a.payers.length > 0 && (
                  <section className={styles.card} aria-label="Ai trả hộ">
                    <h2 className={styles.cardTitle}>Ai trả hộ</h2>
                    <ul className={styles.list}>
                      {a.payers.map((p) => (
                        <li key={p.memberId}>
                          <PayerRow name={p.member?.name ?? 'Ai đó'} color={p.member?.color} avatar={p.member?.avatar} total={p.total} count={p.count} />
                        </li>
                      ))}
                    </ul>
                    <p className={styles.hint}>Quỹ ghi có cho người trả hộ; họ được rút lại khi chốt, xem trong tab Hoá đơn.</p>
                  </section>
                )}

                {a.expenses.length > 0 && (
                  <section className={styles.card} aria-label="Chi ngoài lịch trình">
                    <div className={styles.cardHead}>
                      <h2 className={styles.cardTitle}>Chi ngoài lịch trình</h2>
                      <span className={styles.cardSum}><MoneyText value={a.extraTotal} weight={700} /></span>
                    </div>
                    <ul className={styles.list}>
                      {a.expenses.map(({ expense, estimate, people }) => (
                        <li key={expense.id}>
                          <ActualRow title={expense.title} meta={`${payText(expense.payMethod, expense.paidBy)}${people < a.memberCount ? ` · ${people}/${a.memberCount} người` : ''} · ${formatWhen(expense.at)}`} actual={expense.amount} perPerson={Math.round(expense.amount / Math.max(1, people))} estimate={estimate} />
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {a.days.map((d) => (
                  <section key={d.day} className={styles.card} aria-label={dayLabel(d.day)}>
                    <div className={styles.cardHead}>
                      <h2 className={styles.cardTitle}>{dayLabel(d.day)}</h2>
                      <span className={styles.cardSum}>
                        <MoneyText value={d.total} weight={700} /> <DiffTag diff={d.total - d.estimate} />
                      </span>
                    </div>
                    <ul className={styles.list}>
                      {d.rows.map((r) => (
                        <li key={r.block.id}>
                          <ActualRow
                            title={fillText(r.block.title, a.memberCount)}
                            meta={[r.block.time, payText(r.completion.payMethod, r.completion.paidBy)].filter(Boolean).join(' · ')}
                            actual={r.completion.actualTotal}
                            perPerson={per(r.completion.actualTotal)}
                            estimate={r.estimate}
                          />
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </>
            )}
          </>
        )}

        {/* ---------- Khám phá ---------- */}
        {tab === 'checkin' && <CheckinCostPanel view="actual" />}
      </main>

      <BillSheet memberId={billOf} onClose={() => setBillOf(null)} />
    </>
  );
}

