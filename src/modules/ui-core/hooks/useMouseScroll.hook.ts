'use client';

import { useEffect, type RefObject } from 'react';

/** Kéo quá chừng này px mới tính là cuộn, ít hơn vẫn là bấm */
const DRAG_THRESHOLD = 5;

/** Dải cuộn ngang dùng được bằng chuột: giữ và kéo, hoặc lăn chuột. Màn cảm ứng vẫn vuốt như thường. */
export function useMouseScroll(ref: RefObject<HTMLElement>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let startX = 0;
    let startLeft = 0;
    let dragged = false;

    const onMove = (e: PointerEvent) => {
      const dx = e.clientX - startX;
      if (Math.abs(dx) > DRAG_THRESHOLD) dragged = true;
      if (dragged) el.scrollLeft = startLeft - dx;
    };
    const stop = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
    const onDown = (e: PointerEvent) => {
      dragged = false;
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      startX = e.clientX;
      startLeft = el.scrollLeft;
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', stop);
      window.addEventListener('pointercancel', stop);
    };
    // Vừa kéo xong thì không tính là bấm vào nút
    const onClick = (e: MouseEvent) => {
      if (!dragged) return;
      dragged = false;
      e.preventDefault();
      e.stopPropagation();
    };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const before = el.scrollLeft;
      el.scrollLeft += e.deltaY;
      // Tới mép rồi thì trả lại cho trang cuộn tiếp
      if (el.scrollLeft !== before) e.preventDefault();
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('click', onClick, true);
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      stop();
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('click', onClick, true);
      el.removeEventListener('wheel', onWheel);
    };
  }, [ref]);
}
