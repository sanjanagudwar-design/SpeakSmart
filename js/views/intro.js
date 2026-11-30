/**
 * SpeakSmart - Intro View
 * Screen 2: Intro with platform description, tagline, and Get Started CTA.
 */

import { APP_CONFIG } from '../config.js';
import { storage } from '../storage.js';
import { i18n } from '../i18n.js';

export function renderIntro(router) {
  const container = document.createElement('div');
  container.className = 'intro-view';

  container.innerHTML = `
    <div class="intro-badge">
      <span class="badge badge-amber">🌟 ${i18n.t('intro.featuresBadge', 'Designed for Indian Learners')}</span>
    </div>

    <div class="brand-header" style="justify-content: center; margin-bottom: var(--space-4);">
      ${APP_CONFIG.logoSvg}
      <div class="brand-text-group">
        <div class="brand-wordmark">
          <span class="wordmark-speak">${APP_CONFIG.nameWordmark.first}</span><span class="wordmark-smart">${APP_CONFIG.nameWordmark.second}</span>
        </div>
        <span class="brand-tagline">${APP_CONFIG.tagline}</span>
      </div>
    </div>

    <h1 class="intro-headline serif-heading">
      ${i18n.t('intro.headline', 'Overcome fear. Speak fluent English with AI.')}
    </h1>

    <p class="intro-subtext">
      ${i18n.t('intro.subtext', 'Practice real conversations, prepare for job interviews, fix pronunciation, and ask doubts in your own native language.')}
    </p>

    <div class="intro-features-grid">
      <div class="intro-feat-item">
        <span class="intro-feat-icon">🎙️</span>
        <span>1-on-1 AI Voice Coach</span>
      </div>
      <div class="intro-feat-item">
        <span class="intro-feat-icon">🇮🇳</span>
        <span>Marathi, Hindi, Bengali, Tamil, Telugu, Punjabi, Urdu</span>
      </div>
      <div class="intro-feat-item">
        <span class="intro-feat-icon">💼</span>
        <span>IT, BPO & Sales Mock Interviews</span>
      </div>
      <div class="intro-feat-item">
        <span class="intro-feat-icon">🎯</span>
        <span>Phonetic Pronunciation Scoring</span>
      </div>
    </div>

    <button id="get-started-btn" class="btn btn-primary btn-lg" style="width: 100%; max-width: 320px;">
      ${i18n.t('intro.getStarted', 'Get Started')} →
    </button>
  `;

  container.querySelector('#get-started-btn').addEventListener('click', () => {
    storage.update(data => {
      data.profile.hasSeenIntro = true;
    });
    router.navigate('lang-picker');
  });

  return container;
}
