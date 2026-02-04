/**
 * API Client module
 * Handles HTTP requests to the EnergyGrid API with signature auth and retry logic
 */
const http = require('http');
const config = require('./config');
const { generateSignature } = require('./signature');
const { RateLimiter } = require('./rateLimiter');

class ApiClient {
    constructor() {
        this.rateLimiter = new RateLimiter();
    }

    /**
     * Make a POST request to fetch device data
     * Includes rate limiting, signature generation, and retry logic
     * 
     * @param {string[]} snList - Array of serial numbers (max 10)
     * @returns {Promise<Object>} - API response data
     */
    async fetchDevices(snList) {
        if (snList.length > config.MAX_BATCH_SIZE) {
            throw new Error(`Batch size ${snList.length} exceeds limit of ${config.MAX_BATCH_SIZE}`);
        }

        let lastError;

        for (let attempt = 0; attempt <= config.MAX_RETRIES; attempt++) {
            try {
                // Wait for rate limit slot
                await this.rateLimiter.waitForNextSlot();

                // Make the request
                const result = await this.makeRequest(snList);
                return result;

            } catch (error) {
                lastError = error;

                // If rate limited (429), wait longer before retry
                if (error.statusCode === 429 && attempt < config.MAX_RETRIES) {
                    const delay = config.INITIAL_RETRY_DELAY_MS * Math.pow(2, attempt);
                    console.log(`  ⚠ Rate limited. Retrying in ${delay}ms... (attempt ${attempt + 1}/${config.MAX_RETRIES})`);
                    await this.rateLimiter.sleep(delay);
                    continue;
                }

                // For other errors, also retry with backoff
                if (attempt < config.MAX_RETRIES) {
                    const delay = config.INITIAL_RETRY_DELAY_MS * Math.pow(2, attempt);
                    console.log(`  ⚠ Error: ${error.message}. Retrying in ${delay}ms... (attempt ${attempt + 1}/${config.MAX_RETRIES})`);
                    await this.rateLimiter.sleep(delay);
                    continue;
                }
            }
        }

        throw lastError;
    }

    /**
     * Make the actual HTTP request
     * @private
     */
    makeRequest(snList) {
        return new Promise((resolve, reject) => {
            const timestamp = Date.now().toString();
            const signature = generateSignature(config.API_ENDPOINT, timestamp);
            const body = JSON.stringify({ sn_list: snList });

            const options = {
                hostname: config.API_HOST,
                port: config.API_PORT,
                path: config.API_ENDPOINT,
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(body),
                    'timestamp': timestamp,
                    'signature': signature,
                },
            };

            const req = http.request(options, (res) => {
                let data = '';

                res.on('data', chunk => {
                    data += chunk;
                });

                res.on('end', () => {
                    try {
                        const parsed = JSON.parse(data);

                        if (res.statusCode === 200) {
                            resolve(parsed);
                        } else {
                            const error = new Error(parsed.error || `HTTP ${res.statusCode}`);
                            error.statusCode = res.statusCode;
                            reject(error);
                        }
                    } catch (e) {
                        reject(new Error(`Failed to parse response: ${e.message}`));
                    }
                });
            });

            req.on('error', (error) => {
                reject(error);
            });

            req.write(body);
            req.end();
        });
    }
}

module.exports = { ApiClient };
