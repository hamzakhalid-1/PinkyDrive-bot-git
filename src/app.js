const qrcode = require('qrcode-terminal');

const { MAX_INIT_RETRIES, INIT_RETRY_DELAY_MS } = require('./config/constants');
const { createMessageQueue } = require('./core/messageQueue');
const { createWhatsAppClient } = require('./lib/whatsapp/createClient');
const { createRidersModule } = require('./modules/riders/ridersModule');
const { createAiService } = require('./services/ai/createAiService');
const { createSheetsService } = require('./services/sheets/sheetsService');
const { createRiderStateRepository } = require('./services/state/riderStateRepository');
const { createVerificationRequestRepository } = require('./services/verification/verificationRequestRepository');

function createApp({ env }) {
    const client = createWhatsAppClient({ env });
    const aiService = createAiService({ env });
    const sheetsService = createSheetsService({ env });
    const riderStateRepository = createRiderStateRepository({ sheetsService });
    const verificationRequestRepository = createVerificationRequestRepository({ sheetsService });
    const ridersModule = createRidersModule({
        adminNumbers: env.adminNumbers,
        aiService,
        client,
        riderStateRepository,
        sheetsService,
        verificationRequestRepository
    });
    const messageQueue = createMessageQueue({
        handler: ridersModule.handleIncomingMessage
    });

    let initAttempts = 0;

    client.on('qr', qr => {
        qrcode.generate(qr, { small: true });
        console.log('\nSCAN THIS QR CODE WITH YOUR PINKY-DRIVE TEST PHONE.');
    });

    client.on('ready', () => {
        console.log(`\nPinky-Drive Bot is online. AI provider: ${aiService.providerName}.`);
        ridersModule.processRecentUnreadMessages({
            enqueueMessage: messageQueue.enqueue
        }).catch(error => {
            console.error('[Startup Catch-up Error]:', error);
        });
    });

    client.on('message', messageQueue.enqueue);

    client.on('auth_failure', message => {
        console.error('[Auth Failure]:', message);
    });

    client.on('disconnected', reason => {
        console.error('[WhatsApp Disconnected]:', reason);
    });

    registerProcessHandlers();

    async function initializeClient() {
        try {
            initAttempts += 1;
            console.log(`[Startup] Initializing WhatsApp client (attempt ${initAttempts})`);
            await client.initialize();
        } catch (error) {
            console.error('[Startup Error] client.initialize failed:', error);

            if (initAttempts < MAX_INIT_RETRIES) {
                console.log(`[Startup] Retrying in ${INIT_RETRY_DELAY_MS / 1000}s...`);
                setTimeout(() => {
                    initializeClient().catch(retryError => {
                        console.error('[Startup Retry Error]:', retryError);
                    });
                }, INIT_RETRY_DELAY_MS);
                return;
            }

            console.error('[Startup] Max initialize retries reached. Waiting for PM2 restart policy.');
        }
    }

    return {
        start: initializeClient
    };
}

function registerProcessHandlers() {
    process.on('unhandledRejection', (reason, promise) => {
        console.log('Unhandled Rejection at: Promise', promise, 'reason:', reason);
    });

    process.on('uncaughtException', error => {
        console.log('Uncaught Exception thrown', error);
    });
}

module.exports = {
    createApp
};
