/**
 * SpeakSmart - Pronunciation Analysis Engine
 * Computes phonetic & Levenshtein transcript similarity scoring against target sentences,
 * identifies mispronounced words, and provides practice prompts.
 */

export const PRACTICE_SENTENCES = [
  {
    id: 'p1',
    category: 'V vs W Contrast',
    sentence: 'We will visit the very wonderful water valley on Wednesday.',
    focusSound: 'Difference between /v/ (teeth touch lip) and /w/ (rounded lips)',
    stressGuides: [
      { word: 'visit', syllables: 'VI-zit' },
      { word: 'wonderful', syllables: 'WON-der-ful' },
      { word: 'Wednesday', syllables: 'WENZ-day (silent d)' }
    ],
    nativeTipGuide: {
      hi: "'V' बोलते समय ऊपर के दांत नीचे के होंठ को छूते हैं, जबकि 'W' में होंठ गोल (O आकार) होते हैं।",
      mr: "'V' उच्चारताना वरचे दात खालच्या ओठांना टेकतात, तर 'W' उच्चारताना ओठ गोल होतात.",
      ur: "'V' ادا کرتے وقت اوپر کے دانت نچلے ہونٹ کو چھوتے ہیں، جبکہ 'W' میں ہونٹ گول ہوتے ہیں۔",
      pa: "'V' ਬੋਲਦੇ ਸਮੇਂ ਉੱਪਰਲੇ ਦੰਦ ਹੇਠਲੇ ਬੁੱਲ੍ਹ ਨੂੰ ਛੂਹੰਦੇ ਹਨ, ਜਦਕਿ 'W' ਵਿੱਚ ਬੁੱਲ੍ਹ ਗੋਲ ਹੁੰਦੇ ਹਨ।",
      te: "'V' పలికేటప్పుడు పై పళ్ళు క్రింది పెదవిని తాకాలి, 'W' పలికేటప్పుడు పెదవులు గుండ్రంగా ఉండాలి.",
      ta: "'V' உச்சரிக்கும் போது மேல் பற்கள் கீழ் உதட்டைத் தொட வேண்டும், 'W' உச்சரிக்கும் போது உதடுகள் வட்டமாக வேண்டும்.",
      bn: "'V' বলার সময় উপরের দাঁত নিচের ঠোঁট স্পর্শ করে, আর 'W' তে ঠোঁট গোলাকার হয়।"
    }
  },
  {
    id: 'p2',
    category: 'TH Sound (/θ/ and /ð/)',
    sentence: 'Thank you for thinking through three thoughtful thoughts.',
    focusSound: 'Unvoiced /θ/ sound (tongue tip lightly between front teeth)',
    stressGuides: [
      { word: 'thinking', syllables: 'THING-king' },
      { word: 'thoughtful', syllables: 'THOT-ful' }
    ],
    nativeTipGuide: {
      hi: "'Th' को साधारण 'थ' या 'ट' की तरह न बोलें। जीभ की नोक को दोनों दांतों के बीच हल्का बाहर निकालें।",
      mr: "'Th' चा उच्चार साधा 'थ' करू नका, जिभेचे टोक हलकेच दोन्ही दातांच्या मध्ये ठेवा.",
      ur: "'Th' کو سادہ 'تھ' نہ بولیں، زبان کی نوک سامنے والے دانتوں کے درمیان ہلکی باہر رکھیں۔",
      pa: "'Th' ਨੂੰ ਆਮ 'ਥ' ਵਾਂਗ ਨਾ ਬੋਲੋ, ਜੀਭ ਦੀ ਨੋਕ ਨੂੰ ਦੰਦਾਂ ਦੇ ਵਿਚਕਾਰ ਹਲਕਾ ਜਿਹਾ ਰੱਖੋ।",
      te: "'Th' ని సాధారణ 'థ' లాగా కాకుండా, నాలుక చివరను రెండు పళ్ళ మధ్య కొద్దిగా ఉంచి పలకాలి.",
      ta: "'Th' ஐ வெறும் 'த' என உச்சரிக்காமல், நாக்கின் நுனியை பற்களுக்கு இடையில் லேசாக வைக்கவும்.",
      bn: "'Th' কে সাধারণ 'থ' নয়, জিভের ডগা হালকাভাবে দাঁতের মাঝে রেখে উচ্চারণ করুন।"
    }
  },
  {
    id: 'p3',
    category: 'SH vs S Clarity',
    sentence: 'She sells seashells by the sunny seashore smoothly.',
    focusSound: 'Contrast between /ʃ/ (hushing sound) and /s/ (sharp hiss)',
    stressGuides: [
      { word: 'seashells', syllables: 'SEE-shellz' },
      { word: 'seashore', syllables: 'SEE-shor' },
      { word: 'smoothly', syllables: 'SMOOTH-lee' }
    ],
    nativeTipGuide: {
      hi: "'Sh' (श) और 'S' (स) का साफ़ अंतर रखें। 'Sh' में होंठ आगे आते हैं, 'S' में दांत पास रहते हैं।",
      mr: "'Sh' (श) आणि 'S' (स) यात गल्लत करू नका. 'Sh' मध्ये हवा तोंडातून पसरून बाहेर पडते.",
      ur: "'Sh' (ش) اور 'S' (س) میں واضح فرق رکھیں۔",
      pa: "'Sh' (ਸ਼) ਅਤੇ 'S' (ਸ) ਵਿੱਚ ਸਾਫ਼ ਫ਼ਰਕ ਰੱਖੋ।",
      te: "'Sh' మరియు 'S' ధ్వనుల మధ్య స్పష్టమైన తేడా పాటించండి.",
      ta: "'Sh' மற்றும் 'S' இடையே தெளிவான வேறுபாட்டைப் பராமரிக்கவும்.",
      bn: "'Sh' এবং 'S' এর মাঝে সঠিক পার্থক্য বজায় রাখুন।"
    }
  },
  {
    id: 'p4',
    category: 'Professional Workplace Rhythm',
    sentence: 'I would appreciate the opportunity to discuss this project in detail.',
    focusSound: 'Connected speech and syllable stress on "appreciate" and "opportunity"',
    stressGuides: [
      { word: 'appreciate', syllables: 'uh-PREE-shee-ayt' },
      { word: 'opportunity', syllables: 'op-er-TOO-ni-tee' },
      { word: 'detail', syllables: 'DEE-tayl' }
    ],
    nativeTipGuide: {
      hi: "'Opportunity' में 'TOO' पर ज़ोर दें और 'appreciate' में 'PREE' को उभारें।",
      mr: "'Opportunity' मध्ये 'TOO' वर आणि 'appreciate' मध्ये 'PREE' वर योग्य भर (stress) द्या.",
      ur: "الفاظ پر مناسب دباؤ (stress) ڈالیں اور روانی سے بولیں۔",
      pa: "'Opportunity' ਵਿੱਚ 'TOO' ਉੱਤੇ ਜ਼ੋਰ ਦਿਓ ਅਤੇ ਲਗਾਤਾਰ ਤਾਲ ਵਿੱਚ ਬੋਲੋ।",
      te: "వాక్యాన్ని ముక్కలు ముక్కలుగా కాకుండా సహజమైన రిథమ్‌తో పలకండి.",
      ta: "சொற்களை தனித்தனியாக பிரிக்காமல் இயற்கையான ஓட்டத்துடன் பேசவும்.",
      bn: "প্রতিটি শব্দের ছন্দ ও শ্বাসাঘাত (stress) বজায় রেখে বলুন।"
    }
  }
];

export const ECHO_DIALOGUES = [
  {
    id: 'e1',
    title: 'Echo: Polite Meeting Interruption',
    cue: 'Colleague says: "So we can finalize the slides by Friday evening."',
    sentence: 'Sorry to jump in, could we double-check the client feedback first?',
    focusSound: 'Natural rising tone on "Sorry to jump in" with a brief pause before "could we"',
    stressGuides: [
      { word: 'double-check', syllables: 'DUB-ul-chek' },
      { word: 'client', syllables: 'KLY-unt' }
    ]
  },
  {
    id: 'e2',
    title: 'Echo: Asking for Extra Time',
    cue: 'Manager asks: "Is the report ready to send out right now?"',
    sentence: 'I am almost done, and I will share the final draft within an hour.',
    focusSound: 'Smooth linking between "within an hour" (say "within-an-our")',
    stressGuides: [
      { word: 'almost', syllables: 'AWL-most' },
      { word: 'within', syllables: 'with-IN' }
    ]
  },
  {
    id: 'e3',
    title: 'Echo: Warm Coffee Shop Request',
    cue: 'Barista asks: "What would you like to order today?"',
    sentence: 'Could I please have a medium iced coffee with less sugar?',
    focusSound: 'Polite softened request starting with "Could I please..."',
    stressGuides: [
      { word: 'medium', syllables: 'MEE-dee-um' },
      { word: 'sugar', syllables: 'SHU-ger' }
    ]
  }
];

export class PronunciationAnalyzer {
  static clean(text) {
    return (text || '')
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Calculates Levenshtein Distance
   */
  static levenshtein(a, b) {
    const an = a ? a.length : 0;
    const bn = b ? b.length : 0;
    if (an === 0) return bn;
    if (bn === 0) return an;
    const matrix = [];
    for (let i = 0; i <= bn; ++i) matrix[i] = [i];
    for (let i = 0; i <= an; ++i) matrix[0][i] = i;

    for (let i = 1; i <= bn; ++i) {
      for (let j = 1; j <= an; ++j) {
        if (b.charAt(i - 1) === a.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1, // substitution
            matrix[i][j - 1] + 1,     // insertion
            matrix[i - 1][j] + 1      // deletion
          );
        }
      }
    }
    return matrix[bn][an];
  }

  /**
   * Compares user transcript with target sentence and calculates estimated accuracy score
   */
  static evaluate(targetSentence, userTranscript) {
    const targetClean = this.clean(targetSentence);
    const userClean = this.clean(userTranscript);

    if (!userClean) {
      return {
        estimatedScore: 0,
        wordsComparison: targetSentence.split(' ').map(w => ({ word: w, status: 'missed' })),
        matchRatio: 0
      };
    }

    const targetWords = targetClean.split(' ');
    const userWords = userClean.split(' ');

    let matchedCount = 0;
    const wordsComparison = targetSentence.split(' ').map((originalWord, idx) => {
      const cleanWord = this.clean(originalWord);
      // Check if user uttered this word or a close phonetic match
      const foundIdx = userWords.findIndex(uw => uw === cleanWord || this.levenshtein(uw, cleanWord) <= 1);
      if (foundIdx !== -1) {
        matchedCount++;
        return { word: originalWord, status: 'correct' };
      } else {
        return { word: originalWord, status: 'needs-practice' };
      }
    });

    // Character-level Levenshtein similarity
    const maxLen = Math.max(targetClean.length, userClean.length);
    const dist = this.levenshtein(targetClean, userClean);
    const charSim = Math.max(0, (maxLen - dist) / maxLen);

    // Word-level ratio
    const wordSim = matchedCount / Math.max(targetWords.length, 1);

    // Blended estimated score (60% word match, 40% char precision)
    const rawScore = (wordSim * 0.6 + charSim * 0.4) * 100;
    const estimatedScore = Math.min(98, Math.max(10, Math.round(rawScore)));

    return {
      estimatedScore,
      wordsComparison,
      isPerfect: estimatedScore >= 90
    };
  }
}
