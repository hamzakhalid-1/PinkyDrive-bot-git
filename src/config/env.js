const DEFAULT_ADMIN_NUMBERS = ['923295263047@c.us', '923039285231@c.us'];

function normalizeAdminNumber(value) {
    const trimmed = String(value || '').trim();

    if (!trimmed) {
        return null;
    }

    if (trimmed.endsWith('@c.us')) {
        return trimmed;
    }

    const digits = trimmed.replace(/\D/g, '');
    return digits ? `${digits}@c.us` : null;
}

function parseAdminNumbers(rawValue) {
    if (!rawValue) {
        return DEFAULT_ADMIN_NUMBERS;
    }

    const parsed = String(rawValue)
        .split(',')
        .map(normalizeAdminNumber)
        .filter(Boolean);

    return parsed.length > 0 ? parsed : DEFAULT_ADMIN_NUMBERS;
}

function loadEnv() {
    return {
        adminNumbers: parseAdminNumbers(process.env.ADMIN_NUMBERS),
        aiProvider: String(process.env.AI_PROVIDER || 'auto').trim().toLowerCase(),
        chromePath: process.env.CHROME_PATH || null,
        clientId: process.env.WHATSAPP_CLIENT_ID || 'pinkydrive-bot',
        geminiApiKey: process.env.GEMINI_API_KEY || '',
        geminiModel: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
        googleSheetUrl: process.env.GOOGLE_SHEET_URL || '',
        groqApiKey: process.env.GROQ_API_KEY || '',
        groqModel: process.env.GROQ_MODEL || 'llama-3.1-8b-instant',
        statePersistenceEnabled: String(process.env.STATE_PERSISTENCE_ENABLED || 'false').trim().toLowerCase() === 'true'
    };
}

module.exports = {
    DEFAULT_ADMIN_NUMBERS,
    loadEnv
};
