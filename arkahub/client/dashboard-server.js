/**
 * Dashboard Server
 * Serves the dashboard UI and provides API endpoints for triggering aggregation
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { Aggregator } = require('./src/aggregator');

const PORT = 8080;

const server = http.createServer(async (req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    // Serve dashboard HTML
    if (req.url === '/' || req.url === '/index.html') {
        const htmlPath = path.join(__dirname, 'dashboard.html');
        try {
            const html = fs.readFileSync(htmlPath, 'utf-8');
            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end(html);
        } catch (error) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Failed to load dashboard' }));
        }
        return;
    }

    // API: Get last aggregation report
    if (req.url === '/api/report' && req.method === 'GET') {
        const reportPath = path.join(__dirname, 'aggregation_report.json');
        try {
            if (fs.existsSync(reportPath)) {
                const report = fs.readFileSync(reportPath, 'utf-8');
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(report);
            } else {
                res.writeHead(404, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'No report found. Run aggregation first.' }));
            }
        } catch (error) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: error.message }));
        }
        return;
    }

    // API: Run aggregation
    if (req.url === '/api/aggregate' && req.method === 'POST') {
        res.writeHead(200, { 'Content-Type': 'application/json' });

        try {
            const aggregator = new Aggregator();
            const report = await aggregator.fetchAll();

            // Save report
            const reportPath = path.join(__dirname, 'aggregation_report.json');
            fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

            res.end(JSON.stringify(report));
        } catch (error) {
            res.end(JSON.stringify({ error: error.message }));
        }
        return;
    }

    // 404 for other routes
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, () => {
    console.log(`🖥️  Dashboard running at http://localhost:${PORT}`);
    console.log(`   API Endpoints:`);
    console.log(`   - GET  /api/report    - Get last aggregation report`);
    console.log(`   - POST /api/aggregate - Run new aggregation`);
});
