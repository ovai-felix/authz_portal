"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.encodeCursor = encodeCursor;
exports.decodeCursor = decodeCursor;
exports.parsePaginationParams = parsePaginationParams;
exports.buildPaginatedResult = buildPaginatedResult;
const DEFAULT_PAGE_SIZE = 25;
const MAX_PAGE_SIZE = 100;
function encodeCursor(value) {
    return Buffer.from(value, "utf-8").toString("base64url");
}
function decodeCursor(cursor) {
    return Buffer.from(cursor, "base64url").toString("utf-8");
}
function parsePaginationParams(query) {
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
function buildPaginatedResult(data, size, cursorExtractor) {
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
