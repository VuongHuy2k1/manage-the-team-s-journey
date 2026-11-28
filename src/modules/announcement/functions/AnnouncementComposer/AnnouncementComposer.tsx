'use client';

import { useState } from 'react';
import { postAnnouncement } from '@/core/store/trip.actions';
import { Button, FormField, Icon, Input, notify } from '@/modules/ui-core';
import styles from './AnnouncementComposer.module.scss';

/** Nhóm trưởng soạn và gửi thông báo cho cả nhóm */
export function AnnouncementComposer() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [important, setImportant] = useState(false);
  const [tried, setTried] = useState(false);
  const titleError = tried && !title.trim() ? 'Nhập tiêu đề' : undefined;

  const send = async () => {
    setTried(true);
    if (!title.trim()) return;
    const ok = await postAnnouncement({ title, body, important });
    if (ok) {
      setTitle('');
      setBody('');
      setImportant(false);
      setTried(false);
      notify('Đã gửi thông báo cho cả nhóm', 'success');
    }
  };

  return (
    <section className={styles.card} aria-label="Gửi thông báo">
      <div className={styles.head}>
        <span className={styles.icon}><Icon name="megaphone" size={18} /></span>
        <div>
          <h2 className={styles.title}>Gửi thông báo</h2>
          <p className={styles.sub}>Cả nhóm sẽ thấy chấm đỏ trên chuông</p>
        </div>
      </div>
      <FormField label="Tiêu đề" htmlFor="an-title" error={titleError}>
        <Input id="an-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ví dụ: Đổi giờ ăn tối ngày 2" maxLength={80} invalid={!!titleError} />
      </FormField>
      <FormField label="Nội dung" htmlFor="an-body">
        <Input
          id="an-body"
          multiline
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Ghi chú, nhắc nhở, thông tin cho mọi người…"
          maxLength={1000}
        />
      </FormField>
      <div className={styles.foot}>
        <label className={styles.important}>
          <input type="checkbox" checked={important} onChange={(e) => setImportant(e.target.checked)} />
          Quan trọng, ghim lên đầu
        </label>
        <Button variant="primary" icon="arrow-right" onClick={send} loadingText="Đang gửi…">
          Gửi
        </Button>
      </div>
    </section>
  );
}
