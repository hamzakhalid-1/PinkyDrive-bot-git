const { ALLOWED_INTENTS, MALE_NAME_HINTS } = require('../../config/constants');
const {
    normalizeText,
    sanitizeReply,
    toSafeSeats,
    toSafeString
} = require('../../utils/text');
const { isWithinServiceArea } = require('./geofencing');

function isLikelyMaleName(name) {
    const firstName = normalizeText(name).split(/\s+/)[0];
    return MALE_NAME_HINTS.has(firstName);
}

function getMissingBookingFields(rideData) {
    const requiredFields = ['name', 'origin', 'destination', 'time', 'seats'];
    return requiredFields.filter(fieldName => !rideData[fieldName]);
}

function buildMissingFieldsReply(missingFields) {
    const labels = {
        destination: 'drop-off location',
        name: 'name',
        origin: 'pickup location',
        seats: 'number of seats',
        time: 'pickup time'
    };

    const fields = missingFields.map(field => labels[field] || field).join(', ');
    return `To confirm your ride, please share: ${fields}.`;
}

function inferConversationStage(rideData) {
    if (rideData.intent !== 'booking') {
        return 'idle';
    }

    return getMissingBookingFields(rideData).length > 0 ? 'booking_in_progress' : 'booking_complete';
}

function normalizeAndValidateModelOutput(parsedData) {
    const normalizedIntent = normalizeText(parsedData?.intent);
    const intent = ALLOWED_INTENTS.has(normalizedIntent) ? normalizedIntent : 'chat';

    const result = {
        destination: toSafeString(parsedData?.destination),
        intent,
        name: toSafeString(parsedData?.name),
        origin: toSafeString(parsedData?.origin),
        reply: sanitizeReply(parsedData?.reply),
        seats: toSafeSeats(parsedData?.seats),
        time: toSafeString(parsedData?.time)
    };

    if ((result.intent === 'booking' || result.intent === 'cancel') && result.name && isLikelyMaleName(result.name)) {
        result.intent = 'chat';
        result.reply = 'Pinky-Drive is strictly for ladies only, so I cannot proceed with this request.';
        return result;
    }

    if (result.intent === 'booking' || result.intent === 'cancel') {
        const places = [result.origin, result.destination].filter(Boolean);

        if (places.length > 0 && places.some(place => !isWithinServiceArea(place))) {
            result.intent = 'chat';
            result.reply =
                'We currently operate only in the Peshawar University Corridor and nearby approved campus areas.';
            return result;
        }
    }

    if (result.intent === 'booking') {
        const missingFields = getMissingBookingFields(result);

        if (missingFields.length > 0) {
            result.reply = buildMissingFieldsReply(missingFields);
        }
    }

    return result;
}

module.exports = {
    buildMissingFieldsReply,
    getMissingBookingFields,
    inferConversationStage,
    normalizeAndValidateModelOutput
};
