/**
 * SpeakSmart v2 - Unified Welcome & Mother Tongue Bridge
 * Gets learners from arrival to their first live AI English conversation in one calm screen.
 */

import { APP_CONFIG } from '../config.js';
import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';
import { ICONS } from '../icons.js';

export function renderWelcome(router) {
  const container = document.createElement('div');
  container.className = 'welcome-studio view-enter';

  let selectedLang = storage.get().profile.nativeLanguage || 'hi';

  const allLanguageOptions = [
    ...APP_CONFIG.languages,
    { id: 'en', name: 'English Only', nativeName: 'English', glyph: 'A', greeting: 'Hello!', dir: 'ltr' }
  ];

  function renderDom() {
    const activeMeta = i18n.getLanguageMeta(selectedLang);
    const uiInEn = i18n.isUiInEnglish();

    container.innerHTML = `
      <div class="welcome-card">
        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--space-3); margin-bottom: var(--space-5);">
          <div class="brand-header">
            ${APP_CONFIG.logoSvg}
            <div class="brand-text-group">
              <div class="brand-wordmark" style="font-size: 1.55rem;">
                <span class="wordmark-speak">${APP_CONFIG.nameWordmark.first}</span><span class="wordmark-smart">${APP_CONFIG.nameWordmark.second}</span>
              </div>
              <span class="brand-tagline">${APP_CONFIG.tagline}</span>
            </div>
          </div>

          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <button type="button" id="welcome-hear-btn" class="btn btn-outline btn-sm">
              ${ICONS.speaker}
              <span>${i18n.t('welcome.hearVoice', 'Hear Coach Voice')}</span>
            </button>
            <button type="button" id="welcome-auth-btn" class="btn btn-navy btn-sm">
              ${ICONS.profile}
              <span>Log In / Sign Up</span>
            </button>
          </div>
        </div>

        <h1 class="serif-heading" style="margin-bottom: var(--space-2);">
          ${i18n.t('welcome.headline', 'Speak English with calm, daily confidence.')}
        </h1>
        <p style="font-size: 1.05rem; max-width: 620px; margin-bottom: var(--space-4);">
          ${i18n.t('app.description', APP_CONFIG.description)}
        </p>

        <div style="border-top: 1px solid var(--color-card-border); padding-top: var(--space-5);">
          <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;">
            <strong style="color: var(--color-navy); font-size: var(--text-base);">
              ${i18n.t('welcome.chooseHelper', 'Choose your native helper language:')}
            </strong>
            <span class="badge badge-green">${activeMeta.greeting} ${activeMeta.nativeName}</span>
          </div>
          <p style="font-size: var(--text-sm); margin-top: 4px; margin-bottom: 0;">
            ${i18n.t('welcome.helperNote', `Explanations, translations, and pronunciation tips will appear in ${activeMeta.name} while you practice speaking English.`)}
          </p>

          <div class="lang-chip-grid">
            ${allLanguageOptions.map(lang => {
              const isSel = lang.id === selectedLang;
              return `
                <button type="button" class="lang-chip-btn ${isSel ? 'selected' : ''}" data-id="${lang.id}" aria-pressed="${isSel}">
                  <span class="lang-chip-glyph" aria-hidden="true">${lang.glyph}</span>
                  <span style="font-size: 1.2rem; font-weight: 700; color: var(--color-navy);">${lang.nativeName}</span>
                  <span style="font-size: var(--text-xs); font-weight: 600; color: var(--color-text-muted);">${lang.name}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: var(--space-4); padding-top: var(--space-3); border-top: 1px solid var(--color-card-border);">
          <div style="display: flex; align-items: center; gap: 6px; background: var(--color-bg); border: 1px solid var(--color-card-border); padding: 4px; border-radius: var(--radius-full);">
            <button type="button" id="wel-ui-en" class="btn btn-sm ${uiInEn ? 'btn-navy' : 'btn-ghost'}" style="min-height: 36px; padding: 0.25rem 0.85rem; font-size: var(--text-xs); border-radius: var(--radius-full);">
              English UI
            </button>
            <button type="button" id="wel-ui-native" class="btn btn-sm ${!uiInEn ? 'btn-navy' : 'btn-ghost'}" style="min-height: 36px; padding: 0.25rem 0.85rem; font-size: var(--text-xs); border-radius: var(--radius-full);">
              ${activeMeta.nativeName} UI
            </button>
          </div>

          <button type="button" id="enter-room-btn" class="btn btn-primary btn-lg">
            <span>${i18n.t('welcome.enterRoom', 'Enter Speaking Room')}</span>
            <span class="flip-rtl">${ICONS.arrowRight}</span>
          </button>
        </div>
      </div>
    `;

    container.querySelector('#welcome-hear-btn').addEventListener('click', () => {
      speech.speak('Hello! Welcome to SpeakSmart. Let us practice speaking English together, one calm step at a time.', {
        lang: 'en-IN',
        rate: 0.94
      });
    });

    container.querySelector('#welcome-auth-btn')?.addEventListener('click', () => {
      router.navigate('auth');
    });

    container.querySelectorAll('.lang-chip-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        selectedLang = btn.dataset.id;
        await i18n.setLanguage(selectedLang);
        renderDom();
      });
    });

    container.querySelector('#wel-ui-en').addEventListener('click', async () => {
      await i18n.setUiInEnglish(true);
      renderDom();
    });

    container.querySelector('#wel-ui-native').addEventListener('click', async () => {
      await i18n.setUiInEnglish(false);
      renderDom();
    });

    container.querySelector('#enter-room-btn').addEventListener('click', async () => {
      speech.stopSpeaking();
      await i18n.setLanguage(selectedLang);
      storage.update(d => {
        d.profile.hasOnboarded = true;
      });
      router.navigate('speak');
    });
  }

  renderDom();
  return container;
}
