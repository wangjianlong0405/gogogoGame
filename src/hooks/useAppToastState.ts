import { useCallback, useEffect, useState } from "react";
import {
  TOAST_HIDE_LONG_MS,
  TOAST_HIDE_SHORT_MS,
  TOAST_LONG_TEXT_MIN_CHARS,
} from "../settings/toastEnv";

export type ToastPayload = { message: string; durationMs: number };

export function useAppToastState() {
  const [toastPayload, setToastPayload] = useState<ToastPayload | null>(null);

  const toast = useCallback((msg: string, durationMs = TOAST_HIDE_SHORT_MS) => {
    setToastPayload({ message: msg, durationMs });
  }, []);

  const toastMaybeLong = useCallback(
    (message: string) => {
      toast(
        message,
        message.length > TOAST_LONG_TEXT_MIN_CHARS
          ? TOAST_HIDE_LONG_MS
          : TOAST_HIDE_SHORT_MS
      );
    },
    [toast]
  );

  useEffect(() => {
    if (!toastPayload) return;
    const t = window.setTimeout(() => setToastPayload(null), toastPayload.durationMs);
    return () => window.clearTimeout(t);
  }, [toastPayload]);

  return { toastPayload, toast, toastMaybeLong };
}
