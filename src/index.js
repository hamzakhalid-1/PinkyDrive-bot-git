require('dotenv').config();

const { createApp } = require('./app');
const { loadEnv } = require('./config/env');

async function main() {
    const env = loadEnv();
    const app = createApp({ env });
    await app.start();
}

main().catch(error => {
    console.error('[Fatal Startup Error]:', error);
});
