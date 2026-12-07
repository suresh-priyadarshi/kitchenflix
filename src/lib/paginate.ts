export function paginate<T>(items: T[], pageParam: string | undefined, size: number) {
  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(pages, Math.max(1, Number(pageParam) || 1));
  return { items: items.slice((page - 1) * size, page * size), page, pages, total, size };
}
