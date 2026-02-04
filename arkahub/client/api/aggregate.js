/**
 * Vercel Serverless Function - Run Aggregation
 * Calls the Render-deployed EnergyGrid API with proper rate limiting
 */
const https = require('https');
const crypto = require('crypto');

// Configuration from environment variables
const API_URL = process.env.ENERGYGRID_API_URL || 'https://arkahub-energygrid.onrender.com';
const SECRET_TOKEN = process.env.ENERGYGRID_TOKEN || 'interview_token_123';
const API_ENDPOINT = '/device/real/query';

module.exports = async (req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        console.log('Starting aggregation to:', API_URL);
        const report = await runAggregation();
        res.status(200).json(report);
    } catch (error) {
        console.error('Aggregation error:', error.message);
        res.status(500).json({ error: error.message });
    }
};

// Generate MD5 signature
function generateSignature(url, timestamp) {
    return crypto.createHash('md5').update(url + SECRET_TOKEN + timestamp).digest('hex');
}

// Make a single batch request
function fetchBatch(snList) {
    return new Promise((resolve, reject) => {
        const timestamp = Date.now().toString();
        const signature = generateSignature(API_ENDPOINT, timestamp);
        const body = JSON.stringify({ sn_list: snList });

        const url = new URL(API_URL);
        const isHttps = url.protocol === 'https:';
        const httpModule = isHttps ? https : require('http');

        const options = {
            hostname: url.hostname,
            port: url.port || (isHttps ? 443 : 80),
            path: API_ENDPOINT,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(body),
                'timestamp': timestamp,
                'signature': signature,
            },
        };

        const req = httpModule.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    if (res.statusCode === 200) {
                        resolve(parsed);
                    } else {
                        reject(new Error(parsed.error || `HTTP ${res.statusCode}`));
                    }
                } catch (e) {
                    reject(new Error(`Parse error: ${e.message}`));
                }
            });
        });

        req.on('error', reject);
        req.write(body);
        req.end();
    });
}

// Sleep helper
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Run full aggregation
async function runAggregation() {
    // Generate 500 serial numbers
    const serialNumbers = [];
    for (let i = 0; i < 500; i++) {
        serialNumbers.push(`SN-${String(i).padStart(3, '0')}`);
    }

    // Split into batches of 10
    const batches = [];
    for (let i = 0; i < serialNumbers.length; i += 10) {
        batches.push(serialNumbers.slice(i, i + 10));
    }

    const startTime = Date.now();
    const allDevices = [];
    let onlineCount = 0;
    let offlineCount = 0;
    let totalPower = 0;
    let successfulBatches = 0;
    let failedBatches = 0;

    // Process batches with 1 second delay
    for (let i = 0; i < batches.length; i++) {
        try {
            const response = await fetchBatch(batches[i]);

            if (response.data) {
                allDevices.push(...response.data);
                successfulBatches++;

                for (const device of response.data) {
                    if (device.status === 'Online') onlineCount++;
                    else offlineCount++;
                    const power = parseFloat(device.power);
                    if (!isNaN(power)) totalPower += power;
                }
            }
        } catch (error) {
            console.log(`Batch ${i + 1} failed:`, error.message);
            failedBatches++;

            // If rate limited, wait longer
            if (error.message.includes('429')) {
                await sleep(2000);
            }
        }

        // Rate limit: wait 1 second between requests
        if (i < batches.length - 1) {
            await sleep(1000);
        }
    }

    const executionTime = (Date.now() - startTime) / 1000;

    return {
        summary: {
            totalDevicesFetched: allDevices.length,
            onlineDevices: onlineCount,
            offlineDevices: offlineCount,
            totalPowerOutput: `${totalPower.toFixed(2)} kW`,
            averagePowerPerDevice: `${(totalPower / allDevices.length || 0).toFixed(2)} kW`,
            successfulBatches: successfulBatches,
            failedBatches: failedBatches,
            executionTimeSeconds: executionTime
        },
        devices: allDevices
    };
}
