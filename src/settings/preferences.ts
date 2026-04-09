const KEY_SOUND = "gogogo-sound";
const KEY_HAPTICS = "gogogo-haptics";
const KEY_CONFIRM_MOVE = "gogogo-confirm-move";

function readBool(key: string, defaultVal: boolean): boolean {
  try {
    const v = localStorage.getItem(key);
    if (v === null) return defaultVal;
    return v === "1" || v === "true";
  } catch {
    return defaultVal;
  }
}

function writeBool(key: string, val: boolean): void {
  try {
    localStorage.setItem(key, val ? "1" : "0");
  } catch {
    /* 隐私模式等 */
  }
}

export function isSoundEnabled(): boolean {
  return readBool(KEY_SOUND, true);
}

export function setSoundEnabled(enabled: boolean): void {
  writeBool(KEY_SOUND, enabled);
}

export function isHapticsEnabled(): boolean {
  return readBool(KEY_HAPTICS, true);
}

export function setHapticsEnabled(enabled: boolean): void {
  writeBool(KEY_HAPTICS, enabled);
}

/** 落子前需同一格点两次，减轻幼儿误触（默认关） */
export function isConfirmMoveEnabled(): boolean {
  return readBool(KEY_CONFIRM_MOVE, false);
}

export function setConfirmMoveEnabled(enabled: boolean): void {
  writeBool(KEY_CONFIRM_MOVE, enabled);
}
