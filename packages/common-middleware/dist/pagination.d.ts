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
export declare function encodeCursor(value: string): string;
export declare function decodeCursor(cursor: string): string;
export declare function parsePaginationParams(query: {
    cursor?: string;
    size?: string | number;
}): PaginationParams;
export declare function buildPaginatedResult<T>(data: T[], size: number, cursorExtractor: (item: T) => string): PaginatedResult<T>;
