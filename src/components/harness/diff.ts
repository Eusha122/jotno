export interface DiffLine { kind: "same" | "add" | "del"; text: string }
/** Longest-common-subsequence line diff. Fine for prompts of a few hundred lines. */
export function lineDiff(a: string, b: string): DiffLine[] {
  const x = a.trimEnd().split("\n"), y = b.trimEnd().split("\n"), t = Array.from({ length: x.length + 1 }, () => new Array<number>(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) t[i][j] = x[i] === y[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const out: DiffLine[] = []; let i = 0, j = 0;
  while (i < x.length || j < y.length) {
    if (i < x.length && j < y.length && x[i] === y[j]) { out.push({ kind: "same", text: x[i] }); i++; j++; }
    else if (i < x.length && (j >= y.length || t[i + 1][j] >= t[i][j + 1])) out.push({ kind: "del", text: x[i++] });
    else out.push({ kind: "add", text: y[j++] });
  }
  return out;
}
