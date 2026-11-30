/**
 * SpeakSmart - English Level Assessment View
 * Screen 4: 5 questions on grammar and vocabulary.
 * Explanations in the user's native language.
 * Result: Beginner, Basic, or Intermediate.
 */

import { storage } from '../storage.js';
import { i18n } from '../i18n.js';

const TEST_QUESTIONS = [
  {
    id: 1,
    question: "Choose the correct sentence to introduce yourself in an interview:",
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
      te: "'Myself...' తో పరిచయం ప్రారంభించడం తప్పు. 'Hello, I am Amit...' అని చెప్పడం సరైన పద్ధతి.",
      ta: "'Myself...' எனத் தொடங்குவது தவறு. 'Hello, I am Amit...' எனத் தொடங்குவதே சரியான முறை.",
      bn: "'Myself...' দিয়ে শুরু করা ব্যাকরণগতভাবে ভুল। 'Hello, I am Amit...' বলাই সঠিক ও মার্জিত।"
    }
  },
  {
    id: 2,
    question: "Select the correct preposition: 'She has been working here ___ 2021.'",
    options: [
      "for",
      "since",
      "from",
      "until"
    ],
    correctIndex: 1,
    explanations: {
      hi: "निश्चित समय या साल (point in time जैसे 2021) के लिए 'since' का प्रयोग होता है, जबकि समयावधि (duration) के लिए 'for' आता है।",
      mr: "निश्चित वर्षाचा उल्लेख (point in time जसे की 2021) असल्यास 'since' वापरतात, तर कालावधीसाठी 'for' वापरतात.",
      ur: "مخصوص وقت یا سال (point of time جیسے 2021) کے لیے 'since' استعمال ہوتا ہے، جبکہ مدت کے لیے 'for'۔",
      te: "నిర్దిష్ట సంవత్సరం లేదా సమయం (2021) గురించి చెప్పేటప్పుడు 'since' వాడాలి.",
      ta: "குறிப்பிட்ட வருடம் அல்லது நேரத்தைக் குறிக்க 'since' பயன்படும். கால அளவுக்கு 'for' பயன்படும்.",
      bn: "নির্দিষ্ট বছর বা সময়ের ক্ষেত্রে (point of time যেমন 2021) 'since' ব্যবহৃত হয়।"
    }
  },
  {
    id: 3,
    question: "Choose the correct form: 'Neither of the candidates ___ available for the interview.'",
    options: [
      "is",
      "are",
      "were",
      "have been"
    ],
    correctIndex: 0,
    explanations: {
      hi: "'Neither of...' के साथ हमेशा एकवचन (singular verb) 'is' या 'was' का प्रयोग होता है।",
      mr: "'Neither of...' नंतर नेहमी एकवचनी क्रियापद (singular verb 'is') येते.",
      ur: "'Neither of...' کے ساتھ ہمیشہ واحد فعل (singular verb 'is') آتا ہے۔",
      te: "'Neither of...' తర్వాత ఎల్లప్పుడూ ఏకవచన క్రియ (singular verb 'is') వాడాలి.",
      ta: "'Neither of...' வரும்போது ஒருமை வினைச்சொல் (singular verb 'is') மட்டுமே வர வேண்டும்.",
      bn: "'Neither of...' এর পরে সর্বদা একবচন (singular verb 'is') ব্যবহৃত হয়।"
    }
  },
  {
    id: 4,
    question: "Choose the word closest in meaning to 'ARTICULATE' in workplace communication:",
    options: [
      "Aggressive and loud",
      "Expressing ideas clearly and effectively",
      "Speaking very quickly",
      "Using complex vocabulary"
    ],
    correctIndex: 1,
    explanations: {
      hi: "'Articulate' का अर्थ होता है अपने विचारों को साफ़, सुलझे हुए और प्रभावी ढंग से व्यक्त करना।",
      mr: "'Articulate' म्हणजे आपले विचार स्पष्ट आणि प्रभावीपणे मांडणे.",
      ur: "'Articulate' کا مطلب اپنے خیالات کو واضح اور مؤثر انداز میں پیش کرنا ہے۔",
      te: "'Articulate' అంటే ఆలోచనలను స్పష్టంగా, ప్రభావవంతంగా వివరించగలగడం.",
      ta: "'Articulate' என்றால் எண்ணங்களை தெளிவாகவும் அழுத்தமாகவும் வெளிப்படுத்துதல்.",
      bn: "'Articulate' মানে মনের ভাব পরিষ্কার ও চমৎকারভাবে প্রকাশ করা।"
    }
  },
  {
    id: 5,
    question: "Choose the grammatically correct conditional: 'If I had received your email earlier, I ___ replied.'",
    options: [
      "will have",
      "would have",
      "would had",
      "should"
    ],
    correctIndex: 1,
    explanations: {
      hi: "भूतकाल की काल्पनिक स्थिति (Third Conditional: If + had + V3) में मुख्य वाक्य में 'would have + V3' आता है।",
      mr: "भूतकाळातील अटीसाठी (Third Conditional) 'If + had' असल्यास पुढे 'would have' येते.",
      ur: "ماضی کی شرطیہ حالت (Third Conditional) میں 'If + had' کے ساتھ 'would have' استعمال ہوتا ہے۔",
      te: "గతంలోని అసంపూర్ణ పరిస్థితికి 'would have' వాడటం సరైన గ్రామర్.",
      ta: "கடந்த கால கற்பனை வாக்கியங்களில் (Third Conditional) 'would have' பயன்படுத்த வேண்டும்.",
      bn: "অতীতের কাল্পনিক ঘটনার ক্ষেত্রে (Third Conditional) 'would have' বসে।"
    }
  }
];

export function renderLevelTest(router) {
  const container = document.createElement('div');
  container.className = 'level-test-view';

  let currentStep = 0;
  let score = 0;
  let selectedOption = null;
  let hasAnswered = false;

  function renderStep() {
    const q = TEST_QUESTIONS[currentStep];
    const progressPercent = Math.round(((currentStep + 1) / TEST_QUESTIONS.length) * 100);
    const nativeLang = storage.get().profile.nativeLanguage || 'hi';
    const explanationText = q.explanations[nativeLang] || q.explanations['hi'];

    container.innerHTML = `
      <div style="margin-bottom: var(--space-4);">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span class="badge badge-navy">${i18n.t('levelTest.question', 'Question')} ${currentStep + 1} ${i18n.t('levelTest.of', 'of')} ${TEST_QUESTIONS.length}</span>
          <span style="font-weight: 700; color: var(--color-green);">${progressPercent}%</span>
        </div>
        <div class="test-progress-bar-wrap">
          <div class="test-progress-bar" style="width: ${progressPercent}%;"></div>
        </div>
      </div>

      <div class="card" style="margin-bottom: var(--space-6);">
        <h2 style="font-size: 1.35rem; margin-bottom: var(--space-4); color: var(--color-navy);">
          ${q.question}
        </h2>

        <div class="test-options-list">
          ${q.options.map((opt, idx) => {
            let extraClass = '';
            let indicator = '';
            if (hasAnswered) {
              if (idx === q.correctIndex) {
                extraClass = 'correct';
                indicator = '✓';
              } else if (idx === selectedOption) {
                extraClass = 'wrong';
                indicator = '✗';
              }
            }
            return `
              <button class="test-option-btn ${extraClass}" data-idx="${idx}" ${hasAnswered ? 'disabled' : ''}>
                <span>${opt}</span>
                <span style="font-weight: 800;">${indicator}</span>
              </button>
            `;
          }).join('')}
        </div>

        ${hasAnswered ? `
          <div class="explanation-card">
            <div style="font-weight: 700; color: var(--color-green); margin-bottom: var(--space-1);">
              💡 ${i18n.t('levelTest.explanation', 'Why this is correct:')}
            </div>
            <p style="margin-bottom: 0; font-size: var(--text-sm); color: var(--color-navy);">
              ${explanationText}
            </p>
          </div>
        ` : ''}
      </div>

      <div style="text-align: end;">
        ${hasAnswered ? `
          <button id="next-q-btn" class="btn btn-primary btn-lg">
            ${currentStep < TEST_QUESTIONS.length - 1 ? i18n.t('levelTest.next', 'Next Question') + ' →' : i18n.t('levelTest.finish', 'View My Level') + ' 🎉'}
          </button>
        ` : `
          <p style="font-size: var(--text-sm); color: var(--color-text-muted); text-align: center;">
            Select an answer to see the explanation in your language.
          </p>
        `}
      </div>
    `;

    // Attach option listeners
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

    // Save level to storage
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
        <div style="font-size: 3.5rem; margin-bottom: var(--space-2);">🎯</div>
        <span class="badge badge-amber" style="margin-bottom: var(--space-3);">Assessment Complete</span>
        <h1 class="serif-heading" style="margin-bottom: var(--space-2);">
          ${i18n.t('levelTest.resultTitle', 'Your Assessed Level:')} <span style="color: var(--color-green);">${title}</span>
        </h1>
        <p style="font-size: var(--text-base); color: var(--color-text-muted); margin-bottom: var(--space-3);">
          Score: <strong>${score} / ${TEST_QUESTIONS.length}</strong> correct
        </p>
        <div style="max-width: 500px; margin-inline: auto; background: var(--color-bg); padding: var(--space-4); border-radius: var(--radius-md); margin-bottom: var(--space-6);">
          <p style="margin-bottom: 0; color: var(--color-navy); font-size: var(--text-base);">
            ${desc}
          </p>
        </div>

        <button id="start-learning-btn" class="btn btn-primary btn-lg" style="min-width: 260px;">
          ${i18n.t('levelTest.startJourney', 'Start Personalized Practice')} →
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
