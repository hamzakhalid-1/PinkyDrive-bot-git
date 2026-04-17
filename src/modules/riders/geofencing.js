const {
    BLOCKED_AREA_HINTS,
    CORRIDOR_HUBS,
    KNOWN_PLACE_COORDINATES
} = require('../../config/constants');
const { normalizeText } = require('../../utils/text');

function haversineKm(lat1, lng1, lat2, lng2) {
    const toRadians = degrees => (degrees * Math.PI) / 180;
    const earthRadiusKm = 6371;
    const dLat = toRadians(lat2 - lat1);
    const dLng = toRadians(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return earthRadiusKm * c;
}

function findKnownPlace(text) {
    const normalized = normalizeText(text);

    if (!normalized) {
        return null;
    }

    return (
        KNOWN_PLACE_COORDINATES.find(place =>
            place.aliases.some(alias => normalized.includes(alias))
        ) || null
    );
}

function isWithinServiceArea(text) {
    const normalized = normalizeText(text);

    if (!normalized) {
        return false;
    }

    if (BLOCKED_AREA_HINTS.some(blockedArea => normalized.includes(blockedArea))) {
        return false;
    }

    const place = findKnownPlace(normalized);

    if (!place) {
        return false;
    }

    return CORRIDOR_HUBS.some(hub => haversineKm(place.lat, place.lng, hub.lat, hub.lng) <= hub.radiusKm);
}

module.exports = {
    findKnownPlace,
    haversineKm,
    isWithinServiceArea
};
