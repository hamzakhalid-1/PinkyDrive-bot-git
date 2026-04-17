const { MAX_REPLY_LENGTH } = require('../config/constants');

function normalizeText(value) {
    return String(value || '').trim().toLowerCase();
}

function toSafeString(value) {
    if (typeof value !== 'string') {
        return null;
    }

    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
}

function toSafeSeats(value) {
    const seats = Number(value);

    if (!Number.isInteger(seats) || seats <= 0 || seats > 6) {
        return null;
    }

    return seats;
}

function sanitizeReply(rawReply) {
    let reply = String(rawReply || '').trim();

    if (!reply) {
        return 'Thanks for your message. Please share your pickup, drop-off, time, seats, and name so I can help with your ride.';
    }

    reply = reply.replace(/\b(i am|i'm)\s+(an\s+)?assistant\b/gi, 'I');
    reply = reply.replace(/\s{2,}/g, ' ').trim();

    if (reply.length > MAX_REPLY_LENGTH) {
        reply = `${reply.slice(0, MAX_REPLY_LENGTH - 3).trim()}...`;
    }

    return reply;
}

module.exports = {
    normalizeText,
    sanitizeReply,
    toSafeSeats,
    toSafeString
};
