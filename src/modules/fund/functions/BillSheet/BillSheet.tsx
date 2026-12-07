'use client';

import { useEffect, useState } from 'react';
import { PAY_METHOD_LABEL } from '@/modules/completion/utils/variance.utils';
import { shortName } from '@/modules/member/utils/role.utils';
import { dayLabel, fillText } from '@/modules/schedule/utils/schedule.utils';
import { Avatar, BottomSheet, Icon, MoneyText, cx, formatK } from '@/modules/ui-core';
import { useBills } from '../../hooks/useBills.hook';
import { FUND_ID, type BillItem } from '../../utils/bill.utils';
import { QrViewer } from '../QrViewer/QrViewer';
import styles from './BillSheet.module.scss';
import type { BillSheetProps } from './BillSheet.type';

/** Hoá đơn một người: đã tiêu những gì, cần thanh toán / được nhận lại bao nhiêu */
export function BillSheet({ memberId, onClose }: BillSheetProps) {
  const b = useBills();
  const [shownId, setShownId] = useState<string | null>(memberId);
  const [qrFor, setQrFor] = useState<{ id: string; amount: number } | null>(null);
  useEffect(() => {
    if (memberId) setShownId(memberId);
  }, [memberId]);

  const bill = shownId ? b.bills[shownId] : null;
  const member = shownId ? b.byId[shownId] : undefined;
  const isMe = shownId === b.me;
  const who = isMe ? 'Bạn' : shortName(member?.name ?? 'Người này');
  const t = (title: string) => fillText(title, b.memberCount);

  const howPaid = (i: BillItem) =>
    i.payMethod === 'advance' && i.paidBy
      ? i.paidBy === shownId
        ? `${who} trả cho cả nhóm`
        : `${shortName(b.nameOf(i.paidBy))} trả trước`
      : i.kind === 'checkin'
        ? 'Tự trả'
        : PAY_METHOD_LABEL[i.payMethod];

  const owe = bill?.counterparts.filter((c) => c.net > 0) ?? [];
  const receive = bill?.counterparts.filter((c) => c.net < 0) ?? [];
  const qrSrc = qrFor ? b.qrOf(qrFor.id) : null;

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
      >
        {bill && (
          <div className={styles.body}>
            <div className={styles.stats}>
              <div>
                <span>Đã tiêu</span>
                <MoneyText value={bill.total} size={18} />
              </div>
              <div className={cx(bill.toPay > 0 && styles.payStat)}>
                <span>Cần trả thêm</span>
                <MoneyText value={bill.toPay} size={18} />
              </div>
              <div className={cx(bill.toReceive > 0 && styles.receiveStat)}>
                <span>Được nhận lại</span>
                <MoneyText value={bill.toReceive} size={18} />
              </div>
            </div>

            {owe.length > 0 && (
              <section>
                <h3 className={styles.h3}><Icon name="arrow-up-right" size={14} /> Cần thanh toán</h3>
                <ul className={styles.box}>
                  {owe.map((c) => (
                    <li key={c.id} className={styles.party}>
                      <span className={styles.partyText}>
                        <b>{c.id === FUND_ID ? 'Nộp vào quỹ nhóm' : `Chuyển cho ${b.nameOf(c.id)}`}</b>
                        <span>{c.items.map((i) => `${i.direction === 'receive' ? '−' : ''}${t(i.title)} ${formatK(i.amount)}`).join(' · ')}</span>
                      </span>
                      <b className={styles.money}>{formatK(c.net)}</b>
                      {isMe && b.qrOf(c.id) ? (
                        <button type="button" className={styles.qr} onClick={() => setQrFor({ id: c.id, amount: c.net })}>QR</button>
                      ) : (
                        isMe && <span className={styles.noQr}>Chưa có QR</span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {receive.length > 0 && (
              <section>
                <h3 className={styles.h3}><Icon name="arrow-down-right" size={14} /> Được nhận lại</h3>
                <ul className={styles.box}>
                  {receive.map((c) => (
                    <li key={c.id} className={styles.party}>
                      <span className={styles.partyText}>
                        <b>{b.nameOf(c.id)} chuyển cho {isMe ? 'bạn' : who}</b>
                        <span>{c.items.map((i) => `${i.direction === 'owe' ? '−' : ''}${t(i.title)} ${formatK(i.amount)}`).join(' · ')}</span>
                      </span>
                      <b className={cx(styles.money, styles.plus)}>+{formatK(-c.net)}</b>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {owe.length === 0 && receive.length === 0 && (
              <p className={styles.clear}><Icon name="check-circle" size={16} /> Không còn khoản nào phải thanh toán.</p>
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
                      <span className={styles.money}>{formatK(i.share)}</span>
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
                      <span className={styles.money}>{formatK(i.share)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {bill.fundDue.length > 0 && (
              <p className={styles.due}>
                <Icon name="coin" size={14} /> Chưa nộp: {bill.fundDue.map((f) => `${f.title.replace('Nộp quỹ: ', '')} ${formatK(f.share)}`).join(' · ')}
              </p>
            )}
            <p className={styles.note}>Chi phí chung chia đều cho người có tham gia từng mốc (mặc định cả {b.memberCount} người). Khoản trả bằng quỹ đã nằm trong tiền nộp quỹ; mốc nào có người vắng thì quỹ hoàn lại cho người vắng; chỉ khi quỹ không đủ tiền hoàn thì người tham gia mới nộp bù.</p>
          </div>
        )}
      </BottomSheet>

      <QrViewer
        open={Boolean(qrFor && qrSrc)}
        onClose={() => setQrFor(null)}
        momo={{
          accountName: qrFor ? (qrFor.id === FUND_ID ? b.momo.accountName || 'Quỹ nhóm' : b.nameOf(qrFor.id)) : '',
          phone: (qrFor && b.phoneOf(qrFor.id)) || '',
          note: qrFor?.id === FUND_ID ? b.momo.note : `DALAT ${shortName(b.byId[b.me]?.name ?? '')}`,
          qrDataUrl: qrSrc,
        }}
        target={qrFor?.amount ?? 0}
        brand={qrFor?.id === FUND_ID ? 'Nộp quỹ nhóm' : 'Thanh toán cho bạn cùng nhóm'}
        amountLabel="Bạn chuyển"
        fileName="qr-thanh-toan.png"
      />
    </>
  );
}
