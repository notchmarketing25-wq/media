export const PAGE_SIZE = 25;
export function pageOf(sp: Record<string, string | undefined>, key = "p") {
  const page = Math.max(1, Math.floor(Number(sp[key])) || 1);
  return { page, size: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE };
}
