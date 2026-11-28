import { NextResponse } from 'next/server';

/** Mã bản build đang chạy trên server, để trang đang mở biết đã có bản mới */
export const dynamic = 'force-static';

export function GET() {
  return NextResponse.json({ version: process.env.NEXT_PUBLIC_APP_VERSION, build: process.env.NEXT_PUBLIC_BUILD_ID });
}
