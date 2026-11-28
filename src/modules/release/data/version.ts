/** Phiên bản đang chạy trên máy (đóng gói lúc build) */
export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? '0.0.0';
export const BUILD_ID = process.env.NEXT_PUBLIC_BUILD_ID ?? 'local';
export const BUILD_TIME = process.env.NEXT_PUBLIC_BUILD_TIME ?? '';

/** So sánh "0.2.0" với "0.10.1" theo từng số */
export function compareVersion(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}
