const { hashPhoneIdentity } = require('../../utils/phoneIdentity');
const { createVerificationRequestId } = require('../../utils/requestIds');
const { getCleanNumber } = require('../../utils/message');

function createVerificationRequestRepository({ sheetsService }) {
    return {
        async resolveLatestForPhone({ action, adminPhone, userPhone }) {
            if (!sheetsService.isConfigured()) {
                return false;
            }

            const cleanNumber = getCleanNumber(userPhone);
            const adminCleanNumber = getCleanNumber(adminPhone);
            const phoneHash = hashPhoneIdentity(cleanNumber);

            return sheetsService.resolveVerificationRequest({
                finalDecision: action === 'APPROVE' ? 'approved' : 'rejected',
                phone: `="${cleanNumber}"`,
                phoneHash,
                reviewedAt: new Date().toISOString(),
                reviewedBy: adminCleanNumber,
                reviewStatus: action === 'APPROVE' ? 'human_approved' : 'human_rejected'
            });
        },
        async saveFromReview({ media, review, reviewSummary, userPhone }) {
            if (!sheetsService.isConfigured()) {
                return false;
            }

            const cleanNumber = getCleanNumber(userPhone);
            const phoneHash = hashPhoneIdentity(cleanNumber);
            const normalizedReview = review && typeof review === 'object' ? review : {};

            return sheetsService.saveVerificationRequest({
                aiConfidence:
                    typeof normalizedReview.confidence === 'number'
                        ? normalizedReview.confidence
                        : normalizedReview.confidence || '',
                aiGender: normalizedReview.likelyGender || 'unknown',
                appearsAuthentic:
                    typeof normalizedReview.appearsAuthentic === 'boolean'
                        ? normalizedReview.appearsAuthentic
                        : '',
                createdAt: new Date().toISOString(),
                docType: normalizedReview.documentType || media?.mimetype || 'unknown',
                mediaMimeType: media?.mimetype || '',
                mediaRef: 'whatsapp_media_forwarded_to_admin',
                nameVisible:
                    typeof normalizedReview.nameVisible === 'boolean' ? normalizedReview.nameVisible : '',
                phone: `="${cleanNumber}"`,
                phoneHash,
                photoVisible:
                    typeof normalizedReview.photoVisible === 'boolean' ? normalizedReview.photoVisible : '',
                recommendedAction: normalizedReview.recommendedAction || 'manual_review',
                requestId: createVerificationRequestId(phoneHash),
                reviewStatus: deriveReviewStatus(normalizedReview),
                reviewedAt: '',
                reviewedBy: '',
                summary: reviewSummary,
                suspiciousSignals: JSON.stringify(normalizedReview.suspiciousSignals || []),
                finalDecision: ''
            });
        }
    };
}

function deriveReviewStatus(review) {
    const recommendedAction = String(review?.recommendedAction || '').trim().toLowerCase();

    if (recommendedAction === 'approve_candidate') {
        return 'ai_pass';
    }

    if (recommendedAction === 'reject_candidate') {
        return 'ai_reject';
    }

    return 'manual_review';
}

module.exports = {
    createVerificationRequestRepository
};
