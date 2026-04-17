const { Client, LocalAuth } = require('whatsapp-web.js');

const { resolveChromeExecutablePath } = require('../../utils/chrome');

function createWhatsAppClient({ env }) {
    const executablePath = resolveChromeExecutablePath(env.chromePath);

    return new Client({
        authStrategy: new LocalAuth({ clientId: env.clientId }),
        puppeteer: {
            args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
            executablePath,
            headless: true
        }
    });
}

module.exports = {
    createWhatsAppClient
};
