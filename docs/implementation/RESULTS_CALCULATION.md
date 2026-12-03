# Results Calculation Engine

- **Calculator:** [results-calculator.ts](file:///home/musa-a-abu/Desktop/voting_system/src/lib/results-calculator.ts) (`aggregateCategoryResults`) computes `totalVotes`, `percentageShare` (rounded to 2 decimals; `0` when `totalVotes === 0`), competition `rank`, `isTied`, and `isWinner`.
- **Deterministic Tie Handling:** When two or more nominees tie for rank 1 (`isTopTied = true`), `hasClearWinner = false` and `isWinner = false` for all nominees — no artificial winner is invented.
- **Zero-Vote Categories:** Handled cleanly with `totalVotes = 0` and `hasClearWinner = false`.
