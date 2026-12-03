import { collection, doc, onSnapshot, setDoc, type Unsubscribe } from 'firebase/firestore';
import { getFirebase } from '../firebase/firebase.client';
import { PATHS } from '../firebase/firebase.paths';
import { nowISO } from '../utils/id.utils';

/** Thông báo đã đọc của một người: mã thông báo → lúc đọc */
export type ReadMap = Record<string, string>;

/** Ghi các thông báo mình vừa đọc (chỉ ghi được của chính mình) */
export async function markReadRemote(uid: string, ids: string[]): Promise<void> {
  const fb = getFirebase();
  if (!fb || !uid || ids.length === 0) return;
  const at = nowISO();
  await setDoc(doc(fb.db, PATHS.read(uid)), { at: Object.fromEntries(ids.map((id) => [id, at])), updatedAt: at }, { merge: true });
}

/** Theo dõi trạng thái đọc của cả nhóm: uid → (mã thông báo → lúc đọc) */
export function subscribeReads(onChange: (reads: Record<string, ReadMap>) => void, onFail: () => void): Unsubscribe {
  const fb = getFirebase();
  if (!fb) return () => undefined;
  return onSnapshot(
    collection(fb.db, PATHS.reads()),
    (snap) => onChange(Object.fromEntries(snap.docs.map((d) => [d.id, ((d.data() as { at?: ReadMap }).at ?? {}) as ReadMap]))),
    // Chưa deploy rules mới: không đọc được, app vẫn chạy với trạng thái đọc trên máy
    (e) => {
      console.warn('[reads]', e);
      onFail();
    },
  );
}
