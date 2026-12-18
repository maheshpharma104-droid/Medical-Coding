/** Run queries one after another on the same client. A pg client runs one query at a time,
 * and firing several at once on it is deprecated (removed in pg 9). Typed like Promise.all. */
export async function inOrder<T extends readonly (() => unknown)[]>(fns: T): Promise<{ -readonly [K in keyof T]: Awaited<ReturnType<T[K]>> }> {
  const out: unknown[] = [];
  for (const f of fns) out.push(await f());
  return out as { -readonly [K in keyof T]: Awaited<ReturnType<T[K]>> };
}
