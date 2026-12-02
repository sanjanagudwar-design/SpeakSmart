/**
 * SpeakSmart - English Level Assessment View
 * Screen 4: 5 questions on grammar and vocabulary with audio support,
 * keyboard shortcuts (1-4), and explanations in the learner's native language.
 */

import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';
import { ICONS } from '../icons.js';

const TEST_QUESTIONS = [
  {
    id: 1,
    question: "Choose the most natural way to introduce yourself in an interview:",
    audioPrompt: "Choose the most natural way to introduce yourself in an interview.",
    options: [
      "Myself Amit, I am coming from Pune.",
      "Hello, I am Amit and I am from Pune.",
      "I am Amit and I belongs to Pune.",
      "Hello, my self Amit from Pune."
    ],
    correctIndex: 1,
    explanations: {
      hi: "'Myself...' से वाक्य शुरू करना अनौपचारिक और व्याकरण की दृष्टि से अशुद्ध है। 'Hello, I am Amit...' सही और पेशेवर तरीका है।",
      mr: "'Myself...' ने सुरुवात करणे चुकीचे आहे. व्यावसायिक मुलाखतीत 'Hello, I am Amit...' म्हणणे योग्य आहे.",
      ur: "'Myself...' سے تعارف شروع کرنا گرامر کے لحاظ سے غلط ہے۔ 'Hello, I am Amit...' کہنا پیشہ ورانہ طریقہ ہے۔",
      pa: "'Myself...' ਨਾਲ ਜਾਣ-ਪਛਾਣ ਸ਼ੁਰੂ ਕਰਨਾ ਗ਼ਲਤ ਹੈ। 'Hello, I am Amit...' ਸਹੀ ਅਤੇ ਪੇਸ਼ੇਵਰ ਤਰੀਕਾ ਹੈ।",
      te: "'Myself...' తో పరిచయం ప్రారంభించడం తప్పు. 'Hello, I am Amit...' అని చెప్పడం సరైన పద్ధతి.",
      ta: "'Myself...' எனத் தொடங்குவது தவறு. 'Hello, I am Amit...' எனத் தொடங்குவதே சரியான முறை.",
      bn: "'Myself...' দিয়ে শুরু করা ব্যাকরণগতভাবে ভুল। 'Hello, I am Amit...' বলাই সঠিক ও মার্জিত।"
    }
  },
  {
    id: 2,
    question: "Select the correct preposition: 'She has been working here ___ 2021.'",
    audioPrompt: "She has been working here blank 2021.",
    options: ["for", "since", "from", "until"],
    correctIndex: 1,
    explanations: {
      hi: "निश्चित समय या साल (point in time जैसे 2021) के लिए 'since' का प्रयोग होता है, जबकि समयावधि (duration जैसे 3 years) के लिए 'for' आता है।",
      mr: "निश्चित वर्षाचा उल्लेख (point in time जसे की 2021) असल्यास 'since' वापरतात, तर कालावधीसाठी 'for' वापरतात.",
      ur: "مخصوص وقت یا سال (point of time جیسے 2021) کے لیے 'since' استعمال ہوتا ہے، جبکہ مدت کے لیے 'for'۔",
      pa: "ਨਿਸ਼ਚਿਤ ਸਮੇਂ ਜਾਂ ਸਾਲ (ਜਿਵੇਂ 2021) ਲਈ 'since' ਵਰਤਿਆ ਜਾਂਦਾ ਹੈ, ਜਦਕਿ ਸਮੇਂ ਦੀ ਮਿਆਦ ਲਈ 'for' ਆਉਂਦਾ ਹੈ।",
      te: "నిర్దిష్ట సంవత్సరం లేదా సమయం (2021) గురించి చెప్పేటప్పుడు 'since' వాడాలి.",
      ta: "குறிப்பிட்ட வருடம் அல்லது நேரத்தைக் குறிக்க 'since' பயன்படும். கால அளவுக்கு 'for' பயன்படும்.",
      bn: "নির্দিষ্ট বছর বা সময়ের ক্ষেত্রে (point of time যেমন 2021) 'since' ব্যবহৃত হয়।"
    }
  },
  {
    id: 3,
    question: "Choose the correct verb form: 'Neither of the candidates ___ available today.'",
    audioPrompt: "Neither of the candidates blank available today.",
    options: ["is", "are", "were", "have been"],
    correctIndex: 0,
    explanations: {
      hi: "'Neither of...' के साथ हमेशा एकवचन क्रिया (singular verb) 'is' या 'was' का प्रयोग होता है।",
      mr: "'Neither of...' नंतर नेहमी एकवचनी क्रियापद (singular verb 'is') येते.",
      ur: "'Neither of...' کے ساتھ ہمیشہ واحد فعل (singular verb 'is') آتا ہے۔",
      pa: "'Neither of...' ਨਾਲ ਹਮੇਸ਼ਾ ਇੱਕਵਚਨ ਕਿਰਿਆ (singular verb 'is') ਵਰਤੀ ਜਾਂਦੀ ਹੈ।",
      te: "'Neither of...' తర్వాత ఎల్లప్పుడూ ఏకవచన క్రియ (singular verb 'is') వాడాలి.",
      ta: "'Neither of...' வரும்போது ஒருமை வினைச்சொல் (singular verb 'is') மட்டுமே வர வேண்டும்.",
      bn: "'Neither of...' এর পরে সর্বদা একবচন (singular verb 'is') ব্যবহৃত হয়।"
    }
  },
  {
    id: 4,
    question: "What does 'ARTICULATE' mean in workplace communication?",
    audioPrompt: "What does articulate mean in workplace communication?",
    options: [
      "Speaking loudly and quickly",
      "Expressing ideas clearly and effectively",
      "Using very difficult words",
      "Reading directly from slides"
    ],
    correctIndex: 1,
    explanations: {
      hi: "'Articulate' का अर्थ होता है अपने विचारों को साफ़, सुलझे हुए और प्रभावी ढंग से व्यक्त करना।",
      mr: "'Articulate' म्हणजे आपले विचार स्पष्ट आणि प्रभावीपणे मांडणे.",
      ur: "'Articulate' کا مطلب اپنے خیالات کو واضح اور مؤثر انداز میں پیش کرنا ہے۔",
      pa: "'Articulate' ਦਾ ਅਰਥ ਆਪਣੇ ਵਿਚਾਰਾਂ ਨੂੰ ਸਪਸ਼ਟ ਅਤੇ ਪ੍ਰਭਾਵਸ਼ਾਲੀ ਢੰਗ ਨਾਲ ਰੱਖਣਾ ਹੁੰਦਾ ਹੈ।",
      te: "'Articulate' అంటే ఆలోచనలను స్పష్టంగా, ప్రభావవంతంగా వివరించగలగడం.",
      ta: "'Articulate' என்றால் எண்ணங்களை தெளிவாகவும் அழுத்தமாகவும் வெளிப்படுத்துதல்.",
      bn: "'Articulate' মানে মনের ভাব পরিষ্কার ও চমৎকারভাবে প্রকাশ করা।"
    }
  },
  {
    id: 5,
    question: "Complete the sentence: 'If I had received your email earlier, I ___ replied.'",
    audioPrompt: "If I had received your email earlier, I blank replied.",
    options: ["will have", "would have", "would had", "should"],
    correctIndex: 1,
    explanations: {
      hi: "भूतकाल की काल्पनिक स्थिति (Third Conditional: If + had + V3) में मुख्य वाक्य में 'would have + V3' आता है।",
      mr: "भूतकाळातील अटीसाठी (Third Conditional) 'If + had' असल्यास पुढे 'would have' येते.",
      ur: "ماضی کی شرطیہ حالت (Third Conditional) میں 'If + had' کے ساتھ 'would have' استعمال ہوتا ہے۔",
      pa: "ਬੀਤੇ ਸਮੇਂ ਦੀ ਕਾਲਪਨਿਕ ਸ਼ਰਤ (Third Conditional) ਵਿੱਚ 'would have' ਵਰਤਿਆ ਜਾਂਦਾ ਹੈ।",
      te: "గతంలోని పరిస్థితి గురించి చెప్పేటప్పుడు 'would have' వాడటం సరైన గ్రామర్.",
      ta: "கடந்த கால கற்பனை வாக்கியங்களில் (Third Conditional) 'would have' பயன்படுத்த வேண்டும்.",
      bn: "অতীতের কাল্পনিক ঘটনার ক্ষেত্রে (Third Conditional) 'would have' বসে।"
    }
  }
];

const LETTERS = ['A', 'B', 'C', 'D'];

export function renderLevelTest(router) {
  const container = document.createElement('div');
  container.className = 'onboarding-shell level-test-view view-enter';

  let currentStep = 0;
  let score = 0;
  let selectedOption = null;
  let hasAnswered = false;

  function renderStep() {
    const q = TEST_QUESTIONS[currentStep];
    const nativeLang = storage.get().profile.nativeLanguage || 'hi';
    const explanationText = q.explanations[nativeLang] || q.explanations['hi'];

    container.innerHTML = `
      <div class="step-header-bar">
        <button id="test-back-btn" class="btn btn-outline btn-sm">
          <span class="flip-rtl">${ICONS.arrowLeft}</span>
          <span>Language</span>
        </button>
        <div class="step-pills" aria-label="Onboarding step 2 of 2">
          <span class="step-pill-dot done"></span>
          <span class="step-pill-dot active"></span>
        </div>
        <span class="badge badge-navy">${i18n.t('levelTest.question', 'Question')} ${currentStep + 1} / ${TEST_QUESTIONS.length}</span>
      </div>

      <div style="margin-bottom: var(--space-4);">
        <h2 class="serif-heading" style="font-size: 1.35rem; margin-bottom: 4px;">
          ${i18n.t('levelTest.title', 'Quick English Level Assessment')}
        </h2>
        <p style="font-size: var(--text-sm); margin-bottom: var(--space-3);">
          ${i18n.t('levelTest.subtitle', 'Answer 5 quick questions. Explanations appear in your native language.')}
        </p>

        <div class="segmented-progress">
          ${TEST_QUESTIONS.map((_, idx) => {
            const cls = idx < currentStep ? 'done' : (idx === currentStep ? 'active' : '');
            return `<div class="segment-bar ${cls}"></div>`;
          }).join('')}
        </div>
      </div>

      <div class="card" style="margin-bottom: var(--space-6);">
        <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-3); margin-bottom: var(--space-4);">
          <h3 style="font-size: 1.2rem; color: var(--color-navy); line-height: 1.4;">
            ${q.question}
          </h3>
          <button id="listen-q-btn" class="chat-audio-btn" title="Hear this question spoken aloud" style="flex-shrink: 0;">
            ${ICONS.speaker}
          </button>
        </div>

        <div class="test-options-list">
          ${q.options.map((opt, idx) => {
            let extraClass = '';
            let statusIcon = '';
            if (hasAnswered) {
              if (idx === q.correctIndex) {
                extraClass = 'correct';
                statusIcon = ICONS.check;
              } else if (idx === selectedOption) {
                extraClass = 'wrong';
                statusIcon = '&times;';
              }
            }
            return `
              <button class="test-option-btn ${extraClass}" data-idx="${idx}" ${hasAnswered ? 'disabled' : ''}>
                <span style="display: flex; align-items: center; gap: var(--space-3);">
                  <span class="option-letter-badge">${LETTERS[idx]}</span>
                  <span>${opt}</span>
                </span>
                <span style="font-weight: 800; display: inline-flex; align-items: center;">${statusIcon}</span>
              </button>
            `;
          }).join('')}
        </div>

        ${hasAnswered ? `
          <div class="explanation-card">
            <div style="display: flex; align-items: center; gap: 6px; font-weight: 700; color: var(--color-green-hover); margin-bottom: var(--space-1);">
              ${ICONS.lightbulb}
              <span>${i18n.t('levelTest.explanation', 'Why this is correct:')}</span>
            </div>
            <p style="margin-bottom: 0; font-size: var(--text-sm); color: var(--color-navy);">
              ${explanationText}
            </p>
          </div>
        ` : ''}
      </div>

      <div style="display: flex; justify-content: space-between; align-items: center;">
        <span style="font-size: var(--text-xs); color: var(--color-text-light);">
          Tip: You can tap A–D to answer
        </span>
        ${hasAnswered ? `
          <button id="next-q-btn" class="btn btn-primary btn-lg">
            <span>${currentStep < TEST_QUESTIONS.length - 1 ? i18n.t('levelTest.next', 'Next Question') : i18n.t('levelTest.finish', 'View My Level')}</span>
            <span class="flip-rtl">${ICONS.arrowRight}</span>
          </button>
        ` : ''}
      </div>
    `;

    container.querySelector('#test-back-btn').addEventListener('click', () => {
      speech.stopSpeaking();
      router.navigate('lang-picker');
    });

    container.querySelector('#listen-q-btn').addEventListener('click', () => {
      speech.speak(q.audioPrompt, { lang: 'en-IN', rate: 0.92 });
    });

    container.querySelectorAll('.test-option-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (hasAnswered) return;
        selectedOption = parseInt(btn.dataset.idx, 10);
        hasAnswered = true;
        if (selectedOption === q.correctIndex) {
          score++;
        }
        renderStep();
      });
    });

    const nextBtn = container.querySelector('#next-q-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        speech.stopSpeaking();
        if (currentStep < TEST_QUESTIONS.length - 1) {
          currentStep++;
          selectedOption = null;
          hasAnswered = false;
          renderStep();
        } else {
          showResult();
        }
      });
    }
  }

  function showResult() {
    let assessedLevel = 'Beginner';
    if (score >= 4) {
      assessedLevel = 'Intermediate';
    } else if (score >= 2) {
      assessedLevel = 'Basic';
    }

    storage.update(data => {
      data.profile.level = assessedLevel;
      data.profile.levelTestScore = score;
      data.profile.levelTestCompleted = true;
    });

    const levelKey = assessedLevel.toLowerCase();
    const title = i18n.t(`levelTest.levels.${levelKey}.title`, assessedLevel);
    const desc = i18n.t(`levelTest.levels.${levelKey}.desc`, 'Personalized learning ready.');

    container.innerHTML = `
      <div class="card" style="text-align: center; padding: var(--space-10) var(--space-6);">
        <div class="icon-pill icon-pill-green" style="width: 64px; height: 64px; margin-inline: auto; margin-bottom: var(--space-4);">
          ${ICONS.award}
        </div>
        <span class="badge badge-amber" style="margin-bottom: var(--space-3);">Assessment Complete</span>
        <h1 class="serif-heading" style="margin-bottom: var(--space-2);">
          ${i18n.t('levelTest.resultTitle', 'Your Assessed Level:')} <span style="color: var(--color-green);">${title}</span>
        </h1>
        <p style="font-size: var(--text-base); color: var(--color-text-muted); margin-bottom: var(--space-4);">
          Warm-up Score: <strong>${score} / ${TEST_QUESTIONS.length}</strong>
        </p>

        <div style="max-width: 520px; margin-inline: auto; background: var(--color-bg); border: 1px solid var(--color-card-border); padding: var(--space-5); border-radius: var(--radius-md); margin-bottom: var(--space-6); text-align: start;">
          <p style="margin-bottom: var(--space-3); color: var(--color-navy); font-weight: 500;">
            ${desc}
          </p>
          <div style="display: flex; flex-direction: column; gap: 6px; font-size: var(--text-sm); color: var(--color-text-muted);">
            <div style="display: flex; align-items: center; gap: 8px;"><span style="color: var(--color-green);">${ICONS.check}</span> Daily 5-minute 1-on-1 AI voice coaching</div>
            <div style="display: flex; align-items: center; gap: 8px;"><span style="color: var(--color-green);">${ICONS.check}</span> Native-language grammar & pronunciation guidance</div>
            <div style="display: flex; align-items: center; gap: 8px;"><span style="color: var(--color-green);">${ICONS.check}</span> Automatic Vocabulary Vault from every session</div>
          </div>
        </div>

        <button id="start-learning-btn" class="btn btn-primary btn-lg" style="min-width: 280px;">
          <span>${i18n.t('levelTest.startJourney', 'Start Personalized Practice')}</span>
          <span class="flip-rtl">${ICONS.arrowRight}</span>
        </button>
      </div>
    `;

    container.querySelector('#start-learning-btn').addEventListener('click', () => {
      router.navigate('home');
    });
  }

  renderStep();
  return container;
}
