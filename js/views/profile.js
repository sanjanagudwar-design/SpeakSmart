/**
 * SpeakSmart - Profile & Settings View
 */

import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';
import { ICONS } from '../icons.js';

export function renderProfile(router) {
  const container = document.createElement('div');
  container.className = 'coach-view-container view-enter';

  let keySavedNotice = false;

  function renderDom() {
    const data = storage.get();
    const profile = data.profile;
    const stats = data.stats;
    const settings = data.settings;
    const nativeMeta = i18n.getLanguageMeta(profile.nativeLanguage);

    container.innerHTML = `
      <div class="coach-header-bar" style="border-bottom: none; margin-bottom: var(--space-2);">
        <button id="back-home-btn" class="btn btn-outline btn-sm">
          <span class="flip-rtl">${ICONS.arrowLeft}</span>
          <span>${i18n.t('nav.home', 'Home')}</span>
        </button>
        <span class="badge badge-navy">${ICONS.profile} Profile &amp; Preferences</span>
      </div>

      <h1 class="serif-heading" style="margin-bottom: var(--space-5);">
        ${i18n.t('profile.title', 'Learner Profile & Settings')}
      </h1>

      <div class="card" style="margin-bottom: var(--space-5);">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: var(--space-4); margin-bottom: var(--space-4); padding-bottom: var(--space-4); border-bottom: 1px solid var(--color-card-border);">
          <div>
            <div style="font-size: var(--text-xs); color: var(--color-text-muted); font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em;">
              ${i18n.t('profile.currentLanguage', 'Current Native Language')}
            </div>
            <div style="font-size: 1.25rem; font-weight: 700; color: var(--color-navy); margin-top: 2px;">
              ${nativeMeta.nativeName} (${nativeMeta.name})
            </div>
          </div>
          <button id="change-lang-btn" class="btn btn-outline btn-sm">
            ${ICONS.globe}
            <span>${i18n.t('profile.changeLang', 'Change Language')}</span>
          </button>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: var(--space-4); margin-bottom: var(--space-4); padding-bottom: var(--space-4); border-bottom: 1px solid var(--color-card-border);">
          <div>
            <div style="font-size: var(--text-xs); color: var(--color-text-muted); font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em;">
              Interface Display Language
            </div>
            <div style="font-size: var(--text-sm); color: var(--color-text-muted); margin-top: 2px;">
              Keep menus in English or translate the entire interface into ${nativeMeta.nativeName}
            </div>
          </div>
          <div style="display: flex; gap: 6px;">
            <button id="prof-ui-native-btn" class="btn btn-sm ${!i18n.isUiInEnglish() ? 'btn-primary' : 'btn-outline'}">
              ${nativeMeta.nativeName}
            </button>
            <button id="prof-ui-en-btn" class="btn btn-sm ${i18n.isUiInEnglish() ? 'btn-primary' : 'btn-outline'}">
              English
            </button>
          </div>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: var(--space-4);">
          <div>
            <div style="font-size: var(--text-xs); color: var(--color-text-muted); font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em;">
              ${i18n.t('profile.currentLevel', 'Current English Level')}
            </div>
            <div style="font-size: 1.25rem; font-weight: 700; color: var(--color-green-hover); margin-top: 2px;">
              ${profile.level || 'Not assessed yet'}
            </div>
          </div>
          <button id="retake-level-btn" class="btn btn-outline btn-sm">
            ${ICONS.refresh}
            <span>${i18n.t('profile.retakeTest', 'Retake Level Test')}</span>
          </button>
        </div>
      </div>

      <div class="card" style="margin-bottom: var(--space-5);">
        <h3 style="margin-bottom: var(--space-3); color: var(--color-navy); display: flex; align-items: center; gap: 8px;">
          ${ICONS.tracker}
          <span>${i18n.t('profile.statsOverview', 'All-Time Practice Stats')}</span>
        </h3>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: var(--space-4);">
          <div style="background: var(--color-bg); border: 1px solid var(--color-card-border); padding: var(--space-4); border-radius: var(--radius-md);">
            <div style="font-size: var(--text-xs); color: var(--color-text-muted);">Current Streak</div>
            <div style="font-size: 1.5rem; font-weight: 800; color: var(--color-navy);">${stats.streak} days</div>
          </div>
          <div style="background: var(--color-bg); border: 1px solid var(--color-card-border); padding: var(--space-4); border-radius: var(--radius-md);">
            <div style="font-size: var(--text-xs); color: var(--color-text-muted);">Total Speaking Time</div>
            <div style="font-size: 1.5rem; font-weight: 800; color: var(--color-navy);">${stats.minutesSpoken} mins</div>
          </div>
          <div style="background: var(--color-bg); border: 1px solid var(--color-card-border); padding: var(--space-4); border-radius: var(--radius-md);">
            <div style="font-size: var(--text-xs); color: var(--color-text-muted);">Vocabulary Words</div>
            <div style="font-size: 1.5rem; font-weight: 800; color: var(--color-navy);">${data.vocabulary.length} words</div>
          </div>
        </div>
      </div>

      <div class="card" style="margin-bottom: var(--space-5);">
        <h3 style="margin-bottom: var(--space-3); color: var(--color-navy); display: flex; align-items: center; gap: 8px;">
          ${ICONS.speaker}
          <span>Speech &amp; Audio Configuration</span>
        </h3>
        <div style="display: flex; flex-direction: column; gap: var(--space-4);">
          <div>
            <label style="display: block; font-size: var(--text-sm); font-weight: 600; margin-bottom: var(--space-1);">
              Speaking Speed (<span id="rate-val-label">${settings.speechRate || 0.95}</span>x)
            </label>
            <input
              type="range"
              id="speech-rate-slider"
              min="0.7"
              max="1.2"
              step="0.05"
              value="${settings.speechRate || 0.95}"
              style="width: 100%; cursor: pointer; accent-color: var(--color-green);"
            />
            <div style="display: flex; justify-content: space-between; font-size: var(--text-xs); color: var(--color-text-muted);">
              <span>Slower (0.7x)</span>
              <span>Normal (1.0x)</span>
              <span>Faster (1.2x)</span>
            </div>
          </div>

          <div style="display: flex; align-items: center; justify-content: space-between; gap: var(--space-3);">
            <div>
              <div style="font-weight: 600; font-size: var(--text-sm); color: var(--color-navy);">Voice Output</div>
              <div style="font-size: var(--text-xs); color: var(--color-text-muted);">Mute or unmute AI spoken responses</div>
            </div>
            <button id="toggle-audio-btn" class="btn btn-outline btn-sm">
              ${speech.isMuted ? `${ICONS.speakerMute} Muted` : `${ICONS.speaker} Active`}
            </button>
          </div>
        </div>
      </div>

      <div class="card" style="border: 1px dashed var(--color-card-border); margin-bottom: var(--space-8);">
        <h3 style="margin-bottom: var(--space-2); color: var(--color-navy);">
          ${i18n.t('profile.developerSettings', 'AI Model & Netlify Settings')}
        </h3>
        <p style="font-size: var(--text-sm); color: var(--color-text-muted); margin-bottom: var(--space-4);">
          ${i18n.t('profile.apiKeyNote', 'Gemini API key is held securely by the Netlify serverless function. For local preview without Netlify CLI, you can add an optional testing key below:')}
        </p>

        <div style="display: flex; gap: var(--space-2); flex-wrap: wrap;">
          <input
            type="password"
            id="local-key-input"
            class="chat-text-input"
            style="flex: 1; min-width: 240px; background: var(--color-bg); border: 1px solid var(--color-card-border); padding: var(--space-2) var(--space-3); border-radius: var(--radius-md);"
            placeholder="${i18n.t('profile.apiKeyPlaceholder', 'Optional Gemini API Key for local testing')}"
            value="${settings.localApiKey || ''}"
          />
          <button id="save-local-key-btn" class="btn btn-navy btn-sm">
            ${i18n.t('profile.saveKey', 'Save Local Key')}
          </button>
          ${settings.localApiKey ? `
            <button id="clear-local-key-btn" class="btn btn-outline btn-sm" style="color: var(--color-danger);">
              Clear
            </button>
          ` : ''}
        </div>
        ${keySavedNotice ? `
          <div style="margin-top: var(--space-2); font-size: var(--text-xs); color: var(--color-green-hover); font-weight: 600; display: flex; align-items: center; gap: 4px;">
            ${ICONS.check} Local testing key saved in browser storage.
          </div>
        ` : ''}
      </div>
    `;

    attachEvents();
  }

  function attachEvents() {
    container.querySelector('#back-home-btn').addEventListener('click', () => router.navigate('home'));
    container.querySelector('#change-lang-btn').addEventListener('click', () => router.navigate('lang-picker'));
    container.querySelector('#prof-ui-native-btn').addEventListener('click', () => i18n.setUiInEnglish(false));
    container.querySelector('#prof-ui-en-btn').addEventListener('click', () => i18n.setUiInEnglish(true));
    container.querySelector('#retake-level-btn').addEventListener('click', () => router.navigate('level-test'));

    const slider = container.querySelector('#speech-rate-slider');
    const rateLabel = container.querySelector('#rate-val-label');
    slider.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      if (rateLabel) rateLabel.textContent = val;
      storage.update(data => {
        data.settings.speechRate = val;
      });
    });

    container.querySelector('#toggle-audio-btn').addEventListener('click', () => {
      speech.setMuted(!speech.isMuted);
      renderDom();
    });

    container.querySelector('#save-local-key-btn').addEventListener('click', () => {
      const val = container.querySelector('#local-key-input').value.trim();
      storage.update(data => {
        data.settings.localApiKey = val;
      });
      keySavedNotice = true;
      renderDom();
    });

    const clearKeyBtn = container.querySelector('#clear-local-key-btn');
    if (clearKeyBtn) {
      clearKeyBtn.addEventListener('click', () => {
        storage.update(data => {
          data.settings.localApiKey = '';
        });
        keySavedNotice = false;
        renderDom();
      });
    }
  }

  renderDom();
  return container;
}
