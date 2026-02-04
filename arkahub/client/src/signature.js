/**
 * Signature generation module
 * Creates MD5 signatures for API authentication
 */
const crypto = require('crypto');
const config = require('./config');

/**
 * Generate MD5 signature for API request
 * Formula: MD5(URL + Token + Timestamp)
 * 
 * @param {string} url - The API endpoint URL
 * @param {number} timestamp - Current timestamp in milliseconds
 * @returns {string} - Hex-encoded MD5 signature
 */
function generateSignature(url, timestamp) {
    const data = url + config.SECRET_TOKEN + timestamp;
    return crypto.createHash('md5').update(data).digest('hex');
}

module.exports = { generateSignature };
