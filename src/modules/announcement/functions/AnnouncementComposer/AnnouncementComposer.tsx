'use client';

import { useState } from 'react';
import { postAnnouncement } from '@/core/store/trip.actions';
import { useMembers } from '@/modules/member/hooks/useMembers.hook';
import { Avatar, Button, FormField, Icon, Input, SegmentedControl, cx, notify } from '@/modules/ui-core';
import styles from './AnnouncementComposer.module.scss';

/** Nhóm trưởng soạn và gửi thông báo cho cả nhóm hoặc riêng từng người */
export function AnnouncementComposer() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [important, setImportant] = useState(false);
  const [tried, setTried] = useState(false);
  const [audience, setAudience] = useState<'all' | 'some'>('all');
  const [picked, setPicked] = useState<string[]>([]);
  const { members } = useMembers();
  const titleError = tried && !title.trim() ? 'Nhập tiêu đề' : undefined;
  const pickError = tried && audience === 'some' && picked.length === 0 ? 'Chọn ít nhất một người' : undefined;
  const toggle = (id: string) => setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  const send = async () => {
    setTried(true);
    if (!title.trim() || (audience === 'some' && picked.length === 0)) return;
    const ok = await postAnnouncement({ title, body, important, recipients: audience === 'some' ? picked : undefined });
    if (ok) {
      setTitle('');
      setBody('');
      setImportant(false);
      setTried(false);
      notify(audience === 'some' ? `Đã gửi riêng cho ${picked.length} người` : 'Đã gửi thông báo cho cả nhóm', 'success');
      setPicked([]);
      setAudience('all');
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
      <FormField label="Gửi cho" error={pickError}>
        <SegmentedControl
          options={[{ value: 'all', label: 'Cả nhóm' }, { value: 'some', label: 'Chọn người nhận' }]}
          value={audience}
          onChange={(v) => setAudience(v as 'all' | 'some')}
          ariaLabel="Gửi cho"
          variant="track"
        />
      </FormField>
      {audience === 'some' && (
        <div className={styles.pickWrap}>
          <div className={styles.pickHead}>
            <span>Đã chọn <b>{picked.length}</b>/{members.length}</span>
            <button type="button" className={styles.pickAll} onClick={() => setPicked(picked.length === members.length ? [] : members.map((m) => m.id))}>
              {picked.length === members.length ? 'Bỏ chọn hết' : 'Chọn hết'}
            </button>
          </div>
          <div className={styles.people}>
            {members.map((m) => {
              const on = picked.includes(m.id);
              return (
                <button key={m.id} type="button" className={cx(styles.person, !on && styles.off)} aria-pressed={on} onClick={() => toggle(m.id)}>
                  <Avatar name={m.name} color={m.color} src={m.avatar} size={36} selected={on} />
                  <span>{m.name.split(' ').pop()}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div className={styles.foot}>
        <label className={styles.important}>
          <input type="checkbox" checked={important} onChange={(e) => setImportant(e.target.checked)} />
          Quan trọng, ghim lên đầu
        </label>
        <Button variant="primary" icon="arrow-right" onClick={send} loadingText="Đang gửi…">
          {audience === 'some' && picked.length > 0 ? `Gửi ${picked.length} người` : 'Gửi'}
        </Button>
      </div>
    </section>
  );
}
