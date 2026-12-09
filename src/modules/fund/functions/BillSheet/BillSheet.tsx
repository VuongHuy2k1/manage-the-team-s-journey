'use client';

import { useEffect, useState } from 'react';
import { formatWhen } from '@/core/utils/time.utils';
import { PAY_METHOD_LABEL } from '@/modules/completion/utils/variance.utils';
import { shortName } from '@/modules/member/utils/role.utils';
import { dayLabel, fillText } from '@/modules/schedule/utils/schedule.utils';
import { AmountInput, Avatar, BottomSheet, Button, Icon, MoneyText, StatRow, cx, formatK, notify } from '@/modules/ui-core';
import { useBills } from '../../hooks/useBills.hook';
import type { BillItem } from '../../utils/bill.utils';
import { QrViewer } from '../QrViewer/QrViewer';
import styles from './BillSheet.module.scss';
import type { BillSheetProps } from './BillSheet.type';

/** Hoá đơn một người, chốt qua quỹ: đã tiêu gì, số dư trong quỹ, cần nộp thêm hay được rút về */
export function BillSheet({ memberId, onClose }: BillSheetProps) {
  const b = useBills();
  const [shownId, setShownId] = useState<string | null>(memberId);
  const [qrOpen, setQrOpen] = useState(false);
  const [amount, setAmount] = useState(0);
  useEffect(() => {
    if (memberId) setShownId(memberId);
  }, [memberId]);

  const bill = shownId ? b.bills[shownId] : null;
  const member = shownId ? b.byId[shownId] : undefined;
  const isMe = shownId === b.me;
  const who = isMe ? 'Bạn' : shortName(member?.name ?? 'Người này');
  const t = (title: string) => fillText(title, b.memberCount);
  const due = bill ? bill.toDeposit || bill.toWithdraw : 0;

  useEffect(() => {
    setAmount(due);
  }, [due, shownId]);

  const howPaid = (i: BillItem) =>
    i.payMethod === 'advance' && i.paidBy
      ? i.paidBy === shownId
        ? `${who} trả hộ`
        : `${shortName(b.nameOf(i.paidBy))} trả hộ`
      : i.payMethod === 'self'
        ? 'không tính cộng / trừ'
        : PAY_METHOD_LABEL[i.payMethod];

  const settle = async () => {
    if (!bill || !shownId || amount <= 0) return;
    const deposit = bill.toDeposit > 0;
    if (await b.settle(shownId, deposit ? amount : -amount)) notify(deposit ? 'Đã ghi nộp vào quỹ' : 'Đã ghi rút tiền thừa');
  };

  return (
    <>
      <BottomSheet
        open={Boolean(memberId)}
        onClose={onClose}
        label={`Hoá đơn của ${member?.name ?? ''}`}
        header={
          member && (
            <span className={styles.who}>
              <Avatar name={member.name} color={member.color} src={member.avatar} size={32} />
              <span>
                <b>Hoá đơn {isMe ? 'của bạn' : member.name}</b>
                <span>{bill ? `${bill.groupItems.length} khoản chung · ${bill.checkinItems.length} khám phá` : ''}</span>
              </span>
            </span>
          )
        }
        footer={
          bill && isMe && bill.toDeposit > 0 && b.momo.qrDataUrl ? (
            <Button size="lg" variant="primary" block onClick={() => setQrOpen(true)}>
              Mở QR nộp {formatK(bill.toDeposit)} vào quỹ
            </Button>
          ) : undefined
        }
      >
        {bill && (
          <div className={styles.body}>
            <div className={styles.stats}>
              <div>
                <span>Chi phí chuyến</span>
                <MoneyText value={bill.total} size={18} />
                {bill.selfPaid > 0 && <small className={styles.statNote}>gồm {formatK(bill.selfPaid)} tự trả</small>}
              </div>
              <div className={cx(bill.toDeposit > 0 && styles.payStat)}>
                <span>Cần nộp quỹ</span>
                <MoneyText value={bill.toDeposit} size={18} />
              </div>
              <div className={cx(bill.toWithdraw > 0 && styles.receiveStat)}>
                <span>Được rút về</span>
                <MoneyText value={bill.toWithdraw} size={18} />
              </div>
            </div>

            {bill.toDeposit > 0 && (
              <p className={styles.action}>
                <Icon name="arrow-up-right" size={16} />
                <span>{isMe ? 'Bạn' : who} nộp thêm <b>{formatK(bill.toDeposit)}</b> vào quỹ nhóm{b.momo.phone ? ` (MoMo ${b.momo.phone})` : ''}.</span>
              </p>
            )}
            {bill.toWithdraw > 0 && (
              <p className={cx(styles.action, styles.actionGet)}>
                <Icon name="arrow-down-right" size={16} />
                <span>Quỹ chuyển lại <b>{formatK(bill.toWithdraw)}</b> cho {isMe ? 'bạn' : who}. Nhóm trưởng rút từ quỹ khi chốt.</span>
              </p>
            )}
            {due === 0 && (
              <p className={styles.clear}><Icon name="check-circle" size={16} /> Đã khớp với quỹ, không phải nộp hay rút gì.</p>
            )}

            {b.isLeader && due > 0 && (
              <section className={styles.settle}>
                <AmountInput id="settle-amount" value={amount} unit="group" onValueChange={setAmount} fixedUnit groupLabel="Số tiền" />
                <Button variant="primary" onClick={settle} disabled={amount <= 0} loadingText="Đang lưu…">
                  {bill.toDeposit > 0 ? 'Ghi đã nộp' : 'Ghi đã rút'}
                </Button>
              </section>
            )}

            <section>
              <h3 className={styles.h3}><Icon name="coin" size={14} /> Số dư {isMe ? 'của bạn' : `của ${who}`} trong quỹ</h3>
              <div className={styles.ledger}>
                <StatRow label="Đã nộp các lần thu quỹ" value={<MoneyText value={bill.contributed} signed />} />
                {bill.advanced > 0 && <StatRow label="Đã trả hộ cả nhóm" value={<MoneyText value={bill.advanced} signed />} />}
                <StatRow label="Đã tiêu qua quỹ / người trả hộ" value={<MoneyText value={-(bill.total - bill.selfPaid)} signed />} />
                {bill.settled !== 0 && <StatRow label={bill.settled > 0 ? 'Đã nộp thêm khi chốt' : 'Đã rút về khi chốt'} value={<MoneyText value={bill.settled} signed />} />}
                <StatRow label="Số dư" value={<MoneyText value={bill.net} signed tone={bill.net < 0 ? 'danger' : 'default'} />} strong divider />
              </div>
              {bill.selfPaid > 0 && (
                <p className={styles.muted}>Không tính {formatK(bill.selfPaid)} tự trả tại chỗ: đã trả rồi nên không cộng / trừ, chỉ tính vào chi phí chuyến.</p>
              )}
              {bill.roundsDue.length > 0 && (
                <p className={styles.due}>
                  <Icon name="coin" size={14} /> Chưa nộp: {bill.roundsDue.map((r) => `${r.title} ${formatK(r.amount)}`).join(' · ')}
                </p>
              )}
            </section>

            {bill.advances.length > 0 && (
              <section>
                <h3 className={styles.h3}>
                  <Icon name="user" size={14} /> Đã trả hộ cả nhóm
                  <span className={styles.h3Sum}>{formatK(bill.advanced)}</span>
                </h3>
                <ul className={styles.box}>
                  {bill.advances.map((a) => (
                    <li key={a.id} className={styles.line}>
                      <span className={styles.lineText}><span>{t(a.title)}</span></span>
                      <span className={cx(styles.money, styles.plus)}>+{formatK(a.amount)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {bill.settlements.length > 0 && (
              <section>
                <h3 className={styles.h3}><Icon name="check" size={14} /> Đã chốt với quỹ</h3>
                <ul className={styles.box}>
                  {bill.settlements.map((s) => (
                    <li key={s.id} className={styles.line}>
                      <span className={styles.lineText}>
                        <span>{s.amount > 0 ? 'Nộp thêm vào quỹ' : 'Rút tiền thừa'}</span>
                        <span className={styles.meta}>{formatWhen(s.at)}</span>
                      </span>
                      <span className={cx(styles.money, s.amount < 0 && styles.plus)}>{formatK(Math.abs(s.amount))}</span>
                      {b.isLeader && (
                        <Button variant="ghost" size="sm" icon="trash" aria-label="Huỷ lần chốt này" onClick={() => b.undoSettle(s.id)} />
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section>
              <h3 className={styles.h3}>
                <Icon name="users" size={14} /> Chi phí chung (chia người tham gia)
                <span className={styles.h3Sum}>{formatK(bill.groupTotal)}</span>
              </h3>
              {bill.groupItems.length === 0 ? (
                <p className={styles.muted}>Chưa có khoản chung nào được chi.</p>
              ) : (
                <ul className={styles.box}>
                  {bill.groupItems.map((i) => (
                    <li key={i.id} className={styles.line}>
                      <span className={styles.lineText}>
                        <span>{t(i.title)}</span>
                        <span className={styles.meta}>{i.day ? dayLabel(i.day) : 'Ngoài lịch'} · {howPaid(i)}</span>
                      </span>
                      {i.payMethod === 'self' && <span className={styles.selfTag}>Tự trả</span>}
                      <span className={cx(styles.money, i.payMethod === 'self' && styles.selfMoney)}>{formatK(i.share)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {bill.checkinItems.length > 0 && (
              <section>
                <h3 className={styles.h3}>
                  <Icon name="camera" size={14} /> Khám phá có đi
                  <span className={styles.h3Sum}>{formatK(bill.checkinTotal)}</span>
                </h3>
                <ul className={cx(styles.box, styles.checkinBox)}>
                  {bill.checkinItems.map((i) => (
                    <li key={i.id} className={styles.line}>
                      <span className={styles.lineText}>
                        <span>{t(i.title)}</span>
                        <span className={styles.meta}>{i.day ? dayLabel(i.day) : ''} · {howPaid(i)}</span>
                      </span>
                      {i.payMethod === 'self' && <span className={styles.selfTag}>Tự trả</span>}
                      <span className={cx(styles.money, i.payMethod === 'self' && styles.selfMoney)}>{formatK(i.share)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <p className={styles.note}>
              Quỹ nhóm là tài khoản trung tâm: không ai chuyển tiền cho ai. Mỗi khoản chỉ chia cho người tham gia; ai trả hộ cả nhóm thì quỹ ghi có cho người đó.
              Khoản “Tự trả” vẫn tính vào chi phí chuyến nhưng không cộng / trừ. Cuối chuyến mỗi người chỉ nộp thêm vào quỹ hoặc rút tiền thừa về.
            </p>
          </div>
        )}
      </BottomSheet>

      <QrViewer
        open={qrOpen && Boolean(b.momo.qrDataUrl)}
        onClose={() => setQrOpen(false)}
        momo={b.momo}
        target={bill?.toDeposit ?? 0}
        brand="Nộp quỹ nhóm"
        amountLabel="Bạn nộp"
        fileName="qr-nop-quy.png"
      />
    </>
  );
}
