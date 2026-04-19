# Pinky-Drive Bot 🚗💚

A WhatsApp-based AI dispatcher for female-only carpooling rides across Peshawar University Corridor.

## 🌟 Key Features

- **AI-Powered Dispatcher**: Google Gemini AI for natural conversation & booking
- **Gender Verification**: Document-based + name-based validation
- **Geofencing**: Restricts service to Peshawar University Corridor & approved areas
- **Admin Dashboard**: WhatsApp commands for ride approval/rejection
- **State Persistence**: Google Sheets webhook integration for data storage
- **Automatic Pricing**: 150 PKR per seat calculation
- **Session Memory**: Maintains conversation context across messages

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Chrome/Chromium browser
- Google Gemini API key (or Groq fallback)
- Google Sheets webhook URL (for state persistence)

### Installation

```bash
# Clone repository
git clone https://github.com/hamzakhalid-1/PinkyDrive-bot-git.git
cd pinkydrive-bot

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your API keys
```

### Running the Bot

```bash
# Start the bot
npm start

# You'll see:
# 1. QR Code in terminal
# 2. Scan with WhatsApp on your phone
# 3. Bot is ready to receive messages

# Run tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

## 📋 Configuration

### Environment Variables (`.env`)

```bash
# AI Configuration
AI_PROVIDER=auto                          # auto | gemini | groq
GEMINI_API_KEY=sk-xxx                     # Google Gemini API key
GEMINI_MODEL=gemini-1.5-flash             # Model version
GROQ_API_KEY=gsk-xxx                      # Groq fallback API key
GROQ_MODEL=llama-3.1-8b-instant

# Data Persistence
GOOGLE_SHEET_URL=https://script.google.com/macros/d/xxx/usercontent
STATE_PERSISTENCE_ENABLED=true

# WhatsApp & Admin
WHATSAPP_CLIENT_ID=pinkydrive-bot
ADMIN_NUMBERS=923295263047,923039285231  # Comma-separated phone numbers
CHROME_PATH=/usr/bin/google-chrome-stable # (optional)

# Logging
LOG_LEVEL=INFO                            # DEBUG | INFO | WARN | ERROR
```

## 📱 How It Works

### Passenger Booking Flow

```
1. User: "Hi, need a ride from UoP to KMU"
   Bot: "Welcome! I help ladies book safe rides across Peshawar. 
         Where would you like to go?"

2. User: "From UoP to KMU at 10 AM, 1 seat"
   Bot: "What's your name?"

3. User: "Sana"
   Bot: "Perfect Sana! 1 seat from UoP to KMU at 10:00 AM = 150 PKR. Confirm?"

4. User: "Yes"
   Bot: "✓ Booking confirmed! Your reference: PD-001. 
         Driver will contact you 15 min before arrival."
```

### Identity Verification Flow

```
1. User sends ID image
   Bot: "Thank you! Our team is reviewing your document."

2. AI Analysis:
   - Extracts document type (CNIC, Passport, etc.)
   - Detects gender marker (critical for women-only service)
   - Checks authenticity signals
   - Generates confidence score

3. Admin Review:
   - Admin receives image + AI pre-check
   - Commands: APPROVE [phone] or REJECT [phone]
   - Passenger gets notified

4. Result:
   - ✅ "Your identity verified, ride confirmed"
   - ❌ "Could not verify identity, ride cancelled"
```

## 🔧 Architecture

### Core Components

| Module | Purpose |
|--------|---------|
| **WhatsApp Client** | `src/lib/whatsapp/` - Connection & messaging |
| **Message Queue** | `src/core/` - Serial processing per user |
| **AI Service** | `src/services/ai/` - Gemini + Groq providers |
| **Riders Module** | `src/modules/riders/` - Core booking logic |
| **State Repository** | `src/services/state/` - Session persistence |
| **Verification Service** | `src/services/verification/` - ID review tracking |
| **Geofencing** | `src/modules/riders/geofencing.js` - Location validation |

### Data Flow

```
WhatsApp Message
        ↓
Message Queue (per-user)
        ↓
Text Handler / Media Handler / Admin Handler
        ↓
AI Processing (Gemini/Groq)
        ↓
Validation (Gender, Geofence, Intent)
        ↓
State Merge (remember previous context)
        ↓
Response to User + Save to Sheets
```

## 💰 Pricing Model

- **Base Rate**: 150 PKR per seat
- **Calculation**: `Total = Seats × 150 PKR`
- **Valid Range**: 1-6 seats per ride

### Examples
| Seats | Cost |
|-------|------|
| 1 | 150 PKR |
| 2 | 300 PKR |
| 3 | 450 PKR |
| 6 (max) | 900 PKR |

## 👩‍💼 Gender Verification

### Multi-Signal Analysis

1. **Document Gender Marker** (Highest Priority)
   - Explicit F/Female on CNIC, Passport, etc.
   - Confidence: 0.95

2. **Name Analysis** (Secondary)
   - 30+ female name hints
   - 29+ male name hints
   - Confidence: 0.7-0.8

3. **Photo Analysis** (Via AI)
   - Gemini analyzes facial features
   - Confidence: Varies by image quality

4. **Manual Review** (Escalation)
   - For conflicting signals
   - Admin makes final decision

## 📊 Testing

The project includes comprehensive Jest tests:

```bash
# Run all tests
npm test

# Run specific test
npm test geofencing.test.js

# With coverage
npm run test:coverage

# Watch mode (reruns on file change)
npm run test:watch
```

### Test Suites
- **Geofencing**: Distance calculation, known place lookup, service area validation
- **Gender Analysis**: Name hints, signal aggregation, conflict detection
- **Text Utils**: Seat validation, normalization, safety checks

## 📚 Documentation

- **[SYSTEM_DOCUMENTATION.md](SYSTEM_DOCUMENTATION.md)** - Complete system overview
- **[PRICING_AND_VEHICLES.md](PRICING_AND_VEHICLES.md)** - Cost structure & vehicle management
- **[General/Pinky Drive/Documentations/](General/Pinky%20Drive/Documentations/)** - Business docs & contracts

## 🔐 Security Considerations

1. **Phone Number Hashing**: All phone numbers hashed before storage
2. **Session Encryption**: Conversations stored in encrypted format (future)
3. **Admin Commands**: Strict format validation (APPROVE/REJECT only)
4. **Rate Limiting**: Per-user message throttling (future)
5. **Data Sanitization**: All user input sanitized before AI processing

## 🐛 Troubleshooting

### "Scan QR code" keeps appearing
```bash
# Clear authentication cache
rm -rf .wwebjs_auth .wwebjs_cache
npm start
```

### AI responses are too generic
- Check `isFirstMessage` flag in logs
- Verify session history is loading from Sheets
- Ensure `CONVERSATION_STAGE` context is being passed

### Sheets webhook fails silently
```bash
# Enable debug logging
LOG_LEVEL=DEBUG npm start

# Check webhook URL is accessible
curl -X POST https://your-webhook-url
```

### Gender detection rejects valid users
- Verify document photo quality
- Check if female gender marker is clearly visible
- Escalate to manual review for edge cases

## 📈 Future Roadmap

### Phase 2 (Next)
- [ ] Real-time vehicle tracking
- [ ] Driver assignment algorithm
- [ ] SMS notifications
- [ ] Ride ratings & reviews

### Phase 3
- [ ] Mobile app (React Native)
- [ ] Web dashboard (analytics)
- [ ] Payment integration (JazzCash)
- [ ] Multi-city expansion

### Phase 3.5
- [ ] Emergency panic button
- [ ] Driver ID verification
- [ ] In-app chat (vs WhatsApp)
- [ ] Subscription plans

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

ISC License - See LICENSE file

## 👥 Support

- **Issues**: [GitHub Issues](https://github.com/hamzakhalid-1/PinkyDrive-bot-git/issues)
- **Docs**: Read `/SYSTEM_DOCUMENTATION.md` for detailed info
- **Email**: Contact team for urgent issues

---

**Built with ❤️ for safer, smarter carpooling**

*Last Updated: April 19, 2026*
