/**
 * In-Memory Token Blacklist Store
 * Tracks revoked JWTs (e.g., on user logout) until their natural expiration timestamp.
 */
class TokenBlacklist {
  constructor() {
    this.revokedTokens = new Map();
  }

  /**
   * Add a token to the blacklist with its expiration epoch (in seconds)
   */
  add(token, expSeconds) {
    if (!token) return;
    const expiresAtMs = expSeconds ? expSeconds * 1000 : Date.now() + 60 * 60 * 1000;
    this.revokedTokens.set(token, expiresAtMs);
    this.cleanup();
  }

  /**
   * Check whether a token has been revoked
   */
  isBlacklisted(token) {
    if (!token || !this.revokedTokens.has(token)) {
      return false;
    }

    const expiresAtMs = this.revokedTokens.get(token);
    if (Date.now() > expiresAtMs) {
      this.revokedTokens.delete(token);
      return false;
    }

    return true;
  }

  /**
   * Remove expired entries to prevent unbounded memory growth
   */
  cleanup() {
    const now = Date.now();
    for (const [token, expiresAtMs] of this.revokedTokens.entries()) {
      if (now > expiresAtMs) {
        this.revokedTokens.delete(token);
      }
    }
  }

  clear() {
    this.revokedTokens.clear();
  }

  size() {
    this.cleanup();
    return this.revokedTokens.size;
  }
}

export const tokenBlacklist = new TokenBlacklist();
export default tokenBlacklist;

