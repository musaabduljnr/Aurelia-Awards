export interface RawNomineeTally {
  categoryId: string;
  categoryName: string;
  nominationId: string;
  celebrityId: string;
  celebrityName: string;
  stageName: string | null;
  imagePath: string | null;
  voteCount: number;
}

export interface RankedNomineeResult extends RawNomineeTally {
  percentageShare: number;
  rank: number;
  isTied: boolean;
  isWinner: boolean;
}

export interface CategoryResultSummary {
  categoryId: string;
  categoryName: string;
  totalVotes: number;
  hasClearWinner: boolean;
  isTopTied: boolean;
  nominees: RankedNomineeResult[];
}

export function aggregateCategoryResults(rows: RawNomineeTally[]): CategoryResultSummary[] {
  const byCategory = new Map<string, { name: string; items: RawNomineeTally[] }>();

  for (const row of rows) {
    const existing = byCategory.get(row.categoryId);
    if (existing) {
      existing.items.push(row);
    } else {
      byCategory.set(row.categoryId, { name: row.categoryName, items: [row] });
    }
  }

  const summaries: CategoryResultSummary[] = [];

  for (const [categoryId, group] of byCategory.entries()) {
    const sorted = [...group.items].sort((a, b) => b.voteCount - a.voteCount);
    const totalVotes = sorted.reduce((sum, item) => sum + item.voteCount, 0);

    const countByVotes = new Map<number, number>();
    for (const item of sorted) {
      countByVotes.set(item.voteCount, (countByVotes.get(item.voteCount) ?? 0) + 1);
    }

    const topVotes = sorted[0]?.voteCount ?? 0;
    const topCount = totalVotes > 0 ? (countByVotes.get(topVotes) ?? 0) : 0;
    const isTopTied = totalVotes > 0 && topCount > 1;
    const hasClearWinner = totalVotes > 0 && topCount === 1;

    let currentRank = 1;
    const nominees: RankedNomineeResult[] = sorted.map((item, idx) => {
      if (idx > 0 && item.voteCount < sorted[idx - 1].voteCount) {
        currentRank = idx + 1;
      }
      const percentageShare =
        totalVotes > 0 ? Math.round((item.voteCount / totalVotes) * 10000) / 100 : 0;
      const isTied = totalVotes > 0 && (countByVotes.get(item.voteCount) ?? 0) > 1;
      const isWinner = hasClearWinner && currentRank === 1;

      return {
        ...item,
        percentageShare,
        rank: currentRank,
        isTied,
        isWinner,
      };
    });

    summaries.push({
      categoryId,
      categoryName: group.name,
      totalVotes,
      hasClearWinner,
      isTopTied,
      nominees,
    });
  }

  return summaries;
}
