import { AppLanguage } from '../types';

export interface LanguageOption {
  code: AppLanguage;
  nativeName: string;
  englishName: string;
  speechLang: string;
  shortCode: string;
  statusTag?: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'en',
    nativeName: 'English',
    englishName: 'English',
    speechLang: 'en-US',
    shortCode: 'EN',
    statusTag: 'Default',
  },
  {
    code: 'hi',
    nativeName: 'हिन्दी',
    englishName: 'Hindi',
    speechLang: 'hi-IN',
    shortCode: 'हि',
  },
  {
    code: 'mr',
    nativeName: 'मराठी',
    englishName: 'Marathi',
    speechLang: 'mr-IN',
    shortCode: 'म',
  },
  {
    code: 'gu',
    nativeName: 'ગુજરાતી',
    englishName: 'Gujarati',
    speechLang: 'gu-IN',
    shortCode: 'ગુ',
  },
  {
    code: 'es',
    nativeName: 'Español',
    englishName: 'Spanish',
    speechLang: 'es-ES',
    shortCode: 'ES',
  },
  {
    code: 'fr',
    nativeName: 'Français',
    englishName: 'French',
    speechLang: 'fr-FR',
    shortCode: 'FR',
  },
];

export interface HowItWorksPillar {
  step: string;
  title: string;
  subtitle: string;
  description: string;
  tip: string;
}

export interface TutorialLesson {
  id: string;
  title: string;
  goal: string;
  steps: string[];
  actionLabel: string;
  actionType: 'voice' | 'smart_finder' | 'add_item' | 'my_day' | 'call_family' | 'language';
}

export interface TranslationStrings {
  common: {
    appName: string;
    tagline: string;
    search: string;
    family: string;
    language: string;
    chooseLanguage: string;
    languageSaved: string;
    readAloud: string;
    next: string;
    previous: string;
    stepOf: string;
    completed: string;
  };
  nav: {
    home: string;
    myday: string;
    items: string;
    people: string;
    memories: string;
    places: string;
    guide: string;
    profile: string;
  };
  home: {
    welcomeBack: string;
    subtitle: string;
    searchPlaceholderTitle: string;
    searchPlaceholderSub: string;
    cardFindItem: string;
    cardFindItemSub: string;
    cardSaveMemory: string;
    cardSaveMemorySub: string;
    cardMyDay: string;
    cardMyDaySub: string;
    cardFamilyHelp: string;
    cardFamilyHelpSub: string;
    voiceBadge: string;
    voiceTitle: string;
    voiceSub: string;
    speakBtn: string;
    aiBadge: string;
    aiTitle: string;
    aiSub: string;
    upcomingReminders: string;
    upcomingRemindersSub: string;
    recentMemories: string;
    recentMemoriesSub: string;
    trackedBelongings: string;
    trackedBelongingsSub: string;
    viewAll: string;
    howItWorksCardTitle: string;
    howItWorksCardSub: string;
    openGuideBtn: string;
  };
  voice: {
    title: string;
    subtitle: string;
    tapToSpeak: string;
    listeningNow: string;
    thinking: string;
    typeCommandLabel: string;
    typePlaceholder: string;
    goBtn: string;
    examplesHeading: string;
  };
  smartFinder: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    findBtn: string;
    aiMindTitle: string;
    aiThinking: string;
    cluePlaceholder: string;
    rethinkBtn: string;
    savedRecordBadge: string;
    aiGuessBadge: string;
  };
  profile: {
    languageCardTitle: string;
    languageCardSub: string;
    preferencesTitle: string;
    tabSecurity: string;
    tabBackup: string;
    tabAndroid: string;
  };
  guide: {
    heroBadge: string;
    heroTitle: string;
    heroSubtitle: string;
    tabHowItWorks: string;
    tabTutorial: string;
    howItWorksHeading: string;
    howItWorksSub: string;
    pillars: HowItWorksPillar[];
    honestyTitle: string;
    honestyBody: string;
    tutorialHeading: string;
    tutorialSub: string;
    lessons: TutorialLesson[];
    trySampleTitle: string;
    samplePhrases: string[];
  };
}

const en: TranslationStrings = {
  common: {
    appName: 'FINDLY',
    tagline: 'Your world. Your memories. Always with you.',
    search: 'Search',
    family: 'FAMILY',
    language: 'Language',
    chooseLanguage: 'Choose App Language',
    languageSaved: 'Language updated across Findly.',
    readAloud: 'Read Aloud',
    next: 'Next Step',
    previous: 'Previous',
    stepOf: 'Lesson',
    completed: 'Done',
  },
  nav: {
    home: 'Home',
    myday: 'My Day',
    items: 'Items',
    people: 'People',
    memories: 'Memories',
    places: 'Places',
    guide: 'Guide',
    profile: 'Settings',
  },
  home: {
    welcomeBack: 'Welcome back, Dhairya!',
    subtitle: "Let's make today a little easier. Your world. Your memories. Always with you.",
    searchPlaceholderTitle: 'What are you looking for?',
    searchPlaceholderSub: 'Search keys, glasses, study table, Rahul, bedroom, memories...',
    cardFindItem: 'Find an Item',
    cardFindItemSub: 'Keys, glasses, wallet spots',
    cardSaveMemory: 'Save a Memory',
    cardSaveMemorySub: 'Snap photos and cherish',
    cardMyDay: 'My Day',
    cardMyDaySub: 'Routine, meals, calm steps',
    cardFamilyHelp: 'Family Help',
    cardFamilyHelpSub: 'One-tap trusted contacts',
    voiceBadge: 'VOICE ASSISTANT',
    voiceTitle: '"I lost my keys" or "Open my items"',
    voiceSub: 'Tap the chrome microphone to speak commands or clues',
    speakBtn: 'Speak',
    aiBadge: 'AI DETECTIVE',
    aiTitle: 'Smart Item Finder',
    aiSub: 'AI guesses from your rooms & habits + saved spots',
    upcomingReminders: 'Upcoming Reminders',
    upcomingRemindersSub: 'Clear prompts for your daily routine and comfort',
    recentMemories: 'Recent Memories',
    recentMemoriesSub: 'Precious milestones preserved in your platinum vault',
    trackedBelongings: 'Tracked Belongings & Spots',
    trackedBelongingsSub: 'Last recorded locations for your essential items',
    viewAll: 'View All',
    howItWorksCardTitle: 'New to Findly? How It Works & Tutorial',
    howItWorksCardSub: 'Calm step-by-step guide, voice examples, and language switcher',
    openGuideBtn: 'Open Guide',
  },
  voice: {
    title: 'Findly Voice Assistant',
    subtitle: 'Navigate, save locations, or find lost items with clues',
    tapToSpeak: 'Tap Microphone to Speak',
    listeningNow: 'Listening now... speak naturally',
    thinking: 'Findly AI is thinking about what you said...',
    typeCommandLabel: 'Or Type Any Voice Command',
    typePlaceholder: 'Try "I lost my keys", "I was making tea and misplaced my glasses"',
    goBtn: 'Go',
    examplesHeading: 'Commands & Natural Clues You Can Say or Tap',
  },
  smartFinder: {
    title: 'Smart Lost Item Finder',
    subtitle: 'Last saved spots + AI reasoning across rooms & routines',
    searchPlaceholder: 'Type an item (e.g., Keys, Glasses, Wallet)...',
    findBtn: 'Find',
    aiMindTitle: 'Findly AI Detective Mind',
    aiThinking: 'Findly AI is thinking through your rooms, routines & clues...',
    cluePlaceholder: 'Give AI a clue (e.g., I was making tea earlier)...',
    rethinkBtn: 'Re-think With Clue',
    savedRecordBadge: 'Saved Record',
    aiGuessBadge: 'AI Deduction (Not a Saved Record)',
  },
  profile: {
    languageCardTitle: 'App Language & Voice Speech',
    languageCardSub: 'Switch menus, tutorial, and AI voice replies (English is installed by default)',
    preferencesTitle: 'App Preferences',
    tabSecurity: 'Security & Vault',
    tabBackup: 'Data Storage',
    tabAndroid: 'Android & APK',
  },
  guide: {
    heroBadge: 'HOW IT WORKS & TUTORIAL',
    heroTitle: 'Learn Findly Step by Step',
    heroSubtitle:
      'A calm, visual guide to saving your belongings, speaking natural clues to AI, following daily routines, and switching languages anytime.',
    tabHowItWorks: 'How It Works',
    tabTutorial: 'Interactive Tutorial',
    howItWorksHeading: 'How Findly Helps You Every Day',
    howItWorksSub: 'Simple architecture built for clarity, memory support, and independence.',
    pillars: [
      {
        step: '01',
        title: 'Save Everyday Belongings With Photos',
        subtitle: 'Remember exactly where things are kept',
        description:
          'Take a photo of your house keys, reading glasses, wallet, or medicine box and record the spot (like "Study table, beside the lamp"). Findly saves location history too.',
        tip: 'Tap the center + button anytime to snap a photo and save a spot.',
      },
      {
        step: '02',
        title: 'Speak Naturally to the Voice Assistant',
        subtitle: 'Hands-free navigation and quick saving',
        description:
          'Tap the Liquid Chrome microphone and say "Open my items", "I kept my wallet in my jacket pocket", or share a full story like "I was watering plants and misplaced my glasses".',
        tip: 'The microphone only listens when you tap it.',
      },
      {
        step: '03',
        title: 'AI Detective Mind Reasons From Your Clues',
        subtitle: 'Smart guesses when an item was moved or never saved',
        description:
          'When you cannot remember where something went, Findly AI combines your saved rooms, daily reminders, time of day, and your clue to suggest the most likely spots calmly.',
        tip: 'Saved Records and AI Guesses are always clearly labeled separately.',
      },
      {
        step: '04',
        title: 'My Day, Familiar People & Family Help',
        subtitle: 'Gentle routines and trusted connections',
        description:
          'View today’s meals, hydration, and medicine checklist in My Day, recognize loved ones with notes in People, or tap FAMILY at the top to call a trusted contact in one tap.',
        tip: 'Caregivers can manage routines safely inside the PIN-protected Caregiver Portal.',
      },
      {
        step: '05',
        title: 'Private On-Device Vault & Phone Export',
        subtitle: 'Works offline and exports cleanly to Android',
        description:
          'Your photos, memories, and belongings stay saved safely on your device in local storage and IndexedDB. Use Export to Phone or Android APK tools whenever you switch devices.',
        tip: 'Back up anytime from Settings → Data Storage.',
      },
    ],
    honestyTitle: 'Clear Difference Between Saved Records & AI Guesses',
    honestyBody:
      'Findly never confuses an AI guess with a real saved record. Your confirmed last recorded location always appears first, while AI Detective Mind suggestions appear in their own card with High, Medium, or Possible confidence.',
    tutorialHeading: 'Interactive 6-Step Tutorial',
    tutorialSub: 'Follow each lesson below, listen aloud if helpful, and try the live button right away.',
    lessons: [
      {
        id: 'tut-1',
        title: 'Add or Update an Everyday Item',
        goal: 'Record where your keys, spectacles, or wallet are kept right now.',
        steps: [
          'Tap the center + button or go to the Items tab.',
          'Take a clear photo or pick one from your gallery.',
          'Enter the item name (for example: "Reading Glasses") and the exact spot.',
          'Tap Save so Findly remembers it for you.',
        ],
        actionLabel: 'Try Adding an Item Now',
        actionType: 'add_item',
      },
      {
        id: 'tut-2',
        title: 'Find a Lost Item With Smart AI Reasoning',
        goal: 'Let Findly search saved spots AND reason from clues if you moved it.',
        steps: [
          'Tap "Smart Item Finder" on the Home screen.',
          'Type what you lost (such as "Glasses" or "House Keys").',
          'Add a clue like "I was making tea earlier" and tap "Re-think With Clue".',
          'Check the ranked spots and tap "I Found It Here" to update the spot.',
        ],
        actionLabel: 'Open Smart Item Finder',
        actionType: 'smart_finder',
      },
      {
        id: 'tut-3',
        title: 'Use the Voice Assistant Hands-Free',
        goal: 'Speak commands or tell Findly where you placed something.',
        steps: [
          'Tap the round chrome Microphone button on Home or the top bar.',
          'Wait for "Listening now" and speak clearly at a relaxed pace.',
          'Say "Open my memories" to navigate, or "I kept my keys on the shelf" to save.',
          'You can also type any command if you prefer not to speak.',
        ],
        actionLabel: 'Try Voice Assistant',
        actionType: 'voice',
      },
      {
        id: 'tut-4',
        title: 'Follow Daily Routines in My Day',
        goal: 'Keep track of meals, water, medication, and comforting family notes.',
        steps: [
          'Open the My Day tab from the bottom navigation bar.',
          'Tap the circle next to any reminder to mark it completed.',
          'Tap the speaker icon on a card to hear the reminder read aloud.',
        ],
        actionLabel: 'Open My Day',
        actionType: 'my_day',
      },
      {
        id: 'tut-5',
        title: 'Reach Trusted Family in One Tap',
        goal: 'Call or message a family member quickly whenever you want reassurance.',
        steps: [
          'Tap the bright FAMILY button in the top bar or Family Help on Home.',
          'See photos, names, and relationships of your trusted contacts.',
          'Tap a contact card to place a call right away.',
        ],
        actionLabel: 'Open Family Help',
        actionType: 'call_family',
      },
      {
        id: 'tut-6',
        title: 'Switch App Language Anytime',
        goal: 'Use Findly in English, Hindi, Marathi, Gujarati, Spanish, or French.',
        steps: [
          'Tap the Language button in the top bar or choose a language below.',
          'Menus, guidance, voice recognition, and AI Detective replies adapt to your language.',
          'Your saved photos and items stay untouched whenever you switch.',
        ],
        actionLabel: 'Choose Language Above',
        actionType: 'language',
      },
    ],
    trySampleTitle: 'Quick Phrases to Try With Findly Voice & AI',
    samplePhrases: [
      'I lost my house keys',
      'I was making tea earlier and misplaced my glasses',
      'I kept my wallet in my jacket pocket',
      'Open my reminders',
    ],
  },
};

const hi: TranslationStrings = {
  common: {
    appName: 'FINDLY',
    tagline: 'आपकी दुनिया। आपकी यादें। हमेशा आपके साथ।',
    search: 'खोजें',
    family: 'परिवार',
    language: 'भाषा',
    chooseLanguage: 'ऐप की भाषा चुनें',
    languageSaved: 'Findly की भाषा बदल दी गई है।',
    readAloud: 'सुनें',
    next: 'अगला चरण',
    previous: 'पिछला',
    stepOf: 'पाठ',
    completed: 'पूर्ण',
  },
  nav: {
    home: 'होम',
    myday: 'मेरा दिन',
    items: 'सामान',
    people: 'लोग',
    memories: 'यादें',
    places: 'स्थान',
    guide: 'गाइड',
    profile: 'सेटिंग्स',
  },
  home: {
    welcomeBack: 'वापसी पर स्वागत है, धैर्य!',
    subtitle: 'आइए आज का दिन थोड़ा आसान बनाएं। आपकी दुनिया और आपकी यादें हमेशा आपके साथ।',
    searchPlaceholderTitle: 'आप क्या ढूँढ रहे हैं?',
    searchPlaceholderSub: 'चाबी, चश्मा, स्टडी टेबल, राहुल, बेडरूम या यादें खोजें...',
    cardFindItem: 'सामान ढूँढें',
    cardFindItemSub: 'चाबी, चश्मा, बटुआ की जगह',
    cardSaveMemory: 'याद सहेजें',
    cardSaveMemorySub: 'फ़ोटो लें और यादें संजोएं',
    cardMyDay: 'मेरा दिन',
    cardMyDaySub: 'दिनचर्या, भोजन, आसान कदम',
    cardFamilyHelp: 'परिवार सहायता',
    cardFamilyHelpSub: 'एक टैप में अपनों को कॉल',
    voiceBadge: 'वॉइस असिस्टेंट',
    voiceTitle: '"मेरी चाबी खो गई" या "मेरा सामान खोलें"',
    voiceSub: 'बोलकर निर्देश या सुराग देने के लिए माइक बटन दबाएं',
    speakBtn: 'बोलें',
    aiBadge: 'AI जासूस',
    aiTitle: 'स्मार्ट आइटम फ़ाइंडर',
    aiSub: 'आपके कमरों, आदतों और सेव जगहों से AI अनुमान',
    upcomingReminders: 'आगामी रिमाइंडर',
    upcomingRemindersSub: 'आपकी दैनिक दिनचर्या और सुविधा के लिए स्पष्ट संकेत',
    recentMemories: 'ताज़ा यादें',
    recentMemoriesSub: 'आपके सुरक्षित वॉल्ट में संजोए गए अनमोल पल',
    trackedBelongings: 'सहेजा गया सामान और जगह',
    trackedBelongingsSub: 'आपकी ज़रूरी चीज़ों का अंतिम दर्ज स्थान',
    viewAll: 'सभी देखें',
    howItWorksCardTitle: 'Findly कैसे काम करता है? ट्यूटोरियल और गाइड',
    howItWorksCardSub: 'आसान चरण-दर-चरण ट्यूटोरियल, उदाहरण और भाषा बदलने की सुविधा',
    openGuideBtn: 'गाइड खोलें',
  },
  voice: {
    title: 'Findly वॉइस असिस्टेंट',
    subtitle: 'आवाज़ से ऐप चलाएं, जगह सेव करें या खोया सामान ढूँढें',
    tapToSpeak: 'बोलने के लिए माइक दबाएं',
    listeningNow: 'सुन रहे हैं... आराम से बोलें',
    thinking: 'Findly AI आपकी बात और सुराग समझ रहा है...',
    typeCommandLabel: 'या कोई कमांड यहाँ लिखें',
    typePlaceholder: 'जैसे: "मेरी चाबी कहाँ है" या "मैं चाय बना रहा था और चश्मा रख दिया"',
    goBtn: 'भेजें',
    examplesHeading: 'आप ये वाक्य बोल सकते हैं या टैप कर सकते हैं',
  },
  smartFinder: {
    title: 'स्मार्ट खोया सामान फ़ाइंडर',
    subtitle: 'सेव की गई जगहें + कमरों और आदतों के आधार पर AI अनुमान',
    searchPlaceholder: 'सामान का नाम लिखें (जैसे: चाबी, चश्मा, बटुआ)...',
    findBtn: 'ढूँढें',
    aiMindTitle: 'Findly AI जासूस दिमाग',
    aiThinking: 'Findly AI आपके कमरों, दिनचर्या और सुराग पर सोच रहा है...',
    cluePlaceholder: 'AI को सुराग दें (जैसे: मैं थोड़ी देर पहले चाय बना रहा था)...',
    rethinkBtn: 'सुराग से फिर सोचें',
    savedRecordBadge: 'सेव किया रिकॉर्ड',
    aiGuessBadge: 'AI अनुमान (सेव रिकॉर्ड नहीं)',
  },
  profile: {
    languageCardTitle: 'ऐप की भाषा और आवाज़',
    languageCardSub: 'मेनू, ट्यूटोरियल और AI के जवाब अपनी भाषा में बदलें (English पहले से इंस्टॉल है)',
    preferencesTitle: 'ऐप प्राथमिकताएँ',
    tabSecurity: 'सुरक्षा और वॉल्ट',
    tabBackup: 'डेटा स्टोरेज',
    tabAndroid: 'Android और APK',
  },
  guide: {
    heroBadge: 'यह कैसे काम करता है और ट्यूटोरियल',
    heroTitle: 'Findly को आसान चरणों में सीखें',
    heroSubtitle:
      'अपने सामान की जगह सहेजने, AI को स्वाभाविक सुराग बताने, दैनिक दिनचर्या देखने और भाषा बदलने का सरल मार्गदर्शन।',
    tabHowItWorks: 'यह कैसे काम करता है',
    tabTutorial: 'इंटरैक्टिव ट्यूटोरियल',
    howItWorksHeading: 'Findly हर दिन आपकी मदद कैसे करता है',
    howItWorksSub: 'स्पष्टता, स्मृति सहायता और आत्मनिर्भरता के लिए बनाया गया सरल डिज़ाइन।',
    pillars: [
      {
        step: '01',
        title: 'फ़ोटो के साथ रोज़मर्रा के सामान की जगह सहेजें',
        subtitle: 'हर ज़रूरी चीज़ कहाँ रखी है, तुरंत याद रखें',
        description:
          'घर की चाबियों, चश्मे, बटुए या दवा के डिब्बे की फ़ोटो लें और जगह लिखें (जैसे "स्टडी टेबल, लैंप के पास")। Findly पुरानी जगहों का इतिहास भी सहेजता है।',
        tip: 'नई फ़ोटो और जगह जोड़ने के लिए बीच वाला + बटन दबाएं।',
      },
      {
        step: '02',
        title: 'वॉइस असिस्टेंट से सहज भाषा में बात करें',
        subtitle: 'बोलकर ऐप खोलें या जगह सहेजें',
        description:
          'माइक बटन दबाएं और कहें "मेरा सामान खोलें" या पूरी बात बताएं जैसे "मैं बालकनी में पौधों को पानी दे रहा था और मेरा चश्मा खो गया"।',
        tip: 'माइक तभी सुनता है जब आप उसे दबाते हैं।',
      },
      {
        step: '03',
        title: 'AI जासूस दिमाग आपके सुरागों से अनुमान लगाता है',
        subtitle: 'जब सामान अपनी पुरानी जगह पर न मिले',
        description:
          'अगर कोई चीज़ सेव न हो या कहीं और रख दी गई हो, तो Findly AI आपके घर के कमरों, दिनचर्या, समय और दिए गए सुराग को जोड़कर सबसे संभावित जगहें बताता है।',
        tip: 'सेव रिकॉर्ड और AI अनुमान हमेशा अलग-अलग दिखाई देते हैं।',
      },
      {
        step: '04',
        title: 'मेरा दिन, परिचित लोग और परिवार सहायता',
        subtitle: 'दैनिक दिनचर्या और अपनों से तुरंत संपर्क',
        description:
          '"मेरा दिन" में भोजन, पानी और दवाओं के रिमाइंडर देखें, "लोग" में अपनों के चेहरे और परिचय देखें, या ऊपर "परिवार" बटन से एक टैप में कॉल करें।',
        tip: 'देखभाल करने वाले PIN से सुरक्षित केयरगिवर पोर्टल से रिमाइंडर जोड़ सकते हैं।',
      },
      {
        step: '05',
        title: 'डिवाइस पर सुरक्षित डेटा और फ़ोन एक्सपोर्ट',
        subtitle: 'ऑफ़लाइन तैयार और Android के लिए आसान',
        description:
          'आपकी फ़ोटो, यादें और सामान आपके ही डिवाइस पर सुरक्षित रहते हैं। फ़ोन बदलने पर आप बैकअप एक्सपोर्ट या Android APK का उपयोग कर सकते हैं।',
        tip: 'सेटिंग्स → डेटा स्टोरेज से कभी भी बैकअप डाउनलोड करें।',
      },
    ],
    honestyTitle: 'सेव रिकॉर्ड और AI अनुमान में स्पष्ट अंतर',
    honestyBody:
      'Findly कभी भी AI के अनुमान को पक्का सेव रिकॉर्ड नहीं बताता। आपकी दर्ज की गई अंतिम जगह हमेशा सबसे ऊपर दिखती है, और AI के सुझाव अलग कार्ड में High, Medium या Possible भरोसे के साथ दिखते हैं।',
    tutorialHeading: 'इंटरैक्टिव 6-चरणीय ट्यूटोरियल',
    tutorialSub: 'नीचे दिए गए हर पाठ को पढ़ें या सुनें और बटन दबाकर तुरंत आज़माएं।',
    lessons: [
      {
        id: 'tut-1',
        title: 'किसी सामान की जगह सहेजें या अपडेट करें',
        goal: 'चाबी, चश्मा या बटुआ अभी कहाँ रखा है यह दर्ज करें।',
        steps: [
          'बीच वाला + बटन दबाएं या "सामान" टैब खोलें।',
          'सामान की साफ़ फ़ोटो लें या गैलरी से चुनें।',
          'सामान का नाम (जैसे "पढ़ने का चश्मा") और सटीक जगह लिखें।',
          'Save दबाएं ताकि Findly इसे याद रखे।',
        ],
        actionLabel: 'अभी सामान जोड़कर देखें',
        actionType: 'add_item',
      },
      {
        id: 'tut-2',
        title: 'AI रीजनिंग से खोया हुआ सामान ढूँढें',
        goal: 'सेव जगहों के साथ-साथ अपने सुरागों से भी AI से अनुमान लगवाएं।',
        steps: [
          'होम स्क्रीन पर "स्मार्ट आइटम फ़ाइंडर" दबाएं।',
          'खोई हुई चीज़ का नाम लिखें (जैसे "चश्मा" या "चाबी")।',
          'सुराग लिखें जैसे "मैं चाय बना रहा था" और "सुराग से फिर सोचें" दबाएं।',
          'मिलने पर "यहाँ मिल गया" दबाकर नई जगह सेव करें।',
        ],
        actionLabel: 'स्मार्ट आइटम फ़ाइंडर खोलें',
        actionType: 'smart_finder',
      },
      {
        id: 'tut-3',
        title: 'वॉइस असिस्टेंट का उपयोग करें',
        goal: 'बोलकर स्क्रीन खोलें या सामान ढूँढें।',
        steps: [
          'होम या ऊपर बार में माइक बटन दबाएं।',
          '"Listening now" दिखने पर आराम से बोलें।',
          'कहें "मेरी यादें दिखाओ" या "मेरी चाबी खो गई है"।',
          'चाहें तो नीचे बॉक्स में टाइप करके भी पूछ सकते हैं।',
        ],
        actionLabel: 'वॉइस असिस्टेंट आज़माएं',
        actionType: 'voice',
      },
      {
        id: 'tut-4',
        title: 'मेरा दिन में दिनचर्या देखें',
        goal: 'भोजन, पानी और दवाइयों का समय आराम से याद रखें।',
        steps: [
          'नीचे नेविगेशन बार से "मेरा दिन" टैब खोलें।',
          'पूरा होने पर किसी भी रिमाइंडर के गोले पर टैप करें।',
          'सुनने के लिए कार्ड के स्पीकर आइकन पर टैप करें।',
        ],
        actionLabel: 'मेरा दिन खोलें',
        actionType: 'my_day',
      },
      {
        id: 'tut-5',
        title: 'एक टैप में परिवार से बात करें',
        goal: 'मदद या तसल्ली के लिए अपनों को तुरंत कॉल करें।',
        steps: [
          'ऊपर बार में "परिवार" बटन या होम पर "परिवार सहायता" दबाएं।',
          'विश्वसनीय परिवारजनों की फ़ोटो और नाम देखें।',
          'सीधे कॉल करने के लिए उनके कार्ड पर टैप करें।',
        ],
        actionLabel: 'परिवार सहायता खोलें',
        actionType: 'call_family',
      },
      {
        id: 'tut-6',
        title: 'कभी भी ऐप की भाषा बदलें',
        goal: 'English, हिन्दी, मराठी, ગુજરાતી, Español या Français में उपयोग करें।',
        steps: [
          'ऊपर भाषा बटन या नीचे दिए गए भाषा कार्ड से अपनी पसंद चुनें।',
          'मेनू, ट्यूटोरियल, आवाज़ और AI जवाब आपकी चुनी हुई भाषा में काम करेंगे।',
          'भाषा बदलने से आपका कोई भी डेटा या फ़ोटो नहीं बदलता।',
        ],
        actionLabel: 'ऊपर भाषा चुनें',
        actionType: 'language',
      },
    ],
    trySampleTitle: 'वॉइस और AI के साथ आज़माने योग्य वाक्य',
    samplePhrases: [
      'मेरी घर की चाबी खो गई है',
      'मैं थोड़ी देर पहले चाय बना रहा था और मेरा चश्मा मिल नहीं रहा',
      'मैंने अपना बटुआ जैकेट की जेब में रखा है',
      'मेरा दिन और रिमाइंडर दिखाओ',
    ],
  },
};

const mr: TranslationStrings = {
  common: {
    appName: 'FINDLY',
    tagline: 'तुमचे जग. तुमच्या आठवणी. नेहमी तुमच्या सोबत.',
    search: 'शोधा',
    family: 'कुटुंब',
    language: 'भाषा',
    chooseLanguage: 'ॲपची भाषा निवडा',
    languageSaved: 'Findly ची भाषा बदलली आहे.',
    readAloud: 'ऐका',
    next: 'पुढील टप्पा',
    previous: 'मागील',
    stepOf: 'धडा',
    completed: 'पूर्ण',
  },
  nav: {
    home: 'होम',
    myday: 'माझा दिवस',
    items: 'वस्तू',
    people: 'लोक',
    memories: 'आठवणी',
    places: 'ठिकाणे',
    guide: 'मार्गदर्शक',
    profile: 'सेटिंग्ज',
  },
  home: {
    welcomeBack: 'पुन्हा स्वागत आहे, धैर्य!',
    subtitle: 'चला आजचा दिवस थोडा सोपा करूया. तुमचे जग आणि आठवणी नेहमी तुमच्या सोबत.',
    searchPlaceholderTitle: 'तुम्ही काय शोधत आहात?',
    searchPlaceholderSub: 'किल्ल्या, चष्मा, स्टडी टेबल, राहुल, बेडरूम किंवा आठवणी शोधा...',
    cardFindItem: 'वस्तू शोधा',
    cardFindItemSub: 'किल्ल्या, चष्मा, पाकीट जागा',
    cardSaveMemory: 'आठवण जतन करा',
    cardSaveMemorySub: 'फोटो काढा आणि जतन करा',
    cardMyDay: 'माझा दिवस',
    cardMyDaySub: 'दिनक्रम, जेवण, सोप्या पायऱ्या',
    cardFamilyHelp: 'कुटुंब मदत',
    cardFamilyHelpSub: 'एका टॅपमध्ये विश्वासू कॉल',
    voiceBadge: 'व्हॉइस असिस्टंट',
    voiceTitle: '"माझ्या किल्ल्या हरवल्या" किंवा "माझ्या वस्तू उघडा"',
    voiceSub: 'बोलून आज्ञा किंवा सुगावा देण्यासाठी माइक बटण दाबा',
    speakBtn: 'बोला',
    aiBadge: 'AI गुप्तहेर',
    aiTitle: 'स्मार्ट वस्तू शोधक',
    aiSub: 'तुमच्या खोल्या, सवयी व जतन केलेल्या जागांवरून AI अंदाज',
    upcomingReminders: 'पुढील स्मरणपत्रे',
    upcomingRemindersSub: 'तुमच्या दैनंदिन वेळापत्रकासाठी स्पष्ट सूचना',
    recentMemories: 'अलीकडील आठवणी',
    recentMemoriesSub: 'तुमच्या सुरक्षित वॉल्टमध्ये जतन केलेले खास क्षण',
    trackedBelongings: 'नोंदवलेल्या वस्तू व ठिकाणे',
    trackedBelongingsSub: 'तुमच्या महत्त्वाच्या वस्तूंचे शेवटचे नोंदवलेले ठिकाण',
    viewAll: 'सर्व पहा',
    howItWorksCardTitle: 'Findly कसे कार्य करते? ट्युटोरियल आणि मार्गदर्शक',
    howItWorksCardSub: 'पायरी-पायरीने मार्गदर्शन, उदाहरणे आणि भाषा बदलण्याची सोय',
    openGuideBtn: 'मार्गदर्शक उघडा',
  },
  voice: {
    title: 'Findly व्हॉइस असिस्टंट',
    subtitle: 'आवाजाने ॲप वापरा, ठिकाण जतन करा किंवा हरवलेली वस्तू शोधा',
    tapToSpeak: 'बोलण्यासाठी माइक दाबा',
    listeningNow: 'ऐकत आहे... शांतपणे बोला',
    thinking: 'Findly AI तुम्ही सांगितलेला सुगावा समजून घेत आहे...',
    typeCommandLabel: 'किंवा येथे टाइप करा',
    typePlaceholder: 'उदा. "माझ्या किल्ल्या कुठे आहेत" किंवा "मी चहा बनवत होतो आणि चष्मा हरवला"',
    goBtn: 'पुढे',
    examplesHeading: 'तुम्ही हे वाक्य बोलू शकता किंवा टॅप करू शकता',
  },
  smartFinder: {
    title: 'स्मार्ट हरवलेली वस्तू शोधक',
    subtitle: 'जतन केलेली ठिकाणे + खोल्या व सवयींवरून AI चा तर्क',
    searchPlaceholder: 'वस्तूचे नाव लिहा (उदा. किल्ल्या, चष्मा, पाकीट)...',
    findBtn: 'शोधा',
    aiMindTitle: 'Findly AI गुप्तहेर मन',
    aiThinking: 'Findly AI तुमच्या खोल्या, दिनक्रम आणि सुगाव्यावरून विचार करत आहे...',
    cluePlaceholder: 'AI ला सुगावा द्या (उदा. मी मघाशी चहा बनवत होतो)...',
    rethinkBtn: 'सुगाव्यावरून पुन्हा विचारा',
    savedRecordBadge: 'जतन केलेली नोंद',
    aiGuessBadge: 'AI अंदाज (जतन नोंद नाही)',
  },
  profile: {
    languageCardTitle: 'ॲपची भाषा आणि आवाज',
    languageCardSub: 'मेनू, ट्युटोरियल आणि AI उत्तरे तुमच्या भाषेत बदला (English आधीपासून आहे)',
    preferencesTitle: 'ॲप प्राधान्ये',
    tabSecurity: 'सुरक्षा आणि वॉल्ट',
    tabBackup: 'डेटा साठवण',
    tabAndroid: 'Android आणि APK',
  },
  guide: {
    heroBadge: 'हे कसे चालते आणि ट्युटोरियल',
    heroTitle: 'Findly सोप्या पद्धतीने शिका',
    heroSubtitle:
      'वस्तूंची ठिकाणे जतन करणे, AI ला नैसर्गिक सुगावा सांगणे, दैनंदिन वेळापत्रक पाहणे आणि भाषा बदलणे यासाठी शांत मार्गदर्शक.',
    tabHowItWorks: 'हे कसे चालते',
    tabTutorial: 'इंटरॲक्टिव्ह ट्युटोरियल',
    howItWorksHeading: 'Findly तुम्हाला दररोज कशी मदत करते',
    howItWorksSub: 'स्पष्टता, स्मृती सहाय्य आणि स्वावलंबनासाठी तयार केलेली सोपी रचना.',
    pillars: [
      {
        step: '01',
        title: 'फोटोसह रोजच्या वस्तूंचे ठिकाण जतन करा',
        subtitle: 'कोणती वस्तू कुठे ठेवली ते लगेच लक्षात ठेवा',
        description:
          'घराच्या किल्ल्या, वाचनाचा चष्मा, पाकीट किंवा औषधांच्या डब्याचा फोटो घ्या आणि नेमके ठिकाण लिहा (उदा. "स्टडी टेबल, दिव्याजवळ"). Findly जुन्या ठिकाणांचा इतिहासही ठेवते.',
        tip: 'नवीन फोटो व ठिकाण जोडण्यासाठी मधले + बटण दाबा.',
      },
      {
        step: '02',
        title: 'व्हॉइस असिस्टंटशी नैसर्गिक भाषेत बोला',
        subtitle: 'हात न लावता नेव्हिगेशन आणि झटपट नोंद',
        description:
          'माइक बटण दाबून म्हणा "माझ्या वस्तू उघडा" किंवा पूर्ण प्रसंग सांगा जसे "मी व्हरांड्यात झाडांना पाणी घालत होतो आणि माझा चष्मा सापडत नाही".',
        tip: 'तुम्ही बटण दाबल्यावरच माइक ऐकतो.',
      },
      {
        step: '03',
        title: 'AI गुप्तहेर मन तुमच्या सुगाव्यावरून अंदाज लावते',
        subtitle: 'वस्तू नोंदवलेली नसल्यास किंवा हलवली असल्यास मदत',
        description:
          'जेव्हा वस्तू सापडत नाही, तेव्हा Findly AI तुमच्या जतन केलेल्या खोल्या, दैनंदिन कामे, वेळ आणि सुगावा एकत्र करून संभाव्य ठिकाणे सुचवते.',
        tip: 'जतन नोंदी आणि AI अंदाज नेहमी स्पष्टपणे वेगळे दाखवले जातात.',
      },
      {
        step: '04',
        title: 'माझा दिवस, ओळखीचे लोक आणि कुटुंब मदत',
        subtitle: 'नियमित दिनचर्या आणि विश्वासू संपर्क',
        description:
          '"माझा दिवस" मध्ये जेवण, पाणी आणि औषधांची यादी पहा, "लोक" मध्ये नातेवाईकांचे फोटो व माहिती पहा किंवा वर "कुटुंब" बटणाने एका टॅपमध्ये कॉल करा.',
        tip: 'काळजी घेणारे PIN-सुरक्षित केअरगिवर पोर्टलमधून वेळापत्रक जोडू शकतात.',
      },
      {
        step: '05',
        title: 'खाजगी डिव्हाइस साठवण आणि फोन एक्सपोर्ट',
        subtitle: 'ऑफलाइन तयार आणि Android साठी सज्ज',
        description:
          'तुमचे फोटो, आठवणी आणि वस्तू तुमच्याच डिव्हाइसवर सुरक्षित राहतात. फोन बदलताना बॅकअप एक्सपोर्ट किंवा Android APK वापरता येते.',
        tip: 'सेटिंग्ज → डेटा साठवण मधून कधीही बॅकअप घ्या.',
      },
    ],
    honestyTitle: 'जतन केलेली नोंद आणि AI अंदाज यातील स्पष्ट फरक',
    honestyBody:
      'Findly कधीही AI अंदाजाला पक्की नोंद मानत नाही. तुमचे शेवटचे जतन केलेले ठिकाण नेहमी आधी दिसते, तर AI गुप्तहेराचे अंदाज स्वतंत्र कार्डमध्ये High, Medium किंवा Possible विश्वासासह दिसतात.',
    tutorialHeading: '६-पायऱ्यांचे इंटरॲक्टिव्ह ट्युटोरियल',
    tutorialSub: 'प्रत्येक धडा वाचा किंवा ऐका आणि खालील बटणावर टॅप करून थेट सराव करा.',
    lessons: [
      {
        id: 'tut-1',
        title: 'वस्तूचे ठिकाण जोडा किंवा बदला',
        goal: 'किल्ल्या, चष्मा किंवा पाकीट आत्ता कुठे ठेवले आहे ते नोंदवा.',
        steps: [
          'मधले + बटण दाबा किंवा "वस्तू" टॅब उघडा.',
          'स्पष्ट फोटो घ्या किंवा गॅलरीतून निवडा.',
          'वस्तूचे नाव (उदा. "वाचनाचा चष्मा") आणि अचूक ठिकाण लिहा.',
          'Save दाबा म्हणजे Findly ते लक्षात ठेवेल.',
        ],
        actionLabel: 'आता वस्तू जोडून पहा',
        actionType: 'add_item',
      },
      {
        id: 'tut-2',
        title: 'AI तर्काने हरवलेली वस्तू शोधा',
        goal: 'जतन केलेल्या जागांसह सुगावा देऊन AI कडून मदत घ्या.',
        steps: [
          'होम स्क्रीनवर "स्मार्ट वस्तू शोधक" वर टॅप करा.',
          'हरवलेल्या वस्तूचे नाव लिहा (उदा. "चष्मा" किंवा "किल्ल्या").',
          '"मी मघाशी चहा बनवत होतो" असा सुगावा देऊन "सुगाव्यावरून पुन्हा विचारा" दाबा.',
          'वस्तू मिळाल्यावर "मला येथे सापडले" दाबून नवीन जागा जतन करा.',
        ],
        actionLabel: 'स्मार्ट शोधक उघडा',
        actionType: 'smart_finder',
      },
      {
        id: 'tut-3',
        title: 'व्हॉइस असिस्टंट वापरा',
        goal: 'बोलून ॲप वापरा किंवा वस्तू शोधा.',
        steps: [
          'होम किंवा वरच्या बारमधील माइक बटण दाबा.',
          '"Listening now" दिसल्यावर सावकाश बोला.',
          '"माझ्या आठवणी दाखवा" किंवा "माझ्या किल्ल्या हरवल्या" असे म्हणा.',
          'हवे असल्यास खालील बॉक्समध्ये टाइपही करू शकता.',
        ],
        actionLabel: 'व्हॉइस असिस्टंट वापरून पहा',
        actionType: 'voice',
      },
      {
        id: 'tut-4',
        title: 'माझा दिवस मधील दिनक्रम पहा',
        goal: 'जेवण, पाणी आणि औषधांच्या वेळा सहज पाळा.',
        steps: [
          'खालच्या बारमधून "माझा दिवस" टॅब निवडा.',
          'काम पूर्ण झाल्यावर कार्डवरील वर्तुळावर टॅप करा.',
          'ऐकण्यासाठी कार्डवरील स्पीकर चिन्हावर टॅप करा.',
        ],
        actionLabel: 'माझा दिवस उघडा',
        actionType: 'my_day',
      },
      {
        id: 'tut-5',
        title: 'एका टॅपमध्ये कुटुंबाला कॉल करा',
        goal: 'मदतीसाठी विश्वासू व्यक्तीशी त्वरित संपर्क साधा.',
        steps: [
          'वरच्या बारमधील "कुटुंब" बटण किंवा होमवरील "कुटुंब मदत" दाबा.',
          'कुटुंबातील सदस्यांचे फोटो आणि नावे पहा.',
          'थेट कॉल करण्यासाठी कार्डवर टॅप करा.',
        ],
        actionLabel: 'कुटुंब मदत उघडा',
        actionType: 'call_family',
      },
      {
        id: 'tut-6',
        title: 'कधीही भाषा बदला',
        goal: 'English, हिन्दी, मराठी, ગુજરાતી, Español किंवा Français मध्ये वापरा.',
        steps: [
          'वरच्या बारमधील भाषा बटणातून किंवा खालील कार्डमधून भाषा निवडा.',
          'मेनू, मार्गदर्शक, आवाज आणि AI उत्तरे तुमच्या भाषेत बदलतील.',
          'तुमचे जतन केलेले फोटो व वस्तू पूर्ण सुरक्षित राहतात.',
        ],
        actionLabel: 'वर भाषा निवडा',
        actionType: 'language',
      },
    ],
    trySampleTitle: 'व्हॉइस आणि AI सोबत वापरून पाहण्यासाठी वाक्ये',
    samplePhrases: [
      'माझ्या घराच्या किल्ल्या हरवल्या आहेत',
      'मी मघाशी चहा बनवत होतो आणि माझा चष्मा कुठेतरी राहिला',
      'मी माझे पाकीट जॅकेटच्या खिशात ठेवले आहे',
      'माझी स्मरणपत्रे उघडा',
    ],
  },
};

const gu: TranslationStrings = {
  common: {
    appName: 'FINDLY',
    tagline: 'તમારી દુનિયા. તમારી યાદો. હંમેશા તમારી સાથે.',
    search: 'શોધો',
    family: 'પરિવાર',
    language: 'ભાષા',
    chooseLanguage: 'એપની ભાષા પસંદ કરો',
    languageSaved: 'Findly ની ભાષા બદલાઈ ગઈ છે.',
    readAloud: 'સાંભળો',
    next: 'આગળનું પગલું',
    previous: 'પાછળ',
    stepOf: 'પાઠ',
    completed: 'પૂર્ણ',
  },
  nav: {
    home: 'હોમ',
    myday: 'મારો દિવસ',
    items: 'વસ્તુઓ',
    people: 'લોકો',
    memories: 'યાદો',
    places: 'સ્થળો',
    guide: 'માર્ગદર્શિકા',
    profile: 'સેટિંગ્સ',
  },
  home: {
    welcomeBack: 'ફરી સ્વાગત છે, ધૈર્ય!',
    subtitle: 'ચાલો આજનો દિવસ થોડો સરળ બનાવીએ. તમારી દુનિયા અને યાદો હંમેશા તમારી સાથે.',
    searchPlaceholderTitle: 'તમે શું શોધી રહ્યા છો?',
    searchPlaceholderSub: 'ચાવી, ચશ્મા, સ્ટડી ટેબલ, રાહુલ, બેડરૂમ કે યાદો શોધો...',
    cardFindItem: 'વસ્તુ શોધો',
    cardFindItemSub: 'ચાવી, ચશ્મા, પાકીટની જગ્યા',
    cardSaveMemory: 'યાદ સાચવો',
    cardSaveMemorySub: 'ફોટો લો અને યાદો સાચવો',
    cardMyDay: 'મારો દિવસ',
    cardMyDaySub: 'દિનચર્યા, ભોજન, સરળ પગલાં',
    cardFamilyHelp: 'પરિવાર મદદ',
    cardFamilyHelpSub: 'એક ટેપમાં વિશ્વાસુ કૉલ',
    voiceBadge: 'વોઇસ આસિસ્ટન્ટ',
    voiceTitle: '"મારી ચાવી ખોવાઈ ગઈ" અથવા "મારી વસ્તુઓ ખોલો"',
    voiceSub: 'બોલીને આદેશ કે સંકેત આપવા માઇક બટન દબાવો',
    speakBtn: 'બોલો',
    aiBadge: 'AI ડિટેક્ટિવ',
    aiTitle: 'સ્માર્ટ આઇટમ ફાઇન્ડર',
    aiSub: 'તમારા રૂમ, આદતો અને સાચવેલી જગ્યાઓ પરથી AI અનુમાન',
    upcomingReminders: 'આગામી રિમાઇન્ડર',
    upcomingRemindersSub: 'તમારી દૈનિક દિનચર્યા અને સુવિધા માટે સ્પષ્ટ સૂચનાઓ',
    recentMemories: 'તાજેતરની યાદો',
    recentMemoriesSub: 'તમારા સુરક્ષિત વોલ્ટમાં સચવાયેલી ખાસ પળો',
    trackedBelongings: 'સાચવેલી વસ્તુઓ અને સ્થળો',
    trackedBelongingsSub: 'તમારી જરૂરી વસ્તુઓનું છેલ્લું નોંધાયેલું સ્થાન',
    viewAll: 'બધું જુઓ',
    howItWorksCardTitle: 'Findly કેવી રીતે કામ કરે છે? ટ્યુટોરિયલ અને માર્ગદર્શિકા',
    howItWorksCardSub: 'સરળ પગલાંવાર માર્ગદર્શન, ઉદાહરણો અને ભાષા બદલવાની સુવિધા',
    openGuideBtn: 'માર્ગદર્શિકા ખોલો',
  },
  voice: {
    title: 'Findly વોઇસ આસિસ્ટન્ટ',
    subtitle: 'અવાજથી એપ ચલાવો, જગ્યા સાચવો કે ખોવાયેલી વસ્તુ શોધો',
    tapToSpeak: 'બોલવા માટે માઇક દબાવો',
    listeningNow: 'સાંભળી રહ્યા છીએ... શાંતિથી બોલો',
    thinking: 'Findly AI તમે કહેલા સંકેત પર વિચારી રહ્યું છે...',
    typeCommandLabel: 'અથવા અહીં ટાઇપ કરો',
    typePlaceholder: 'દા.ત. "મારી ચાવી ક્યાં છે" અથવા "હું ચા બનાવતો હતો અને ચશ્મા મૂકી દીધા"',
    goBtn: 'મોકલો',
    examplesHeading: 'તમે આ વાક્યો બોલી શકો છો અથવા ટેપ કરી શકો છો',
  },
  smartFinder: {
    title: 'સ્માર્ટ ખોવાયેલી વસ્તુ ફાઇન્ડર',
    subtitle: 'સાચવેલી જગ્યાઓ + રૂમ અને દિનચર્યા પરથી AI ની સમજ',
    searchPlaceholder: 'વસ્તુનું નામ લખો (દા.ત. ચાવી, ચશ્મા, પાકીટ)...',
    findBtn: 'શોધો',
    aiMindTitle: 'Findly AI ડિટેક્ટિવ માઇન્ડ',
    aiThinking: 'Findly AI તમારા રૂમ, દિનચર્યા અને સંકેતો પર વિચારી રહ્યું છે...',
    cluePlaceholder: 'AI ને સંકેત આપો (દા.ત. હું થોડી વાર પહેલાં ચા બનાવતો હતો)...',
    rethinkBtn: 'સંકેતથી ફરી વિચારો',
    savedRecordBadge: 'સાચવેલી નોંધ',
    aiGuessBadge: 'AI અનુમાન (સાચવેલી નોંધ નથી)',
  },
  profile: {
    languageCardTitle: 'એપની ભાષા અને અવાજ',
    languageCardSub: 'મેનુ, ટ્યુટોરિયલ અને AI જવાબો તમારી ભાષામાં બદલો (English પહેલેથી છે)',
    preferencesTitle: 'એપ પસંદગીઓ',
    tabSecurity: 'સુરક્ષા અને વોલ્ટ',
    tabBackup: 'ડેટા સ્ટોરેજ',
    tabAndroid: 'Android અને APK',
  },
  guide: {
    heroBadge: 'કેવી રીતે કામ કરે છે અને ટ્યુટોરિયલ',
    heroTitle: 'સરળ પગલાંમાં Findly શીખો',
    heroSubtitle:
      'તમારી વસ્તુઓ સાચવવા, AI ને કુદરતી સંકેતો આપવા, દૈનિક દિનચર્યા જોવા અને ભાષા બદલવા માટેની સરળ માર્ગદર્શિકા.',
    tabHowItWorks: 'કેવી રીતે કામ કરે છે',
    tabTutorial: 'ઇન્ટરેક્ટિવ ટ્યુટોરિયલ',
    howItWorksHeading: 'Findly દરરોજ તમને કેવી રીતે મદદ કરે છે',
    howItWorksSub: 'સ્પષ્ટતા, યાદશક્તિ સહાય અને આત્મનિર્ભરતા માટે બનાવેલ સરળ રચના.',
    pillars: [
      {
        step: '01',
        title: 'ફોટા સાથે રોજિંદી વસ્તુઓની જગ્યા સાચવો',
        subtitle: 'દરેક જરૂરી વસ્તુ ક્યાં મૂકી છે તે તરત યાદ રાખો',
        description:
          'ઘરની ચાવી, વાંચવાના ચશ્મા, પાકીટ કે દવાના બોક્સનો ફોટો લો અને ચોક્કસ જગ્યા લખો (જેમ કે "સ્ટડી ટેબલ, લેમ્પ પાસે"). Findly જૂની જગ્યાઓનો ઇતિહાસ પણ સાચવે છે.',
        tip: 'નવો ફોટો અને જગ્યા ઉમેરવા વચ્ચેનું + બટન દબાવો.',
      },
      {
        step: '02',
        title: 'વોઇસ આસિસ્ટન્ટ સાથે કુદરતી રીતે વાત કરો',
        subtitle: 'બોલીને એપ ચલાવો અને ઝડપથી જગ્યા સાચવો',
        description:
          'માઇક બટન દબાવીને કહો "મારી વસ્તુઓ ખોલો" અથવા પૂરી વાત કહો જેમ કે "હું વરંડામાં છોડને પાણી આપતો હતો અને મારા ચશ્મા ખોવાઈ ગયા".',
        tip: 'તમે બટન દબાવો ત્યારે જ માઇક સાંભળે છે.',
      },
      {
        step: '03',
        title: 'AI ડિટેક્ટિવ માઇન્ડ તમારા સંકેતો પરથી વિચારે છે',
        subtitle: 'જ્યારે વસ્તુ તેની સાચવેલી જગ્યાએ ન મળે',
        description:
          'જો કોઈ વસ્તુ સાચવેલી ન હોય અથવા ખસેડાઈ ગઈ હોય, તો Findly AI તમારા ઘરના રૂમ, દૈનિક સમયપત્રક, સમય અને તમારા સંકેતને જોડીને શ્રેષ્ઠ જગ્યાઓ સૂચવે છે.',
        tip: 'સાચવેલી નોંધો અને AI અનુમાનો હંમેશા અલગ દર્શાવાય છે.',
      },
      {
        step: '04',
        title: 'મારો દિવસ, પરિચિત લોકો અને પરિવાર મદદ',
        subtitle: 'નિયમિત દિનચર્યા અને વિશ્વાસુ સંપર્કો',
        description:
          '"મારો દિવસ" માં ભોજન, પાણી અને દવાઓના રિમાઇન્ડર જુઓ, "લોકો" માં પરિવારના ફોટા અને ઓળખ જુઓ, અથવા ઉપર "પરિવાર" બટનથી એક ટેપમાં કૉલ કરો.',
        tip: 'સંભાળ રાખનારા PIN-સુરક્ષિત કેરગિવર પોર્ટલમાંથી રિમાઇન્ડર ઉમેરી શકે છે.',
      },
      {
        step: '05',
        title: 'ઉપકરણ પર ખાનગી સ્ટોરેજ અને ફોન એક્સપોર્ટ',
        subtitle: 'ઓફલાઇન તૈયાર અને Android માટે સરળ',
        description:
          'તમારા ફોટા, યાદો અને વસ્તુઓ તમારા પોતાના ઉપકરણ પર સુરક્ષિત રહે છે. ફોન બદલતી વખતે બેકઅપ એક્સપોર્ટ અથવા Android APK વાપરી શકો છો.',
        tip: 'સેટિંગ્સ → ડેટા સ્ટોરેજમાંથી ગમે ત્યારે બેકઅપ ડાઉનલોડ કરો.',
      },
    ],
    honestyTitle: 'સાચવેલી નોંધ અને AI અનુમાન વચ્ચેનો સ્પષ્ટ તફાવત',
    honestyBody:
      'Findly ક્યારેય AI ના અનુમાનને પાક્કી સાચવેલી નોંધ ગણતું નથી. તમારી નોંધાયેલી છેલ્લી જગ્યા હંમેશા પહેલા દેખાય છે, જ્યારે AI ના સૂચનો અલગ કાર્ડમાં High, Medium અથવા Possible વિશ્વાસ સાથે દેખાય છે.',
    tutorialHeading: '૬-પગલાંનું ઇન્ટરેક્ટિવ ટ્યુટોરિયલ',
    tutorialSub: 'નીચેનો દરેક પાઠ વાંચો કે સાંભળો અને બટન દબાવીને તરત અજમાવો.',
    lessons: [
      {
        id: 'tut-1',
        title: 'વસ્તુની જગ્યા ઉમેરો અથવા અપડેટ કરો',
        goal: 'ચાવી, ચશ્મા કે પાકીટ અત્યારે ક્યાં મૂક્યું છે તે નોંધો.',
        steps: [
          'વચ્ચેનું + બટન દબાવો અથવા "વસ્તુઓ" ટેબ ખોલો.',
          'સ્પષ્ટ ફોટો લો અથવા ગેલેરીમાંથી પસંદ કરો.',
          'વસ્તુનું નામ (દા.ત. "વાંચવાના ચશ્મા") અને ચોક્કસ જગ્યા લખો.',
          'Save દબાવો જેથી Findly તેને યાદ રાખે.',
        ],
        actionLabel: 'હવે વસ્તુ ઉમેરી જુઓ',
        actionType: 'add_item',
      },
      {
        id: 'tut-2',
        title: 'AI તર્કથી ખોવાયેલી વસ્તુ શોધો',
        goal: 'સાચવેલી જગ્યાઓ ઉપરાંત તમારા સંકેતથી AI પાસે અનુમાન મેળવો.',
        steps: [
          'હોમ સ્ક્રીન પર "સ્માર્ટ આઇટમ ફાઇન્ડર" પર ટેપ કરો.',
          'ખોવાયેલી વસ્તુનું નામ લખો (દા.ત. "ચશ્મા" કે "ચાવી").',
          '"હું થોડી વાર પહેલાં ચા બનાવતો હતો" જેવો સંકેત લખી "સંકેતથી ફરી વિચારો" દબાવો.',
          'વસ્તુ મળી જાય ત્યારે "અહીં મળી ગયું" દબાવી નવી જગ્યા સાચવો.',
        ],
        actionLabel: 'સ્માર્ટ ફાઇન્ડર ખોલો',
        actionType: 'smart_finder',
      },
      {
        id: 'tut-3',
        title: 'વોઇસ આસિસ્ટન્ટ વાપરો',
        goal: 'બોલીને એપ ચલાવો અથવા વસ્તુ શોધો.',
        steps: [
          'હોમ અથવા ઉપરના બારમાં માઇક બટન દબાવો.',
          '"Listening now" દેખાય ત્યારે આરામથી બોલો.',
          '"મારી યાદો બતાવો" અથવા "મારી ચાવી ખોવાઈ ગઈ" કહો.',
          'ઇચ્છો તો નીચેના બોક્સમાં ટાઇપ પણ કરી શકો છો.',
        ],
        actionLabel: 'વોઇસ આસિસ્ટન્ટ અજમાવો',
        actionType: 'voice',
      },
      {
        id: 'tut-4',
        title: 'મારો દિવસમાં દિનચર્યા જુઓ',
        goal: 'ભોજન, પાણી અને દવાઓના સમયની સરળ નોંધ રાખો.',
        steps: [
          'નીચેના બારમાંથી "મારો દિવસ" ટેબ ખોલો.',
          'પૂર્ણ થયેલા રિમાઇન્ડરના વર્તુળ પર ટેપ કરો.',
          'સાંભળવા માટે કાર્ડ પરના સ્પીકર આઇકન પર ટેપ કરો.',
        ],
        actionLabel: 'મારો દિવસ ખોલો',
        actionType: 'my_day',
      },
      {
        id: 'tut-5',
        title: 'એક ટેપમાં પરિવારને કૉલ કરો',
        goal: 'મદદ કે વાત કરવા માટે વિશ્વાસુ પરિવારજનને તરત કૉલ કરો.',
        steps: [
          'ઉપરના બારમાં "પરિવાર" બટન અથવા હોમ પર "પરિવાર મદદ" દબાવો.',
          'પરિવારના સભ્યોના ફોટા અને નામ જુઓ.',
          'સીધો કૉલ કરવા તેમના કાર્ડ પર ટેપ કરો.',
        ],
        actionLabel: 'પરિવાર મદદ ખોલો',
        actionType: 'call_family',
      },
      {
        id: 'tut-6',
        title: 'ગમે ત્યારે ભાષા બદલો',
        goal: 'English, हिन्दी, मराठी, ગુજરાતી, Español અથવા Français માં વાપરો.',
        steps: [
          'ઉપરના બારમાં ભાષા બટન અથવા નીચેના વિકલ્પોમાંથી ભાષા પસંદ કરો.',
          'મેનુ, ટ્યુટોરિયલ, અવાજ અને AI જવાબો તમારી ભાષામાં બદલાશે.',
          'તમારા સાચવેલા ફોટા અને વસ્તુઓ સંપૂર્ણ સુરક્ષિત રહેશે.',
        ],
        actionLabel: 'ઉપર ભાષા પસંદ કરો',
        actionType: 'language',
      },
    ],
    trySampleTitle: 'વોઇસ અને AI સાથે અજમાવવા જેવા વાક્યો',
    samplePhrases: [
      'મારા ઘરની ચાવી ખોવાઈ ગઈ છે',
      'હું થોડી વાર પહેલાં ચા બનાવતો હતો અને મારા ચશ્મા ક્યાંક મૂકાઈ ગયા',
      'મેં મારું પાકીટ જેકેટના ખિસ્સામાં મૂક્યું છે',
      'મારા રિમાઇન્ડર ખોલો',
    ],
  },
};

const es: TranslationStrings = {
  common: {
    appName: 'FINDLY',
    tagline: 'Tu mundo. Tus recuerdos. Siempre contigo.',
    search: 'Buscar',
    family: 'FAMILIA',
    language: 'Idioma',
    chooseLanguage: 'Elegir idioma',
    languageSaved: 'Idioma actualizado en Findly.',
    readAloud: 'Escuchar',
    next: 'Siguiente',
    previous: 'Anterior',
    stepOf: 'Lección',
    completed: 'Listo',
  },
  nav: {
    home: 'Inicio',
    myday: 'Mi Día',
    items: 'Objetos',
    people: 'Personas',
    memories: 'Recuerdos',
    places: 'Lugares',
    guide: 'Guía',
    profile: 'Ajustes',
  },
  home: {
    welcomeBack: '¡Bienvenido de nuevo, Dhairya!',
    subtitle: 'Hagamos el día un poco más fácil. Tu mundo y tus recuerdos siempre contigo.',
    searchPlaceholderTitle: '¿Qué estás buscando?',
    searchPlaceholderSub: 'Busca llaves, gafas, escritorio, Rahul, dormitorio o recuerdos...',
    cardFindItem: 'Buscar objeto',
    cardFindItemSub: 'Llaves, gafas, cartera',
    cardSaveMemory: 'Guardar recuerdo',
    cardSaveMemorySub: 'Toma fotos y consérvalas',
    cardMyDay: 'Mi Día',
    cardMyDaySub: 'Rutina, comidas, pasos claros',
    cardFamilyHelp: 'Ayuda familiar',
    cardFamilyHelpSub: 'Llamar con un toque',
    voiceBadge: 'ASISTENTE DE VOZ',
    voiceTitle: '"Perdí mis llaves" o "Abrir mis objetos"',
    voiceSub: 'Toca el micrófono para hablar comandos o pistas',
    speakBtn: 'Hablar',
    aiBadge: 'DETECTIVE IA',
    aiTitle: 'Buscador Inteligente',
    aiSub: 'Deducciones con IA según tus cuartos y hábitos',
    upcomingReminders: 'Próximos recordatorios',
    upcomingRemindersSub: 'Avisos claros para tu rutina diaria y bienestar',
    recentMemories: 'Recuerdos recientes',
    recentMemoriesSub: 'Momentos valiosos guardados en tu bóveda',
    trackedBelongings: 'Objetos y lugares guardados',
    trackedBelongingsSub: 'Últimos lugares registrados de tus objetos',
    viewAll: 'Ver todo',
    howItWorksCardTitle: '¿Cómo funciona Findly? Guía y Tutorial',
    howItWorksCardSub: 'Tutorial paso a paso, ejemplos de voz y cambio de idioma',
    openGuideBtn: 'Abrir guía',
  },
  voice: {
    title: 'Asistente de Voz Findly',
    subtitle: 'Navega, guarda lugares o encuentra objetos con pistas',
    tapToSpeak: 'Toca el micrófono para hablar',
    listeningNow: 'Escuchando... habla con calma',
    thinking: 'Findly IA está analizando lo que dijiste...',
    typeCommandLabel: 'O escribe cualquier comando',
    typePlaceholder: 'Ej. "Perdí mis llaves" o "Estaba haciendo té y dejé mis gafas"',
    goBtn: 'Ir',
    examplesHeading: 'Frases y pistas que puedes decir o tocar',
  },
  smartFinder: {
    title: 'Buscador Inteligente de Objetos',
    subtitle: 'Lugares guardados + razonamiento IA con tus cuartos y rutinas',
    searchPlaceholder: 'Escribe un objeto (ej. Llaves, Gafas, Cartera)...',
    findBtn: 'Buscar',
    aiMindTitle: 'Mente Detective Findly IA',
    aiThinking: 'Findly IA está pensando en tus cuartos, rutinas y pistas...',
    cluePlaceholder: 'Dale una pista a la IA (ej. Estaba haciendo té)...',
    rethinkBtn: 'Pensar con pista',
    savedRecordBadge: 'Registro guardado',
    aiGuessBadge: 'Deducción IA (No es registro guardado)',
  },
  profile: {
    languageCardTitle: 'Idioma de la app y voz',
    languageCardSub: 'Cambia menús, tutorial y respuestas de voz IA (English instalado por defecto)',
    preferencesTitle: 'Preferencias',
    tabSecurity: 'Seguridad y bóveda',
    tabBackup: 'Almacenamiento',
    tabAndroid: 'Android y APK',
  },
  guide: {
    heroBadge: 'CÓMO FUNCIONA Y TUTORIAL',
    heroTitle: 'Aprende Findly paso a paso',
    heroSubtitle:
      'Guía clara para guardar tus objetos, dar pistas naturales a la IA, seguir tu rutina diaria y cambiar de idioma.',
    tabHowItWorks: 'Cómo funciona',
    tabTutorial: 'Tutorial interactivo',
    howItWorksHeading: 'Cómo te ayuda Findly cada día',
    howItWorksSub: 'Diseñado para ofrecer calma, claridad y apoyo diario.',
    pillars: [
      {
        step: '01',
        title: 'Guarda objetos cotidianos con fotos',
        subtitle: 'Recuerda exactamente dónde dejaste cada cosa',
        description:
          'Toma una foto de tus llaves, gafas, cartera o medicinas y anota el lugar (como "Mesa del estudio, junto a la lámpara").',
        tip: 'Toca el botón central + en cualquier momento para guardar un objeto.',
      },
      {
        step: '02',
        title: 'Habla naturalmente con el Asistente de Voz',
        subtitle: 'Control sin manos y registro rápido',
        description:
          'Toca el micrófono y di "Abrir mis objetos" o cuenta una pista como "Estaba regando las plantas y no encuentro mis gafas".',
        tip: 'El micrófono solo escucha cuando lo activas.',
      },
      {
        step: '03',
        title: 'La IA razona con tus pistas y hábitos',
        subtitle: 'Sugerencias ordenadas cuando no recuerdas dónde quedó algo',
        description:
          'Findly IA combina tus habitaciones guardadas, tus recordatorios diarios, la hora del día y tu pista para sugerir los sitios más probables.',
        tip: 'Los registros guardados y las sugerencias de IA siempre se distinguen claramente.',
      },
      {
        step: '04',
        title: 'Mi Día, Personas y Ayuda Familiar',
        subtitle: 'Rutinas tranquilas y contactos de confianza',
        description:
          'Consulta tus comidas y medicinas en Mi Día, reconoce familiares en Personas o toca FAMILIA arriba para llamar con un toque.',
        tip: 'Los cuidadores pueden gestionar rutinas desde el portal con PIN.',
      },
      {
        step: '05',
        title: 'Privacidad local y exportación al teléfono',
        subtitle: 'Funciona sin conexión y listo para Android',
        description:
          'Tus fotos y objetos permanecen seguros en tu dispositivo. Puedes exportar copias de seguridad o instalar el APK Android.',
        tip: 'Crea copias de seguridad en Ajustes → Almacenamiento.',
      },
    ],
    honestyTitle: 'Diferencia clara entre registros guardados y suposiciones IA',
    honestyBody:
      'Findly nunca presenta una suposición como si fuera un recuerdo guardado. Tu última ubicación confirmada aparece primero y las ideas de la IA van en su propia tarjeta.',
    tutorialHeading: 'Tutorial interactivo en 6 pasos',
    tutorialSub: 'Sigue cada lección, escúchala en voz alta si deseas y pruébala en vivo.',
    lessons: [
      {
        id: 'tut-1',
        title: 'Guardar o actualizar un objeto',
        goal: 'Registrar dónde dejaste tus llaves, gafas o cartera.',
        steps: [
          'Toca el botón + o abre la pestaña Objetos.',
          'Toma una foto clara o elige una de la galería.',
          'Escribe el nombre del objeto y el lugar exacto.',
          'Toca Guardar para conservarlo.',
        ],
        actionLabel: 'Probar añadir objeto',
        actionType: 'add_item',
      },
      {
        id: 'tut-2',
        title: 'Buscar un objeto con razonamiento IA',
        goal: 'Combinar registros guardados y pistas recientes.',
        steps: [
          'Abre Buscador Inteligente desde Inicio.',
          'Escribe lo que buscas (ej. "Gafas").',
          'Añade una pista como "Estaba haciendo té" y toca Pensar con pista.',
          'Cuando lo encuentres, confirma el nuevo lugar.',
        ],
        actionLabel: 'Abrir Buscador Inteligente',
        actionType: 'smart_finder',
      },
      {
        id: 'tut-3',
        title: 'Usar el Asistente de Voz',
        goal: 'Navegar o buscar objetos hablando.',
        steps: [
          'Toca el botón del micrófono.',
          'Habla con calma cuando veas "Escuchando".',
          'Di "Abrir mis recuerdos" o "Perdí mis llaves".',
          'También puedes escribir en el cuadro inferior.',
        ],
        actionLabel: 'Probar Asistente de Voz',
        actionType: 'voice',
      },
      {
        id: 'tut-4',
        title: 'Seguir tu rutina en Mi Día',
        goal: 'Recordar comidas, agua y medicación.',
        steps: [
          'Abre la pestaña Mi Día abajo.',
          'Toca el círculo para marcar tareas hechas.',
          'Toca el altavoz para escuchar el recordatorio.',
        ],
        actionLabel: 'Abrir Mi Día',
        actionType: 'my_day',
      },
      {
        id: 'tut-5',
        title: 'Llamar a tu familia en un toque',
        goal: 'Contactar rápido a tus personas de confianza.',
        steps: [
          'Toca FAMILIA arriba o Ayuda familiar en Inicio.',
          'Elige el contacto con su foto.',
          'Toca su tarjeta para llamar.',
        ],
        actionLabel: 'Abrir Ayuda Familiar',
        actionType: 'call_family',
      },
      {
        id: 'tut-6',
        title: 'Cambiar de idioma cuando quieras',
        goal: 'Usar Findly en inglés, hindi, marathi, gujarati, español o francés.',
        steps: [
          'Toca el selector de idioma arriba o aquí en la guía.',
          'Los menús, el tutorial y la IA responderán en tu idioma.',
          'Tus fotos y registros no se pierden.',
        ],
        actionLabel: 'Elegir idioma arriba',
        actionType: 'language',
      },
    ],
    trySampleTitle: 'Frases rápidas para probar con Voz e IA',
    samplePhrases: [
      'Perdí mis llaves de casa',
      'Estaba haciendo té y no encuentro mis gafas',
      'Dejé mi cartera en el bolsillo de la chaqueta',
      'Abrir mis recordatorios',
    ],
  },
};

const fr: TranslationStrings = {
  common: {
    appName: 'FINDLY',
    tagline: 'Votre monde. Vos souvenirs. Toujours avec vous.',
    search: 'Chercher',
    family: 'FAMILLE',
    language: 'Langue',
    chooseLanguage: 'Choisir la langue',
    languageSaved: 'Langue mise à jour dans Findly.',
    readAloud: 'Écouter',
    next: 'Suivant',
    previous: 'Précédent',
    stepOf: 'Leçon',
    completed: 'Terminé',
  },
  nav: {
    home: 'Accueil',
    myday: 'Ma Journée',
    items: 'Objets',
    people: 'Proches',
    memories: 'Souvenirs',
    places: 'Lieux',
    guide: 'Guide',
    profile: 'Réglages',
  },
  home: {
    welcomeBack: 'Bon retour, Dhairya !',
    subtitle: 'Rendons cette journée plus simple. Votre monde et vos souvenirs toujours avec vous.',
    searchPlaceholderTitle: 'Que cherchez-vous ?',
    searchPlaceholderSub: 'Clés, lunettes, bureau, Rahul, chambre ou souvenirs...',
    cardFindItem: 'Trouver un objet',
    cardFindItemSub: 'Clés, lunettes, portefeuille',
    cardSaveMemory: 'Sauver un souvenir',
    cardSaveMemorySub: 'Prendre une photo et garder',
    cardMyDay: 'Ma Journée',
    cardMyDaySub: 'Routine, repas, étapes douces',
    cardFamilyHelp: 'Aide Famille',
    cardFamilyHelpSub: 'Appel en un geste',
    voiceBadge: 'ASSISTANT VOCAL',
    voiceTitle: '"J’ai perdu mes clés" ou "Ouvrir mes objets"',
    voiceSub: 'Touchez le micro pour parler ou donner un indice',
    speakBtn: 'Parler',
    aiBadge: 'DÉTECTIVE IA',
    aiTitle: 'Recherche Intelligente',
    aiSub: 'Hypothèses IA selon vos pièces et habitudes',
    upcomingReminders: 'Prochains rappels',
    upcomingRemindersSub: 'Repères clairs pour votre routine quotidienne',
    recentMemories: 'Souvenirs récents',
    recentMemoriesSub: 'Moments précieux conservés dans votre coffre',
    trackedBelongings: 'Objets et endroits suivis',
    trackedBelongingsSub: 'Derniers emplacements enregistrés',
    viewAll: 'Tout voir',
    howItWorksCardTitle: 'Comment ça marche ? Guide & Tutoriel',
    howItWorksCardSub: 'Tutoriel pas à pas, exemples vocaux et changement de langue',
    openGuideBtn: 'Ouvrir le guide',
  },
  voice: {
    title: 'Assistant Vocal Findly',
    subtitle: 'Naviguez, enregistrez des lieux ou retrouvez un objet avec un indice',
    tapToSpeak: 'Touchez le micro pour parler',
    listeningNow: 'À l’écoute... parlez tranquillement',
    thinking: 'Findly IA réfléchit à votre demande...',
    typeCommandLabel: 'Ou tapez votre commande',
    typePlaceholder: 'Ex. "J’ai perdu mes clés" ou "Je préparais du thé et j’ai posé mes lunettes"',
    goBtn: 'Aller',
    examplesHeading: 'Commandes et indices que vous pouvez dire ou toucher',
  },
  smartFinder: {
    title: 'Recherche Intelligente d’Objets',
    subtitle: 'Derniers lieux enregistrés + raisonnement IA sur vos routines',
    searchPlaceholder: 'Nom de l’objet (ex. Clés, Lunettes, Portefeuille)...',
    findBtn: 'Trouver',
    aiMindTitle: 'Esprit Détective Findly IA',
    aiThinking: 'Findly IA examine vos pièces, routines et indices...',
    cluePlaceholder: 'Donnez un indice à l’IA (ex. Je préparais du thé)...',
    rethinkBtn: 'Réfléchir avec l’indice',
    savedRecordBadge: 'Lieu enregistré',
    aiGuessBadge: 'Hypothèse IA (Non enregistré)',
  },
  profile: {
    languageCardTitle: 'Langue de l’app et voix',
    languageCardSub: 'Changez les menus, le tutoriel et les réponses vocales IA (English installé)',
    preferencesTitle: 'Préférences',
    tabSecurity: 'Sécurité & Coffre',
    tabBackup: 'Stockage',
    tabAndroid: 'Android & APK',
  },
  guide: {
    heroBadge: 'FONCTIONNEMENT & TUTORIEL',
    heroTitle: 'Découvrir Findly pas à pas',
    heroSubtitle:
      'Guide simple pour enregistrer vos objets, donner des indices à l’IA, suivre votre journée et changer de langue.',
    tabHowItWorks: 'Comment ça marche',
    tabTutorial: 'Tutoriel interactif',
    howItWorksHeading: 'Comment Findly vous aide au quotidien',
    howItWorksSub: 'Conçu pour la clarté, la sérénité et l’autonomie.',
    pillars: [
      {
        step: '01',
        title: 'Enregistrez vos objets avec une photo',
        subtitle: 'Retrouvez facilement où chaque objet est rangé',
        description:
          'Photographiez vos clés, lunettes ou portefeuille et notez l’endroit exact (ex. "Table du bureau, près de la lampe").',
        tip: 'Touchez le bouton + au centre à tout moment pour ajouter un objet.',
      },
      {
        step: '02',
        title: 'Parlez naturellement à l’Assistant Vocal',
        subtitle: 'Navigation mains libres et ajout rapide',
        description:
          'Touchez le micro et dites "Ouvrir mes objets" ou racontez un souvenir comme "J’arrosais les plantes et j’ai perdu mes lunettes".',
        tip: 'Le micro n’écoute que lorsque vous appuyez dessus.',
      },
      {
        step: '03',
        title: 'L’IA raisonne à partir de vos indices',
        subtitle: 'Des pistes calmes si l’objet a été déplacé',
        description:
          'Findly IA croise vos pièces enregistrées, vos rappels du jour, l’heure et votre indice pour proposer les endroits les plus probables.',
        tip: 'Les lieux enregistrés et les hypothèses IA restent toujours distincts.',
      },
      {
        step: '04',
        title: 'Ma Journée, Proches et Aide Famille',
        subtitle: 'Routines douces et contacts de confiance',
        description:
          'Consultez repas et médicaments dans Ma Journée, retrouvez vos proches dans Proches, ou appelez votre famille en un geste.',
        tip: 'Les aidants peuvent gérer la routine via le portail protégé par PIN.',
      },
      {
        step: '05',
        title: 'Coffre privé sur l’appareil et export téléphone',
        subtitle: 'Hors ligne et prêt pour Android',
        description:
          'Vos photos et souvenirs restent enregistrés localement. Exportez vos sauvegardes ou installez l’APK Android à tout moment.',
        tip: 'Sauvegardez depuis Réglages → Stockage.',
      },
    ],
    honestyTitle: 'Distinction claire entre lieux enregistrés et hypothèses IA',
    honestyBody:
      'Findly ne présente jamais une estimation IA comme un fait enregistré. Votre dernier lieu confirmé apparaît en premier, et les suggestions IA sont affichées séparément.',
    tutorialHeading: 'Tutoriel interactif en 6 étapes',
    tutorialSub: 'Suivez chaque leçon, écoutez-la à voix haute et testez directement la fonction.',
    lessons: [
      {
        id: 'tut-1',
        title: 'Ajouter ou modifier un objet',
        goal: 'Noter où se trouvent vos clés, lunettes ou portefeuille.',
        steps: [
          'Touchez le bouton + ou ouvrez l’onglet Objets.',
          'Prenez une photo nette ou choisissez-en une.',
          'Saisissez le nom et l’endroit exact.',
          'Appuyez sur Enregistrer.',
        ],
        actionLabel: 'Ajouter un objet maintenant',
        actionType: 'add_item',
      },
      {
        id: 'tut-2',
        title: 'Chercher un objet avec l’IA',
        goal: 'Associer vos enregistrements et un indice récent.',
        steps: [
          'Ouvrez Recherche Intelligente depuis l’Accueil.',
          'Tapez l’objet perdu (ex. "Lunettes").',
          'Ajoutez un indice comme "Je préparais du thé" et validez.',
          'Confirmez l’endroit dès que vous le retrouvez.',
        ],
        actionLabel: 'Ouvrir Recherche Intelligente',
        actionType: 'smart_finder',
      },
      {
        id: 'tut-3',
        title: 'Utiliser l’Assistant Vocal',
        goal: 'Parler pour ouvrir un écran ou chercher un objet.',
        steps: [
          'Touchez le bouton Microphone.',
          'Parlez calmement lorsque l’écoute démarre.',
          'Dites "Ouvrir mes souvenirs" ou "J’ai perdu mes clés".',
          'Vous pouvez aussi écrire la commande ci-dessous.',
        ],
        actionLabel: 'Essayer l’Assistant Vocal',
        actionType: 'voice',
      },
      {
        id: 'tut-4',
        title: 'Suivre votre journée',
        goal: 'Garder vos repas, eau et médicaments en vue.',
        steps: [
          'Ouvrez l’onglet Ma Journée en bas.',
          'Touchez le cercle pour cocher un rappel.',
          'Touchez le haut-parleur pour l’écouter.',
        ],
        actionLabel: 'Ouvrir Ma Journée',
        actionType: 'my_day',
      },
      {
        id: 'tut-5',
        title: 'Appeler la famille en un geste',
        goal: 'Joindre rapidement un proche de confiance.',
        steps: [
          'Touchez FAMILLE en haut ou Aide Famille sur l’Accueil.',
          'Choisissez le proche grâce à sa photo.',
          'Touchez sa carte pour appeler.',
        ],
        actionLabel: 'Ouvrir Aide Famille',
        actionType: 'call_family',
      },
      {
        id: 'tut-6',
        title: 'Changer de langue à tout moment',
        goal: 'Utiliser Findly en anglais, hindi, marathi, gujarati, espagnol ou français.',
        steps: [
          'Touchez le sélecteur de langue en haut ou ici.',
          'Les menus, le guide et les réponses IA s’adaptent.',
          'Vos photos et données restent intactes.',
        ],
        actionLabel: 'Choisir la langue ci-dessus',
        actionType: 'language',
      },
    ],
    trySampleTitle: 'Exemples à essayer avec la Voix et l’IA',
    samplePhrases: [
      'J’ai perdu mes clés de maison',
      'Je préparais du thé et j’ai égaré mes lunettes',
      'J’ai mis mon portefeuille dans la poche de ma veste',
      'Ouvrir mes rappels',
    ],
  },
};

export const TRANSLATIONS: Record<AppLanguage, TranslationStrings> = {
  en,
  hi,
  mr,
  gu,
  es,
  fr,
};

export function getLanguageOption(code: AppLanguage): LanguageOption {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) || SUPPORTED_LANGUAGES[0];
}
