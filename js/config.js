/**
 * SpeakSmart - Global Application Configuration
 * Brand identity, native bridge languages, daily speaking scenarios, and power words.
 */

export const APP_CONFIG = {
  name: 'SpeakSmart',
  nameWordmark: {
    first: 'Speak',
    second: 'Smart'
  },
  tagline: 'Your AI English coach',
  description: 'Build fluent daily English, clean pronunciation, and interview readiness through focused 1-on-1 AI voice conversations and real-time speaking feedback.',

  // Official Overlapping Speech Bubbles Logo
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

  // Native helper languages (extensible)
  languages: [
    { id: 'mr', name: 'Marathi', nativeName: 'मराठी', glyph: 'म', greeting: 'नमस्कार!', speechCode: 'mr-IN', dir: 'ltr' },
    { id: 'hi', name: 'Hindi', nativeName: 'हिन्दी', glyph: 'अ', greeting: 'नमस्ते!', speechCode: 'hi-IN', dir: 'ltr' },
    { id: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', glyph: 'ੳ', greeting: 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ!', speechCode: 'pa-IN', dir: 'ltr' },
    { id: 'te', name: 'Telugu', nativeName: 'తెలుగు', glyph: 'అ', greeting: 'నమస్కారం!', speechCode: 'te-IN', dir: 'ltr' },
    { id: 'ta', name: 'Tamil', nativeName: 'தமிழ்', glyph: 'அ', greeting: 'வணக்கம்!', speechCode: 'ta-IN', dir: 'ltr' },
    { id: 'bn', name: 'Bengali', nativeName: 'বাংলা', glyph: 'অ', greeting: 'নমস্কার!', speechCode: 'bn-IN', dir: 'ltr' },
    { id: 'ur', name: 'Urdu', nativeName: 'اردو', glyph: 'ا', greeting: 'آداب!', speechCode: 'ur-IN', dir: 'rtl' }
  ],

  // Guided speaking tracks & daily scenarios (Daily Use, Job Interviews, Workplace & Calls)
  dailyScenarios: [
    {
      id: 'daily-talk',
      track: 'Daily English',
      label: 'Daily Check-in',
      opening: 'Good to see you! Tell me in 2 or 3 English sentences: how has your day been so far, and what is one thing on your mind today?',
      promptHint: 'Casual everyday conversation about your routine and plans'
    },
    {
      id: 'storytelling',
      track: 'Daily English',
      label: 'Tell a Story',
      opening: 'Storytelling builds true fluency! Tell me about a memorable trip, movie, or family moment from recently — just speak naturally.',
      promptHint: 'Past-tense fluency and natural descriptive vocabulary'
    },
    {
      id: 'interview-intro',
      track: 'Job Interviews',
      label: 'Interview Intro',
      opening: 'Welcome to a calm interview warm-up! Introduce yourself in 3 sentences: your background, one key strength, and what kind of role excites you.',
      promptHint: 'Clear, structured interview self-introduction without sounding memorized'
    },
    {
      id: 'interview-strengths',
      track: 'Job Interviews',
      label: 'Tough HR Questions',
      opening: 'Let us practice a classic interview question: "Tell me about a challenge or mistake you faced and how you handled it." Take your time and speak clearly.',
      promptHint: 'STAR-style behavioral interview practice for IT, BPO, Banking, Sales, or Teaching'
    },
    {
      id: 'work-update',
      track: 'Workplace & Calls',
      label: 'Office Standup',
      opening: 'Let us practice workplace clarity. Imagine I am your manager — give a quick update on your work today or politely ask for one extra day.',
      promptHint: 'Polite, confident workplace English for standups and managers'
    },
    {
      id: 'real-world',
      track: 'Workplace & Calls',
      label: 'Real-Life Calls',
      opening: 'Let us practice a real phone call! Imagine you are calling customer support, a bank, or a clinic to explain an issue. Go ahead and start the call.',
      promptHint: 'Everyday phone calls for banking, support, appointments, and travel'
    }
  ],

  // Curated power words for Wordbook & daily learning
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

  elevenLabsVoices: [
    { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah', role: 'Warm Conversational Coach (Default)', tone: 'Soft, natural & encouraging' },
    { id: '9BWtsMINqrJLrRacOk9x', name: 'Aria', role: 'Expressive Daily Partner', tone: 'Friendly, warm & expressive' },
    { id: 'TX3LPaxmHKxFdv7VOQHJ', name: 'Liam', role: 'Calm Male Mentor', tone: 'Clear, steady & supportive' },
    { id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George', role: 'Senior Interviewer', tone: 'Composed, authoritative & crisp' },
    { id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel', role: 'Clarity & Pronunciation Coach', tone: 'Articulate & balanced' }
  ],

  storageKey: 'SPEAKSMART_V2',
  apiEndpoint: '/api/gemini',
  ttsEndpoint: '/api/tts'
};
