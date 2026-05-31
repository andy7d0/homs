import { useRef, useCallback } from "react";

export default function useSwipe({ onSwipeLeft, onSwipeRight, threshold = 40 }) {
  const swipeRef = useRef({
    startX: 0,
    startY: 0,
    isSwiping: false,
  });

  const onTouchStart = useCallback((e) => {
    const touch = e.touches ? e.touches[0] : e;
    swipeRef.current.startX = touch.clientX;
    swipeRef.current.startY = touch.clientY;
    swipeRef.current.isSwiping = true;
  }, []);

  const onTouchEnd = useCallback((e) => {
    if (!swipeRef.current.isSwiping) return;

    const touch = e.changedTouches ? e.changedTouches[0] : e;
    const dx = touch.clientX - swipeRef.current.startX;
    const dy = touch.clientY - swipeRef.current.startY;

    swipeRef.current.isSwiping = false;

    if (Math.abs(dx) < threshold || Math.abs(dx) < Math.abs(dy)) return;

    if (dx > 0) {
      onSwipeRight?.();
    } else {
      onSwipeLeft?.();
    }
  }, [onSwipeLeft, onSwipeRight, threshold]);

  return { onTouchStart, onTouchEnd };
}
