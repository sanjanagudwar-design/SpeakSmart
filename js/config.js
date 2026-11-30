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

  // SVG Bridge Logo: native language bridge to English
  logoSvg: `<svg viewBox="0 0 56 56" class="brand-logo-svg" role="img" aria-label="SpeakSmart Logo">
    <rect width="56" height="56" rx="14" fill="#0B2545"/>
    <circle cx="28" cy="16" r="6" fill="#F4B63F"/>
    <path d="M6 46 Q28 22 50 46" stroke="#12A06B" stroke-width="4" stroke-linecap="round" fill="none"/>
    <path d="M4 47 L52 47" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
    <path d="M28 34 L28 47" stroke="#12A06B" stroke-width="3" stroke-linecap="round"/>
  </svg>`,

  // Supported native languages (extensible)
  languages: [
    { id: 'hi', name: 'Hindi', nativeName: 'हिन्दी', speechCode: 'hi-IN', dir: 'ltr' },
    { id: 'mr', name: 'Marathi', nativeName: 'मराठी', speechCode: 'mr-IN', dir: 'ltr' },
    { id: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', speechCode: 'pa-IN', dir: 'ltr' },
    { id: 'te', name: 'Telugu', nativeName: 'తెలుగు', speechCode: 'te-IN', dir: 'ltr' },
    { id: 'ta', name: 'Tamil', nativeName: 'தமிழ்', speechCode: 'ta-IN', dir: 'ltr' },
    { id: 'bn', name: 'Bengali', nativeName: 'বাংলা', speechCode: 'bn-IN', dir: 'ltr' },
    { id: 'ur', name: 'Urdu', nativeName: 'اردو', speechCode: 'ur-IN', dir: 'rtl' }
  ],

  // Industries for Interview Practice
  interviewIndustries: [
    { id: 'it', icon: '💻', title: 'Information Technology (IT)' },
    { id: 'bpo', icon: '🎧', title: 'BPO & Customer Support' },
    { id: 'banking', icon: '🏦', title: 'Banking & Financial Services' },
    { id: 'sales', icon: '📈', title: 'Sales & Business Development' },
    { id: 'teaching', icon: '🎓', title: 'Teaching & Education' },
    { id: 'general', icon: '🤝', title: 'General HR & Behavioral' }
  ],

  // Storage key and versioned schema
  storageKey: 'SPEAKSMART_V1',

  // Netlify serverless API endpoint
  apiEndpoint: '/api/gemini'
};
