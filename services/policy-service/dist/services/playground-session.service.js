"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlaygroundSessionService = void 0;
const SESSION_PREFIX = "playground:session:";
// Default TTL: 24 hours
const DEFAULT_TTL_SECONDS = 86400;
const TTL_MAP = {
    "1h": 3600,
    "24h": 86400,
    "7d": 604800,
    "30d": 2592000,
};
class PlaygroundSessionService {
    redis;
    constructor(redis) {
        this.redis = redis;
    }
    async save(session, ttl) {
        const key = SESSION_PREFIX + session.id;
        const ttlSeconds = ttl ? (TTL_MAP[ttl] ?? DEFAULT_TTL_SECONDS) : DEFAULT_TTL_SECONDS;
        session.updated_at = new Date().toISOString();
        if (!session.expires_at) {
            session.expires_at = new Date(Date.now() + ttlSeconds * 1000).toISOString();
        }
        await this.redis.set(key, JSON.stringify(session), "EX", ttlSeconds);
    }
    async load(sessionId) {
        const key = SESSION_PREFIX + sessionId;
        const data = await this.redis.get(key);
        if (!data)
            return null;
        try {
            return JSON.parse(data);
        }
        catch {
            return null;
        }
    }
    async delete(sessionId) {
        const key = SESSION_PREFIX + sessionId;
        const result = await this.redis.del(key);
        return result > 0;
    }
}
exports.PlaygroundSessionService = PlaygroundSessionService;
