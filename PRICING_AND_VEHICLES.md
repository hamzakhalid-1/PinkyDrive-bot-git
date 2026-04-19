# Pinky-Drive Pricing & Vehicle Management

## Pricing Model

### Current Structure
- **Base Rate**: 150 PKR per seat
- **Calculation**: `Total = Seat Count × 150 PKR`
- **Valid Seat Range**: 1-6 seats per ride
- **Dynamic Pricing**: None (fixed rate)

### Pricing Examples

| Seats | Total Cost | Per Seat |
|-------|-----------|----------|
| 1     | 150 PKR   | 150 PKR  |
| 2     | 300 PKR   | 150 PKR  |
| 3     | 450 PKR   | 150 PKR  |
| 4     | 600 PKR   | 150 PKR  |
| 5     | 750 PKR   | 150 PKR  |
| 6     | 900 PKR   | 150 PKR  |

### Passenger Communication

The bot automatically calculates and communicates pricing:

```
User: "I need 2 seats from UoP to KMU"

Bot Response Options:
1. "That's 2 seats × 150 PKR = 300 PKR total. Should I confirm?"
2. "Perfect! You need 2 seats for 300 PKR from UoP to KMU at [time]."
3. "Got it - 2 passengers, 300 PKR. Let's confirm this booking!"
```

### Implementation

```javascript
// src/modules/riders/prompt.js
// Pricing is hardcoded in system prompt:
"4. PRICING: 150 PKR per seat."

// src/modules/riders/ridersModule.js
// Used in booking confirmation logic
const totalCost = mergedData.seats * 150;
```

---

## Vehicle & Seat Management

### Current Implementation

#### Seat Validation
```javascript
// src/utils/text.js - toSafeSeats()
function toSafeSeats(value) {
    const seats = Number(value);
    if (!Number.isInteger(seats) || seats <= 0 || seats > 6) {
        return null;  // Invalid
    }
    return seats;
}
```

**Rules:**
- Minimum: 1 seat
- Maximum: 6 seats
- Must be integer
- Reject decimals or strings that don't convert

#### Seat Handling in Conversation

```
User: "I need 8 seats"
Bot: "Maximum 6 seats per ride. How many seats do you need?"

User: "I need 1 seat"
Bot: "Got it, 1 seat for 150 PKR" ✓
```

### Vehicle Reference System (Phase 1 - Not Yet Implemented)

Currently, the bot does NOT track:
- ❌ Specific vehicle assignments
- ❌ Driver information
- ❌ Vehicle availability
- ❌ Real-time tracking
- ❌ License plate or vehicle model

**Future Plan (Phase 2):**
```
Booking Record Should Include:
{
  bookingId: "PD-20260419-001",
  driverId: "DRV-123",
  vehicleId: "VH-456",
  vehicleModel: "Honda City",
  licensePlate: "PSD-123",
  seats: 2,
  rideTime: "10:00 AM"
}
```

### Current Booking Data Structure

From `src/modules/riders/ridersModule.js`:
```javascript
const snapshot = {
    name: "Sana",
    origin: "UoP",
    destination: "KMU",
    time: "10:00 AM",
    seats: 2,
    phone: "923001234567",
    intent: "booking",
    stage: "booking_complete",
    session: [...],
    updatedAt: "2026-04-19T10:30:00Z"
};
```

**Missing Fields (for Phase 2):**
- `vehicleId`
- `driverId`
- `estimatedArrival`
- `bookingReference`
- `paymentStatus`

---

## Pricing Logic in Action

### Booking Confirmation Flow

```
┌─────────────────────────┐
│ User Message Processing │
└────────────┬────────────┘
             ↓
┌─────────────────────────────────────────────┐
│ AI Extracts: name, origin, dest, time, seats│
└────────────┬────────────────────────────────┘
             ↓
┌─────────────────────────────────────────────┐
│ validateSeats(seats)                        │
│ → Checks 1 ≤ seats ≤ 6                      │
└────────────┬────────────────────────────────┘
             ↓
         ✓ Valid
             ↓
┌─────────────────────────────────────────────┐
│ Calculate: Total = seats × 150              │
│ Example: 2 × 150 = 300 PKR                  │
└────────────┬────────────────────────────────┘
             ↓
┌─────────────────────────────────────────────┐
│ Bot Replies:                                │
│ "2 seats from UoP to KMU → 300 PKR?"        │
└────────────┬────────────────────────────────┘
             ↓
     User Confirms
             ↓
┌─────────────────────────────────────────────┐
│ Save to Sheets:                             │
│ {                                           │
│   name: "Sana",                             │
│   seats: 2,                                 │
│   origin: "UoP",                            │
│   destination: "KMU",                       │
│   time: "10:00 AM",                         │
│   intent: "booking"                         │
│ }                                           │
└─────────────────────────────────────────────┘
```

---

## Cost Calculation Examples

### Example 1: Single Passenger
```
Input: "I need 1 seat from UoP to KMU"
Extracted: { seats: 1, origin: "UoP", destination: "KMU" }
Calculation: 1 × 150 = 150 PKR
Bot Response: "1 seat for 150 PKR. Confirm?"
```

### Example 2: Group Booking
```
Input: "3 friends going from Islamia College to KMU"
Extracted: { seats: 3, origin: "Islamia College", destination: "KMU" }
Calculation: 3 × 150 = 450 PKR
Bot Response: "Perfect! 3 seats × 150 PKR = 450 PKR total. Shall I confirm?"
```

### Example 3: Invalid Request
```
Input: "I need 10 seats"
Validation: 10 > 6 (INVALID)
Bot Response: "Max 6 seats per ride. How many do you need?"
```

---

## Database Schema - Ride Event

### Google Sheets Structure

```
Column          Type       Description
─────────────────────────────────────────────
phone           String     Customer phone (formatted)
name            String     Customer name
origin          String     Pickup location
destination     String     Drop-off location
time            String     Requested pickup time
seats           Number     Number of seats (1-6)
intent          String     "booking" | "cancel"
totalCost       Number     seats × 150 (FUTURE)
createdAt       DateTime   Booking timestamp
bookingId       String     Unique reference (FUTURE)
```

### Example Google Sheets Row

```
phone               name   origin  destination  time       seats  intent   createdAt
923001234567        Sana   UoP     KMU         10:00 AM   2      booking  2026-04-19T10:30:00Z
923009876543        Aisha  ICP     University  2:30 PM    1      booking  2026-04-19T11:15:00Z
```

---

## Configuration (Cost Structure)

In `src/config/constants.js`:
```javascript
// Current: Only seat count and fixed price
const PRICING_PER_SEAT = 150; // PKR
const MAX_SEATS = 6;
const MIN_SEATS = 1;

// Future:
const PRICING_TIERS = {
    standard: { perSeat: 150, hoursInAdvance: 0 },
    earlyBird: { perSeat: 130, hoursInAdvance: 24 },
    premium: { perSeat: 200, category: 'express' }
};

const SURGE_PRICING = {
    peakHours: { multiplier: 1.2, timeRange: '08:00-09:00' },
    eventDays: { multiplier: 1.5 }
};
```

---

## Future Enhancements

### Phase 2: Vehicle & Driver Integration
- [ ] Assign vehicle to booking
- [ ] Show driver info to passenger
- [ ] Real-time ETA updates
- [ ] GPS tracking
- [ ] Driver rating system

### Phase 3: Advanced Pricing
- [ ] Dynamic pricing based on demand
- [ ] Surge pricing during peak hours
- [ ] Early-bird discounts
- [ ] Loyalty rewards
- [ ] Seasonal rates

### Phase 3.5: Payment Integration
- [ ] JazzCash / Easypaisa integration
- [ ] Card payments (Stripe)
- [ ] Cash on arrival option
- [ ] Refund handling
- [ ] Invoice generation

---

## Quick Reference

**Pricing Calculation:**
```
Total Cost = Seat Count × 150 PKR
```

**Valid Seat Counts:** 1, 2, 3, 4, 5, 6

**Payment Flow (Current):**
1. Bot quotes price
2. User confirms
3. Booking saved (no payment yet - future)
4. Awaits admin/driver assignment

**Passenger Communication:**
- Always show per-seat price: "150 PKR per seat"
- Show total: "2 seats = 300 PKR"
- Confirm before saving
