import {
  Belonging,
  Memory,
  FamiliarPerson,
  DailyReminder,
  FamilyMessage,
  FamiliarPlace,
  GentleGuide,
  LocationHistoryEntry,
} from '../types';

const DB_NAME = 'findly_vault_db';
const DB_VERSION = 2; // Incremented for safe migration
const STORE_BELONGINGS = 'belongings';
const STORE_MEMORIES = 'memories';
const STORE_SETTINGS = 'settings';
const STORE_PEOPLE = 'familiar_people';
const STORE_REMINDERS = 'daily_reminders';
const STORE_MESSAGES = 'family_messages';
const STORE_PLACES = 'familiar_places';

// Helper to open IndexedDB with safe multi-store migration
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_BELONGINGS)) {
        db.createObjectStore(STORE_BELONGINGS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_MEMORIES)) {
        db.createObjectStore(STORE_MEMORIES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_PEOPLE)) {
        db.createObjectStore(STORE_PEOPLE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_REMINDERS)) {
        db.createObjectStore(STORE_REMINDERS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_MESSAGES)) {
        db.createObjectStore(STORE_MESSAGES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PLACES)) {
        db.createObjectStore(STORE_PLACES, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Crisp inline SVGs for initial seed data (offline-first & hermetic)
export const DEFAULT_ILLUSTRATIONS = {
  keys: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><defs><linearGradient id="bgK" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23fafcff"/><stop offset="50%" stop-color="%23dce5f2"/><stop offset="100%" stop-color="%2383cfff"/></linearGradient><linearGradient id="metal" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23ffffff"/><stop offset="40%" stop-color="%23dce5f2"/><stop offset="70%" stop-color="%238999ae"/><stop offset="100%" stop-color="%23293b59"/></linearGradient><linearGradient id="chromeRing" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%2383cfff"/><stop offset="100%" stop-color="%23b9b5ff"/></linearGradient></defs><rect width="600" height="400" fill="url(%23bgK)"/><circle cx="300" cy="200" r="140" fill="white" opacity="0.75"/><circle cx="240" cy="170" r="50" fill="none" stroke="url(%23chromeRing)" stroke-width="14"/><rect x="280" y="162" width="130" height="16" rx="8" fill="url(%23metal)" transform="rotate(25 280 162)"/><path d="M370 205 L370 230 M400 220 L400 240 M420 230 L420 250" stroke="url(%23metal)" stroke-width="12" stroke-linecap="round"/><circle cx="210" cy="150" r="28" fill="url(%23chromeRing)"/><text x="300" y="340" font-family="system-ui, sans-serif" font-size="20" font-weight="700" fill="%23293b59" text-anchor="middle">House Keys on Study Table</text></svg>`,
  wallet: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><defs><linearGradient id="bgW" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23f2f6fc"/><stop offset="100%" stop-color="%23dce5f2"/></linearGradient><linearGradient id="leather" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23475d7d"/><stop offset="100%" stop-color="%23293b59"/></linearGradient><linearGradient id="card" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%2383cfff"/><stop offset="100%" stop-color="%23b9b5ff"/></linearGradient></defs><rect width="600" height="400" fill="url(%23bgW)"/><circle cx="300" cy="200" r="140" fill="white" opacity="0.75"/><rect x="190" y="140" width="220" height="135" rx="18" fill="url(%23leather)" filter="drop-shadow(0 14px 24px rgba(41,59,89,0.2))"/><rect x="220" y="115" width="160" height="50" rx="8" fill="url(%23card)" opacity="0.95"/><rect x="200" y="195" width="200" height="70" rx="12" fill="%23172439"/><line x1="220" y1="230" x2="380" y2="230" stroke="%2383cfff" stroke-width="4" stroke-dasharray="8 6"/><text x="300" y="340" font-family="system-ui, sans-serif" font-size="20" font-weight="700" fill="%23293b59" text-anchor="middle">Leather Wallet in Jacket Pocket</text></svg>`,
  airpods: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><defs><linearGradient id="bgA" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23fafcff"/><stop offset="100%" stop-color="%23dce5f2"/></linearGradient><linearGradient id="whiteCase" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23ffffff"/><stop offset="100%" stop-color="%23dce5f2"/></linearGradient></defs><rect width="600" height="400" fill="url(%23bgA)"/><circle cx="300" cy="200" r="140" fill="white" opacity="0.8"/><rect x="220" y="130" width="160" height="130" rx="42" fill="url(%23whiteCase)" filter="drop-shadow(0 16px 28px rgba(41,59,89,0.18))"/><ellipse cx="300" cy="180" rx="72" ry="3" fill="%238999ae"/><circle cx="300" cy="205" r="4.5" fill="%2383cfff"/><text x="300" y="340" font-family="system-ui, sans-serif" font-size="20" font-weight="700" fill="%23293b59" text-anchor="middle">AirPods Pro on Bedside Table</text></svg>`,
  watch: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><defs><linearGradient id="bgWatch" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23fafcff"/><stop offset="100%" stop-color="%23dce5f2"/></linearGradient><linearGradient id="dial" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23293b59"/><stop offset="100%" stop-color="%23172439"/></linearGradient></defs><rect width="600" height="400" fill="url(%23bgWatch)"/><circle cx="300" cy="200" r="140" fill="white" opacity="0.75"/><rect x="278" y="70" width="44" height="260" rx="8" fill="%238999ae"/><circle cx="300" cy="200" r="62" fill="%23dce5f2" stroke="%2383cfff" stroke-width="4"/><circle cx="300" cy="200" r="54" fill="url(%23dial)"/><line x1="300" y1="200" x2="300" y2="165" stroke="%2383cfff" stroke-width="3" stroke-linecap="round"/><line x1="300" y1="200" x2="325" y2="200" stroke="%23b9b5ff" stroke-width="3" stroke-linecap="round"/><circle cx="300" cy="200" r="4" fill="%23ffffff"/><text x="300" y="340" font-family="system-ui, sans-serif" font-size="20" font-weight="700" fill="%23293b59" text-anchor="middle">Titan Watch in Dresser Tray</text></svg>`,
  backpack: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><defs><linearGradient id="bgB" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23fafcff"/><stop offset="100%" stop-color="%23dce5f2"/></linearGradient><linearGradient id="bag" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23475d7d"/><stop offset="100%" stop-color="%23293b59"/></linearGradient></defs><rect width="600" height="400" fill="url(%23bgB)"/><circle cx="300" cy="200" r="140" fill="white" opacity="0.75"/><path d="M220 160 C220 110, 380 110, 380 160 L395 280 C395 300, 375 310, 300 310 C225 310, 205 300, 205 280 Z" fill="url(%23bag)" filter="drop-shadow(0 14px 22px rgba(41,59,89,0.25))"/><rect x="240" y="210" width="120" height="75" rx="14" fill="%23172439"/><path d="M265 110 C265 80, 335 80, 335 110" fill="none" stroke="%2383cfff" stroke-width="8" stroke-linecap="round"/><text x="300" y="340" font-family="system-ui, sans-serif" font-size="20" font-weight="700" fill="%23293b59" text-anchor="middle">Campus Backpack by Armchair</text></svg>`,
  memorySunset: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><defs><linearGradient id="sky" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="%23b9b5ff"/><stop offset="40%" stop-color="%2383cfff"/><stop offset="70%" stop-color="%23dce5f2"/><stop offset="100%" stop-color="%23293b59"/></linearGradient><linearGradient id="water" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="%23475d7d"/><stop offset="100%" stop-color="%23172439"/></linearGradient></defs><rect width="800" height="320" fill="url(%23sky)"/><circle cx="400" cy="220" r="60" fill="%23ffffff" opacity="0.95" filter="drop-shadow(0 0 40px %2383cfff)"/><rect y="320" width="800" height="180" fill="url(%23water)"/><ellipse cx="400" cy="360" rx="140" ry="20" fill="%2383cfff" opacity="0.4"/><ellipse cx="400" cy="400" rx="190" ry="16" fill="%23b9b5ff" opacity="0.3"/><text x="400" y="475" font-family="system-ui, sans-serif" font-size="22" font-weight="700" fill="%23dce5f2" text-anchor="middle">Marine Drive Sunset Walk</text></svg>`,
  memoryCoffee: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><defs><linearGradient id="warm" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23fafcff"/><stop offset="100%" stop-color="%23dce5f2"/></linearGradient><linearGradient id="ceramic" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23ffffff"/><stop offset="100%" stop-color="%23aabbd1"/></linearGradient></defs><rect width="800" height="500" fill="url(%23warm)"/><circle cx="400" cy="240" r="180" fill="white" opacity="0.8"/><rect x="320" y="150" width="160" height="140" rx="20" fill="url(%23ceramic)" filter="drop-shadow(0 18px 24px rgba(41,59,89,0.15))"/><path d="M475 180 C520 180, 520 240, 475 240" fill="none" stroke="%23ffffff" stroke-width="16" stroke-linecap="round"/><ellipse cx="400" cy="165" rx="65" ry="20" fill="%23293b59"/><ellipse cx="400" cy="165" rx="50" ry="14" fill="%23475d7d"/><path d="M380 130 Q370 100 390 70 M400 125 Q410 95 395 65 M420 130 Q430 100 415 70" fill="none" stroke="%2383cfff" stroke-width="4" stroke-linecap="round" opacity="0.7"/><text x="400" y="440" font-family="system-ui, sans-serif" font-size="22" font-weight="700" fill="%23293b59" text-anchor="middle">Morning Espresso &amp; Project Launch</text></svg>`,
  memoryHike: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><defs><linearGradient id="skyHike" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="%23b9b5ff"/><stop offset="100%" stop-color="%23fafcff"/></linearGradient><linearGradient id="mtn1" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="%23647dab"/><stop offset="100%" stop-color="%23293b59"/></linearGradient><linearGradient id="mtn2" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="%23475d7d"/><stop offset="100%" stop-color="%23172439"/></linearGradient></defs><rect width="800" height="500" fill="url(%23skyHike)"/><circle cx="620" cy="120" r="45" fill="%23ffffff" opacity="0.9"/><polygon points="200,100 50,420 350,420" fill="url(%23mtn1)" opacity="0.85"/><polygon points="450,150 250,460 650,460" fill="url(%23mtn2)"/><path d="M0,430 Q400,380 800,430 L800,500 L0,500 Z" fill="%23293b59"/><text x="400" y="475" font-family="system-ui, sans-serif" font-size="22" font-weight="700" fill="%23dce5f2" text-anchor="middle">Mountain Mist &amp; Pine Trail</text></svg>`,

  // Familiar People Avatars (Silver, icy blue and lavender metallic portraits)
  personRahul: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><defs><linearGradient id="bgR" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23dce5f2"/><stop offset="100%" stop-color="%2383cfff"/></linearGradient></defs><rect width="400" height="400" rx="40" fill="url(%23bgR)"/><circle cx="200" cy="160" r="70" fill="%23fed7aa"/><path d="M130 145 C130 90, 270 90, 270 145 C270 120, 240 105, 200 105 C160 105, 130 120, 130 145 Z" fill="%23293b59"/><circle cx="175" cy="160" r="6" fill="%23172439"/><circle cx="225" cy="160" r="6" fill="%23172439"/><path d="M185 190 Q200 205 215 190" fill="none" stroke="%239a3412" stroke-width="4" stroke-linecap="round"/><path d="M100 350 C100 260, 300 260, 300 350 Z" fill="%23647dab"/></svg>`,
  personNeha: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><defs><linearGradient id="bgN" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23dce5f2"/><stop offset="100%" stop-color="%23b9b5ff"/></linearGradient></defs><rect width="400" height="400" rx="40" fill="url(%23bgN)"/><circle cx="200" cy="165" r="68" fill="%23ffedd5"/><path d="M120 180 C120 80, 280 80, 280 180 C290 230, 270 280, 270 280 L130 280 C130 280, 110 230, 120 180 Z" fill="%23374151" opacity="0.95"/><circle cx="200" cy="165" r="65" fill="%23fed7aa"/><circle cx="178" cy="162" r="5.5" fill="%23172439"/><circle cx="222" cy="162" r="5.5" fill="%23172439"/><path d="M185 192 Q200 206 215 192" fill="none" stroke="%239a3412" stroke-width="4" stroke-linecap="round"/><path d="M90 350 C90 260, 310 260, 310 350 Z" fill="%23b9b5ff"/></svg>`,
  personDoctor: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><defs><linearGradient id="bgD" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23fafcff"/><stop offset="100%" stop-color="%2383cfff"/></linearGradient></defs><rect width="400" height="400" rx="40" fill="url(%23bgD)"/><circle cx="200" cy="160" r="70" fill="%23fed7aa"/><path d="M135 130 C135 85, 265 85, 265 130 Z" fill="%238999ae"/><circle cx="175" cy="158" r="5.5" fill="%23172439"/><circle cx="225" cy="158" r="5.5" fill="%23172439"/><rect x="160" y="148" width="30" height="20" rx="4" fill="none" stroke="%23293b59" stroke-width="3"/><rect x="210" y="148" width="30" height="20" rx="4" fill="none" stroke="%23293b59" stroke-width="3"/><line x1="190" y1="158" x2="210" y2="158" stroke="%23293b59" stroke-width="3"/><path d="M100 350 C100 260, 300 260, 300 350 Z" fill="%23293b59"/><path d="M170 250 L200 300 L230 250" fill="%23ffffff"/></svg>`,
  personMeera: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><defs><linearGradient id="bgM" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23fafcff"/><stop offset="100%" stop-color="%23dce5f2"/></linearGradient></defs><rect width="400" height="400" rx="40" fill="url(%23bgM)"/><circle cx="200" cy="165" r="68" fill="%23fed7aa"/><path d="M125 155 C125 90, 275 90, 275 155 Z" fill="%23aabbd1"/><circle cx="178" cy="165" r="5" fill="%23172439"/><circle cx="222" cy="165" r="5" fill="%23172439"/><path d="M188 194 Q200 205 212 194" fill="none" stroke="%239a3412" stroke-width="4" stroke-linecap="round"/><path d="M95 350 C95 260, 305 260, 305 350 Z" fill="%2383cfff"/></svg>`,

  // Familiar Places
  placeLivingRoom: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><defs><linearGradient id="wall" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23fafcff"/><stop offset="100%" stop-color="%23dce5f2"/></linearGradient></defs><rect width="600" height="400" fill="url(%23wall)"/><rect y="260" width="600" height="140" fill="%23293b59" opacity="0.1"/><rect x="180" y="170" width="240" height="130" rx="28" fill="%23647dab"/><rect x="220" y="210" width="160" height="80" rx="14" fill="%23475d7d"/><rect x="100" y="80" width="90" height="130" rx="12" fill="%23ffffff" stroke="%2383cfff" stroke-width="5"/><circle cx="480" cy="130" r="30" fill="%23b9b5ff" opacity="0.8"/><rect x="475" y="160" width="10" height="140" fill="%238999ae"/><text x="300" y="360" font-family="system-ui, sans-serif" font-size="20" font-weight="700" fill="%23293b59" text-anchor="middle">Living Room &amp; Favorite Armchair</text></svg>`,
  placeKitchen: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><defs><linearGradient id="kbg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23fafcff"/><stop offset="100%" stop-color="%23dce5f2"/></linearGradient></defs><rect width="600" height="400" fill="url(%23kbg)"/><rect y="220" width="600" height="180" fill="%23293b59" opacity="0.1"/><rect x="80" y="200" width="440" height="140" rx="16" fill="%23ffffff" stroke="%2383cfff" stroke-width="3"/><rect x="150" y="140" width="70" height="60" rx="12" fill="%2383cfff"/><path d="M190 140 Q210 120 220 140" fill="none" stroke="%23293b59" stroke-width="6"/><circle cx="340" cy="170" r="24" fill="%23b9b5ff"/><circle cx="380" cy="170" r="20" fill="%23dce5f2"/><text x="300" y="370" font-family="system-ui, sans-serif" font-size="20" font-weight="700" fill="%23293b59" text-anchor="middle">Kitchen &amp; Tea Counter</text></svg>`,
  placeBedroom: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><defs><linearGradient id="bbg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23fafcff"/><stop offset="100%" stop-color="%23dce5f2"/></linearGradient></defs><rect width="600" height="400" fill="url(%23bbg)"/><rect x="140" y="180" width="320" height="140" rx="20" fill="%23647dab"/><rect x="120" y="140" width="360" height="50" rx="16" fill="%23293b59"/><rect x="180" y="195" width="100" height="40" rx="10" fill="%23ffffff"/><rect x="320" y="195" width="100" height="40" rx="10" fill="%23ffffff"/><circle cx="80" cy="220" r="28" fill="%2383cfff" opacity="0.8"/><rect x="60" y="240" width="40" height="80" rx="8" fill="%238999ae"/><text x="300" y="370" font-family="system-ui, sans-serif" font-size="20" font-weight="700" fill="%23293b59" text-anchor="middle">Master Bedroom &amp; Nightstand</text></svg>`,
  placeGarden: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400"><defs><linearGradient id="gbg" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="%23fafcff"/><stop offset="50%" stop-color="%23dce5f2"/><stop offset="100%" stop-color="%2383cfff"/></linearGradient></defs><rect width="600" height="400" fill="url(%23gbg)"/><circle cx="480" cy="90" r="40" fill="%23ffffff" opacity="0.95"/><path d="M0 320 Q150 270 300 300 Q450 330 600 280 L600 400 L0 400 Z" fill="%23293b59"/><circle cx="160" cy="270" r="35" fill="%2383cfff"/><circle cx="280" cy="250" r="45" fill="%23647dab"/><circle cx="420" cy="265" r="38" fill="%23b9b5ff"/><text x="300" y="375" font-family="system-ui, sans-serif" font-size="20" font-weight="700" fill="%23ffffff" text-anchor="middle">Garden Veranda &amp; Sunshine</text></svg>`,
};

export const INITIAL_BELONGINGS: Belonging[] = [
  {
    id: 'item-1',
    name: 'House Keys',
    category: 'Essentials',
    lastKnownLocation: 'Study table',
    description: 'Attached to platinum metallic carabiner with gym tag and mailbox key.',
    photoUrl: DEFAULT_ILLUSTRATIONS.keys,
    dateAdded: '2026-11-01T09:00:00.000Z',
    lastUpdated: new Date().toISOString(),
    status: 'safe',
    tags: ['Daily', 'Home', 'Carabiner'],
    enteredBy: 'user',
  },
  {
    id: 'item-2',
    name: 'Reading Glasses',
    category: 'Essentials',
    lastKnownLocation: 'Bedside nightstand drawer',
    description: 'Black framed reading glasses with anti-glare lenses.',
    photoUrl: DEFAULT_ILLUSTRATIONS.keys,
    dateAdded: '2026-11-02T10:15:00.000Z',
    lastUpdated: new Date(Date.now() - 3600000 * 2).toISOString(),
    status: 'safe',
    tags: ['Daily', 'Vision', 'Bedside'],
    enteredBy: 'caregiver',
  },
  {
    id: 'item-3',
    name: 'Leather Wallet',
    category: 'Essentials',
    lastKnownLocation: 'Jacket inner pocket',
    description: 'Matte charcoal slim bifold with driver ID, transit card, and backup currency.',
    photoUrl: DEFAULT_ILLUSTRATIONS.wallet,
    dateAdded: '2026-11-02T10:15:00.000Z',
    lastUpdated: new Date(Date.now() - 3600000 * 5).toISOString(),
    status: 'safe',
    tags: ['Cards', 'Important', 'Pocket'],
    enteredBy: 'user',
  },
  {
    id: 'item-4',
    name: 'AirPods Pro',
    category: 'Tech & Gadgets',
    lastKnownLocation: 'Bedside nightstand',
    description: 'White case with chrome metallic protective sleeve, 90% charge.',
    photoUrl: DEFAULT_ILLUSTRATIONS.airpods,
    dateAdded: '2026-11-03T14:30:00.000Z',
    lastUpdated: new Date(Date.now() - 3600000 * 4).toISOString(),
    status: 'safe',
    tags: ['Audio', 'Tech', 'Music'],
    enteredBy: 'user',
  },
  {
    id: 'item-5',
    name: 'Titan Minimalist Watch',
    category: 'Accessories',
    lastKnownLocation: 'Dresser top tray',
    description: 'Silver mesh strap with deep midnight blue face.',
    photoUrl: DEFAULT_ILLUSTRATIONS.watch,
    dateAdded: '2026-11-04T08:00:00.000Z',
    lastUpdated: new Date(Date.now() - 3600000 * 24).toISOString(),
    status: 'safe',
    tags: ['Style', 'Silver', 'Accessories'],
    enteredBy: 'user',
  },
  {
    id: 'item-6',
    name: 'Campus Backpack',
    category: 'Work & School',
    lastKnownLocation: 'Living room armchair',
    description: 'Forest green weatherproof pack containing water bottle and notebook.',
    photoUrl: DEFAULT_ILLUSTRATIONS.backpack,
    dateAdded: '2026-11-05T11:45:00.000Z',
    lastUpdated: new Date(Date.now() - 3600000 * 3).toISOString(),
    status: 'safe',
    tags: ['Work', 'Study', 'Bag'],
    enteredBy: 'caregiver',
  },
];

export const INITIAL_MEMORIES: Memory[] = [
  {
    id: 'mem-1',
    title: 'Marine Drive Sunset Walk',
    description: 'Breezy evening watching the sun dip into the horizon with chilled coconut water and ambient waves. Unmatched peace.',
    date: '2026-11-04',
    locationName: 'Marine Drive Promenade',
    mood: 'Peaceful',
    photoUrl: DEFAULT_ILLUSTRATIONS.memorySunset,
    tags: ['Sunset', 'Peace', 'Mumbai'],
    isFavorite: true,
    createdAt: '2026-11-04T18:30:00.000Z',
    enteredBy: 'user',
  },
  {
    id: 'mem-2',
    title: 'Morning Espresso & Chai on the Veranda',
    description: 'That quiet 7 AM clarity before everyone woke up. Warm steam rising, feeling calm, happy, and genuinely loved.',
    date: '2026-11-05',
    locationName: 'Veranda',
    mood: 'Inspiring',
    photoUrl: DEFAULT_ILLUSTRATIONS.memoryCoffee,
    tags: ['Focus', 'Coffee', 'Chai'],
    isFavorite: true,
    createdAt: '2026-11-05T07:20:00.000Z',
    enteredBy: 'caregiver',
  },
  {
    id: 'mem-3',
    title: 'Mountain Mist & Pine Trail with Family',
    description: 'Early morning hike along the pine trail with cool mountain mist. Refreshing crisp air that completely resets the mind.',
    date: '2026-10-28',
    locationName: 'Hilltop Pine Trail',
    mood: 'Joyful',
    photoUrl: DEFAULT_ILLUSTRATIONS.memoryHike,
    tags: ['Nature', 'Hike', 'Family'],
    isFavorite: true,
    createdAt: '2026-10-28T10:10:00.000Z',
    enteredBy: 'user',
  },
];

export const INITIAL_PEOPLE: FamiliarPerson[] = [
  {
    id: 'person-1',
    name: 'Rahul',
    relationship: 'Grandson',
    description: 'Rahul is your grandson. He visits on Sundays, brings your favorite almond cookies, and loves playing chess with you.',
    photoUrl: DEFAULT_ILLUSTRATIONS.personRahul,
    phone: '+1 (555) 345-6789',
    isTrustedContact: true,
    enteredBy: 'caregiver',
    createdAt: '2026-11-01T10:00:00.000Z',
  },
  {
    id: 'person-2',
    name: 'Neha',
    relationship: 'Daughter',
    description: 'Neha is your daughter. She calls every evening at 6:00 PM to check in. She lives 10 minutes away and takes care of your appointments.',
    photoUrl: DEFAULT_ILLUSTRATIONS.personNeha,
    phone: '+1 (555) 890-1234',
    isTrustedContact: true,
    enteredBy: 'caregiver',
    createdAt: '2026-11-01T10:05:00.000Z',
  },
  {
    id: 'person-3',
    name: 'Dr. Sharma',
    relationship: 'Family Physician',
    description: 'Dr. Sharma is your friendly family doctor at Green Valley Clinic. He is very patient and has known our family for 15 years.',
    photoUrl: DEFAULT_ILLUSTRATIONS.personDoctor,
    phone: '+1 (555) 456-7890',
    isTrustedContact: true,
    enteredBy: 'caregiver',
    createdAt: '2026-11-01T10:10:00.000Z',
  },
  {
    id: 'person-4',
    name: 'Meera',
    relationship: 'Sister',
    description: 'Meera is your loving younger sister. You love reminiscing about childhood stories and laughing together on the phone.',
    photoUrl: DEFAULT_ILLUSTRATIONS.personMeera,
    phone: '+1 (555) 789-0123',
    isTrustedContact: true,
    enteredBy: 'user',
    createdAt: '2026-11-01T10:15:00.000Z',
  },
];

export const INITIAL_REMINDERS: DailyReminder[] = [
  {
    id: 'rem-1',
    title: 'Morning Breakfast & Warm Chai',
    time: '08:30',
    category: 'meal',
    completed: true,
    repeat: 'daily',
    notes: 'Fresh toast, fruits, and warm herbal chai in the kitchen.',
    enteredBy: 'caregiver',
    createdAt: '2026-11-01T08:00:00.000Z',
  },
  {
    id: 'rem-2',
    title: 'Drink a Fresh Glass of Water',
    time: '11:00',
    category: 'water',
    completed: false,
    repeat: 'daily',
    notes: 'Stay hydrated with cool water from the glass jug.',
    enteredBy: 'caregiver',
    createdAt: '2026-11-01T08:00:00.000Z',
  },
  {
    id: 'rem-3',
    title: 'Nutritious Lunch & Rest',
    time: '13:00',
    category: 'meal',
    completed: false,
    repeat: 'daily',
    notes: 'Steamed rice, lentils, and fresh green salad prepared with care.',
    enteredBy: 'caregiver',
    createdAt: '2026-11-01T08:00:00.000Z',
  },
  {
    id: 'rem-4',
    title: 'Garden Veranda Stroll',
    time: '16:30',
    category: 'activity',
    completed: false,
    repeat: 'daily',
    notes: 'Gentle walk around the potted plants to breathe fresh evening air.',
    enteredBy: 'user',
    createdAt: '2026-11-01T08:00:00.000Z',
  },
  {
    id: 'rem-5',
    title: 'Evening Call with Neha (Daughter)',
    time: '18:00',
    category: 'family',
    completed: false,
    repeat: 'daily',
    notes: 'Neha calls to hear about your day and chat.',
    enteredBy: 'caregiver',
    createdAt: '2026-11-01T08:00:00.000Z',
  },
];

export const INITIAL_MESSAGES: FamilyMessage[] = [
  {
    id: 'msg-1',
    senderName: 'Neha',
    senderRelationship: 'Daughter',
    senderPhotoUrl: DEFAULT_ILLUSTRATIONS.personNeha,
    message: 'Good morning Papa! Have a peaceful and happy day. I placed fresh mangoes in the kitchen fridge for your lunch. Love you lots!',
    timestamp: 'Today, 8:15 AM',
    isHearted: true,
  },
  {
    id: 'msg-2',
    senderName: 'Rahul',
    senderRelationship: 'Grandson',
    senderPhotoUrl: DEFAULT_ILLUSTRATIONS.personRahul,
    message: 'Hi Dadu! Looking forward to seeing you this Sunday for our chess game. Make sure to take your gentle afternoon walk today!',
    timestamp: 'Yesterday, 5:40 PM',
    isHearted: true,
  },
  {
    id: 'msg-3',
    senderName: 'Meera',
    senderRelationship: 'Sister',
    senderPhotoUrl: DEFAULT_ILLUSTRATIONS.personMeera,
    message: 'Brother, I was thinking about our childhood in Shimla today! Sending you lots of warmth and smiles.',
    timestamp: '2 days ago',
    isHearted: false,
  },
];

export const INITIAL_PLACES: FamiliarPlace[] = [
  {
    id: 'place-1',
    name: 'Living Room',
    description: 'Your cozy living room. Your favorite green armchair, soft cushions, and reading lamp are right beside the window.',
    directions: 'Just across the central hallway from your bedroom.',
    photoUrl: DEFAULT_ILLUSTRATIONS.placeLivingRoom,
    enteredBy: 'caregiver',
    createdAt: '2026-11-01T10:00:00.000Z',
  },
  {
    id: 'place-2',
    name: 'Kitchen & Tea Counter',
    description: 'Your kitchen where fresh tea and healthy snacks are prepared. The water jug and fruit basket are always on the main counter.',
    directions: 'Walk past the living room and turn right into the bright archway.',
    photoUrl: DEFAULT_ILLUSTRATIONS.placeKitchen,
    enteredBy: 'caregiver',
    createdAt: '2026-11-01T10:05:00.000Z',
  },
  {
    id: 'place-3',
    name: 'Master Bedroom',
    description: 'Your peaceful sleeping sanctuary. Your reading glasses rest in the nightstand drawer, and your clothes are hung in the wardrobe.',
    directions: 'Located at the quiet, sunlit end of the main hallway.',
    photoUrl: DEFAULT_ILLUSTRATIONS.placeBedroom,
    enteredBy: 'caregiver',
    createdAt: '2026-11-01T10:10:00.000Z',
  },
  {
    id: 'place-4',
    name: 'Garden Veranda',
    description: 'The outdoor sunlit terrace with potted ferns, fragrant blossoms, and morning birds. A serene spot to sit with warm morning tea.',
    directions: 'Open the sliding glass doors next to the dining table.',
    photoUrl: DEFAULT_ILLUSTRATIONS.placeGarden,
    enteredBy: 'caregiver',
    createdAt: '2026-11-01T10:15:00.000Z',
  },
];

export const GENTLE_GUIDES: GentleGuide[] = [
  {
    id: 'guide-tea',
    title: 'Preparing a Warm Cup of Herbal Tea',
    description: 'Simple, calming steps to prepare your morning or evening tea safely.',
    iconName: 'Coffee',
    steps: [
      {
        stepNumber: 1,
        title: 'Walk to the Kitchen Counter',
        instruction: 'Head gently to the kitchen. Your favorite porcelain mug is clean and waiting on the wooden tray.',
      },
      {
        stepNumber: 2,
        title: 'Pour Warm Water',
        instruction: 'Carefully pour warm water from the electric kettle into your cup.',
      },
      {
        stepNumber: 3,
        title: 'Dip Your Tea Bag',
        instruction: 'Place one herbal tea bag into the water. Let it rest gently for two minutes while you enjoy the soothing aroma.',
      },
      {
        stepNumber: 4,
        title: 'Sit Comfortably & Enjoy',
        instruction: 'Carry your cup to your armchair in the living room. Sit comfortably and take gentle, relaxing sips.',
      },
    ],
  },
  {
    id: 'guide-walk',
    title: 'Getting Ready for an Afternoon Stroll',
    description: 'Easy routine before stepping into the garden or walking path.',
    iconName: 'Footprints',
    steps: [
      {
        stepNumber: 1,
        title: 'Take Your House Keys',
        instruction: 'Check your study table for your house keys on the green carabiner and slip them into your pocket.',
      },
      {
        stepNumber: 2,
        title: 'Put on Comfortable Walking Shoes',
        instruction: 'Sit on the bench near the front door and slip into your comfortable walking shoes.',
      },
      {
        stepNumber: 3,
        title: 'Carry Your Water Bottle',
        instruction: 'Pick up your water bottle from the kitchen counter so you stay refreshed.',
      },
      {
        stepNumber: 4,
        title: 'Step Outside Gently',
        instruction: 'Step outside into the gentle sunshine, take deep refreshing breaths, and enjoy the open air.',
      },
    ],
  },
  {
    id: 'guide-visit',
    title: 'Getting Ready for a Family Visit',
    description: 'Relaxing preparation for when Neha or Rahul come over.',
    iconName: 'HeartHandshake',
    steps: [
      {
        stepNumber: 1,
        title: 'Freshen Up',
        instruction: 'Wash your face with cool, refreshing water and gently comb your hair in the bathroom.',
      },
      {
        stepNumber: 2,
        title: 'Put on Your Favorite Shirt',
        instruction: 'Select a clean, soft cotton shirt from your bedroom wardrobe.',
      },
      {
        stepNumber: 3,
        title: 'Set up the Living Room Table',
        instruction: 'Place glasses of water and a plate of biscuits on the living room coffee table.',
      },
      {
        stepNumber: 4,
        title: 'Relax & Await Their Smile',
        instruction: 'Sit in your favorite armchair. They are excited to see you and spend time together!',
      },
    ],
  },
];

/**
 * Belongings CRUD
 */
export async function getBelongings(): Promise<Belonging[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_BELONGINGS, 'readonly');
    const store = tx.objectStore(STORE_BELONGINGS);
    const req = store.getAll();

    req.onsuccess = async () => {
      let results: Belonging[] = req.result || [];
      if (results.length === 0) {
        await seedInitialData();
        results = INITIAL_BELONGINGS;
      }
      resolve(results.sort((a, b) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime()));
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveBelonging(item: Belonging): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_BELONGINGS, 'readwrite');
    const store = tx.objectStore(STORE_BELONGINGS);
    const req = store.put(item);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function deleteBelonging(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_BELONGINGS, 'readwrite');
    const store = tx.objectStore(STORE_BELONGINGS);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function updateBelongingLocation(
  id: string,
  newLocation: string,
  enteredBy: 'user' | 'caregiver' = 'user',
  note?: string,
  status?: 'safe' | 'looking'
): Promise<Belonging | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_BELONGINGS, 'readwrite');
    const store = tx.objectStore(STORE_BELONGINGS);
    const req = store.get(id);

    req.onsuccess = () => {
      const item: Belonging = req.result;
      if (!item) {
        resolve(null);
        return;
      }
      const now = new Date().toISOString();
      const prevLoc = item.lastKnownLocation?.trim();
      const nextLoc = newLocation.trim();
      const history: LocationHistoryEntry[] = Array.isArray(item.locationHistory)
        ? [...item.locationHistory]
        : [];

      if (prevLoc && prevLoc.toLowerCase() !== nextLoc.toLowerCase()) {
        const lastHist = history[0];
        if (!lastHist || lastHist.location.toLowerCase() !== prevLoc.toLowerCase()) {
          history.unshift({
            location: prevLoc,
            timestamp: item.lastUpdated || item.dateAdded || now,
            enteredBy: item.enteredBy,
          });
        }
      }

      if (nextLoc) {
        const lastHist = history[0];
        if (!lastHist || lastHist.location.toLowerCase() !== nextLoc.toLowerCase() || note) {
          history.unshift({
            location: nextLoc,
            timestamp: now,
            note: note?.trim() || undefined,
            enteredBy,
          });
        }
      }

      item.locationHistory = history.slice(0, 20);
      item.lastKnownLocation = nextLoc || item.lastKnownLocation;
      item.lastUpdated = now;
      item.enteredBy = enteredBy;
      if (status) {
        item.status = status;
      }
      if (note && note.trim()) {
        item.description = item.description
          ? `${item.description}\nNote (${new Date().toLocaleDateString()}): ${note.trim()}`
          : note.trim();
      }

      const updateReq = store.put(item);
      updateReq.onsuccess = () => resolve(item);
      updateReq.onerror = () => reject(updateReq.error);
    };
    req.onerror = () => reject(req.error);
  });
}

const LOCAL_STORAGE_MEMORIES_KEY = 'findly_memories';

/**
 * Memories CRUD with dual persistence (IndexedDB + localStorage findly_memories)
 */
export async function getMemories(): Promise<Memory[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEMORIES, 'readonly');
    const store = tx.objectStore(STORE_MEMORIES);
    const req = store.getAll();

    req.onsuccess = async () => {
      let results: Memory[] = req.result || [];
      // Also check if user has memories previously stored in localStorage "findly_memories"
      try {
        const rawLocal = localStorage.getItem(LOCAL_STORAGE_MEMORIES_KEY);
        if (rawLocal) {
          const parsed = JSON.parse(rawLocal);
          if (Array.isArray(parsed) && parsed.length > 0) {
            // merge legacy items if not in IDB
            const existingIds = new Set(results.map(r => r.id));
            let addedFromLocal = false;
            for (const item of parsed) {
              if (item && item.id && !existingIds.has(item.id)) {
                results.push(item);
                addedFromLocal = true;
              }
            }
            if (addedFromLocal) {
              const saveTx = db.transaction(STORE_MEMORIES, 'readwrite');
              const s = saveTx.objectStore(STORE_MEMORIES);
              for (const r of results) s.put(r);
            }
          }
        }
      } catch (e) {
        console.warn('Could not read findly_memories from localStorage', e);
      }

      if (results.length === 0) {
        await seedInitialData();
        results = INITIAL_MEMORIES;
      }
      // Mirror to localStorage 'findly_memories'
      try {
        localStorage.setItem(LOCAL_STORAGE_MEMORIES_KEY, JSON.stringify(results));
      } catch {}

      resolve(results.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveMemory(memory: Memory): Promise<void> {
  const normalizedMemory: Memory = {
    ...memory,
    locationName: memory.locationName?.trim() || memory.lastKnownLocation?.trim() || undefined,
    lastKnownLocation: memory.lastKnownLocation?.trim() || memory.locationName?.trim() || undefined,
  };
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEMORIES, 'readwrite');
    const store = tx.objectStore(STORE_MEMORIES);
    const req = store.put(normalizedMemory);
    req.onsuccess = () => {
      // Sync to localStorage 'findly_memories'
      try {
        const rawLocal = localStorage.getItem(LOCAL_STORAGE_MEMORIES_KEY);
        let list: Memory[] = rawLocal ? JSON.parse(rawLocal) : [];
        if (!Array.isArray(list)) list = [];
        const idx = list.findIndex(m => m.id === normalizedMemory.id);
        if (idx >= 0) list[idx] = normalizedMemory;
        else list.unshift(normalizedMemory);
        localStorage.setItem(LOCAL_STORAGE_MEMORIES_KEY, JSON.stringify(list));
      } catch (e) {
        console.warn('localStorage sync failed', e);
        window.dispatchEvent(
          new CustomEvent('findly-storage-warning', {
            detail:
              'Device Local Storage is nearly full. Please export a backup in Settings or remove unused large photos so nothing is lost.',
          })
        );
      }
      resolve();
    };
    req.onerror = () => reject(req.error);
  });
}

export async function updateMemoryLocation(
  id: string,
  newLocation: string,
  note?: string
): Promise<Memory | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEMORIES, 'readwrite');
    const store = tx.objectStore(STORE_MEMORIES);
    const req = store.get(id);

    req.onsuccess = () => {
      const mem: Memory = req.result;
      if (!mem) {
        resolve(null);
        return;
      }
      const now = new Date().toISOString();
      const prevLoc = (mem.lastKnownLocation || mem.locationName || '').trim();
      const nextLoc = newLocation.trim();
      const history: LocationHistoryEntry[] = Array.isArray(mem.locationHistory)
        ? [...mem.locationHistory]
        : [];

      if (prevLoc && prevLoc.toLowerCase() !== nextLoc.toLowerCase()) {
        const lastHist = history[0];
        if (!lastHist || lastHist.location.toLowerCase() !== prevLoc.toLowerCase()) {
          history.unshift({
            location: prevLoc,
            timestamp: mem.createdAt || now,
          });
        }
      }
      if (nextLoc) {
        history.unshift({
          location: nextLoc,
          timestamp: now,
          note: note?.trim() || undefined,
        });
      }

      mem.locationHistory = history.slice(0, 20);
      mem.locationName = nextLoc || mem.locationName;
      mem.lastKnownLocation = nextLoc || mem.lastKnownLocation;
      if (note && note.trim()) {
        mem.locationNotes = note.trim();
      }

      const updateReq = store.put(mem);
      updateReq.onsuccess = () => {
        try {
          const rawLocal = localStorage.getItem(LOCAL_STORAGE_MEMORIES_KEY);
          let list: Memory[] = rawLocal ? JSON.parse(rawLocal) : [];
          if (!Array.isArray(list)) list = [];
          const idx = list.findIndex((m) => m.id === mem.id);
          if (idx >= 0) list[idx] = mem;
          else list.unshift(mem);
          localStorage.setItem(LOCAL_STORAGE_MEMORIES_KEY, JSON.stringify(list));
        } catch (e) {
          console.warn('localStorage sync failed', e);
        }
        resolve(mem);
      };
      updateReq.onerror = () => reject(updateReq.error);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteMemory(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEMORIES, 'readwrite');
    const store = tx.objectStore(STORE_MEMORIES);
    const req = store.delete(id);
    req.onsuccess = () => {
      try {
        const rawLocal = localStorage.getItem(LOCAL_STORAGE_MEMORIES_KEY);
        if (rawLocal) {
          const list: Memory[] = JSON.parse(rawLocal);
          if (Array.isArray(list)) {
            const updated = list.filter(m => m.id !== id);
            localStorage.setItem(LOCAL_STORAGE_MEMORIES_KEY, JSON.stringify(updated));
          }
        }
      } catch {}
      resolve();
    };
    req.onerror = () => reject(req.error);
  });
}

export async function toggleMemoryFavorite(id: string): Promise<boolean> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEMORIES, 'readwrite');
    const store = tx.objectStore(STORE_MEMORIES);
    const req = store.get(id);

    req.onsuccess = () => {
      const mem: Memory = req.result;
      if (!mem) {
        resolve(false);
        return;
      }
      mem.isFavorite = !mem.isFavorite;
      const updateReq = store.put(mem);
      updateReq.onsuccess = () => resolve(mem.isFavorite);
      updateReq.onerror = () => reject(updateReq.error);
    };
    req.onerror = () => reject(req.error);
  });
}

/**
 * Familiar People CRUD ("People I Know")
 */
export async function getFamiliarPeople(): Promise<FamiliarPerson[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PEOPLE, 'readonly');
    const store = tx.objectStore(STORE_PEOPLE);
    const req = store.getAll();

    req.onsuccess = async () => {
      let results: FamiliarPerson[] = req.result || [];
      if (results.length === 0) {
        await seedInitialData();
        results = INITIAL_PEOPLE;
      }
      resolve(results);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveFamiliarPerson(person: FamiliarPerson): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PEOPLE, 'readwrite');
    const store = tx.objectStore(STORE_PEOPLE);
    const req = store.put(person);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function deleteFamiliarPerson(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PEOPLE, 'readwrite');
    const store = tx.objectStore(STORE_PEOPLE);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/**
 * Daily Routine Reminders CRUD
 */
export async function getDailyReminders(): Promise<DailyReminder[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_REMINDERS, 'readonly');
    const store = tx.objectStore(STORE_REMINDERS);
    const req = store.getAll();

    req.onsuccess = async () => {
      let results: DailyReminder[] = req.result || [];
      if (results.length === 0) {
        await seedInitialData();
        results = INITIAL_REMINDERS;
      }
      // Sort chronologically by time (HH:MM)
      resolve(results.sort((a, b) => a.time.localeCompare(b.time)));
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveDailyReminder(reminder: DailyReminder): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_REMINDERS, 'readwrite');
    const store = tx.objectStore(STORE_REMINDERS);
    const req = store.put(reminder);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function toggleReminderCompleted(id: string): Promise<boolean> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_REMINDERS, 'readwrite');
    const store = tx.objectStore(STORE_REMINDERS);
    const req = store.get(id);

    req.onsuccess = () => {
      const r: DailyReminder = req.result;
      if (!r) {
        resolve(false);
        return;
      }
      r.completed = !r.completed;
      const updateReq = store.put(r);
      updateReq.onsuccess = () => resolve(r.completed);
      updateReq.onerror = () => reject(updateReq.error);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteDailyReminder(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_REMINDERS, 'readwrite');
    const store = tx.objectStore(STORE_REMINDERS);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/**
 * Family Messages CRUD
 */
export async function getFamilyMessages(): Promise<FamilyMessage[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MESSAGES, 'readonly');
    const store = tx.objectStore(STORE_MESSAGES);
    const req = store.getAll();

    req.onsuccess = async () => {
      let results: FamilyMessage[] = req.result || [];
      if (results.length === 0) {
        await seedInitialData();
        results = INITIAL_MESSAGES;
      }
      resolve(results);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveFamilyMessage(msg: FamilyMessage): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MESSAGES, 'readwrite');
    const store = tx.objectStore(STORE_MESSAGES);
    const req = store.put(msg);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function toggleMessageHeart(id: string): Promise<boolean> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MESSAGES, 'readwrite');
    const store = tx.objectStore(STORE_MESSAGES);
    const req = store.get(id);

    req.onsuccess = () => {
      const m: FamilyMessage = req.result;
      if (!m) {
        resolve(false);
        return;
      }
      m.isHearted = !m.isHearted;
      const updateReq = store.put(m);
      updateReq.onsuccess = () => resolve(!!m.isHearted);
      updateReq.onerror = () => reject(updateReq.error);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteFamilyMessage(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MESSAGES, 'readwrite');
    const store = tx.objectStore(STORE_MESSAGES);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/**
 * Familiar Places CRUD ("Places Around Me")
 */
export async function getFamiliarPlaces(): Promise<FamiliarPlace[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PLACES, 'readonly');
    const store = tx.objectStore(STORE_PLACES);
    const req = store.getAll();

    req.onsuccess = async () => {
      let results: FamiliarPlace[] = req.result || [];
      if (results.length === 0) {
        await seedInitialData();
        results = INITIAL_PLACES;
      }
      resolve(results);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveFamiliarPlace(place: FamiliarPlace): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PLACES, 'readwrite');
    const store = tx.objectStore(STORE_PLACES);
    const req = store.put(place);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function deleteFamiliarPlace(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PLACES, 'readwrite');
    const store = tx.objectStore(STORE_PLACES);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/**
 * Gentle Guides
 */
export function getGentleGuides(): GentleGuide[] {
  return GENTLE_GUIDES;
}

/**
 * Seed all initial data
 */
export async function seedInitialData(): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(
    [STORE_BELONGINGS, STORE_MEMORIES, STORE_PEOPLE, STORE_REMINDERS, STORE_MESSAGES, STORE_PLACES],
    'readwrite'
  );

  const bStore = tx.objectStore(STORE_BELONGINGS);
  const mStore = tx.objectStore(STORE_MEMORIES);
  const pStore = tx.objectStore(STORE_PEOPLE);
  const rStore = tx.objectStore(STORE_REMINDERS);
  const msgStore = tx.objectStore(STORE_MESSAGES);
  const placeStore = tx.objectStore(STORE_PLACES);

  for (const b of INITIAL_BELONGINGS) bStore.put(b);
  for (const m of INITIAL_MEMORIES) mStore.put(m);
  for (const p of INITIAL_PEOPLE) pStore.put(p);
  for (const r of INITIAL_REMINDERS) rStore.put(r);
  for (const msg of INITIAL_MESSAGES) msgStore.put(msg);
  for (const pl of INITIAL_PLACES) placeStore.put(pl);

  return new Promise((resolve) => {
    tx.oncomplete = () => resolve();
  });
}

/**
 * Reset vault to defaults
 */
export async function resetVaultToDefaults(): Promise<void> {
  const db = await openDB();
  const tx = db.transaction(
    [STORE_BELONGINGS, STORE_MEMORIES, STORE_PEOPLE, STORE_REMINDERS, STORE_MESSAGES, STORE_PLACES],
    'readwrite'
  );

  tx.objectStore(STORE_BELONGINGS).clear();
  tx.objectStore(STORE_MEMORIES).clear();
  tx.objectStore(STORE_PEOPLE).clear();
  tx.objectStore(STORE_REMINDERS).clear();
  tx.objectStore(STORE_MESSAGES).clear();
  tx.objectStore(STORE_PLACES).clear();

  for (const b of INITIAL_BELONGINGS) tx.objectStore(STORE_BELONGINGS).put(b);
  for (const m of INITIAL_MEMORIES) tx.objectStore(STORE_MEMORIES).put(m);
  for (const p of INITIAL_PEOPLE) tx.objectStore(STORE_PEOPLE).put(p);
  for (const r of INITIAL_REMINDERS) tx.objectStore(STORE_REMINDERS).put(r);
  for (const msg of INITIAL_MESSAGES) tx.objectStore(STORE_MESSAGES).put(msg);
  for (const pl of INITIAL_PLACES) tx.objectStore(STORE_PLACES).put(pl);

  return new Promise((resolve) => {
    tx.oncomplete = () => resolve();
  });
}

/**
 * Export and Backup
 */
export async function exportVaultJSON(): Promise<string> {
  const [belongings, memories, people, reminders, messages, places] = await Promise.all([
    getBelongings(),
    getMemories(),
    getFamiliarPeople(),
    getDailyReminders(),
    getFamilyMessages(),
    getFamiliarPlaces(),
  ]);

  const vault = {
    appName: 'Findly — Your Little Memory World',
    version: '2.0.0',
    exportDate: new Date().toISOString(),
    owner: 'Dhairya',
    stats: {
      belongingsCount: belongings.length,
      memoriesCount: memories.length,
      peopleCount: people.length,
      remindersCount: reminders.length,
      placesCount: places.length,
    },
    belongings,
    memories,
    familiarPeople: people,
    dailyReminders: reminders,
    familyMessages: messages,
    familiarPlaces: places,
  };
  return JSON.stringify(vault, null, 2);
}

export async function importVaultJSON(jsonString: string): Promise<{ success: boolean; belongingsCount: number; memoriesCount: number }> {
  try {
    const data = JSON.parse(jsonString);
    const db = await openDB();
    const storesToOpen = [STORE_BELONGINGS, STORE_MEMORIES];
    if (db.objectStoreNames.contains(STORE_PEOPLE)) storesToOpen.push(STORE_PEOPLE);
    if (db.objectStoreNames.contains(STORE_REMINDERS)) storesToOpen.push(STORE_REMINDERS);
    if (db.objectStoreNames.contains(STORE_MESSAGES)) storesToOpen.push(STORE_MESSAGES);
    if (db.objectStoreNames.contains(STORE_PLACES)) storesToOpen.push(STORE_PLACES);

    const tx = db.transaction(storesToOpen, 'readwrite');
    const bStore = tx.objectStore(STORE_BELONGINGS);
    const mStore = tx.objectStore(STORE_MEMORIES);

    if (Array.isArray(data.belongings)) {
      for (const b of data.belongings) if (b.id && b.name) bStore.put(b);
    }
    if (Array.isArray(data.memories)) {
      for (const m of data.memories) if (m.id && m.title) mStore.put(m);
    }
    if (Array.isArray(data.familiarPeople) && tx.objectStore(STORE_PEOPLE)) {
      const pStore = tx.objectStore(STORE_PEOPLE);
      for (const p of data.familiarPeople) if (p.id && p.name) pStore.put(p);
    }
    if (Array.isArray(data.dailyReminders) && tx.objectStore(STORE_REMINDERS)) {
      const rStore = tx.objectStore(STORE_REMINDERS);
      for (const r of data.dailyReminders) if (r.id && r.title) rStore.put(r);
    }
    if (Array.isArray(data.familyMessages) && tx.objectStore(STORE_MESSAGES)) {
      const msgStore = tx.objectStore(STORE_MESSAGES);
      for (const msg of data.familyMessages) if (msg.id && msg.message) msgStore.put(msg);
    }
    if (Array.isArray(data.familiarPlaces) && tx.objectStore(STORE_PLACES)) {
      const plStore = tx.objectStore(STORE_PLACES);
      for (const pl of data.familiarPlaces) if (pl.id && pl.name) plStore.put(pl);
    }

    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    return {
      success: true,
      belongingsCount: data.belongings?.length || 0,
      memoriesCount: data.memories?.length || 0,
    };
  } catch (err) {
    console.error('Import failed:', err);
    throw err;
  }
}

/**
 * Client-side image compressor
 */
export function compressImageFile(file: File, maxDimension = 1280, quality = 0.84): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedDataUrl);
      };
      img.onerror = reject;
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const VOICE_SPOKEN_KEY = 'findly_voice_spoken_enabled';

export function getVoiceSpokenSetting(): boolean {
  try {
    const val = localStorage.getItem(VOICE_SPOKEN_KEY);
    if (val === null) return true;
    return val === 'true';
  } catch {
    return true;
  }
}

export function setVoiceSpokenSetting(enabled: boolean): void {
  try {
    localStorage.setItem(VOICE_SPOKEN_KEY, enabled ? 'true' : 'false');
  } catch {}
}
