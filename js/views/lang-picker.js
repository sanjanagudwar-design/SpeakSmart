/**
 * SpeakSmart - Language Picker View
 * Screen 3: "I want to learn English from ___"
 * Switches the entire UI (and RTL for Urdu) immediately upon selection.
 */

import { APP_CONFIG } from '../config.js';
import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { ICONS } from '../icons.js';

export function renderLangPicker(router) {
  const container = document.createElement('div');
  container.className = 'onboarding-shell lang-picker-view view-enter';

  const currentStored = storage.get().profile.nativeLanguage;
  let selectedLang = currentStored && currentStored !== 'en' ? currentStored : 'hi';

  async function selectLanguage(langId) {
    selectedLang = langId;
    await i18n.setLanguage(langId);
    storage.update(data => {
      data.profile.nativeLanguage = langId;
      data.profile.languageSelected = true;
    });
  }

  function updateDom() {
    const activeMeta = APP_CONFIG.languages.find(l => l.id === selectedLang) || APP_CONFIG.languages[0];
    const hasSelectedAny = storage.get().profile.languageSelected;
    const rawTitle = i18n.t('langPicker.title', 'I want to learn English from ___');
    const formattedTitle = rawTitle.includes('___')
      ? rawTitle.replace('___', `<span class="lang-dynamic-blank">${activeMeta.nativeName}</span>`)
      : `${rawTitle} <span class="lang-dynamic-blank">${activeMeta.nativeName}</span>`;

    container.innerHTML = `
      <div class="step-header-bar">
        <button id="lang-back-btn" class="btn btn-outline btn-sm">
          <span class="flip-rtl">${ICONS.arrowLeft}</span>
          <span>Back</span>
        </button>
        <div class="step-pills" aria-label="Onboarding step 1 of 2">
          <span class="step-pill-dot active"></span>
          <span class="step-pill-dot"></span>
        </div>
        <span class="badge badge-navy">${ICONS.globe} Step 1 / 2</span>
      </div>

      <div style="text-align: center; margin-bottom: var(--space-6);">
        <h1 class="serif-heading" style="margin-bottom: var(--space-3);">
          ${formattedTitle}
        </h1>
        <p style="max-width: 560px; margin-inline: auto;">
          ${i18n.t('langPicker.subtitle', 'Choose your native language. All UI, coach guidance, and explanations will appear in this language.')}
        </p>
      </div>

      <div class="lang-grid">
        ${APP_CONFIG.languages.map(lang => {
          const isSel = lang.id === selectedLang;
          return `
            <button type="button" class="lang-card ${isSel ? 'selected' : ''}" data-id="${lang.id}" aria-pressed="${isSel}">
              <span class="lang-watermark-glyph" aria-hidden="true">${lang.glyph}</span>
              <div style="width: 100%; display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-3);">
                <span class="lang-greeting-tag">${lang.greeting}</span>
                <span class="lang-check-circle">${ICONS.check}</span>
              </div>
              <div>
                <div class="lang-native-script">${lang.nativeName}</div>
                <div class="lang-english-label">${lang.name} &bull; ${lang.regionNote}</div>
              </div>
            </button>
          `;
        }).join('')}
      </div>

      <div style="display: flex; flex-direction: column; align-items: center; gap: var(--space-4); margin-top: var(--space-8);">
        <div style="display: flex; align-items: center; gap: var(--space-2); background: #FFFFFF; border: 1px solid var(--color-card-border); padding: 6px 10px; border-radius: var(--radius-full); flex-wrap: wrap; justify-content: center;">
          <span style="font-size: var(--text-xs); font-weight: 700; color: var(--color-text-muted); padding-inline: 6px;">
            Display menus in:
          </span>
          <button type="button" id="lp-ui-native" class="btn btn-sm ${!i18n.isUiInEnglish() ? 'btn-primary' : 'btn-ghost'}" style="min-height: 36px; padding: 0.25rem 0.85rem; font-size: var(--text-xs); border-radius: var(--radius-full);">
            ${activeMeta.nativeName}
          </button>
          <button type="button" id="lp-ui-en" class="btn btn-sm ${i18n.isUiInEnglish() ? 'btn-primary' : 'btn-ghost'}" style="min-height: 36px; padding: 0.25rem 0.85rem; font-size: var(--text-xs); border-radius: var(--radius-full);">
            English (explanations stay in ${activeMeta.name})
          </button>
        </div>

        <button id="confirm-lang-btn" class="btn btn-primary btn-lg" style="min-width: 290px;">
          <span>${i18n.t('langPicker.confirm', 'Continue with')} ${activeMeta.nativeName}</span>
          <span class="flip-rtl">${ICONS.arrowRight}</span>
        </button>
      </div>
    `;

    container.querySelector('#lang-back-btn').addEventListener('click', () => {
      const data = storage.get();
      if (data.profile.levelTestCompleted) {
        router.navigate('home');
      } else {
        router.navigate('intro');
      }
    });

    container.querySelectorAll('.lang-card').forEach(card => {
      card.addEventListener('click', async () => {
        await selectLanguage(card.dataset.id);
        // i18n listener re-renders or we update directly
      });
    });

    container.querySelector('#lp-ui-native').addEventListener('click', async () => {
      await i18n.setUiInEnglish(false);
    });
    container.querySelector('#lp-ui-en').addEventListener('click', async () => {
      await i18n.setUiInEnglish(true);
    });

    container.querySelector('#confirm-lang-btn').addEventListener('click', async () => {
      if (!hasSelectedAny || i18n.getLanguage() !== selectedLang) {
        await selectLanguage(selectedLang);
      }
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
