"use client";

// Fires the "mark as read" action once, after the notifications page has
// painted — so the page itself still shows which items were new, and the
// bell's badge is gone by the next navigation.

import { useEffect, useRef } from "react";

export function MarkSeen({ action }: { action: () => Promise<void> }) {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    void action();
  }, [action]);
  return null;
}
