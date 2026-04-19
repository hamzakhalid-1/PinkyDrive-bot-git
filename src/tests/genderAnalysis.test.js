const { isLikelyMaleName, isLikelyFemaleName, analyzeGenderFromContext } = require('../utils/genderAnalysis');

describe('Gender Analysis Module', () => {
    describe('isLikelyMaleName', () => {
        it('should detect male names', () => {
            expect(isLikelyMaleName('Ahmed')).toBe(true);
            expect(isLikelyMaleName('Ali')).toBe(true);
            expect(isLikelyMaleName('Muhammad')).toBe(true);
        });

        it('should handle case insensitivity', () => {
            expect(isLikelyMaleName('AHMED')).toBe(true);
            expect(isLikelyMaleName('ahmed')).toBe(true);
        });

        it('should not match female names', () => {
            expect(isLikelyMaleName('Aisha')).toBe(false);
            expect(isLikelyMaleName('Fatima')).toBe(false);
        });

        it('should return false for unknown names', () => {
            expect(isLikelyMaleName('Xyz')).toBe(false);
        });
    });

    describe('isLikelyFemaleName', () => {
        it('should detect female names', () => {
            expect(isLikelyFemaleName('Aisha')).toBe(true);
            expect(isLikelyFemaleName('Fatima')).toBe(true);
            expect(isLikelyFemaleName('Sana')).toBe(true);
        });

        it('should not match male names', () => {
            expect(isLikelyFemaleName('Ahmed')).toBe(false);
            expect(isLikelyFemaleName('Ali')).toBe(false);
        });
    });

    describe('analyzeGenderFromContext', () => {
        it('should prioritize document gender marker', () => {
            const result = analyzeGenderFromContext({
                name: 'Ahmed', // Male name
                genderMarkerOnDoc: 'female' // But document says female
            });
            expect(result.likelyGender).toBe('female');
            expect(result.confidence).toBeGreaterThan(0.9);
        });

        it('should use name as fallback signal', () => {
            const result = analyzeGenderFromContext({
                name: 'Aisha'
            });
            expect(result.likelyGender).toBe('female');
        });

        it('should detect conflicts', () => {
            const result = analyzeGenderFromContext({
                name: 'Ahmed',
                genderMarkerOnDoc: 'female'
            });
            expect(result.allSignals.length).toBeGreaterThan(1);
        });

        it('should return unknown for no signals', () => {
            const result = analyzeGenderFromContext({});
            expect(result.likelyGender).toBe('unknown');
            expect(result.confidence).toBe(0);
        });
    });
});
