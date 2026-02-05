const DEFAULT_PAGE_SIZE = 25;
const MAX_PAGE_SIZE = 100;

export interface PaginationParams {
  cursor?: string;
  size: number;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    next_cursor?: string;
    has_more: boolean;
    size: number;
  };
}

export function encodeCursor(value: string): string {
  return Buffer.from(value, "utf-8").toString("base64url");
}

export function decodeCursor(cursor: string): string {
  return Buffer.from(cursor, "base64url").toString("utf-8");
}

export function parsePaginationParams(query: {
  cursor?: string;
  size?: string | number;
}): PaginationParams {
  let size = DEFAULT_PAGE_SIZE;
  if (query.size !== undefined) {
    const parsed = typeof query.size === "number" ? query.size : parseInt(query.size, 10);
    if (!isNaN(parsed) && parsed > 0) {
      size = Math.min(parsed, MAX_PAGE_SIZE);
    }
  }

  return {
    cursor: query.cursor,
    size
  };
}

export function buildPaginatedResult<T>(
  data: T[],
  size: number,
  cursorExtractor: (item: T) => string
): PaginatedResult<T> {
  const hasMore = data.length > size;
  const items = hasMore ? data.slice(0, size) : data;
  const nextCursor = hasMore && items.length > 0
    ? encodeCursor(cursorExtractor(items[items.length - 1]))
    : undefined;

  return {
    data: items,
    pagination: {
      ...(nextCursor !== undefined && { next_cursor: nextCursor }),
      has_more: hasMore,
      size: items.length
    }
  };
}
