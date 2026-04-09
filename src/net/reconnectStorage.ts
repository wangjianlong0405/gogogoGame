import type { Role } from "./protocol";

const KEY = "gogogo-online-seat";

export type SavedOnlineSeat = {
  roomId: string;
  role: Role;
  token: string;
};

export function saveOnlineSeat(s: SavedOnlineSeat): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* 隐私模式等 */
  }
}

export function loadOnlineSeat(): SavedOnlineSeat | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const o = JSON.parse(raw) as SavedOnlineSeat;
    if (
      !o ||
      typeof o.roomId !== "string" ||
      (o.role !== "black" && o.role !== "white") ||
      typeof o.token !== "string"
    ) {
      return null;
    }
    return o;
  } catch {
    return null;
  }
}

export function clearOnlineSeat(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function hasSavedOnlineSeat(): boolean {
  return loadOnlineSeat() !== null;
}
