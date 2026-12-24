/** For example `1 active day` or `3 active days`. */
export function countOf(count: number, noun: string) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}
