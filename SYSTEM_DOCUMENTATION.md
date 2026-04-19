# Pinky-Drive Bot - System Documentation

## Overview
Pinky-Drive Bot is a WhatsApp-based AI carpooling dispatcher for female-only rides across Peshawar University Corridor. It uses Google Gemini AI for natural language processing and identity verification.

---

## Architecture

### Core Components

#### 1. **WhatsApp Client** (`src/lib/whatsapp/createClient.js`)
- Uses `whatsapp-web.js` library with Puppeteer
- Handles QR code authentication
- Manages message sending/receiving via WhatsApp Web
- Chrome/Chromium dependencies required

#### 2. **Message Queue** (`src/core/messageQueue.js`)
- Per-user serial queue system
- Ensures messages are processed in order for each user
- Prevents race conditions and duplicate processing

#### 3. **AI Service** (`src/services/ai/`)
- **Dual-provider architecture**: Gemini (primary) + Groq (fallback)
- **Gemini** (`geminiService.js`): Text + image analysis, JSON output
- **Groq** (`groqService.js`): Text-only, cheaper fallback
- Automatic fallback if Gemini API key missing

#### 4. **State Management** (`src/services/state/`)
- **In-memory cache**: Fast user state access
- **Persistent storage**: Google Sheets webhook integration
- Hydration: Restore session on app restart

#### 5. **Verification Service** (`src/services/verification/`)
- ID document review tracking
- Admin approval/rejection workflow
- Photo + metadata validation

---

## Passenger Verification Flow

### Step 1: Document Upload
User sends ID image → Bot acknowledges receipt → Forwards to admin with AI pre-check

### Step 2: AI Pre-Check (Gemini)
- Extracts document type (CNIC, Passport, etc.)
- Detects gender marker (critical for women-only verification)
- Checks authenticity signals
- Generates confidence score (0-1)
- Returns recommendation: `approve_candidate` | `reject_candidate` | `manual_review`

### Step 3: Gender Verification Indicators
**Primary Method**: Document Gender Marker
- Looks for explicit F/Female designation on ID
- Checks photo against gender markers
- Confidence threshold: 0.7+

**Secondary Method**: Name Analysis
- Hardcoded list of male names (Pakistani/Arabic focus)
- If male name detected → automatic rejection
- Can be overridden if document shows female marker

**Fallback**: Manual Review
- Unclear documents → escalated to admin
- Admin reviews photo + metadata
- Commands: `APPROVE [phone]` or `REJECT [phone]`

### Step 4: Passenger Notification
- ✅ **Approved**: "Your identity verified, ride confirmed"
- ❌ **Rejected**: "Could not verify identity, ride cancelled"
- ⏳ **Pending**: "Team reviewing, please wait"

---

## Booking Workflow

### Session 1: Greeting & Initial Info
```
User: "Hi, I need a ride"
Bot: "Assalamu alaikum! I help ladies book safe rides. Where would you like to go?"
→ Captures: greeting intent, starts building session
```

### Session 2-3: Collect Missing Details
```
User: "From UoP to KMU at 10 AM, 1 seat"
Bot: "What's your name please?"
User: "Sana"
Bot: "Perfect Sana! Confirm 1 seat from UoP to KMU at 10:00 AM for 150 PKR?"
→ Captures: name, origin, destination, time, seats
```

### Session 4: Booking Confirmation
```
User: "Yes confirm"
Bot: "Booking confirmed! Your ride reference is [ID]. Driver will contact you 15 min before arrival."
→ Saves to Sheets, logs ride event
```

---

## Cost Structure

### Pricing Model
- **Fixed**: 150 PKR per seat
- **Multiplier**: Scales linearly with seat count
- **Example**:
  - 1 seat: 150 PKR
  - 2 seats: 300 PKR
  - 3 seats: 450 PKR

### Pricing Communication
Bot automatically tells passengers:
> "That's 150 PKR per seat. For 1 seat: 150 PKR total."

---

## Vehicle & Seat Management

### Current Implementation
- **Max seats**: 6 per ride
- **Validation**: `toSafeSeats()` utility checks 1-6 range
- **Reference**: No vehicle-specific tracking yet (future phase)

### Seat Handling
```javascript
// Validation
const seats = Math.max(1, Math.min(userSeats, 6));

// Communication
"You need 2 seats from UoP to KMU"
// Bot responds with total: 2 × 150 PKR = 300 PKR
```

### Future Enhancements
- [ ] Vehicle assignment tracking
- [ ] Driver-specific vehicle profiles
- [ ] Seat availability real-time updates
- [ ] ETA based on vehicle location

---

## Tools & Technologies

### Primary Tools

| Tool | Purpose | Version |
|------|---------|---------|
| **whatsapp-web.js** | WhatsApp automation | 1.34.6 |
| **Google Gemini API** | AI text + image analysis | gemini-1.5-flash |
| **Groq API** | Fallback AI (text-only) | llama-3.1-8b |
| **Google Sheets API** | State persistence | via Apps Script |
| **Puppeteer** | Browser automation | Built-in |
| **Node.js** | Runtime | 18+ |

### Supporting Libraries
```json
{
  "dotenv": "^17.3.1",
  "groq-sdk": "^1.1.1",
  "qrcode-terminal": "^0.12.0"
}
```

---

## Configuration

### Environment Variables (`.env`)

```bash
# AI Providers
AI_PROVIDER=auto              # auto | gemini | groq
GEMINI_API_KEY=sk-xxx...      # Required for image verification
GEMINI_MODEL=gemini-1.5-flash # Alternative: gemini-1.5-pro
GROQ_API_KEY=gsk-xxx...       # Fallback provider
GROQ_MODEL=llama-3.1-8b-instant

# State Persistence
GOOGLE_SHEET_URL=https://script.google.com/macros/d/xxx/usercontent
STATE_PERSISTENCE_ENABLED=true

# WhatsApp & Admin
WHATSAPP_CLIENT_ID=pinkydrive-bot
ADMIN_NUMBERS=923295263047,923039285231
CHROME_PATH=/usr/bin/google-chrome-stable

# Logging
LOG_LEVEL=INFO # DEBUG | INFO | WARN | ERROR
```

---

## Conversation Management

### First Message Protocol
1. Bot detects new user (not in `conversationStarted` set)
2. Sends ONE-TIME introduction with warm greeting
3. Asks for destination naturally in same message
4. Sets flag to prevent repeat introductions

### Conversation Continuation
1. Bot reads full session history (max 6 messages)
2. AI context includes previous exchanges
3. No repeated questions or info
4. Natural follow-up based on missing fields

### Stage-Based Guidance
- **idle**: Explore and answer questions
- **booking_in_progress**: Ask for missing fields naturally
- **booking_complete**: Confirm and close
- **verification_pending**: Wait for admin review

---

## Error Handling

### Retry Strategy (Sheets API)
- **Max Retries**: 3
- **Initial Delay**: 1000ms
- **Backoff**: Exponential (1s → 2s → 4s)
- **Max Delay Cap**: 30 seconds

### Error Messages to User
- **System Error**: "I hit a temporary issue. Please send your details again."
- **Gender Rejection**: "Pinky-Drive is strictly for ladies only."
- **Geofence Error**: "We only operate in Peshawar University Corridor area."
- **API Failure**: Graceful degradation with manual review escalation

---

## Database Schema (Google Sheets)

### Rider State Table
```
phone | phoneHash | name | origin | destination | time | seats | stage | session | updatedAt
```

### Verification Request Table
```
requestId | phone | docType | photoVisible | nameVisible | aiGender | 
aiConfidence | recommendedAction | reviewStatus | suspiciousSignals | 
createdAt | reviewedBy | finalDecision
```

### Ride Event Table
```
phone | name | origin | destination | time | seats | intent | createdAt
```

---

## Testing & Validation

### Unit Tests (Jest)
- [ ] Geofencing calculations
- [ ] Gender name validation
- [ ] State persistence serialization
- [ ] AI JSON parsing
- [ ] Phone number normalization

### Integration Tests
- [ ] End-to-end booking flow
- [ ] Admin verification workflow
- [ ] State hydration from Sheets
- [ ] Multi-session conversation

### Manual Testing Checklist
- [ ] QR code login on first run
- [ ] Message receipt in queue
- [ ] AI response generation
- [ ] Geofence validation
- [ ] Gender detection
- [ ] Admin command parsing
- [ ] State persistence recovery

---

## Deployment

### Local Development
```bash
npm install
cp .env.example .env
# Edit .env with API keys
npm start
# Scan QR code with test WhatsApp account
```

### Production Checklist
- [ ] HTTPS only for Sheets webhook
- [ ] Rate limiting (future)
- [ ] Monitoring & alerting (future)
- [ ] PM2 process manager configured
- [ ] Daily state backups
- [ ] Chrome/Chromium installed
- [ ] Sufficient disk space for sessions

---

## Future Roadmap

### Phase 1 (Current)
- ✅ AI dispatcher
- ✅ Gender verification
- ✅ Geofencing
- ✅ Admin approval

### Phase 2
- [ ] Real-time vehicle tracking
- [ ] Driver assignment algorithm
- [ ] SMS notifications
- [ ] Ride ratings & reviews
- [ ] Payment integration

### Phase 3
- [ ] Mobile app
- [ ] Web dashboard
- [ ] Analytics platform
- [ ] Multi-city expansion
- [ ] Emergency panic button

---

## Support & Troubleshooting

### Common Issues

**Q: "Scan QR code" keeps appearing**
A: Clear `.wwebjs_auth/` and `.wwebjs_cache/` folders, restart

**Q: AI responses are generic**
A: Check `isFirstMessage` flag, verify session history is loading

**Q: Sheets webhook fails silently**
A: Enable `LOG_LEVEL=DEBUG`, check webhook URL accessibility

**Q: Gender detection rejects valid users**
A: Escalate to manual review, improve document quality

---

## Contact & Support
- **Issues**: GitHub Issues
- **Docs**: `/docs` folder
- **Schema**: `General/Pinky Drive/Documentations/`
