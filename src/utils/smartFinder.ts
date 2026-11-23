import { Belonging, Memory, FamiliarPlace, LocationHistoryEntry } from '../types';

export type FinderItemSource = 'belonging' | 'memory';

export interface SmartFinderCandidate {
  id: string;
  source: FinderItemSource;
  name: string;
  photoUrl?: string;
  lastKnownLocation?: string;
  savedNotes: string;
  lastUpdated?: string;
  locationHistory: LocationHistoryEntry[];
  categoryOrTags: string[];
  status?: 'safe' | 'looking';
  belongingRef?: Belonging;
  memoryRef?: Memory;
  score: number;
}

export interface SmartFinderSearchResult {
  query: string;
  status: 'exact_match' | 'multiple_matches' | 'no_location' | 'not_found';
  primaryMatch?: SmartFinderCandidate;
  candidates: SmartFinderCandidate[];
  generalSuggestions: string[];
  alternateSuggestions: string[];
  spokenSummary: string;
}

type ItemKind =
  | 'keys'
  | 'glasses'
  | 'wallet'
  | 'phone'
  | 'earbuds'
  | 'bag'
  | 'watch'
  | 'medication'
  | 'documents'
  | 'generic';

const SYNONYM_GROUPS: Record<ItemKind, string[]> = {
  keys: ['key', 'keys', 'keychain', 'carabiner', 'fob'],
  glasses: ['glass', 'glasses', 'spectacle', 'spectacles', 'eyeglass', 'eyeglasses', 'reading glasses', 'sunglasses', 'shades', 'specs'],
  wallet: ['wallet', 'purse', 'billfold', 'cardholder', 'money', 'cash'],
  phone: ['phone', 'mobile', 'cellphone', 'smartphone', 'iphone', 'android', 'handset'],
  earbuds: ['airpod', 'airpods', 'earbud', 'earbuds', 'earphone', 'earphones', 'headphone', 'headphones'],
  bag: ['bag', 'bags', 'backpack', 'school bag', 'schoolbag', 'satchel', 'tote', 'handbag', 'rucksack', 'pack'],
  watch: ['watch', 'watches', 'wrist watch', 'wristwatch', 'smartwatch', 'timepiece'],
  medication: ['medicine', 'medicines', 'medication', 'medications', 'pill', 'pills', 'pillbox', 'tablet', 'tablets', 'inhaler'],
  documents: ['document', 'documents', 'passport', 'id', 'license', 'card', 'cards', 'paper', 'papers', 'notebook', 'book'],
  generic: [],
};

const GENERAL_SPOT_LIBRARY: Record<ItemKind, { primary: string[]; alternate: string[] }> = {
  keys: {
    primary: [
      'Entryway hook, key bowl, or console table near the front door',
      'Coat, sweater, or trouser pockets worn most recently',
      'Inside your everyday bag or right beside your wallet',
    ],
    alternate: [
      'On the kitchen counter or near the grocery drop-off spot',
      'Beside your bed on the nightstand or dresser tray',
      'Near the front door lock or inside the car/desk drawer',
    ],
  },
  glasses: {
    primary: [
      'Bedside nightstand, headboard ledge, or reading lamp table',
      'Living room side table or between sofa/armchair cushions',
      'Inside a shirt pocket or resting near the bathroom mirror',
    ],
    alternate: [
      'Kitchen breakfast table or beside your tea/coffee spot',
      'On top of a book, newspaper, or TV remote tray',
      'Inside your glasses case in a backpack or handbag',
    ],
  },
  wallet: {
    primary: [
      'Coat, jacket inner pocket, or pants pocket from your last outing',
      'Entryway shelf, dresser top tray, or bedside table',
      'Inside the main zipper compartment of your everyday bag',
    ],
    alternate: [
      'Near your keys or charging station where you empty pockets',
      'Between car seats or inside the center console/glove box',
      'Under mail, receipts, or papers on your study desk',
    ],
  },
  phone: {
    primary: [
      'Wall charger, bedside nightstand, or living room end table',
      'Between sofa cushions, armchairs, or folded blankets',
      'Kitchen counter or beside your morning tea/coffee mug',
    ],
    alternate: [
      'Inside a jacket pocket or zippered bag pocket',
      'Bathroom counter or laundry basket shelf',
      'On your study desk or under a notebook/magazine',
    ],
  },
  earbuds: {
    primary: [
      'Beside your phone charger on the desk or bedside nightstand',
      'Small coin/front pockets of jeans, jackets, or hoodies',
      'Inside the small outer pouch of your backpack or bag',
    ],
    alternate: [
      'Along the edges of your sofa or bed pillow area',
      'Study table tray or next to your watch/keys',
      'Coat pocket or car door cup-holder area',
    ],
  },
  bag: {
    primary: [
      'Near the front hallway door, bench, or coat rack',
      'Beside your favorite living room armchair or study desk chair',
      'Inside the bedroom closet floor or next to your dresser',
    ],
    alternate: [
      'Dining chair back or tucked under the dining/study table',
      'In the trunk or back seat area if recently returning from outside',
      'Near the mudroom, shoe rack, or veranda door',
    ],
  },
  watch: {
    primary: [
      'Bedroom dresser top tray, jewelry box, or nightstand dish',
      'Bathroom sink ledge or towel shelf',
      'Beside the kitchen sink or washing area',
    ],
    alternate: [
      'On the study desk beside your keyboard or notebook',
      'Inside a travel pouch, gym bag, or jacket cuff pocket',
      'Near your phone charger or wallet drop zone',
    ],
  },
  medication: {
    primary: [
      'Kitchen counter near drinking water glasses or breakfast tray',
      'Bedside nightstand next to your lamp or water carafe',
      'Bathroom medicine cabinet or daily organizer shelf',
    ],
    alternate: [
      'Inside your everyday handbag or travel pouch',
      'Dining table placemat area or tea/coffee station',
      'Pantry shelf or refrigerator door (if cool-stored)',
    ],
  },
  documents: {
    primary: [
      'Study desk top, folder rack, or top desk drawer',
      'Inside your backpack, briefcase, or reading folder',
      'Entryway console tray or kitchen counter mail pile',
    ],
    alternate: [
      'Bedside table beside your reading glasses or book',
      'Filing cabinet, safe drawer, or bookshelf',
      'Printer tray or coffee table magazine rack',
    ],
  },
  generic: {
    primary: [
      'The first flat surface you visited on returning home (table, counter, or entryway)',
      'Pockets of your most recently worn jacket, sweater, or bag',
      'Common daily resting spots like your bedside table or living room side table',
    ],
    alternate: [
      'Between sofa cushions, under pillows, or beside your favorite armchair',
      'Inside study desk drawers, dresser trays, or closet shelves',
      'Retrace the room you were in just before noticing it was missing',
    ],
  },
};

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function singularizeToken(token: string): string {
  if (token.length > 4 && token.endsWith('ies')) return `${token.slice(0, -3)}y`;
  if (token.length > 4 && token.endsWith('es') && !token.endsWith('sses')) return token.slice(0, -2);
  if (token.length > 3 && token.endsWith('s') && !token.endsWith('ss')) return token.slice(0, -1);
  return token;
}

function extractMeaningfulTokens(text: string): string[] {
  const stopWords = new Set([
    'my', 'the', 'a', 'an', 'i', 'me', 'our', 'your', 'is', 'are', 'was', 'were',
    'where', 'find', 'locate', 'open', 'show', 'search', 'for', 'could', 'be',
    'lost', 'cannot', 'cant', 'can', 't', 'help', 'please', 'missing', 'item',
  ]);
  return normalizeText(text)
    .split(' ')
    .filter((w) => w.length > 1 && !stopWords.has(w));
}

export function inferItemKind(text: string): ItemKind {
  const norm = normalizeText(text);
  const tokens = norm.split(' ');

  for (const [kind, keywords] of Object.entries(SYNONYM_GROUPS) as [ItemKind, string[]][]) {
    if (kind === 'generic') continue;
    for (const kw of keywords) {
      if (norm.includes(kw) || tokens.some((t) => singularizeToken(t) === singularizeToken(kw))) {
        return kind;
      }
    }
  }
  return 'generic';
}

export function getGeneralSuggestionsForItem(
  query: string,
  excludeLocation?: string,
  kindOverride?: ItemKind,
  places: FamiliarPlace[] = []
): { primary: string[]; alternate: string[] } {
  const kind = kindOverride || inferItemKind(query);
  const base = GENERAL_SPOT_LIBRARY[kind] || GENERAL_SPOT_LIBRARY.generic;
  const exNorm = excludeLocation ? normalizeText(excludeLocation) : '';

  const filterDuplicate = (list: string[]) =>
    list.filter((spot) => {
      if (!exNorm) return true;
      const sNorm = normalizeText(spot);
      const exWords = exNorm.split(' ').filter((w) => w.length > 3);
      return !exWords.some((w) => sNorm.includes(w));
    });

  let primary = filterDuplicate(base.primary).slice(0, 3);
  if (primary.length < 3) {
    for (const fallback of GENERAL_SPOT_LIBRARY.generic.primary) {
      if (primary.length >= 3) break;
      if (!primary.includes(fallback)) primary.push(fallback);
    }
  }

  let alternate = filterDuplicate(base.alternate).slice(0, 3);
  // Add one familiar saved room from user's home if helpful & not duplicating
  if (places.length > 0 && alternate.length < 3) {
    const unusedPlace = places.find(
      (p) => !exNorm || !exNorm.includes(normalizeText(p.name))
    );
    if (unusedPlace) {
      alternate.push(`Your saved room: ${unusedPlace.name}${unusedPlace.directions ? ` (${unusedPlace.directions})` : ''}`);
    }
  }
  if (alternate.length < 3) {
    for (const fallback of GENERAL_SPOT_LIBRARY.generic.alternate) {
      if (alternate.length >= 3) break;
      if (!alternate.includes(fallback)) alternate.push(fallback);
    }
  }

  return {
    primary: primary.slice(0, 3),
    alternate: alternate.slice(0, 3),
  };
}

function scoreFieldMatch(field: string, queryNorm: string, queryTokens: string[], queryKind: ItemKind): number {
  const fNorm = normalizeText(field);
  if (!fNorm) return 0;

  let score = 0;
  if (fNorm === queryNorm) score += 100;
  else if (fNorm.includes(queryNorm)) score += 65;
  else if (queryNorm.includes(fNorm) && fNorm.length > 2) score += 55;

  const fieldTokens = fNorm.split(' ');
  const fieldSingulars = new Set(fieldTokens.map(singularizeToken));

  let tokenHits = 0;
  for (const qt of queryTokens) {
    const qSing = singularizeToken(qt);
    if (fieldTokens.includes(qt) || fieldSingulars.has(qSing)) {
      tokenHits += 1;
    } else if (fieldTokens.some((ft) => ft.includes(qSing) || qSing.includes(ft))) {
      tokenHits += 0.6;
    }
  }

  if (queryTokens.length > 0 && tokenHits > 0) {
    score += Math.round((tokenHits / queryTokens.length) * 45);
  }

  // Synonym group boost (e.g. "school bag" matches "Campus Backpack")
  if (queryKind !== 'generic') {
    const fieldKind = inferItemKind(fNorm);
    if (fieldKind === queryKind) {
      score += 38;
    }
  }

  return score;
}

export function searchSmartFinder(
  rawQuery: string,
  belongings: Belonging[],
  memories: Memory[],
  places: FamiliarPlace[] = []
): SmartFinderSearchResult {
  const cleanedTokens = extractMeaningfulTokens(rawQuery);
  const queryNorm = cleanedTokens.length > 0 ? cleanedTokens.join(' ') : normalizeText(rawQuery);
  const queryKind = inferItemKind(queryNorm || rawQuery);

  if (!queryNorm) {
    return {
      query: rawQuery,
      status: 'not_found',
      candidates: [],
      ...formatSuggestionBlock(rawQuery, undefined, queryKind, places),
      spokenSummary:
        "I don't have enough saved information to suggest where your item might be. Would you like to add its last recorded location?",
    };
  }

  const candidates: SmartFinderCandidate[] = [];

  for (const b of belongings) {
    const nameScore = scoreFieldMatch(b.name, queryNorm, cleanedTokens, queryKind) * 1.4;
    const tagScore = Math.max(
      0,
      ...b.tags.map((t) => scoreFieldMatch(t, queryNorm, cleanedTokens, queryKind) * 0.7)
    );
    const descScore = scoreFieldMatch(b.description, queryNorm, cleanedTokens, queryKind) * 0.35;
    const locScore = scoreFieldMatch(b.lastKnownLocation, queryNorm, cleanedTokens, queryKind) * 0.25;
    const catScore = scoreFieldMatch(b.category, queryNorm, cleanedTokens, queryKind) * 0.3;

    const total = Math.round(nameScore + tagScore + descScore + locScore + catScore);
    if (total >= 35) {
      candidates.push({
        id: b.id,
        source: 'belonging',
        name: b.name,
        photoUrl: b.photoUrl,
        lastKnownLocation: b.lastKnownLocation?.trim() || undefined,
        savedNotes: b.description || 'No additional notes recorded.',
        lastUpdated: b.lastUpdated || b.dateAdded,
        locationHistory: Array.isArray(b.locationHistory) ? b.locationHistory : [],
        categoryOrTags: [b.category, ...b.tags].filter(Boolean),
        status: b.status,
        belongingRef: b,
        score: total + 15, // Slight priority for tracked belongings
      });
    }
  }

  for (const m of memories) {
    const titleScore = scoreFieldMatch(m.title, queryNorm, cleanedTokens, queryKind) * 1.25;
    const tagScore = Math.max(
      0,
      ...(m.tags || []).map((t) => scoreFieldMatch(t, queryNorm, cleanedTokens, queryKind) * 0.65)
    );
    const descScore = scoreFieldMatch(m.description, queryNorm, cleanedTokens, queryKind) * 0.35;
    const memLoc = (m.lastKnownLocation || m.locationName || '').trim();
    const locScore = memLoc ? scoreFieldMatch(memLoc, queryNorm, cleanedTokens, queryKind) * 0.25 : 0;

    const total = Math.round(titleScore + tagScore + descScore + locScore);
    if (total >= 38) {
      candidates.push({
        id: m.id,
        source: 'memory',
        name: m.title,
        photoUrl: m.photoUrl,
        lastKnownLocation: memLoc || undefined,
        savedNotes: m.locationNotes || m.description || 'Saved in your personal memories.',
        lastUpdated: m.createdAt || m.date,
        locationHistory: Array.isArray(m.locationHistory) ? m.locationHistory : [],
        categoryOrTags: m.tags || [],
        memoryRef: m,
        score: total,
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score);

  if (candidates.length === 0) {
    const { generalSuggestions, alternateSuggestions } = formatSuggestionBlock(
      rawQuery,
      undefined,
      queryKind,
      places
    );
    return {
      query: rawQuery,
      status: 'not_found',
      candidates: [],
      generalSuggestions,
      alternateSuggestions,
      spokenSummary:
        "I don't have enough saved information to suggest where your item might be. Would you like to add its last recorded location?",
    };
  }

  const top = candidates[0];
  const second = candidates[1];

  // Trigger disambiguation if there are multiple plausible matches close in score
  const hasMultipleMatches =
    candidates.length > 1 &&
    second.score >= Math.max(45, top.score * 0.72) &&
    normalizeText(top.name) !== queryNorm;

  if (hasMultipleMatches) {
    const relevantCandidates = candidates.slice(0, 5);
    const { generalSuggestions, alternateSuggestions } = formatSuggestionBlock(
      rawQuery,
      top.lastKnownLocation,
      inferItemKind(`${rawQuery} ${top.name}`),
      places
    );
    return {
      query: rawQuery,
      status: 'multiple_matches',
      primaryMatch: top,
      candidates: relevantCandidates,
      generalSuggestions,
      alternateSuggestions,
      spokenSummary: `I found ${relevantCandidates.length} saved entries matching ${rawQuery}. Which one are you looking for?`,
    };
  }

  const resolvedKind = inferItemKind(`${rawQuery} ${top.name} ${top.categoryOrTags.join(' ')}`);
  const { generalSuggestions, alternateSuggestions } = formatSuggestionBlock(
    rawQuery,
    top.lastKnownLocation,
    resolvedKind,
    places
  );

  if (!top.lastKnownLocation) {
    return {
      query: rawQuery,
      status: 'no_location',
      primaryMatch: top,
      candidates: [top],
      generalSuggestions,
      alternateSuggestions,
      spokenSummary:
        "I don't have enough saved information to suggest where your item might be. Would you like to add its last recorded location?",
    };
  }

  return {
    query: rawQuery,
    status: 'exact_match',
    primaryMatch: top,
    candidates: candidates.slice(0, 5),
    generalSuggestions,
    alternateSuggestions,
    spokenSummary: `Your ${top.name} was last recorded at ${top.lastKnownLocation}.`,
  };
}

function formatSuggestionBlock(
  query: string,
  excludeLoc: string | undefined,
  kind: ItemKind,
  places: FamiliarPlace[]
) {
  const { primary, alternate } = getGeneralSuggestionsForItem(query, excludeLoc, kind, places);
  return {
    generalSuggestions: primary,
    alternateSuggestions: alternate,
  };
}
