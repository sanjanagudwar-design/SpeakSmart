/**
 * SpeakSmart - Global Application Configuration
 * All core branding, naming, supported languages, and settings live here.
 */

export const APP_CONFIG = {
  // Brand name & tagline in one place for easy renaming
  name: 'SpeakSmart',
  nameWordmark: {
    first: 'Speak',
    second: 'Smart'
  },
  tagline: 'Your AI English coach',
  description: 'Master spoken English with 1-on-1 AI voice coaching explained in your own native language.',

  // Official Overlapping Speech Bubbles Logo:
  // Green bubble with mic (your voice & native language) overlapping Orange bubble with 'A' (English).
  logoSvg: `<svg viewBox="0 0 76 56" class="brand-logo-svg" role="img" aria-label="SpeakSmart Logo">
    <g class="logo-bubble-green">
      <path d="M 6 8 C 6 3.6 9.6 0 14 0 L 42 0 C 46.4 0 50 3.6 50 8 L 50 28 C 50 32.4 46.4 36 42 36 L 16 36 L 8 43 L 9.5 36 C 7.3 36 6 34.2 6 32 Z" fill="#12A06B"/>
      <rect x="25" y="8" width="6" height="11" rx="3" fill="#FFFFFF"/>
      <path d="M 21.5 14.5 C 21.5 18.2 24.4 21 28 21 C 31.6 21 34.5 18.2 34.5 14.5" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      <line x1="28" y1="21" x2="28" y2="26" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
      <line x1="24" y1="26" x2="32" y2="26" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
    </g>
    <g class="logo-bubble-orange">
      <path d="M 28 17 C 28 12.6 31.6 9 36 9 L 66 9 C 70.4 9 74 12.6 74 17 L 74 37 C 74 41.4 70.4 45 66 45 L 61 45 L 63 52 L 53 45 L 36 45 C 31.6 45 28 41.4 28 37 Z" fill="#F4B63F"/>
      <text x="51" y="37" font-family="'Playfair Display', Georgia, serif" font-weight="900" font-size="22" fill="#0B2545" text-anchor="middle">A</text>
    </g>
  </svg>`,

  // Supported native languages (extensible) with rich cultural & UI details
  languages: [
    {
      id: 'mr',
      name: 'Marathi',
      nativeName: 'मराठी',
      glyph: 'म',
      greeting: 'नमस्कार!',
      regionNote: 'Maharashtra & Goa',
      speechCode: 'mr-IN',
      dir: 'ltr'
    },
    {
      id: 'hi',
      name: 'Hindi',
      nativeName: 'हिन्दी',
      glyph: 'अ',
      greeting: 'नमस्ते!',
      regionNote: 'North & Central India',
      speechCode: 'hi-IN',
      dir: 'ltr'
    },
    {
      id: 'pa',
      name: 'Punjabi',
      nativeName: 'ਪੰਜਾਬੀ',
      glyph: 'ੳ',
      greeting: 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ!',
      regionNote: 'Punjab & Chandigarh',
      speechCode: 'pa-IN',
      dir: 'ltr'
    },
    {
      id: 'te',
      name: 'Telugu',
      nativeName: 'తెలుగు',
      glyph: 'అ',
      greeting: 'నమస్కారం!',
      regionNote: 'Telangana & Andhra Pradesh',
      speechCode: 'te-IN',
      dir: 'ltr'
    },
    {
      id: 'ta',
      name: 'Tamil',
      nativeName: 'தமிழ்',
      glyph: 'அ',
      greeting: 'வணக்கம்!',
      regionNote: 'Tamil Nadu & Puducherry',
      speechCode: 'ta-IN',
      dir: 'ltr'
    },
    {
      id: 'bn',
      name: 'Bengali',
      nativeName: 'বাংলা',
      glyph: 'অ',
      greeting: 'নমস্কার!',
      regionNote: 'West Bengal & Tripura',
      speechCode: 'bn-IN',
      dir: 'ltr'
    },
    {
      id: 'ur',
      name: 'Urdu',
      nativeName: 'اردو',
      glyph: 'ا',
      greeting: 'آداب!',
      regionNote: 'Right-to-Left (RTL)',
      speechCode: 'ur-IN',
      dir: 'rtl'
    }
  ],

  // Daily curated Word of the Day bank for Home screen micro-learning
  wordsOfTheDay: [
    {
      word: 'Articulate',
      phonetic: '/ɑːrˈtɪkjʊlət/',
      partOfSpeech: 'adjective',
      meaning: 'Able to express thoughts and feelings clearly in words.',
      example: 'She was calm and articulate during the client call.'
    },
    {
      word: 'Elaborate',
      phonetic: '/ɪˈlæbəreɪt/',
      partOfSpeech: 'verb',
      meaning: 'To explain something in greater detail so others understand.',
      example: 'Could you please elaborate on your role in that project?'
    },
    {
      word: 'Initiative',
      phonetic: '/ɪˈnɪʃətɪv/',
      partOfSpeech: 'noun',
      meaning: 'Taking the first step to solve a problem without being asked.',
      example: 'Our manager appreciated that he took the initiative early.'
    },
    {
      word: 'Concise',
      phonetic: '/kənˈsaɪs/',
      partOfSpeech: 'adjective',
      meaning: 'Giving clear information in just a few well-chosen words.',
      example: 'Keep your email summary concise and easy to scan.'
    }
  ],

  // Industries for Interview Practice
  interviewIndustries: [
    { id: 'it', iconKey: 'it', title: 'Information Technology (IT)', focus: 'Standups, technical clarity & teamwork' },
    { id: 'bpo', iconKey: 'bpo', title: 'BPO & Customer Support', focus: 'Empathy, active listening & de-escalation' },
    { id: 'banking', iconKey: 'banking', title: 'Banking & Financial Services', focus: 'Trust, compliance & polite advisory tone' },
    { id: 'sales', iconKey: 'sales', title: 'Sales & Business Development', focus: 'Pitching value, handling objections & confidence' },
    { id: 'teaching', iconKey: 'teaching', title: 'Teaching & Education', focus: 'Explaining simply, patience & classroom tone' },
    { id: 'general', iconKey: 'general', title: 'General HR & Behavioral', focus: 'Introductions, strengths & STAR stories' }
  ],

  // Storage key and versioned schema
  storageKey: 'SPEAKSMART_V1',

  // Netlify serverless API endpoint
  apiEndpoint: '/api/gemini'
};
