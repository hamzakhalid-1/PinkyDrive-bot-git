const { normalizeText } = require('./text');

const MALE_NAME_HINTS = new Set([
    'ahmad', 'ahmed', 'ali', 'asad', 'bilal', 'danish', 'farhan', 'hamza', 'hassan', 'hussain',
    'imran', 'irfan', 'jawad', 'kamran', 'khan', 'muhammad', 'omar', 'osama', 'rashid', 'saad',
    'salman', 'shan', 'tahir', 'talha', 'usman', 'waqar', 'yasir', 'zain', 'zohaib'
]);

const FEMALE_NAME_HINTS = new Set([
    'aisha', 'amina', 'ayesha', 'fatima', 'hana', 'hira', 'huma', 'iqra', 'jamila', 'khadija',
    'leena', 'maha', 'maria', 'mariam', 'maryam', 'nadia', 'naira', 'naomi', 'nida', 'noor',
    'rabia', 'rania', 'rida', 'sahiba', 'saira', 'sara', 'sana', 'sania', 'sara', 'shama',
    'sheema', 'sobia', 'sofia', 'suhana', 'sura', 'tara', 'uma', 'waheeda', 'yasmin', 'yasmine',
    'zara', 'zena', 'zinia'
]);

/**
 * Analyze gender from multiple signals
 * Returns: { likelyGender: 'female'|'male'|'unknown', confidence: 0-1, reason: string }
 */
function analyzeGenderFromContext({
    name = null,
    documentType = null,
    genderMarkerOnDoc = null,
    photoAnalysis = null
}) {
    const signals = [];

    // Signal 1: Document gender marker (highest priority)
    if (genderMarkerOnDoc === 'female') {
        signals.push({ type: 'document_marker', gender: 'female', weight: 0.95 });
    } else if (genderMarkerOnDoc === 'male') {
        signals.push({ type: 'document_marker', gender: 'male', weight: 0.95 });
    }

    // Signal 2: Name analysis
    if (name) {
        const normalizedName = normalizeText(name);
        const firstName = normalizedName.split(/\s+/)[0];

        if (FEMALE_NAME_HINTS.has(firstName)) {
            signals.push({ type: 'female_name', gender: 'female', weight: 0.7 });
        } else if (MALE_NAME_HINTS.has(firstName)) {
            signals.push({ type: 'male_name', gender: 'male', weight: 0.8 });
        }
    }

    // Signal 3: Photo analysis (if AI provided)
    if (photoAnalysis?.inferred_gender) {
        const weight = photoAnalysis.confidence || 0.6;
        signals.push({
            type: 'photo_analysis',
            gender: photoAnalysis.inferred_gender,
            weight
        });
    }

    // Aggregate signals
    if (signals.length === 0) {
        return { likelyGender: 'unknown', confidence: 0, reason: 'No gender signals found' };
    }

    // Highest confidence signal wins
    const topSignal = signals.reduce((a, b) => (b.weight > a.weight ? b : a));

    // Check for conflicting signals
    const hasConflict = signals.some(s => s.gender !== topSignal.gender);
    const conflictReason = hasConflict
        ? `. Note: Conflicting signals detected (${signals.map(s => `${s.type}=${s.gender}`).join(', ')})`
        : '';

    return {
        likelyGender: topSignal.gender,
        confidence: topSignal.weight,
        reason: `Primary signal: ${topSignal.type} (${topSignal.gender})${conflictReason}`,
        allSignals: signals
    };
}

/**
 * Check if name is likely male (for quick validation)
 */
function isLikelyMaleName(name) {
    const firstName = normalizeText(name).split(/\s+/)[0];
    return MALE_NAME_HINTS.has(firstName);
}

/**
 * Check if name is likely female
 */
function isLikelyFemaleName(name) {
    const firstName = normalizeText(name).split(/\s+/)[0];
    return FEMALE_NAME_HINTS.has(firstName);
}

module.exports = {
    analyzeGenderFromContext,
    isLikelyMaleName,
    isLikelyFemaleName,
    MALE_NAME_HINTS,
    FEMALE_NAME_HINTS
};
