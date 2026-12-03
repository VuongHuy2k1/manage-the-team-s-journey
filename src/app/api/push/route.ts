import { NextResponse } from 'next/server';
import webpush from 'web-push';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PROJECT = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const TRIP_ID = process.env.NEXT_PUBLIC_TRIP_ID || 'dalat-3n2d';
const HOST = process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === '1' ? 'http://127.0.0.1:8080' : 'https://firestore.googleapis.com';
const TRIP_URL = `${HOST}/v1/projects/${PROJECT}/databases/(default)/documents/trips/${TRIP_ID}`;

/** Chỉ gửi tới máy chủ thông báo của trình duyệt, vì địa chỉ này do máy người dùng ghi lên */
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;

interface FirestoreDoc {
  name: string;
  fields?: Record<string, { stringValue?: string; booleanValue?: boolean }>;
}

const idOf = (d: FirestoreDoc) => d.name.slice(d.name.lastIndexOf('/') + 1);

function isPushEndpoint(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && PUSH_HOSTS.test(url.hostname);
  } catch {
    return false;
  }
}

/** uid trong token. Token thật hay giả do Firestore kiểm tra ở lần đọc ngay sau đó. */
function uidOf(token: string): string | null {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()) as { sub?: unknown };
    return typeof payload.sub === 'string' && /^[\w-]{1,128}$/.test(payload.sub) ? payload.sub : null;
  } catch {
    return null;
  }
}

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/**
 * Nhóm trưởng gửi thông báo đẩy tới máy của thành viên.
 * Đọc Firestore bằng chính token của người gọi, nên quyền do firestore.rules quyết định, không cần khoá quản trị.
 */
export async function POST(request: Request) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey || !PROJECT) return NextResponse.json({ error: 'not-configured' }, { status: 503 });

  const token = request.headers.get('authorization')?.replace(/^Bearer /, '') ?? '';
  const uid = uidOf(token);
  if (!uid) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });

  const input = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const title = text(input?.title, 100);
  const url = text(input?.url, 100);
  if (!title || !/^\/(?!\/)/.test(url)) return NextResponse.json({ error: 'bad-request' }, { status: 400 });
  const recipients = Array.isArray(input?.recipients) && input.recipients.length > 0 ? new Set(input.recipients) : null;

  const firestore = (path: string, method = 'GET') =>
    fetch(`${TRIP_URL}/${path}`, { method, headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });

  const [leader, membersRes, subsRes] = await Promise.all([
    firestore(`leaders/${uid}?mask.fieldPaths=at`),
    firestore('members?pageSize=300&mask.fieldPaths=removed'),
    firestore('pushSubs?pageSize=300'),
  ]);
  if (!leader.ok || !membersRes.ok || !subsRes.ok) return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  const members = ((await membersRes.json()) as { documents?: FirestoreDoc[] }).documents ?? [];
  const active = new Set(members.filter((d) => !d.fields?.removed?.booleanValue).map(idOf));
  const subs = (((await subsRes.json()) as { documents?: FirestoreDoc[] }).documents ?? [])
    .map((d) => ({
      id: idOf(d),
      uid: d.fields?.uid?.stringValue ?? '',
      endpoint: d.fields?.endpoint?.stringValue ?? '',
      p256dh: d.fields?.p256dh?.stringValue ?? '',
      auth: d.fields?.auth?.stringValue ?? '',
    }))
    .filter((s) => s.uid !== uid && active.has(s.uid) && (!recipients || recipients.has(s.uid)) && isPushEndpoint(s.endpoint));

  const payload = JSON.stringify({ title, body: text(input?.body, 300), tag: text(input?.tag, 60) || undefined, url });
  const results = await Promise.allSettled(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
          vapidDetails: { subject: `https://${new URL(request.url).hostname}`, publicKey, privateKey },
          TTL: 24 * 60 * 60,
          urgency: 'high',
          timeout: 8000,
        });
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        // Máy đã gỡ app hoặc tắt thông báo: bỏ khỏi danh sách
        if (status === 404 || status === 410) await firestore(`pushSubs/${s.id}`, 'DELETE').catch(() => undefined);
        else console.error('[push]', status ?? e);
        throw e;
      }
    }),
  );
  return NextResponse.json({ sent: results.filter((r) => r.status === 'fulfilled').length, total: subs.length });
}
