# EnergyGrid Data Aggregator Client

A Node.js client application that fetches real-time telemetry from 500 solar inverters via the EnergyGrid API.

## Prerequisites

- Node.js v14 or higher
- EnergyGrid Mock API running on port 3000

## Setup and Run

### 1. Start the Mock API Server

```bash
cd ../
npm install
npm start
```

Verify you see: `⚡ EnergyGrid Mock API running on port 3000`

### 2. Run the Client

```bash
# From this directory (client/)
node index.js
```

Or use npm:
```bash
npm start
```

### 3. Run the Dashboard (Optional)

For a visual interface with real-time monitoring:

```bash
node dashboard-server.js
```

Open http://localhost:8080 in your browser.

**Dashboard Features:**
- Real-time stats (online/offline devices, power output)
- Device grid with status indicators
- Filter devices by status
- Trigger new aggregation from the UI

## Approach

### Rate Limiting Strategy

The client implements a **sequential request queue** with strict 1-second spacing:

1. **RateLimiter class** tracks the timestamp of the last request
2. Before each request, it calculates remaining wait time
3. Uses `setTimeout` to ensure minimum 1000ms gap between requests

This guarantees compliance with the 1 req/sec limit without relying on external libraries.

### Batching Strategy

- 500 devices split into **50 batches of 10** each
- Batches processed sequentially (to respect rate limit)
- Each batch sends exactly 10 serial numbers per request

### Signature Generation

Every request includes:
- `timestamp` header: Current time in milliseconds
- `signature` header: `MD5(URL + Token + timestamp)`

Uses Node.js built-in `crypto` module for MD5 hashing.

### Error Handling

- **429 Too Many Requests**: Exponential backoff retry (2s, 4s, 8s)
- **Network errors**: Same retry strategy with max 3 attempts
- **Graceful degradation**: Failed batches are logged, others continue

## Project Structure

```
client/
├── index.js           # Entry point
├── package.json       # Project config (no external deps)
├── README.md          # This file
└── src/
    ├── config.js      # Configuration constants
    ├── signature.js   # MD5 signature generation
    ├── rateLimiter.js # Request throttling
    ├── apiClient.js   # HTTP client with retries
    └── aggregator.js  # Orchestration & reporting
```

## Output

The client produces:
1. **Console output**: Progress bar and summary statistics
2. **JSON report**: `aggregation_report.json` with all device data

## Assumptions

1. Serial numbers follow pattern `SN-000` through `SN-499`
2. Mock server is running on `localhost:3000`
3. Token `interview_token_123` is valid and constant
4. Network latency is minimal (local environment)
