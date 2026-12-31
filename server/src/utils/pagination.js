function parsePositiveInt(value, fallback) {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) return value;
  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    return parsed > 0 ? parsed : fallback;
  }
  return fallback;
}

export function getPagination(query = {}) {
  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(100, parsePositiveInt(query.limit, 20));
  return { page, limit, skip: (page - 1) * limit };
}

export function paginationMeta(page, limit, total) {
  const safeTotal = Math.max(0, Number(total) || 0);
  return { page, limit, total: safeTotal, pages: Math.ceil(safeTotal / limit) };
}
