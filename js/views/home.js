/**
 * SpeakSmart - Home View
 * Screen 5: Main Dashboard with Hero Voice Coach card and practice modules.
 */

import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';

export function renderHome(router) {
  const container = document.createElement('div');
  container.className = 'home-view';

  const data = storage.get();
  const level = data.profile.level || 'Basic';
  const streak = data.stats.streak || 1;
  const minutes = data.stats.minutesSpoken || 0;
  const wordsCount = data.stats.wordsLearned || 0;
  const nativeMeta = i18n.getLanguageMeta();

  // Speech support warning if not in Chrome/Edge
  const isSupported = speech.isSupported();
  const warningHtml = !isSupported ? `
    <div class="alert-banner alert-warning">
      <span>⚠️</span>
      <div>
        <strong>Browser Notice:</strong> ${i18n.t('errors.speechUnsupported', 'For the best speech experience, please use Google Chrome or Microsoft Edge.')}
      </div>
    </div>
  ` : '';

  container.innerHTML = `
    ${warningHtml}

    <div class="home-welcome-header">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: var(--space-3);">
        <div>
          <span class="badge badge-green" style="margin-bottom: var(--space-2);">
            🇮🇳 ${nativeMeta.nativeName} (${nativeMeta.name})
          </span>
          <h1 class="serif-heading">${i18n.t('home.greeting', 'Namaste! Ready to speak today?')}</h1>
        </div>
        <div class="home-stats-strip">
          <div class="badge badge-amber" style="font-size: var(--text-sm); padding: var(--space-2) var(--space-3);">
            🔥 ${streak} ${i18n.t('home.streakDays', 'day streak')}
          </div>
          <div class="badge badge-navy" style="font-size: var(--text-sm); padding: var(--space-2) var(--space-3);">
            ⭐ ${i18n.t('home.levelBadge', 'Level')}: ${level}
          </div>
        </div>
      </div>
    </div>

    <div class="home-cards-grid">
      <!-- 1. Hero Card: AI Coach (English Only) -->
      <div class="hero-card card-span-2">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: var(--space-2);">
          <span class="badge badge-hero">✨ ${i18n.t('home.cards.coachEnglish.tag', 'HERO FEATURE')}</span>
          <span style="font-size: 1.75rem;">🎙️</span>
        </div>
        <h2 style="font-size: 1.75rem; margin-top: var(--space-3); margin-bottom: var(--space-2);">
          ${i18n.t('home.cards.coachEnglish.title', 'AI Coach (English Only)')}
        </h2>
        <p style="font-size: var(--text-base); line-height: 1.6; max-width: 680px; margin-bottom: var(--space-6);">
          ${i18n.t('home.cards.coachEnglish.desc', 'Immerse yourself in a natural 1-on-1 voice conversation in English. Get instant feedback on grammar and pronunciation.')}
        </p>
        <button id="btn-coach-english" class="btn btn-primary btn-lg">
          🎙️ ${i18n.t('home.cards.coachEnglish.btn', 'Start Speaking')} →
        </button>
      </div>

      <!-- 2. AI Coach (Bilingual Support) -->
      <div class="card card-interactive" id="card-coach-bilingual">
        <div class="home-card-header">
          <span class="badge badge-green">${i18n.t('home.cards.coachBilingual.tag', 'BILINGUAL COMFORT')}</span>
          <span class="home-card-icon">🗣️</span>
        </div>
        <h3>${i18n.t('home.cards.coachBilingual.title', 'AI Coach (Bilingual Support)')}</h3>
        <p>${i18n.t('home.cards.coachBilingual.desc', "Stuck? Speak or type in your native language. The coach translates it to English and explains concepts smoothly.")}</p>
        <div style="margin-top: auto; padding-top: var(--space-4);">
          <button class="btn btn-outline" style="width: 100%;">
            ${i18n.t('home.cards.coachBilingual.btn', 'Practice Bilingually')} →
          </button>
        </div>
      </div>

      <!-- 3. Job Interview Practice -->
      <div class="card card-interactive" id="card-interview">
        <div class="home-card-header">
          <span class="badge badge-amber">${i18n.t('home.cards.interview.tag', 'CAREER BOOST')}</span>
          <span class="home-card-icon">💼</span>
        </div>
        <h3>${i18n.t('home.cards.interview.title', 'Job Interview Practice')}</h3>
        <p>${i18n.t('home.cards.interview.desc', 'Practice simulated interviews for IT, BPO, Banking, Sales & Teaching. Receive a comprehensive HR feedback report.')}</p>
        <div style="margin-top: auto; padding-top: var(--space-4);">
          <button class="btn btn-outline" style="width: 100%;">
            ${i18n.t('home.cards.interview.btn', 'Select Industry')} →
          </button>
        </div>
      </div>

      <!-- 4. Pronunciation Corrector -->
      <div class="card card-interactive" id="card-pronunciation">
        <div class="home-card-header">
          <span class="badge badge-green">${i18n.t('home.cards.pronunciation.tag', 'ACCENT & CLARITY')}</span>
          <span class="home-card-icon">🎯</span>
        </div>
        <h3>${i18n.t('home.cards.pronunciation.title', 'Pronunciation Corrector')}</h3>
        <p>${i18n.t('home.cards.pronunciation.desc', 'Speak target sentences aloud. Receive instant estimated accuracy scoring and phonetic tips.')}</p>
        <div style="margin-top: auto; padding-top: var(--space-4);">
          <button class="btn btn-outline" style="width: 100%;">
            ${i18n.t('home.cards.pronunciation.btn', 'Check Pronunciation')} →
          </button>
        </div>
      </div>

      <!-- 5. Doubt Solver -->
      <div class="card card-interactive" id="card-doubt">
        <div class="home-card-header">
          <span class="badge badge-navy">${i18n.t('home.cards.doubtSolver.tag', 'INSTANT CLARITY')}</span>
          <span class="home-card-icon">💡</span>
        </div>
        <h3>${i18n.t('home.cards.doubtSolver.title', 'Doubt Solver')}</h3>
        <p>${i18n.t('home.cards.doubtSolver.desc', 'Ask any grammar, translation, or vocabulary questions in your native language or Hinglish.')}</p>
        <div style="margin-top: auto; padding-top: var(--space-4);">
          <button class="btn btn-outline" style="width: 100%;">
            ${i18n.t('home.cards.doubtSolver.btn', 'Ask a Doubt')} →
          </button>
        </div>
      </div>

      <!-- 6. Tracker & Daily Tasks -->
      <div class="card card-interactive card-span-2" id="card-tracker">
        <div class="home-card-header">
          <span class="badge badge-amber">${i18n.t('home.cards.tracker.tag', 'YOUR PROGRESS')}</span>
          <span class="home-card-icon">📊</span>
        </div>
        <h3>${i18n.t('home.cards.tracker.title', 'Tracker & Daily Tasks')}</h3>
        <p>${i18n.t('home.cards.tracker.desc', 'View your practice minutes, vocabulary vault, streak records, and daily speaking challenges.')}</p>
        <div style="display: flex; gap: var(--space-6); flex-wrap: wrap; margin-block: var(--space-3);">
          <div><strong>⏱️ ${minutes}</strong> mins spoken</div>
          <div><strong>📚 ${wordsCount}</strong> words learned</div>
          <div><strong>🔥 ${streak}</strong> days streak</div>
        </div>
        <div style="margin-top: var(--space-3);">
          <button class="btn btn-navy">
            ${i18n.t('home.cards.tracker.btn', 'View Progress')} →
          </button>
        </div>
      </div>
    </div>
  `;

  // Attach card event listeners
  container.querySelector('#btn-coach-english').addEventListener('click', () => router.navigate('coach-english'));
  container.querySelector('#card-coach-bilingual').addEventListener('click', () => router.navigate('coach-bilingual'));
  container.querySelector('#card-interview').addEventListener('click', () => router.navigate('interview'));
  container.querySelector('#card-pronunciation').addEventListener('click', () => router.navigate('pronunciation'));
  container.querySelector('#card-doubt').addEventListener('click', () => router.navigate('doubt-solver'));
  container.querySelector('#card-tracker').addEventListener('click', () => router.navigate('tracker'));

  return container;
}
