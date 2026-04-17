const crypto = require('crypto');

function hashPhoneIdentity(phoneValue) {
    return crypto
        .createHash('sha256')
        .update(String(phoneValue || '').trim())
        .digest('hex');
}

module.exports = {
    hashPhoneIdentity
};
