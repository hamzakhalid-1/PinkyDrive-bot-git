function createSheetsService({ env }) {
    async function post(payload, options = {}) {
        if (!env.googleSheetUrl) {
            return options.parseJson ? null : false;
        }

        const response = await fetch(env.googleSheetUrl, {
            body: JSON.stringify(payload),
            headers: {
                'Content-Type': 'application/json'
            },
            method: 'POST'
        });

        if (!response.ok) {
            throw new Error(`Google Sheets webhook returned ${response.status}.`);
        }

        const responseText = await response.text();

        if (!options.parseJson) {
            return responseText || true;
        }

        if (!responseText.trim()) {
            return null;
        }

        try {
            return JSON.parse(responseText);
        } catch (error) {
            console.error('[Sheets Parse Error] Expected JSON response:', error);
            return null;
        }
    }

    return {
        async loadRiderState({ phone, phoneHash }) {
            if (!env.statePersistenceEnabled) {
                return null;
            }

            const result = await post(
                {
                    action: 'get',
                    phone,
                    phoneHash,
                    type: 'rider_state'
                },
                { parseJson: true }
            );

            if (!result || result.found === false) {
                return null;
            }

            const state = result.state || result.data || result;

            if (!state || typeof state !== 'object') {
                return null;
            }

            if (typeof state.session === 'string') {
                try {
                    state.session = JSON.parse(state.session);
                } catch (error) {
                    console.error('[Sheets Parse Error] Invalid session JSON:', error);
                    state.session = [];
                }
            }

            if (typeof state.missingFields === 'string') {
                try {
                    state.missingFields = JSON.parse(state.missingFields);
                } catch (error) {
                    console.error('[Sheets Parse Error] Invalid missingFields JSON:', error);
                    state.missingFields = [];
                }
            }

            return state;
        },
        async saveRideEvent(rideData) {
            return post(rideData);
        },
        async saveRiderState(snapshot) {
            if (!env.statePersistenceEnabled) {
                return false;
            }

            return post({
                action: 'upsert',
                ...snapshot,
                type: 'rider_state'
            });
        },
        isConfigured() {
            return Boolean(env.googleSheetUrl);
        },
        isStatePersistenceEnabled() {
            return Boolean(env.googleSheetUrl) && env.statePersistenceEnabled;
        }
    };
}

module.exports = {
    createSheetsService
};
