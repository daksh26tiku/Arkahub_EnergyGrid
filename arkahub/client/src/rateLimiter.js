/**
 * Rate Limiter module
 * Ensures requests are spaced at least 1 second apart
 */
const config = require('./config');

class RateLimiter {
    constructor() {
        this.lastRequestTime = 0;
    }

    /**
     * Wait until it's safe to make the next request
     * Ensures at least REQUEST_INTERVAL_MS between requests
     * 
     * @returns {Promise<void>}
     */
    async waitForNextSlot() {
        const now = Date.now();
        const timeSinceLastRequest = now - this.lastRequestTime;
        const waitTime = Math.max(0, config.REQUEST_INTERVAL_MS - timeSinceLastRequest);

        if (waitTime > 0) {
            await this.sleep(waitTime);
        }

        this.lastRequestTime = Date.now();
    }

    /**
     * Sleep for specified milliseconds
     * @param {number} ms - Milliseconds to sleep
     * @returns {Promise<void>}
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = { RateLimiter };
