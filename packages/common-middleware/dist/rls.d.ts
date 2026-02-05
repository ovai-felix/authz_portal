import { Pool, PoolClient } from "pg";
export declare function withTenant<T>(pool: Pool, tenantId: string, fn: (client: PoolClient) => Promise<T>): Promise<T>;
