const { isWithinServiceArea, findKnownPlace, haversineKm } = require('../modules/riders/geofencing');

describe('Geofencing Module', () => {
    describe('haversineKm', () => {
        it('should calculate distance between two coordinates', () => {
            // UoP to KMU (nearby, ~5km)
            const distance = haversineKm(34.0111, 71.5249, 34.0141, 71.5586);
            expect(distance).toBeGreaterThan(0);
            expect(distance).toBeLessThan(10);
        });

        it('should return 0 for same coordinates', () => {
            const distance = haversineKm(34.0111, 71.5249, 34.0111, 71.5249);
            expect(distance).toBeCloseTo(0, 2);
        });
    });

    describe('findKnownPlace', () => {
        it('should find known places by alias', () => {
            const place = findKnownPlace('University of Peshawar');
            expect(place).toBeDefined();
            expect(place.name || place.aliases[0]).toContain('peshawar');
        });

        it('should handle case-insensitive matching', () => {
            const place1 = findKnownPlace('UOP');
            const place2 = findKnownPlace('uop');
            expect(place1?.lat).toEqual(place2?.lat);
        });

        it('should return null for unknown places', () => {
            const place = findKnownPlace('xyz random unknown place');
            expect(place).toBeNull();
        });
    });

    describe('isWithinServiceArea', () => {
        it('should accept known places in service area', () => {
            expect(isWithinServiceArea('UoP')).toBe(true);
            expect(isWithinServiceArea('KMU')).toBe(true);
        });

        it('should reject blocked areas', () => {
            expect(isWithinServiceArea('Gulbahar')).toBe(false);
            expect(isWithinServiceArea('Mardan')).toBe(false);
        });

        it('should reject unknown places', () => {
            expect(isWithinServiceArea('Mars')).toBe(false);
        });
    });
});
