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
import { FUND_ID } from '../../utils/bill.utils';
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
    method === 'fund' ? 'Trừ quỹ' : method === 'advance' ? `${memberName(a.membersById, paidBy)} đại diện trả` : 'Ai nấy trả';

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
  const myOwe = my?.counterparts.filter((c) => c.net > 0) ?? [];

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
                    <span>Đã tiêu</span>
                    <MoneyText value={my.total} size={24} />
                    <small>chung {formatK(my.groupTotal)}{my.checkinTotal > 0 ? ` · khám phá ${formatK(my.checkinTotal)}` : ''}</small>
                  </div>
                  <div className={cx(my.toPay > 0 ? styles.pay : styles.ok)}>
                    <span>{my.toPay > 0 ? 'Cần trả thêm' : 'Thanh toán'}</span>
                    {my.toPay > 0 ? <MoneyText value={my.toPay} size={24} /> : <b className={styles.okText}><Icon name="check" size={16} strokeWidth={2.6} /> Đã xong</b>}
                    {my.toReceive > 0 && <small>được nhận lại {formatK(my.toReceive)}</small>}
                  </div>
                </div>
                {myOwe.length > 0 && (
                  <ul className={styles.oweList}>
                    {myOwe.map((c) => (
                      <li key={c.id}>
                        <button type="button" className={styles.oweRow} onClick={() => setBillOf(b.me)}>
                          <Icon name={c.id === FUND_ID ? 'coin' : 'user'} size={15} />
                          <span>{c.id === FUND_ID ? 'Nộp quỹ nhóm' : `Chuyển ${b.nameOf(c.id)}`}</span>
                          <b>{formatK(c.net)}</b>
                          {b.qrOf(c.id) && <span className={styles.qrTag}>QR</span>}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {b.isLeader && (
              <section className={styles.card} aria-label="Hoá đơn từng người">
                <div className={styles.cardHead}>
                  <h2 className={styles.cardTitle}>Hoá đơn từng người</h2>
                  <span className={styles.cardSum}>bấm để xem chi tiết</span>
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
                            <span>Đã tiêu {formatK(bill.total)}{bill.checkinItems.length > 0 ? ` · ${bill.checkinItems.length} khám phá` : ''}</span>
                          </span>
                          {bill.toPay > 0 ? (
                            <span className={cx(styles.badge, styles.badgePay)}>Trả {formatK(bill.toPay)}</span>
                          ) : bill.toReceive > 0 ? (
                            <span className={cx(styles.badge, styles.badgeGet)}>Nhận {formatK(bill.toReceive)}</span>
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
                Hoá đơn gồm phần chi phí chung chia đều cho {a.memberCount} người và các khoản khám phá bạn có đi. Khoản trả bằng quỹ không phải trả thêm.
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
                  <StatRow label="Người đại diện trả" value={<MoneyText value={a.byMethod.advance} />} />
                  <StatRow label="Ai nấy tự trả" value={<MoneyText value={a.byMethod.self} />} />
                </section>

                {a.payers.length > 0 && (
                  <section className={styles.card} aria-label="Ai đại diện trả">
                    <h2 className={styles.cardTitle}>Ai đại diện trả</h2>
                    <ul className={styles.list}>
                      {a.payers.map((p) => (
                        <li key={p.memberId}>
                          <PayerRow name={p.member?.name ?? 'Ai đó'} color={p.member?.color} avatar={p.member?.avatar} total={p.total} count={p.count} />
                        </li>
                      ))}
                    </ul>
                    <p className={styles.hint}>Mỗi người chuyển lại phần của mình; xem số cụ thể trong tab Hoá đơn.</p>
                  </section>
                )}

                {a.expenses.length > 0 && (
                  <section className={styles.card} aria-label="Chi ngoài lịch trình">
                    <div className={styles.cardHead}>
                      <h2 className={styles.cardTitle}>Chi ngoài lịch trình</h2>
                      <span className={styles.cardSum}><MoneyText value={a.extraTotal} weight={700} /></span>
                    </div>
                    <ul className={styles.list}>
                      {a.expenses.map(({ expense, estimate }) => (
                        <li key={expense.id}>
                          <ActualRow title={expense.title} meta={`${payText(expense.payMethod, expense.paidBy)} · ${formatWhen(expense.at)}`} actual={expense.amount} perPerson={per(expense.amount)} estimate={estimate} />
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

