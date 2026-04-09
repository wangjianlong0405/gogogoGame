export const EMPTY = 0;
export const BLACK = 1;
export const WHITE = 2;

export type Stone = typeof EMPTY | typeof BLACK | typeof WHITE;
export type Color = typeof BLACK | typeof WHITE;

export function opponent(c: Color): Color {
  return c === BLACK ? WHITE : BLACK;
}

export function colorName(c: Color): string {
  return c === BLACK ? "黑棋" : "白棋";
}
