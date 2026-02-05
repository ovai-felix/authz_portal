import Redis from "ioredis";

interface PlaygroundSession {
  id: string;
  tenant_id: string;
  user_id: string;
  policy_yaml: string;
  scenarios: Array<{
    name: string;
    resource: string;
    action: string;
    attributes?: Record<string, string>;
    expected_allowed?: boolean;
  }>;
  results?: unknown[];
  active_tab: string;
  created_at: string;
  updated_at: string;
  expires_at: string;
}

const SESSION_PREFIX = "playground:session:";

// Default TTL: 24 hours
const DEFAULT_TTL_SECONDS = 86400;
const TTL_MAP: Record<string, number> = {
  "1h": 3600,
  "24h": 86400,
  "7d": 604800,
  "30d": 2592000,
};

export class PlaygroundSessionService {
  constructor(private redis: Redis) {}

  async save(session: PlaygroundSession, ttl?: string): Promise<void> {
    const key = SESSION_PREFIX + session.id;
    const ttlSeconds = ttl ? (TTL_MAP[ttl] ?? DEFAULT_TTL_SECONDS) : DEFAULT_TTL_SECONDS;

    session.updated_at = new Date().toISOString();
    if (!session.expires_at) {
      session.expires_at = new Date(Date.now() + ttlSeconds * 1000).toISOString();
    }

    await this.redis.set(key, JSON.stringify(session), "EX", ttlSeconds);
  }

  async load(sessionId: string): Promise<PlaygroundSession | null> {
    const key = SESSION_PREFIX + sessionId;
    const data = await this.redis.get(key);
    if (!data) return null;

    try {
      return JSON.parse(data) as PlaygroundSession;
    } catch {
      return null;
    }
  }

  async delete(sessionId: string): Promise<boolean> {
    const key = SESSION_PREFIX + sessionId;
    const result = await this.redis.del(key);
    return result > 0;
  }
}
