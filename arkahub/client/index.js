/**
 * EnergyGrid Data Aggregator Client
 * Entry point for fetching telemetry from 500 solar inverters
 */
const { Aggregator } = require('./src/aggregator');

async function main() {
    console.log('═'.repeat(50));
    console.log('    ⚡ EnergyGrid Data Aggregator Client ⚡');
    console.log('═'.repeat(50));

    const aggregator = new Aggregator();

    try {
        const report = await aggregator.fetchAll();

        // Optionally save report to file
        const fs = require('fs');
        const reportPath = './aggregation_report.json';
        fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
        console.log(`\n📁 Full report saved to: ${reportPath}`);

    } catch (error) {
        console.error('\n❌ Fatal Error:', error.message);
        process.exit(1);
    }
}

main();
