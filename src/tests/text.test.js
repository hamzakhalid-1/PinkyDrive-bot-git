const { toSafeSeats, normalizeText, toSafeString } = require('../utils/text');

describe('Text Utils', () => {
    describe('toSafeSeats', () => {
        it('should accept valid seat counts 1-6', () => {
            expect(toSafeSeats(1)).toBe(1);
            expect(toSafeSeats(3)).toBe(3);
            expect(toSafeSeats(6)).toBe(6);
        });

        it('should reject invalid seats', () => {
            expect(toSafeSeats(0)).toBeNull();
            expect(toSafeSeats(7)).toBeNull();
            expect(toSafeSeats(-1)).toBeNull();
            expect(toSafeSeats('abc')).toBeNull();
        });

        it('should handle string inputs', () => {
            expect(toSafeSeats('2')).toBe(2);
            expect(toSafeSeats('  3  ')).toBe(3);
        });
    });

    describe('normalizeText', () => {
        it('should convert to lowercase and trim', () => {
            expect(normalizeText('  HELLO World  ')).toBe('hello world');
        });

        it('should handle null/undefined', () => {
            expect(normalizeText(null)).toBe('');
            expect(normalizeText(undefined)).toBe('');
        });
    });

    describe('toSafeString', () => {
        it('should trim and return valid strings', () => {
            expect(toSafeString('  hello  ')).toBe('hello');
        });

        it('should return null for empty strings', () => {
            expect(toSafeString('  ')).toBeNull();
            expect(toSafeString('')).toBeNull();
        });

        it('should return null for non-strings', () => {
            expect(toSafeString(123)).toBeNull();
            expect(toSafeString(null)).toBeNull();
        });
    });
});
