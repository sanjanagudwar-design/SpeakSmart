/**
 * SpeakSmart - Intro View
 * Screen 2: Thoughtfully crafted welcome screen with interactive bridge preview,
 * Indian greeting ribbon, and coach voice sample.
 */

import { APP_CONFIG } from '../config.js';
import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';
import { ICONS } from '../icons.js';

export function renderIntro(router) {
  const container = document.createElement('div');
  container.className = 'intro-view view-enter';

  container.innerHTML = `
    <div class="intro-script-ribbon" aria-label="Supported Indian languages">
      <span>मराठी</span>
      <span>हिन्दी</span>
      <span>ਪੰਜਾਬੀ</span>
      <span>తెలుగు</span>
      <span>தமிழ்</span>
      <span>বাংলা</span>
      <span>اردو</span>
    </div>

    <div class="intro-stage-card">
      <div class="brand-header" style="justify-content: center; margin-bottom: var(--space-4);">
        ${APP_CONFIG.logoSvg}
        <div class="brand-text-group" style="text-align: start;">
          <div class="brand-wordmark" style="font-size: 1.75rem;">
            <span class="wordmark-speak">${APP_CONFIG.nameWordmark.first}</span><span class="wordmark-smart" style="color: var(--color-amber-text);">${APP_CONFIG.nameWordmark.second}</span>
          </div>
          <span class="brand-tagline">${APP_CONFIG.tagline}</span>
        </div>
      </div>

      <span class="badge badge-amber" style="margin-bottom: var(--space-4);">
        ${ICONS.sparkle} ${i18n.t('intro.featuresBadge', 'Designed for Indian Learners')}
      </span>

      <h1 class="serif-heading" style="margin-bottom: var(--space-3); max-width: 580px; margin-inline: auto;">
        ${i18n.t('intro.headline', 'Overcome fear. Speak fluent English with AI.')}
      </h1>

      <p style="font-size: 1.0625rem; max-width: 560px; margin-inline: auto; margin-bottom: var(--space-2);">
        ${i18n.t('intro.subtext', 'Practice real 1-on-1 spoken conversations, prepare for job interviews, and receive calm guidance explained in your own native language.')}
      </p>

      <!-- Signature Native-to-English Bridge Preview -->
      <div class="intro-bridge-preview">
        <div class="bridge-bubble bridge-bubble-native">
          <div style="font-size: var(--text-xs); font-weight: 700; color: var(--color-green); text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 4px;">
            Your Native Thought
          </div>
          <div style="font-weight: 700; color: var(--color-navy); font-size: var(--text-base);">
            "मला ऑफिस मीटिंगमध्ये आत्मविश्वासाने बोलायचे आहे."
          </div>
          <div style="font-size: var(--text-xs); color: var(--color-text-muted); margin-top: 2px;">
            Or Hindi, Punjabi, Telugu, Tamil, Bengali, Urdu
          </div>
        </div>

        <div class="bridge-connector" aria-hidden="true">
          ${ICONS.arrowRight}
        </div>

        <div class="bridge-bubble bridge-bubble-english">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
            <span style="font-size: var(--text-xs); font-weight: 700; color: var(--color-amber-text); text-transform: uppercase; letter-spacing: 0.04em;">
              Confident English
            </span>
            <button id="intro-sample-voice" class="chat-audio-btn" style="margin: 0; width: 32px; height: 32px; min-width: 32px; min-height: 32px;" title="Hear AI coach voice">
              ${ICONS.speaker}
            </button>
          </div>
          <div style="font-weight: 700; color: var(--color-navy); font-size: var(--text-base);">
            "I want to speak confidently during office meetings."
          </div>
          <div style="font-size: var(--text-xs); color: var(--color-text-muted); margin-top: 2px;">
            1 gentle correction &bull; 1 pronunciation tip &bull; 1 new word
          </div>
        </div>
      </div>

      <!-- 3-Step Patient Onboarding Roadmap -->
      <div class="intro-journey-steps">
        <div class="journey-step-pill">
          <div class="journey-step-num">STEP 01</div>
          <div class="journey-step-title">Pick your mother tongue</div>
        </div>
        <div class="journey-step-pill">
          <div class="journey-step-num">STEP 02</div>
          <div class="journey-step-title">5-question gentle warm-up</div>
        </div>
        <div class="journey-step-pill">
          <div class="journey-step-num">STEP 03</div>
          <div class="journey-step-title">Talk 1-on-1 with AI Coach</div>
        </div>
      </div>

      <button id="get-started-btn" class="btn btn-primary btn-lg" style="width: 100%; max-width: 340px;">
        <span>${i18n.t('intro.getStarted', 'Get Started')}</span>
        ${ICONS.arrowRight}
      </button>
    </div>
  `;

  container.querySelector('#intro-sample-voice').addEventListener('click', () => {
    speech.speak('I want to speak confidently during office meetings. Let us practice together!', {
      lang: 'en-IN',
      rate: 0.94
    });
  });

  container.querySelector('#get-started-btn').addEventListener('click', () => {
    speech.stopSpeaking();
    storage.update(data => {
      data.profile.hasSeenIntro = true;
    });
    router.navigate('lang-picker');
  });

  return container;
}
