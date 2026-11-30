/**
 * SpeakSmart - Language Picker View
 * Screen 3: "I want to learn English from ___"
 * Switches UI language immediately upon selection.
 */

import { APP_CONFIG } from '../config.js';
import { storage } from '../storage.js';
import { i18n } from '../i18n.js';

export function renderLangPicker(router) {
  const container = document.createElement('div');
  container.className = 'lang-picker-view';

  let selectedLang = storage.get().profile.nativeLanguage || 'hi';

  function updateDom() {
    container.innerHTML = `
      <div style="text-align: center; margin-bottom: var(--space-6);">
        <span class="badge badge-green" style="margin-bottom: var(--space-2);">🇮🇳 Native Language Bridge</span>
        <h1 class="serif-heading" style="margin-top: var(--space-2);">
          ${i18n.t('langPicker.title', 'I want to learn English from')}...
        </h1>
        <p style="max-width: 540px; margin-inline: auto;">
          ${i18n.t('langPicker.subtitle', 'Choose your native language. All explanations will appear in this language.')}
        </p>
      </div>

      <div class="lang-grid">
        ${APP_CONFIG.languages.map(lang => `
          <div class="lang-card ${lang.id === selectedLang ? 'selected' : ''}" data-id="${lang.id}">
            <div class="lang-native-script">${lang.nativeName}</div>
            <div class="lang-english-label">${lang.name}</div>
          </div>
        `).join('')}
      </div>

      <div style="text-align: center; margin-top: var(--space-8);">
        <button id="confirm-lang-btn" class="btn btn-primary btn-lg" style="min-width: 280px;">
          ${i18n.t('langPicker.confirm', 'Continue with')} ${APP_CONFIG.languages.find(l => l.id === selectedLang)?.nativeName || ''} →
        </button>
      </div>
    `;

    // Attach click listeners to language cards
    container.querySelectorAll('.lang-card').forEach(card => {
      card.addEventListener('click', async () => {
        const langId = card.dataset.id;
        selectedLang = langId;
        // Instantly switch UI language
        await i18n.setLanguage(langId);
        updateDom();
      });
    });

    // Confirm button
    container.querySelector('#confirm-lang-btn').addEventListener('click', () => {
      const data = storage.get();
      if (!data.profile.levelTestCompleted) {
        router.navigate('level-test');
      } else {
        router.navigate('home');
      }
    });
  }

  updateDom();
  return container;
}
