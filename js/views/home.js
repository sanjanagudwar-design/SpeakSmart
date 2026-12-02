/**
 * SpeakSmart - Home View
 * Screen 5: Thoughtfully detailed Dashboard with Word of the Day,
 * Hero Voice Coach with conversation starters, Bilingual bridge preview, and Tracker pulse.
 */

import { APP_CONFIG } from '../config.js';
import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';
import { ICONS } from '../icons.js';

export function renderHome(router) {
  const container = document.createElement('div');
  container.className = 'home-view view-enter';

  const data = storage.get();
  const level = data.profile.level || 'Basic';
  const streak = data.stats.streak || 1;
  const minutes = data.stats.minutesSpoken || 0;
  const wordsCount = data.vocabulary.length || 0;
  const completedTasks = data.tasks.filter(t => t.completed).length;
  const totalTasks = data.tasks.length;
  const taskPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const nativeMeta = i18n.getLanguageMeta();

  // Day-of-year Word of the Day selection
  const dayIndex = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
  const wotd = APP_CONFIG.wordsOfTheDay[dayIndex % APP_CONFIG.wordsOfTheDay.length];
  const isWotdSaved = data.vocabulary.some(v => v.word.toLowerCase() === wotd.word.toLowerCase());

  // Time-of-day awareness
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? 'Good morning' : (hour < 17 ? 'Good afternoon' : 'Good evening');

  const isSupported = speech.isSupported();
  const warningHtml = !isSupported ? `
    <div class="alert-banner alert-warning">
      <span style="flex-shrink: 0; margin-top: 2px;">${ICONS.alert}</span>
      <div>
        <strong>Browser Speech Notice:</strong> ${i18n.t('errors.speechUnsupported', 'For live voice recognition, please use Google Chrome or Microsoft Edge. Typed input works in every browser.')}
      </div>
    </div>
  ` : '';

  container.innerHTML = `
    ${warningHtml}

    <div class="home-welcome-header">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: var(--space-3);">
        <div>
          <div style="display: flex; align-items: center; gap: var(--space-2); margin-bottom: var(--space-2);">
            <span class="badge badge-green">
              ${ICONS.globe} ${nativeMeta.nativeName} &rarr; English
            </span>
            <span style="font-size: var(--text-xs); font-weight: 600; color: var(--color-text-muted);">
              ${timeGreeting} &bull; ${nativeMeta.greeting || ''}
            </span>
          </div>
          <h1 class="serif-heading">${i18n.t('home.greeting', 'Ready to speak today?')}</h1>
        </div>

        <div class="home-stats-strip">
          <div class="badge badge-amber" style="font-size: var(--text-sm); padding: 0.45rem 0.85rem;">
            ${ICONS.flame}
            <span>${streak} ${i18n.t('home.streakDays', 'day streak')}</span>
          </div>
          <div class="badge badge-navy" style="font-size: var(--text-sm); padding: 0.45rem 0.85rem;">
            ${ICONS.clock}
            <span>${minutes} / 5 min</span>
          </div>
          <div class="badge badge-navy" style="font-size: var(--text-sm); padding: 0.45rem 0.85rem;">
            ${ICONS.award}
            <span>${i18n.t('home.levelBadge', 'Level')}: ${level}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Micro-Detail: Daily Word of the Day Card -->
    <div class="wotd-banner">
      <div style="flex: 1; min-width: 240px;">
        <div style="display: flex; align-items: center; gap: var(--space-2); margin-bottom: 4px;">
          <span class="badge badge-amber">Word of the Day</span>
          <span style="font-size: var(--text-xs); color: var(--color-text-muted); font-style: italic;">${wotd.partOfSpeech} &bull; ${wotd.phonetic}</span>
        </div>
        <div style="display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap;">
          <strong style="font-family: var(--font-serif); font-size: 1.25rem; color: var(--color-navy);">${wotd.word}</strong>
          <span style="font-size: var(--text-sm); color: var(--color-text-muted);">&mdash; ${wotd.meaning}</span>
        </div>
        <div style="font-size: var(--text-xs); color: var(--color-text-light); margin-top: 4px; font-style: italic;">
          "${wotd.example}"
        </div>
      </div>
      <div style="display: flex; align-items: center; gap: var(--space-2);">
        <button id="wotd-listen-btn" class="btn btn-outline btn-sm" title="Hear pronunciation">
          ${ICONS.speaker}
          <span>Listen</span>
        </button>
        <button id="wotd-save-btn" class="btn ${isWotdSaved ? 'btn-ghost' : 'btn-secondary'} btn-sm" ${isWotdSaved ? 'disabled' : ''}>
          ${isWotdSaved ? `${ICONS.check} Saved` : `+ Save Word`}
        </button>
      </div>
    </div>

    <div class="home-cards-grid">
      <!-- 1. Hero Card: AI Coach (English Only) -->
      <div class="hero-card card-span-2">
        <svg class="hero-card-pattern" viewBox="0 0 200 200" fill="none" aria-hidden="true">
          <circle cx="100" cy="100" r="90" stroke="#FFFFFF" stroke-width="1.5" stroke-dasharray="6 6"/>
          <circle cx="100" cy="100" r="62" stroke="#12A06B" stroke-width="2"/>
          <path d="M 20 150 Q 100 50 180 150" stroke="#F4B63F" stroke-width="2.5" fill="none"/>
        </svg>

        <div class="hero-split">
          <div style="flex: 1;">
            <span class="badge badge-hero">${ICONS.sparkle} ${i18n.t('home.cards.coachEnglish.tag', 'HERO FEATURE')}</span>
            <h2 style="font-size: clamp(1.5rem, 3vw, 1.9rem); margin-top: var(--space-3); margin-bottom: var(--space-2);">
              ${i18n.t('home.cards.coachEnglish.title', 'AI Coach (English Only)')}
            </h2>
            <p style="font-size: var(--text-base); line-height: 1.6; max-width: 580px; margin-bottom: var(--space-4);">
              ${i18n.t('home.cards.coachEnglish.desc', 'Immerse yourself in a natural 1-on-1 voice conversation in English. Get instant feedback on grammar and pronunciation.')}
            </p>

            <!-- Real-Life Indian Scenarios -->
            <div style="margin-bottom: var(--space-5);">
              <div style="font-size: var(--text-xs); font-weight: 700; color: #9ab3ce; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: var(--space-2);">
                Practice a real-life moment right now:
              </div>
              <div class="starter-chips-row">
                <button class="starter-chip hero-starter-chip" data-topic="Politely explaining a task delay to my office manager">Explain delay at work</button>
                <button class="starter-chip hero-starter-chip" data-topic="Introducing myself confidently in a fresher interview">Fresher introduction</button>
                <button class="starter-chip hero-starter-chip" data-topic="Speaking to bank customer support about a card issue">Bank / support call</button>
                <button class="starter-chip hero-starter-chip" data-topic="Warm small talk before starting a client Zoom call">Client small talk</button>
              </div>
            </div>

            <button id="btn-coach-english" class="btn btn-primary btn-lg">
              ${ICONS.mic}
              <span>${i18n.t('home.cards.coachEnglish.btn', 'Start Speaking')}</span>
              <span class="flip-rtl">${ICONS.arrowRight}</span>
            </button>
          </div>

          <div class="hero-orb-stage" aria-hidden="true">
            <div style="width: 72px; height: 72px; border-radius: 50%; background: var(--color-green); display: flex; align-items: center; justify-content: center; color: white; box-shadow: 0 0 30px rgba(18, 160, 107, 0.55);">
              ${ICONS.micLarge}
            </div>
            <span style="font-size: 0.72rem; font-weight: 700; color: #c7d7e8; margin-top: 10px; letter-spacing: 0.04em;">en-IN VOICE</span>
          </div>
        </div>
      </div>

      <!-- 2. AI Coach (Bilingual Support) -->
      <div class="card card-interactive" id="card-coach-bilingual">
        <div class="home-card-header">
          <span class="badge badge-green">${i18n.t('home.cards.coachBilingual.tag', 'BILINGUAL COMFORT')}</span>
          <span class="icon-pill icon-pill-green">${ICONS.translate}</span>
        </div>
        <h3 style="margin-bottom: var(--space-2);">${i18n.t('home.cards.coachBilingual.title', 'AI Coach (Bilingual Support)')}</h3>
        <p style="font-size: var(--text-sm); margin-bottom: var(--space-4);">
          ${i18n.t('home.cards.coachBilingual.desc', "Stuck? Speak or type in your native language. The coach translates it to English and explains concepts smoothly.")}
        </p>

        <div class="bilingual-mini-preview">
          <span style="font-weight: 700; color: var(--color-green-hover);">${nativeMeta.nativeName}</span>
          <span style="color: var(--color-text-light);" class="flip-rtl">${ICONS.arrowRight}</span>
          <span style="font-weight: 700; color: var(--color-navy);">English + Explanation</span>
        </div>

        <div style="margin-top: auto;">
          <button class="btn btn-outline" style="width: 100%; justify-content: space-between;">
            <span>${i18n.t('home.cards.coachBilingual.btn', 'Practice Bilingually')}</span>
            <span class="flip-rtl">${ICONS.arrowRight}</span>
          </button>
        </div>
      </div>

      <!-- 3. Job Interview Practice -->
      <div class="card card-interactive" id="card-interview">
        <div class="home-card-header">
          <span class="badge badge-amber">${i18n.t('home.cards.interview.tag', 'CAREER BOOST')}</span>
          <span class="icon-pill icon-pill-amber">${ICONS.briefcase}</span>
        </div>
        <h3 style="margin-bottom: var(--space-2);">${i18n.t('home.cards.interview.title', 'Job Interview Practice')}</h3>
        <p style="font-size: var(--text-sm); margin-bottom: var(--space-4);">
          ${i18n.t('home.cards.interview.desc', 'Practice simulated interviews for IT, BPO, Banking, Sales & Teaching. Receive a comprehensive HR feedback report.')}
        </p>

        <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: var(--space-4);">
          <span class="badge badge-navy">IT</span>
          <span class="badge badge-navy">BPO</span>
          <span class="badge badge-navy">Banking</span>
          <span class="badge badge-navy">Sales</span>
          <span class="badge badge-navy">+2</span>
        </div>

        <div style="margin-top: auto;">
          <button class="btn btn-outline" style="width: 100%; justify-content: space-between;">
            <span>${i18n.t('home.cards.interview.btn', 'Select Industry')}</span>
            <span class="flip-rtl">${ICONS.arrowRight}</span>
          </button>
        </div>
      </div>

      <!-- 4. Pronunciation Corrector -->
      <div class="card card-interactive" id="card-pronunciation">
        <div class="home-card-header">
          <span class="badge badge-green">${i18n.t('home.cards.pronunciation.tag', 'ACCENT & CLARITY')}</span>
          <span class="icon-pill icon-pill-green">${ICONS.target}</span>
        </div>
        <h3 style="margin-bottom: var(--space-2);">${i18n.t('home.cards.pronunciation.title', 'Pronunciation Corrector')}</h3>
        <p style="font-size: var(--text-sm); margin-bottom: var(--space-4);">
          ${i18n.t('home.cards.pronunciation.desc', 'Speak target sentences aloud. Receive instant estimated accuracy scoring and phonetic tips.')}
        </p>

        <div style="font-size: var(--text-xs); color: var(--color-text-muted); margin-bottom: var(--space-4); font-weight: 600;">
          Focus drills: V vs W &bull; TH sound &bull; SH vs S &bull; Stress
        </div>

        <div style="margin-top: auto;">
          <button class="btn btn-outline" style="width: 100%; justify-content: space-between;">
            <span>${i18n.t('home.cards.pronunciation.btn', 'Check Pronunciation')}</span>
            <span class="flip-rtl">${ICONS.arrowRight}</span>
          </button>
        </div>
      </div>

      <!-- 5. Doubt Solver -->
      <div class="card card-interactive" id="card-doubt">
        <div class="home-card-header">
          <span class="badge badge-navy">${i18n.t('home.cards.doubtSolver.tag', 'INSTANT CLARITY')}</span>
          <span class="icon-pill icon-pill-navy">${ICONS.lightbulb}</span>
        </div>
        <h3 style="margin-bottom: var(--space-2);">${i18n.t('home.cards.doubtSolver.title', 'Doubt Solver')}</h3>
        <p style="font-size: var(--text-sm); margin-bottom: var(--space-4);">
          ${i18n.t('home.cards.doubtSolver.desc', 'Ask any grammar, translation, or vocabulary questions in your native language or Hinglish.')}
        </p>

        <div style="font-size: var(--text-xs); color: var(--color-text-muted); margin-bottom: var(--space-4); font-style: italic;">
          "When should I use 'since' instead of 'for'?"
        </div>

        <div style="margin-top: auto;">
          <button class="btn btn-outline" style="width: 100%; justify-content: space-between;">
            <span>${i18n.t('home.cards.doubtSolver.btn', 'Ask a Doubt')}</span>
            <span class="flip-rtl">${ICONS.arrowRight}</span>
          </button>
        </div>
      </div>

      <!-- 6. Tracker & Daily Tasks -->
      <div class="card card-interactive card-span-2" id="card-tracker">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: var(--space-4);">
          <div style="flex: 1; min-width: 240px;">
            <span class="badge badge-amber" style="margin-bottom: var(--space-2);">${i18n.t('home.cards.tracker.tag', 'YOUR PROGRESS')}</span>
            <h3 style="margin-bottom: var(--space-1);">${i18n.t('home.cards.tracker.title', 'Tracker & Daily Tasks')}</h3>
            <p style="font-size: var(--text-sm); margin-bottom: var(--space-4);">
              ${i18n.t('home.cards.tracker.desc', 'View your practice minutes, vocabulary vault, streak records, and daily speaking challenges.')}
            </p>
          </div>
          <span class="icon-pill icon-pill-amber">${ICONS.tracker}</span>
        </div>

        <div style="display: flex; gap: var(--space-6); flex-wrap: wrap; margin-bottom: var(--space-4); font-size: var(--text-sm); color: var(--color-navy);">
          <span style="display: inline-flex; align-items: center; gap: 6px;">${ICONS.clock} <strong>${minutes}</strong> mins spoken</span>
          <span style="display: inline-flex; align-items: center; gap: 6px;">${ICONS.book} <strong>${wordsCount}</strong> words saved</span>
          <span style="display: inline-flex; align-items: center; gap: 6px;">${ICONS.flame} <strong>${streak}</strong> day streak</span>
        </div>

        <div style="margin-bottom: var(--space-4);">
          <div style="display: flex; justify-content: space-between; font-size: var(--text-xs); font-weight: 700; color: var(--color-text-muted); margin-bottom: 6px;">
            <span>${i18n.t('home.todayGoal', 'Daily Goal')}</span>
            <span>${completedTasks} / ${totalTasks} tasks (${taskPercent}%)</span>
          </div>
          <div style="height: 8px; border-radius: var(--radius-full); background: var(--color-bg-subtle); overflow: hidden;">
            <div style="height: 100%; width: ${taskPercent}%; background: var(--color-green); transition: width 0.3s ease;"></div>
          </div>
        </div>

        <div>
          <button class="btn btn-navy">
            <span>${i18n.t('home.cards.tracker.btn', 'View Progress')}</span>
            <span class="flip-rtl">${ICONS.arrowRight}</span>
          </button>
        </div>
      </div>
    </div>
  `;

  // Word of the Day actions
  container.querySelector('#wotd-listen-btn').addEventListener('click', () => {
    speech.speak(`${wotd.word}. ${wotd.example}`, { lang: 'en-IN', rate: 0.9 });
  });

  const saveWotdBtn = container.querySelector('#wotd-save-btn');
  saveWotdBtn.addEventListener('click', () => {
    if (isWotdSaved) return;
    storage.addVocabularyWord({
      word: wotd.word,
      meaning: wotd.meaning,
      nativeMeaning: `${nativeMeta.name} word of the day`,
      example: wotd.example
    });
    saveWotdBtn.innerHTML = `${ICONS.check} Saved`;
    saveWotdBtn.disabled = true;
    saveWotdBtn.className = 'btn btn-ghost btn-sm';
  });

  // Hero starter chips launch Coach English with that topic!
  container.querySelectorAll('.hero-starter-chip').forEach(chip => {
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      router.navigate('coach-english', true, { topic: chip.dataset.topic });
    });
  });

  container.querySelector('#btn-coach-english').addEventListener('click', () => router.navigate('coach-english'));
  container.querySelector('#card-coach-bilingual').addEventListener('click', () => router.navigate('coach-bilingual'));
  container.querySelector('#card-interview').addEventListener('click', () => router.navigate('interview'));
  container.querySelector('#card-pronunciation').addEventListener('click', () => router.navigate('pronunciation'));
  container.querySelector('#card-doubt').addEventListener('click', () => router.navigate('doubt-solver'));
  container.querySelector('#card-tracker').addEventListener('click', () => router.navigate('tracker'));

  return container;
}
