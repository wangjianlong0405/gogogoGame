import type { PracticeLevelDef } from "../data/practiceLevels";

export type PracticePack = {
  id: string;
  title: string;
  subtitle: string;
  levelIds: string[];
};

export const PRACTICE_PACKS: PracticePack[] = [
  {
    id: "pack-basic",
    title: "题包 A · 入门一口提",
    subtitle: "先学会找最后一口气",
    levelIds: ["p1", "p2", "p3"],
  },
  {
    id: "pack-edge-corner",
    title: "题包 B · 边角专题",
    subtitle: "角上和边线的提子手感",
    levelIds: ["p5", "p6", "p7", "p8", "p10"],
  },
  {
    id: "pack-chain",
    title: "题包 C · 连提进阶",
    subtitle: "两手连续提子，强化计算",
    levelIds: ["p4", "p9"],
  },
];

export function levelsByPack(
  levels: readonly PracticeLevelDef[]
): Array<{ pack: PracticePack; levels: PracticeLevelDef[] }> {
  const byId = new Map(levels.map((l) => [l.id, l] as const));
  return PRACTICE_PACKS.map((pack) => ({
    pack,
    levels: pack.levelIds
      .map((id) => byId.get(id))
      .filter((v): v is PracticeLevelDef => !!v),
  }));
}

