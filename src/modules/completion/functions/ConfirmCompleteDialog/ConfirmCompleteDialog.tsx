'use client';
import { fillText, rangeText } from '@/modules/schedule/utils/schedule.utils';

import { memberName, RoleTag } from '@/modules/member';
import { indexMembers } from '@/modules/member/utils/role.utils';
import { AmountInput, Avatar, Button, ConfirmDialog, FormField, MoneyText, SegmentedControl, StatRow, cx, celebrate } from '@/modules/ui-core';
import type { PayMethod } from '../../completion.type';
import { useCompleteBlock } from '../../hooks/useCompleteBlock.hook';
import { PAY_METHOD_LABEL, varianceText } from '../../utils/variance.utils';
import styles from './ConfirmCompleteDialog.module.scss';
import type { ConfirmCompleteDialogProps } from './ConfirmCompleteDialog.type';

const PAY_OPTIONS = (Object.keys(PAY_METHOD_LABEL) as PayMethod[]).map((value) => ({ value, label: PAY_METHOD_LABEL[value] }));

export function ConfirmCompleteDialog({ block, onClose, onDone }: ConfirmCompleteDialogProps) {
  const c = useCompleteBlock(block);
  if (!block) return null;

  const byId = indexMembers(c.members);
  const diff = c.variance.diff;

  const handleConfirm = async () => {
    const ok = await c.confirm();
    if (!ok) return;
    celebrate({ count: 24 });
    onDone?.({ block, confirmed: true });
    onClose();
  };
  const handleRequest = async () => {
    const ok = await c.request();
    if (!ok) return;
    onDone?.({ block, confirmed: false });
    onClose();
  };

  return (
    <ConfirmDialog
      open
      onClose={onClose}
      icon="check"
      iconTone="success"
      title={c.explore ? 'Nhóm khám phá đã đi xong?' : 'Xác nhận hoàn thành?'}
      subtitle={
        <>
          {block.time && <span className={styles.mono}>{block.time} · </span>}
          {fillText(block.title, c.memberCount)}
        </>
      }
      actions={
        c.isLeader ? (
          <>
            <Button size="lg" onClick={onClose}>Để sau</Button>
            <Button size="lg" variant="success" onClick={handleConfirm} loadingText="Đang lưu…">
              {c.explore ? 'Lưu chi phí tham khảo' : c.fromFund ? 'Xác nhận & trừ quỹ' : 'Xác nhận hoàn thành'}
            </Button>
          </>
        ) : (
          <>
            <Button size="lg" onClick={onClose}>Để sau</Button>
            <Button size="lg" variant="success" onClick={handleRequest} disabled={Boolean(c.pending)} loadingText="Đang gửi…">
              {c.pending ? 'Đã gửi nhóm trưởng' : 'Gửi nhóm trưởng xác nhận'}
            </Button>
          </>
        )
      }
    >
      {c.explore ? (
        <>
          <p className={styles.explore}>
            <b>Mốc riêng của nhóm khám phá.</b> Ai đi thì tự trả; số tiền chỉ để tham khảo, <b>không trừ quỹ</b> và không tính vào chi phí chung.
          </p>
          <div className={styles.estimate}>
            <StatRow label="Dự trù mỗi người đi" value={c.exploreRange ? `${rangeText(c.exploreRange)}` : 'Chưa có giá'} />
          </div>
          {c.isLeader ? (
            <>
              <FormField
                label="Chi phí thực tế"
                htmlFor="explore-amount"
                hint={
                  c.exploreUnit === 'group'
                    ? <>Chia {c.exploreHeadcount} người = <MoneyText value={c.explorePerPerson} /> / người</>
                    : <>{c.exploreHeadcount} người = tổng <MoneyText value={c.exploreTotal} /></>
                }
              >
                <AmountInput id="explore-amount" value={c.exploreAmount} unit={c.exploreUnit} onValueChange={c.setExploreAmount} onUnitChange={c.setExploreUnit} groupLabel="Tổng" large />
              </FormField>

              <FormField label="Ai trả?" hint="Mốc khám phá không trừ quỹ chung.">
                <SegmentedControl
                  options={[{ value: 'advance', label: 'Người đại diện trả' }, { value: 'self', label: 'Ai nấy trả' }]}
                  value={c.explorePayMode}
                  onChange={(v) => c.setExplorePayMode(v as 'advance' | 'self')}
                  ariaLabel="Cách trả khoản khám phá"
                  variant="track"
                />
              </FormField>

              {c.explorePayMode === 'advance' && (
              <FormField label="Ai trả trước?">
                <div className={styles.people}>
                  {c.members.map((m) => (
                    <button key={m.id} type="button" className={styles.person} aria-pressed={c.explorePaidBy === m.id} onClick={() => c.setExplorePaidBy(m.id)}>
                      <span className={styles.avatarWrap}>
                        <Avatar name={m.name} color={m.color} src={m.avatar} size={36} selected={c.explorePaidBy === m.id} />
                        {c.hasQr(m.id) && <span className={styles.qrDot}>QR</span>}
                      </span>
                      <span>{m.name.split(' ').pop()}</span>
                    </button>
                  ))}
                </div>
              </FormField>
              )}

              <FormField label={`Ai có đi? (${c.exploreHeadcount} người)`} hint="Chỉ những người được chọn mới thấy khoản này trong phần Thực chi của họ.">
                <div className={styles.people}>
                  {c.members.map((m) => {
                    const on = c.exploreMembers.includes(m.id);
                    return (
                      <button key={m.id} type="button" className={cx(styles.person, !on && styles.off)} aria-pressed={on} onClick={() => c.toggleExploreMember(m.id)}>
                        <Avatar name={m.name} color={m.color} src={m.avatar} size={36} selected={on} />
                        <span>{m.name.split(' ').pop()}{c.explorePayMode === 'advance' && m.id === c.explorePaidBy ? ' · trả' : ''}</span>
                      </button>
                    );
                  })}
                </div>
              </FormField>

              {c.explorePayMode === 'advance' && c.explorePerPerson > 0 && c.exploreHeadcount > 1 && (
                <div className={styles.estimate}>
                  <StatRow label={`${c.exploreHeadcount - 1} người chuyển lại cho ${memberName(byId, c.explorePaidBy)}`} value={<><MoneyText value={c.explorePerPerson} /> / người</>} />
                  <StatRow label="Tổng nhận lại" value={<MoneyText value={c.exploreOwedTotal} />} strong />
                </div>
              )}

              {c.explorePayMode === 'advance' && (
              <div className={cx(styles.qrRow, c.payerQr && styles.qrSaved)}>
                {c.payerQr ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.payerQr} alt={`QR của ${memberName(byId, c.explorePaidBy)}`} className={styles.qrThumb} />
                ) : (
                  <span className={styles.qrEmpty}>Chưa có QR</span>
                )}
                <span className={styles.qrText}>
                  <b>{c.payerQr ? `✓ Đã lưu QR của ${memberName(byId, c.explorePaidBy)}` : `Thêm QR nhận tiền của ${memberName(byId, c.explorePaidBy)}`}</b>
                  <span>{c.payerQr ? 'Tự dùng lại mỗi khi chọn người này trả' : 'Lưu một lần, lần sau chọn người trả là có QR'}</span>
                </span>
                <label className={styles.qrUpload}>
                  {c.payerQr ? 'Đổi' : 'Tải lên'}
                  <input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void c.uploadPayerQr(f); e.target.value = ''; }} />
                </label>
              </div>
              )}
            </>
          ) : (
            <p className={styles.note}>Nhóm trưởng sẽ ghi lại chi phí tham khảo khi xác nhận.</p>
          )}
        </>
      ) : (
      <>
      <div className={styles.estimate}>
        <StatRow label="Dự tính / người" value={c.estPerPerson === null ? 'Chưa có giá' : <MoneyText value={c.estPerPerson} />} />
        <StatRow label={`Cả nhóm ${c.memberCount} người`} value={c.estGroup === null ? '—' : <MoneyText value={c.estGroup} />} />
      </div>

      {c.pending && (
        <p className={styles.pending}>
          {memberName(byId, c.pending.requestedBy)} đã báo xong mốc này, đang chờ nhóm trưởng nhập số tiền.
        </p>
      )}


      <FormField
        label={`Ai có tham gia? (${c.participants.length}/${c.memberCount} người)`}
        aside={c.participants.length < c.memberCount ? <Button size="sm" variant="ghost" onClick={c.selectAllParticipants}>Chọn cả nhóm</Button> : undefined}
        hint={c.isLeader ? 'Bỏ chọn người vắng (đến muộn, về sớm…). Sau khi xong, nhóm trưởng vẫn sửa lại được.' : 'Bỏ chọn người vắng. Nhóm trưởng sẽ xem lại khi xác nhận.'}
      >
        <div className={styles.people}>
          {c.members.map((m) => {
            const on = c.participants.includes(m.id);
            return (
              <button key={m.id} type="button" className={cx(styles.person, !on && styles.off)} aria-pressed={on} onClick={() => c.toggleParticipant(m.id)}>
                <Avatar name={m.name} color={m.color} src={m.avatar} size={36} selected={on} />
                <span>{m.name.split(' ').pop()}</span>
              </button>
            );
          })}
        </div>
      </FormField>

      {c.isLeader ? (
        <>
          <FormField label="Chi phí thực tế" htmlFor="actual-amount" aside={<RoleTag label="Nhóm trưởng nhập" tone="soft" />}
            hint={
              <>
                = <MoneyText value={c.actualPerPerson} /> mỗi người{c.participants.length < c.memberCount ? ` (${c.participants.length} người)` : ''} ·{' '}
                <b className={cx(diff !== null && diff > 0 && styles.over, diff !== null && diff < 0 && styles.under)}>{varianceText(c.variance)}</b>
              </>
            }
          >
            <AmountInput id="actual-amount" value={c.amount} unit={c.unit} onValueChange={c.setAmount} onUnitChange={c.setUnit} large />
          </FormField>

          <FormField label="Trả bằng">
            <SegmentedControl options={PAY_OPTIONS} value={c.payMethod} onChange={c.setPayMethod} ariaLabel="Trả bằng" wrap />
          </FormField>

          {c.payMethod === 'advance' && (
            <FormField label="Ai ứng trước?">
              <div className={styles.people}>
                {c.members.map((m) => (
                  <button key={m.id} type="button" className={styles.person} aria-pressed={c.paidBy === m.id} onClick={() => c.setPaidBy(m.id)}>
                    <Avatar name={m.name} color={m.color} src={m.avatar} size={36} selected={c.paidBy === m.id} />
                    <span>{m.name.split(' ').pop()}</span>
                  </button>
                ))}
              </div>
            </FormField>
          )}

          {c.fromFund && (
            <div className={styles.fund}>
              <StatRow label="Quỹ hiện có" value={<MoneyText value={c.fundBefore} weight={500} />} />
              <StatRow label="Trừ mốc này" value={<MoneyText value={-c.actualTotal} signed tone="danger" weight={500} />} />
              <StatRow label="Quỹ còn lại" value={<MoneyText value={c.fundAfter} tone={c.fundAfter < 0 ? 'danger' : 'default'} />} strong divider />
            </div>
          )}
        </>
      ) : (
        <p className={styles.note}>Nhóm trưởng sẽ nhập số tiền thực tế và trừ quỹ khi xác nhận.</p>
      )}
      </>
      )}
    </ConfirmDialog>
  );
}
