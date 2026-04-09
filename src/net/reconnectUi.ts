/**
 * 在线「恢复上一局 / 重连」宽限时间（秒）——**仅用于界面文案**。
 * 实际仍以服务端 `RECONNECT_TTL_MS` 为准；部署时若改服务端，请同步设
 * `VITE_RECONNECT_TTL_SEC` 或改下方默认值，避免提示与行为不一致。
 */
const parsed = Number(import.meta.env.VITE_RECONNECT_TTL_SEC);
export const RECONNECT_TTL_SEC =
  import.meta.env.VITE_RECONNECT_TTL_SEC != null &&
  import.meta.env.VITE_RECONNECT_TTL_SEC !== "" &&
  Number.isFinite(parsed) &&
  parsed > 0
    ? Math.min(Math.floor(parsed), 24 * 60 * 60)
    : 60;
