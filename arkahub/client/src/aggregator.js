/**
 * Aggregator module
 * Orchestrates fetching all devices and aggregating results
 */
const config = require('./config');
const { ApiClient } = require('./apiClient');

class Aggregator {
    constructor() {
        this.apiClient = new ApiClient();
    }

    /**
     * Generate list of serial numbers (SN-000 to SN-499)
     * @returns {string[]}
     */
    generateSerialNumbers() {
        const serialNumbers = [];
        for (let i = 0; i < config.TOTAL_DEVICES; i++) {
            serialNumbers.push(`SN-${String(i).padStart(3, '0')}`);
        }
        return serialNumbers;
    }

    /**
     * Split array into batches of specified size
     * @param {Array} array - Array to split
     * @param {number} batchSize - Maximum items per batch
     * @returns {Array[]}
     */
    createBatches(array, batchSize) {
        const batches = [];
        for (let i = 0; i < array.length; i += batchSize) {
            batches.push(array.slice(i, i + batchSize));
        }
        return batches;
    }

    /**
     * Fetch data for all devices and aggregate results
     * @returns {Promise<Object>} - Aggregated report
     */
    async fetchAll() {
        const startTime = Date.now();
        const serialNumbers = this.generateSerialNumbers();
        const batches = this.createBatches(serialNumbers, config.MAX_BATCH_SIZE);

        console.log(`\n📊 EnergyGrid Data Aggregator`);
        console.log(`${'─'.repeat(50)}`);
        console.log(`Total devices: ${serialNumbers.length}`);
        console.log(`Batch size: ${config.MAX_BATCH_SIZE}`);
        console.log(`Total batches: ${batches.length}`);
        console.log(`Estimated time: ~${batches.length} seconds\n`);

        const allDevices = [];
        const stats = {
            totalDevices: 0,
            onlineCount: 0,
            offlineCount: 0,
            totalPower: 0,
            successfulBatches: 0,
            failedBatches: 0,
        };

        for (let i = 0; i < batches.length; i++) {
            const batch = batches[i];
            const progress = Math.round(((i + 1) / batches.length) * 100);

            process.stdout.write(`\r  Processing batch ${i + 1}/${batches.length} (${progress}%)`);

            try {
                const response = await this.apiClient.fetchDevices(batch);

                if (response.data && Array.isArray(response.data)) {
                    allDevices.push(...response.data);
                    stats.successfulBatches++;

                    // Update stats
                    for (const device of response.data) {
                        stats.totalDevices++;
                        if (device.status === 'Online') {
                            stats.onlineCount++;
                        } else {
                            stats.offlineCount++;
                        }
                        // Parse power value (e.g., "3.45 kW" -> 3.45)
                        const powerValue = parseFloat(device.power);
                        if (!isNaN(powerValue)) {
                            stats.totalPower += powerValue;
                        }
                    }
                }
            } catch (error) {
                console.log(`\n  ❌ Batch ${i + 1} failed: ${error.message}`);
                stats.failedBatches++;
            }
        }

        const endTime = Date.now();
        const duration = ((endTime - startTime) / 1000).toFixed(2);

        console.log(`\n\n✅ Aggregation Complete!`);
        console.log(`${'─'.repeat(50)}`);

        // Build final report
        const report = {
            summary: {
                totalDevicesFetched: stats.totalDevices,
                onlineDevices: stats.onlineCount,
                offlineDevices: stats.offlineCount,
                totalPowerOutput: `${stats.totalPower.toFixed(2)} kW`,
                averagePowerPerDevice: `${(stats.totalPower / stats.totalDevices).toFixed(2)} kW`,
                successfulBatches: stats.successfulBatches,
                failedBatches: stats.failedBatches,
                executionTimeSeconds: parseFloat(duration),
            },
            devices: allDevices,
        };

        // Print summary
        console.log(`📈 Summary:`);
        console.log(`   Total Devices Fetched: ${report.summary.totalDevicesFetched}`);
        console.log(`   Online: ${report.summary.onlineDevices}`);
        console.log(`   Offline: ${report.summary.offlineDevices}`);
        console.log(`   Total Power Output: ${report.summary.totalPowerOutput}`);
        console.log(`   Avg Power/Device: ${report.summary.averagePowerPerDevice}`);
        console.log(`   Successful Batches: ${report.summary.successfulBatches}/${batches.length}`);
        console.log(`   Execution Time: ${duration}s`);

        return report;
    }
}

module.exports = { Aggregator };
