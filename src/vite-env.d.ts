/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_WS_URL?: string;
  /** 与房间服务 RECONNECT_TTL_MS（秒）对齐，用于大厅重连提示文案 */
  readonly VITE_RECONNECT_TTL_SEC?: string;
  /** 一般 toast 毫秒数，默认 2200（范围约 800–8000） */
  readonly VITE_TOAST_SHORT_MS?: string;
  /** 较长 toast 毫秒数，默认 5200（范围约 2000–30000） */
  readonly VITE_TOAST_LONG_MS?: string;
  /** 超过该字符数用长 toast，默认 36（范围约 8–200） */
  readonly VITE_TOAST_LONG_TEXT_MIN_CHARS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
