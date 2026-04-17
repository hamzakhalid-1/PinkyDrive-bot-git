const {
    MAX_SESSION_MESSAGES,
    MAX_TRACKED_MESSAGE_IDS,
    TRIM_TRACKED_MESSAGE_IDS_TO
} = require('../../config/constants');
const {
    getCleanNumber,
    getMessageId,
    isGroupMessage,
    isMediaMessage,
    isRecentMessage
} = require('../../utils/message');
const { hashPhoneIdentity } = require('../../utils/phoneIdentity');
const { buildIdentityReviewPrompt, buildRiderSystemPrompt } = require('./prompt');
const { buildHydratedState, normalizeStoredSession } = require('./riderStateHydrator');
const {
    getMissingBookingFields,
    inferConversationStage,
    normalizeAndValidateModelOutput
} = require('./validators');

function createRidersModule({ adminNumbers, aiService, client, riderStateRepository, sheetsService }) {
    const userSessions = new Map();
    const processedMessageIds = new Set();
    const processedVerifications = new Set();
    const hydratedUsers = new Set();

    function rememberSessionMessage(userPhone, role, content) {
        const session = userSessions.get(userPhone) || [];
        session.push({ role, content: String(content || '') });

        while (session.length > MAX_SESSION_MESSAGES) {
            session.shift();
        }

        userSessions.set(userPhone, session);
        return session;
    }

    function getSession(userPhone) {
        return userSessions.get(userPhone) || [];
    }

    function setSession(userPhone, session) {
        userSessions.set(userPhone, normalizeStoredSession(session));
    }

    function trackProcessedMessageId(messageId) {
        if (!messageId) {
            return;
        }

        processedMessageIds.add(messageId);

        if (processedMessageIds.size <= MAX_TRACKED_MESSAGE_IDS) {
            return;
        }

        const trackedIds = [...processedMessageIds];
        const removeCount = Math.max(0, trackedIds.length - TRIM_TRACKED_MESSAGE_IDS_TO);

        for (let index = 0; index < removeCount; index += 1) {
            processedMessageIds.delete(trackedIds[index]);
        }
    }

    function isCompletedBooking(rideData) {
        return Boolean(
            rideData.intent === 'booking' &&
                rideData.name &&
                rideData.origin &&
                rideData.destination &&
                rideData.time &&
                rideData.seats
        );
    }

    function isCancellation(rideData) {
        return Boolean(rideData.intent === 'cancel' && rideData.origin && rideData.destination);
    }

    async function reply(message, text) {
        await message.reply(text);
    }

    async function alertAdmins(cleanNumber) {
        const alertMessage = `PINKY-DRIVE ALERT: A passenger (${cleanNumber}) needs human assistance. Check the business WhatsApp.`;

        for (const adminNumber of adminNumbers) {
            await client.sendMessage(adminNumber, alertMessage);
        }

        console.log(`[Escalation] Alert sent to admins for ${cleanNumber}`);
    }

    function formatIdentityReview(identityReview) {
        if (!identityReview || typeof identityReview !== 'object') {
            return 'Gemini pre-check unavailable.';
        }

        return [
            `Doc: ${identityReview.documentType || 'unknown'}`,
            `Gender: ${identityReview.likelyGender || 'unknown'}`,
            `Action: ${identityReview.recommendedAction || 'manual_review'}`,
            `Summary: ${identityReview.summary || 'No summary returned.'}`
        ].join(' | ');
    }

    async function reviewIdentityImage(media) {
        if (!media?.data || !media?.mimetype || typeof aiService.analyzeIdentityImage !== 'function') {
            return 'Gemini pre-check unavailable.';
        }

        try {
            const review = await aiService.analyzeIdentityImage({
                dataBase64: media.data,
                mimeType: media.mimetype,
                prompt: buildIdentityReviewPrompt()
            });

            return formatIdentityReview(review);
        } catch (error) {
            console.error('[ID Review Error]:', error);
            return 'Gemini pre-check unavailable.';
        }
    }

    async function forwardIdentityImage(cleanNumber, media, reviewSummary) {
        const commandGuide = `To decide, reply exactly with one of these commands:\nAPPROVE ${cleanNumber}\nREJECT ${cleanNumber}`;
        const captions = [
            `ID VERIFICATION REQUIRED\nPassenger: ${cleanNumber}\n${reviewSummary}\n\n${commandGuide}`,
            `ID VERIFICATION REQUIRED (Backup Copy)\nPassenger: ${cleanNumber}\n${reviewSummary}\n\n${commandGuide}`
        ];

        for (let index = 0; index < adminNumbers.length; index += 1) {
            const adminNumber = adminNumbers[index];
            const caption = captions[index] || captions[0];
            await client.sendMessage(adminNumber, media, { caption });
        }
    }

    async function handleAdminMessage(message) {
        const text = String(message.body || '').trim();
        const match = text.match(/^(APPROVE|REJECT)\s+(\d{10,15})$/i);

        if (!match) {
            return;
        }

        const action = match[1].toUpperCase();
        const targetNumber = match[2];

        if (processedVerifications.has(targetNumber)) {
            await reply(message, `Verification for ${targetNumber} has already been processed.`);
            return;
        }

        const passengerMessage =
            action === 'APPROVE'
                ? 'Great news. Your identity has been verified by our team. Your ride is fully confirmed.'
                : 'Sorry sister, we could not verify your identity. For safety reasons, your ride request has been cancelled.';

        await client.sendMessage(`${targetNumber}@c.us`, passengerMessage);
        processedVerifications.add(targetNumber);
        await reply(
            message,
            `${action === 'APPROVE' ? 'Verification' : 'Rejection'} sent to passenger ${targetNumber}.`
        );

        console.log(`[Admin Action] ${action} for ${targetNumber}`);
    }

    async function handleMediaMessage(message) {
        const cleanNumber = getCleanNumber(message.from);

        if (message.type !== 'image') {
            await reply(
                message,
                'Sorry sister, I cannot process voice notes or documents yet. Please type your request in text.'
            );
            return;
        }

        await reply(
            message,
            'Thank you for uploading. Our team has received your document and will verify it shortly.'
        );

        try {
            const media = await message.downloadMedia();

            if (!media) {
                throw new Error('Media download returned no content.');
            }

            const reviewSummary = await reviewIdentityImage(media);
            await forwardIdentityImage(cleanNumber, media, reviewSummary);
            console.log(`[Media Forwarded] Sent to admins for ${cleanNumber}`);
        } catch (error) {
            console.error(`[Media Forward Error] Failed for ${cleanNumber}:`, error);
        }
    }

    function buildStateSnapshot(userPhone, cleanNumber, safeData) {
        return {
            destination: safeData.destination,
            intent: safeData.intent,
            missingFields: getMissingBookingFields(safeData),
            name: safeData.name,
            origin: safeData.origin,
            phone: `="${cleanNumber}"`,
            phoneHash: hashPhoneIdentity(cleanNumber),
            seats: safeData.seats,
            session: getSession(userPhone),
            stage: inferConversationStage(safeData),
            time: safeData.time,
            updatedAt: new Date().toISOString()
        };
    }

    async function hydrateUserState(userPhone) {
        if (!riderStateRepository || hydratedUsers.has(userPhone)) {
            return null;
        }

        try {
            const storedState = await riderStateRepository.loadByPhone(userPhone);
            const hydratedState = buildHydratedState(storedState);

            if (hydratedState?.session?.length) {
                setSession(userPhone, hydratedState.session);
                console.log(`[State Restore] Restored rider session for ${userPhone}`);
            }

            hydratedUsers.add(userPhone);
            return hydratedState;
        } catch (error) {
            console.error(`[State Restore Error] ${userPhone}:`, error);
            return null;
        }
    }

    async function handleTextMessage(message) {
        const userPhone = message.from;
        const cleanNumber = getCleanNumber(userPhone);

        console.log(`\n[New Message] from ${userPhone}: ${message.body}`);

        await hydrateUserState(userPhone);
        rememberSessionMessage(userPhone, 'user', message.body);

        try {
            const parsedData = await aiService.generateJson({
                messages: getSession(userPhone),
                systemPrompt: buildRiderSystemPrompt(),
                temperature: 0.1
            });
            const safeData = normalizeAndValidateModelOutput(parsedData);

            console.log('[AI Logic]:', safeData);

            rememberSessionMessage(userPhone, 'assistant', safeData.reply);
            await reply(message, safeData.reply);

            if (riderStateRepository) {
                await riderStateRepository.saveSnapshot(
                    userPhone,
                    buildStateSnapshot(userPhone, cleanNumber, safeData)
                );
            }

            if (isCompletedBooking(safeData) || isCancellation(safeData)) {
                await sheetsService.saveRideEvent({
                    ...safeData,
                    phone: `="${cleanNumber}"`
                });
                console.log(`Completed ${safeData.intent.toUpperCase()} pushed to Sheets for ${cleanNumber}.`);
            }

            if (safeData.intent === 'escalate') {
                await alertAdmins(cleanNumber);
            }
        } catch (error) {
            console.error('[Text Handler Error]:', error);
            await reply(
                message,
                'I hit a temporary system issue. Please send your pickup, drop-off, time, seats, and name again in one message.'
            );
        }
    }

    async function processRecentUnreadMessages({ enqueueMessage }) {
        const chats = await client.getChats();
        const unreadPrivateChats = chats.filter(chat => !chat.isGroup && (chat.unreadCount || 0) > 0);

        for (const chat of unreadPrivateChats) {
            const fetchLimit = Math.min((chat.unreadCount || 0) + 5, 30);
            const recentMessages = await chat.fetchMessages({ limit: fetchLimit });
            const backlog = recentMessages
                .filter(chatMessage => !chatMessage.fromMe && isRecentMessage(chatMessage))
                .sort((left, right) => left.timestamp - right.timestamp);

            for (const backlogMessage of backlog) {
                enqueueMessage(backlogMessage);
            }
        }

        console.log('[Startup Catch-up] Finished queueing recent unread messages.');
    }

    async function handleIncomingMessage(message) {
        if (!message) {
            return;
        }

        if (message.from === 'status@broadcast' || isGroupMessage(message) || message.fromMe) {
            return;
        }

        const messageId = getMessageId(message);

        if (messageId && processedMessageIds.has(messageId)) {
            return;
        }

        trackProcessedMessageId(messageId);

        if (adminNumbers.includes(message.from)) {
            await handleAdminMessage(message);
            return;
        }

        if (isMediaMessage(message)) {
            await handleMediaMessage(message);
            return;
        }

        await handleTextMessage(message);
    }

    return {
        handleIncomingMessage,
        processRecentUnreadMessages
    };
}

module.exports = {
    createRidersModule
};
