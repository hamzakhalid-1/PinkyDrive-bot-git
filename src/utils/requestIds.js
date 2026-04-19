function createVerificationRequestId(phoneHash) {
    const hashSuffix = String(phoneHash || '').slice(0, 8) || 'unknown';
    return `VR-${Date.now()}-${hashSuffix}`;
}

module.exports = {
    createVerificationRequestId
};
