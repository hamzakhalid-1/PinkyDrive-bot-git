const { getCleanNumber } = require('../../utils/message');
const { hashPhoneIdentity } = require('../../utils/phoneIdentity');

function createRiderStateRepository({ sheetsService }) {
    function buildIdentity(userPhone) {
        const cleanNumber = getCleanNumber(userPhone);

        return {
            cleanNumber,
            phone: `="${cleanNumber}"`,
            phoneHash: hashPhoneIdentity(cleanNumber)
        };
    }

    return {
        async loadByPhone(userPhone) {
            if (!sheetsService.isStatePersistenceEnabled()) {
                return null;
            }

            const identity = buildIdentity(userPhone);
            return sheetsService.loadRiderState(identity);
        },
        async saveSnapshot(userPhone, snapshot) {
            if (!sheetsService.isStatePersistenceEnabled()) {
                return false;
            }

            const identity = buildIdentity(userPhone);

            return sheetsService.saveRiderState({
                ...snapshot,
                ...identity
            });
        }
    };
}

module.exports = {
    createRiderStateRepository
};
