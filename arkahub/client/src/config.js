/**
 * Configuration constants for the EnergyGrid client
 */
module.exports = {
    // API Configuration
    API_HOST: 'localhost',
    API_PORT: 3000,
    API_ENDPOINT: '/device/real/query',

    // Authentication
    SECRET_TOKEN: 'interview_token_123',

    // Rate Limiting
    REQUEST_INTERVAL_MS: 1000, // 1 request per second

    // Batching
    MAX_BATCH_SIZE: 10,

    // Device Configuration
    TOTAL_DEVICES: 500,

    // Retry Configuration
    MAX_RETRIES: 3,
    INITIAL_RETRY_DELAY_MS: 2000,
};
