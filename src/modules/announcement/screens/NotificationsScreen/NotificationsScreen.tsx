'use client';

import { useState } from 'react';
import { ROUTES } from '@/core/config/routes.config';
import { deleteAnnouncement } from '@/core/store/trip.actions';
import { formatWhen } from '@/core/utils/time.utils';
import { memberName, useIsLeader, useMembers } from '@/modules/member';
import { AppHeader, Avatar, AvatarStack, Button, ConfirmDialog, Icon, SegmentedControl, cx } from '@/modules/ui-core';
import { AnnouncementComposer } from '../../functions/AnnouncementComposer/AnnouncementComposer';
import { PushToggle } from '../../functions/PushToggle/PushToggle';
import { useReadReceipts } from '../../hooks/useReadReceipts.hook';
import { useAnnouncements, type AnnouncementItem } from '../../hooks/useAnnouncements.hook';
import styles from './NotificationsScreen.module.scss';

type Filter = 'all' | 'unread';

/** Danh sách thông báo của nhóm trưởng; bấm vào để đánh dấu đã đọc */
export function NotificationsScreen() {
  const { items, unreadCount, markRead, markAllRead } = useAnnouncements();
  const isLeader = useIsLeader();
  const { byId, members } = useMembers();
  const { reads, failed: readsFailed } = useReadReceipts();
  const [receiptsOf, setReceiptsOf] = useState<string | null>(null);

  /** Nhóm trưởng: ai đã đọc / chưa đọc một thông báo (trừ người gửi) */
  const receipts = (a: AnnouncementItem) => {
    const audience = (a.recipients?.length ? a.recipients : members.map((m) => m.id)).filter((id) => id !== a.createdBy);
    const people = audience.map((id) => ({ id, member: byId[id], at: reads[id]?.[a.id] }));
    return {
      total: people.length,
      read: people.filter((p) => p.at).sort((x, y) => (x.at ?? '').localeCompare(y.at ?? '')),
      unread: people.filter((p) => !p.at),
    };
  };
  const [filter, setFilter] = useState<Filter>('all');
  const [removing, setRemoving] = useState<AnnouncementItem | null>(null);
  const shown = filter === 'unread' ? items.filter((i) => !i.read) : items;

  return (
    <>
      <AppHeader
        variant="plain"
        backHref={ROUTES.schedule}
        title="Thông báo"
        eyebrow={unreadCount > 0 ? `${unreadCount} chưa đọc` : 'Đã đọc hết'}
      />
      <main className={styles.main}>
        <PushToggle />
        {isLeader && <AnnouncementComposer />}
        {isLeader && readsFailed && (
          <p className={styles.readsFailed} role="alert">
            Chưa xem được ai đã đọc: Firebase từ chối truy cập. Dán lại file firestore.rules vào Firebase Console → Firestore → Rules → Publish, rồi tải lại trang.
          </p>
        )}

        <div className={styles.toolbar}>
          <SegmentedControl
            options={[
              { value: 'all', label: `Tất cả (${items.length})` },
              { value: 'unread', label: `Chưa đọc (${unreadCount})` },
            ]}
            value={filter}
            onChange={(v) => setFilter(v as Filter)}
            ariaLabel="Lọc thông báo"
          />
          {unreadCount > 0 && (
            <button type="button" className={styles.markAll} onClick={markAllRead}>
              Đánh dấu đã đọc hết
            </button>
          )}
        </div>

        {shown.length === 0 ? (
          <div className={styles.empty}>
            <Icon name="bell" size={28} />
            <p>{filter === 'unread' ? 'Không còn thông báo chưa đọc.' : 'Chưa có thông báo nào từ nhóm trưởng.'}</p>
          </div>
        ) : (
          <ul className={styles.list}>
            {shown.map((a) => (
              <li key={a.id}>
                <article className={cx(styles.item, !a.read && styles.unread, a.important && styles.important)}>
                  <button type="button" className={styles.itemBody} onClick={() => markRead(a.id)} aria-label={a.read ? a.title : `${a.title}, chưa đọc, bấm để đánh dấu đã đọc`}>
                    <span className={styles.itemHead}>
                      {!a.read && <span className={styles.dot} aria-hidden />}
                      {a.important && <span className={styles.pin}>Quan trọng</span>}
                      {a.recipients && a.recipients.length > 0 && <span className={styles.private}>{a.toMe ? 'Gửi riêng bạn' : 'Gửi riêng'}</span>}
                      <span className={styles.itemTitle}>{a.title}</span>
                    </span>
                    {a.body && <span className={styles.itemText}>{a.body}</span>}
                    {isLeader && a.recipients && a.recipients.length > 0 && (
                      <span className={styles.to}>
                        <Icon name="users" size={12} /> Gửi cho: {a.recipients.map((id) => memberName(byId, id)).join(', ')}
                      </span>
                    )}
                    <span className={styles.itemMeta}>
                      {memberName(byId, a.createdBy, 'Nhóm trưởng')} · {formatWhen(a.createdAt)}
                      <span className={a.read ? styles.readTag : styles.unreadTag}>
                        {a.read ? <><Icon name="check" size={12} strokeWidth={2.6} /> Đã đọc</> : 'Chưa đọc'}
                      </span>
                    </span>
                  </button>
                  {isLeader && (
                    <Button variant="ghost" size="sm" icon="trash" aria-label={`Xoá thông báo ${a.title}`} onClick={() => setRemoving(a)} className={styles.remove} />
                  )}
                </article>
                {isLeader && !readsFailed &&
                  (() => {
                    const r = receipts(a);
                    if (r.total === 0) return null;
                    const open = receiptsOf === a.id;
                    const person = (p: (typeof r.read)[number]) => ({ id: p.id, name: p.member?.name ?? 'Ai đó', color: p.member?.color ?? '#A3AEC7', avatar: p.member?.avatar });
                    return (
                      <div className={cx(styles.receipts, open && styles.receiptsOpen)}>
                        <button type="button" className={styles.receiptsHead} aria-expanded={open} onClick={() => setReceiptsOf(open ? null : a.id)}>
                          <Icon name="check-circle" size={14} />
                          <span>
                            Đã đọc <b>{r.read.length}/{r.total}</b>
                          </span>
                          {r.read.length > 0 && <AvatarStack people={r.read.map(person)} max={5} size={20} />}
                          <span className={styles.receiptsMore}>{open ? 'Thu gọn' : 'Xem ai'}</span>
                        </button>
                        {open && (
                          <div className={styles.receiptsBody}>
                            {r.read.length > 0 && (
                              <ul className={styles.people}>
                                {r.read.map((p) => (
                                  <li key={p.id}>
                                    <Avatar name={p.member?.name ?? 'Ai đó'} color={p.member?.color ?? '#A3AEC7'} src={p.member?.avatar} size={24} />
                                    <span>{p.member?.name ?? 'Ai đó'}</span>
                                    <span className={styles.readAt}>{formatWhen(p.at as string)}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                            {r.unread.length > 0 && (
                              <>
                                <span className={styles.unreadLabel}>Chưa đọc ({r.unread.length})</span>
                                <ul className={cx(styles.people, styles.peopleUnread)}>
                                  {r.unread.map((p) => (
                                    <li key={p.id}>
                                      <Avatar name={p.member?.name ?? 'Ai đó'} color={p.member?.color ?? '#A3AEC7'} src={p.member?.avatar} size={24} />
                                      <span>{p.member?.name ?? 'Ai đó'}</span>
                                    </li>
                                  ))}
                                </ul>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
              </li>
            ))}
          </ul>
        )}
      </main>

      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        title="Xoá thông báo này?"
        subtitle={removing?.title}
        icon="trash"
        iconTone="warn"
        actions={
          <>
            <Button size="lg" onClick={() => setRemoving(null)}>Giữ lại</Button>
            <Button size="lg" variant="danger" block onClick={async () => { if (removing) await deleteAnnouncement(removing.id); setRemoving(null); }}>
              Xoá
            </Button>
          </>
        }
      />
    </>
  );
}
