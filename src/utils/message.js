const { RECENT_MESSAGE_WINDOW_SECONDS } = require('../config/constants');

function isRecentMessage(message) {
    const nowSeconds = Math.floor(Date.now() / 1000);
    const messageTimestamp = Number(message?.timestamp || 0);
    return messageTimestamp > 0 && nowSeconds - messageTimestamp <= RECENT_MESSAGE_WINDOW_SECONDS;
}

function getMessageId(message) {
    return message?.id?._serialized || null;
}

function isGroupMessage(message) {
    const from = String(message?.from || '');
    return Boolean(message?.isGroupMsg) || from.endsWith('@g.us');
}

function isMediaMessage(message) {
    return Boolean(message?.hasMedia) || ['image', 'ptt', 'audio', 'voice', 'document', 'video'].includes(message?.type);
}

function getCleanNumber(userPhone) {
    return String(userPhone || '').split('@')[0];
}

module.exports = {
    getCleanNumber,
    getMessageId,
    isGroupMessage,
    isMediaMessage,
    isRecentMessage
};
