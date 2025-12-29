import crypto from 'crypto';

/**
 * Simple in-memory nonce store for SIWE authentication
 * In production, consider using Redis for distributed systems
 */
class NonceStore {
    private nonces: Map<string, { expiresAt: number }> = new Map();
    private readonly NONCE_EXPIRY = 5 * 60 * 1000; // 5 minutes

    /**
     * Generate and store a new nonce
     */
    generate(): string {
        this.cleanup(); // Clean expired nonces

        const nonce = crypto.randomBytes(16).toString('hex');
        const expiresAt = Date.now() + this.NONCE_EXPIRY;

        this.nonces.set(nonce, { expiresAt });
        return nonce;
    }

    /**
     * Validate and consume a nonce (one-time use)
     */
    validateAndConsume(nonce: string): boolean {
        const record = this.nonces.get(nonce);

        if (!record) {
            return false; // Nonce not found
        }

        if (Date.now() > record.expiresAt) {
            this.nonces.delete(nonce);
            return false; // Nonce expired
        }

        // Consume the nonce (delete it so it can't be reused)
        this.nonces.delete(nonce);
        return true;
    }

    /**
     * Clean up expired nonces
     */
    private cleanup(): void {
        const now = Date.now();
        for (const [nonce, record] of this.nonces.entries()) {
            if (now > record.expiresAt) {
                this.nonces.delete(nonce);
            }
        }
    }
}

export const nonceStore = new NonceStore();
