import { withTenant } from "./rls";
import { Pool, PoolClient } from "pg";

describe("withTenant", () => {
  let mockPool: jest.Mocked<Pool>;
  let mockClient: jest.Mocked<PoolClient>;

  beforeEach(() => {
    mockClient = {
      query: jest.fn().mockResolvedValue({ rows: [] }),
      release: jest.fn()
    } as unknown as jest.Mocked<PoolClient>;

    mockPool = {
      connect: jest.fn().mockResolvedValue(mockClient)
    } as unknown as jest.Mocked<Pool>;
  });

  it("sets tenant context and runs function", async () => {
    const result = await withTenant(mockPool, "tenant-123", async (client) => {
      return client.query("SELECT 1");
    });

    expect(mockPool.connect).toHaveBeenCalledTimes(1);
    expect(mockClient.query).toHaveBeenCalledWith("SET LOCAL app.current_tenant = $1", ["tenant-123"]);
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  it("releases client even on error", async () => {
    await expect(
      withTenant(mockPool, "tenant-123", async () => {
        throw new Error("Test error");
      })
    ).rejects.toThrow("Test error");

    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  it("returns the function result", async () => {
    const result = await withTenant(mockPool, "tenant-123", async () => {
      return { id: "123", name: "test" };
    });

    expect(result).toEqual({ id: "123", name: "test" });
  });
});
