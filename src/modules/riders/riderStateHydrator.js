const { MAX_SESSION_MESSAGES } = require('../../config/constants');

function normalizeStoredSession(session) {
    if (!Array.isArray(session)) {
        return [];
    }

    const normalized = session
        .filter(message => message && typeof message === 'object')
        .map(message => ({
            content: String(message.content || '').trim(),
            role: message.role === 'assistant' ? 'assistant' : 'user'
        }))
        .filter(message => message.content.length > 0);

    return normalized.slice(-MAX_SESSION_MESSAGES);
}

function buildHydratedState(storedState) {
    if (!storedState || typeof storedState !== 'object') {
        return null;
    }

    return {
        ...storedState,
        session: normalizeStoredSession(storedState.session)
    };
}

module.exports = {
    buildHydratedState,
    normalizeStoredSession
};
