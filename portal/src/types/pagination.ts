export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    next_cursor?: string;
    has_more: boolean;
    size: number;
  };
}

export interface PaginationParams {
  cursor?: string;
  size?: number;
}
