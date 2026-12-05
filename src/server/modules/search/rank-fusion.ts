const RANK_CONSTANT = 60;

export type FusedRank = {
  id: string;
  score: number;
  appearsIn: number[];
};

export function reciprocalRankFusion(
  rankedIdLists: string[][],
  limit: number,
  rankConstant: number = RANK_CONSTANT,
): FusedRank[] {
  const fused = new Map<string, FusedRank>();

  rankedIdLists.forEach((ids, listIndex) => {
    ids.forEach((id, position) => {
      const entry = fused.get(id) ?? { id, score: 0, appearsIn: [] };
      entry.score += 1 / (rankConstant + position + 1);
      entry.appearsIn.push(listIndex);
      fused.set(id, entry);
    });
  });

  return [...fused.values()].sort((a, b) => b.score - a.score).slice(0, limit);
}
