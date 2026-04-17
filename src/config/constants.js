const RECENT_MESSAGE_WINDOW_SECONDS = 10 * 60;
const MAX_TRACKED_MESSAGE_IDS = 5000;
const TRIM_TRACKED_MESSAGE_IDS_TO = 3500;
const MAX_INIT_RETRIES = 8;
const INIT_RETRY_DELAY_MS = 15000;
const MAX_SESSION_MESSAGES = 6;
const MAX_REPLY_LENGTH = 420;

const ALLOWED_INTENTS = new Set(['booking', 'greeting', 'cancel', 'chat', 'escalate']);

const MALE_NAME_HINTS = new Set([
    'ahmad',
    'ahmed',
    'ali',
    'asad',
    'bilal',
    'danish',
    'farhan',
    'hamza',
    'hassan',
    'hussain',
    'imran',
    'irfan',
    'jawad',
    'kamran',
    'khan',
    'muhammad',
    'omar',
    'osama',
    'rashid',
    'saad',
    'salman',
    'shan',
    'tahir',
    'talha',
    'usman',
    'waqar',
    'yasir',
    'zain',
    'zohaib'
]);

const BLOCKED_AREA_HINTS = ['gulbahar', 'mardan', 'charsadda', 'cantt'];

// Seed coordinates for the initial corridor geofence. Refine these with field-tested values.
const CORRIDOR_HUBS = [
    { name: 'university-core', lat: 34.0111, lng: 71.5249, radiusKm: 4.2 },
    { name: 'medical-cluster', lat: 34.0105, lng: 71.5586, radiusKm: 4.2 },
    { name: 'board-bazar', lat: 34.0018, lng: 71.5411, radiusKm: 2.5 }
];

const KNOWN_PLACE_COORDINATES = [
    {
        aliases: ['peshawar university', 'uop', 'university of peshawar'],
        lat: 34.0111,
        lng: 71.5249
    },
    {
        aliases: ['ier', 'institute of education', 'institute of education and research'],
        lat: 34.0113,
        lng: 71.5253
    },
    {
        aliases: ['ipcs', 'institute of peace and conflict studies'],
        lat: 34.0115,
        lng: 71.526
    },
    {
        aliases: ['institute of health sciences'],
        lat: 34.0124,
        lng: 71.5261
    },
    {
        aliases: ['jinnah college for women'],
        lat: 34.0099,
        lng: 71.5294
    },
    {
        aliases: ['institute of zoological sciences'],
        lat: 34.012,
        lng: 71.524
    },
    {
        aliases: ['agriculture university peshawar', 'aup'],
        lat: 34.0134,
        lng: 71.4982
    },
    {
        aliases: ['islamia college peshawar', 'icp'],
        lat: 34.0089,
        lng: 71.5292
    },
    {
        aliases: ['uetp', 'university of engineering and technology peshawar'],
        lat: 34.0148,
        lng: 71.5241
    },
    {
        aliases: ['kmu', 'khyber medical university'],
        lat: 34.0141,
        lng: 71.5722
    },
    {
        aliases: ['khyber medical college'],
        lat: 34.0121,
        lng: 71.5664
    },
    {
        aliases: ['khyber college of dentistry'],
        lat: 34.0109,
        lng: 71.5687
    },
    {
        aliases: ['university town'],
        lat: 34.0017,
        lng: 71.5448
    },
    {
        aliases: ['board bazar', 'board bazaar'],
        lat: 34.0014,
        lng: 71.5418
    },
    {
        aliases: ['abdara road'],
        lat: 33.9996,
        lng: 71.5522
    }
];

module.exports = {
    ALLOWED_INTENTS,
    BLOCKED_AREA_HINTS,
    CORRIDOR_HUBS,
    INIT_RETRY_DELAY_MS,
    KNOWN_PLACE_COORDINATES,
    MALE_NAME_HINTS,
    MAX_INIT_RETRIES,
    MAX_REPLY_LENGTH,
    MAX_SESSION_MESSAGES,
    MAX_TRACKED_MESSAGE_IDS,
    RECENT_MESSAGE_WINDOW_SECONDS,
    TRIM_TRACKED_MESSAGE_IDS_TO
};
