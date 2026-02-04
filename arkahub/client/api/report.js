/**
 * Vercel Serverless Function - Get Report
 * API endpoint to fetch the last aggregation report
 */
const fs = require('fs');
const path = require('path');

module.exports = async (req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        // In production, you'd fetch from a database or external storage
        // For demo, return sample data structure
        const sampleReport = {
            summary: {
                totalDevicesFetched: 500,
                onlineDevices: 450,
                offlineDevices: 50,
                totalPowerOutput: "1250.00 kW",
                averagePowerPerDevice: "2.50 kW",
                successfulBatches: 50,
                failedBatches: 0,
                executionTimeSeconds: 50.0,
                note: "This is demo data. Connect to your API for real data."
            },
            devices: generateSampleDevices()
        };

        res.status(200).json(sampleReport);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

function generateSampleDevices() {
    const devices = [];
    for (let i = 0; i < 500; i++) {
        devices.push({
            sn: `SN-${String(i).padStart(3, '0')}`,
            power: `${(Math.random() * 5).toFixed(2)} kW`,
            status: Math.random() > 0.1 ? 'Online' : 'Offline',
            last_updated: new Date().toISOString()
        });
    }
    return devices;
}
