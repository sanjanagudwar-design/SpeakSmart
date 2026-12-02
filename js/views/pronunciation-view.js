/**
 * SpeakSmart - Pronunciation Corrector View
 * User speaks a sentence, shows an estimated score (labeled "Estimated")
 * with word-by-word comparison, native-language mouth/tongue tips, and typed fallback.
 */

import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';
import { ai } from '../ai.js';
import { PRACTICE_SENTENCES, PronunciationAnalyzer } from '../pronunciation.js';
import { ICONS } from '../icons.js';
import { micMeter } from '../audio-meter.js';

export function renderPronunciationView(router) {
  const container = document.createElement('div');
  container.className = 'coach-view-container view-enter';

  let currentIdx = 0;
  let isListening = false;
  let userTranscript = '';
  let evaluationResult = null;
  let aiTips = null;
  let aiError = null;

  const data = storage.get();
  const nativeLang = data.profile.nativeLanguage || 'hi';
  const nativeMeta = i18n.getLanguageMeta(nativeLang);

  function renderDom() {
    const item = PRACTICE_SENTENCES[currentIdx];
    const nativeTip = item.nativeTipGuide[nativeLang] || item.nativeTipGuide['hi'];

    container.innerHTML = `
      <div class="coach-header-bar" style="border-bottom: none; margin-bottom: var(--space-2);">
        <button id="back-home-btn" class="btn btn-outline btn-sm">
          <span class="flip-rtl">${ICONS.arrowLeft}</span>
          <span>${i18n.t('nav.home', 'Home')}</span>
        </button>
        <span class="badge badge-green">Drill ${currentIdx + 1} of ${PRACTICE_SENTENCES.length}</span>
      </div>

      <div style="margin-bottom: var(--space-4);">
        <h1 class="serif-heading" style="margin-bottom: 4px;">${i18n.t('pronounce.title', 'Pronunciation Corrector')}</h1>
        <p style="font-size: var(--text-sm); margin-bottom: 0;">${i18n.t('pronounce.subtitle', 'Listen to the sentence, then tap the mic and speak clearly.')}</p>
      </div>

      <div class="pronounce-card">
        <span class="badge badge-amber" style="margin-bottom: var(--space-2);">${item.category}</span>
        <div class="target-sentence">
          ${evaluationResult
            ? evaluationResult.wordsComparison.map(w => `<span class="word-chip ${w.status}">${w.word}</span>`).join(' ')
            : `"${item.sentence}"`
          }
        </div>

        <div style="font-size: var(--text-sm); color: var(--color-text-muted); margin-bottom: var(--space-3); display: inline-flex; align-items: center; gap: 6px;">
          <span style="color: var(--color-green);">${ICONS.target}</span>
          <span>Focus: ${item.focusSound}</span>
        </div>

        ${item.stressGuides && item.stressGuides.length ? `
          <div style="display: flex; justify-content: center; flex-wrap: wrap; gap: 6px; margin-bottom: var(--space-4);">
            ${item.stressGuides.map(g => `
              <button type="button" class="stress-pill stress-word-btn" data-word="${g.word}" title="Tap to hear syllable stress">
                <strong>${g.word}:</strong>
                <span style="color: var(--color-green-hover);">${g.syllables}</span>
                ${ICONS.speaker}
              </button>
            `).join('')}
          </div>
        ` : ''}

        <div style="display: flex; justify-content: center; gap: var(--space-2); flex-wrap: wrap;">
          <button id="listen-target-btn" class="btn btn-outline btn-sm">
            ${ICONS.speaker}
            <span>${i18n.t('pronounce.listenTarget', 'Listen to Audio')}</span>
          </button>
          <button id="listen-slow-btn" class="btn btn-outline btn-sm">
            ${ICONS.speaker}
            <span>0.75x Slow</span>
          </button>
        </div>
      </div>

      <div class="card" style="text-align: center; margin-bottom: var(--space-5);">
        <div class="mic-control-center" style="padding: var(--space-3);">
          <div class="audio-waveform ${isListening ? 'active' : ''}">
            <div class="wave-bar"></div>
            <div class="wave-bar"></div>
            <div class="wave-bar"></div>
            <div class="wave-bar"></div>
            <div class="wave-bar"></div>
          </div>

          <div class="mic-btn-pulse-wrap">
            <button id="mic-toggle-btn" class="mic-btn-main ${isListening ? 'listening' : ''}">
              ${isListening ? ICONS.stop : ICONS.micLarge}
            </button>
            <div class="pulse-ring"></div>
          </div>

          <div id="mic-status-label" style="font-weight: 600; font-size: var(--text-sm); color: var(--color-navy);">
            ${isListening ? 'Listening... Speak the sentence aloud' : i18n.t('pronounce.speakBtn', 'Tap & Speak Sentence')}
          </div>
        </div>

        ${userTranscript ? `
          <div style="background: var(--color-bg); border: 1px solid var(--color-card-border); padding: var(--space-3); border-radius: var(--radius-md); margin-top: var(--space-3); font-size: var(--text-sm);">
            <strong>Captured transcript:</strong> "${userTranscript}"
          </div>
        ` : ''}
      </div>

      ${evaluationResult ? `
        <div class="card" style="margin-bottom: var(--space-5);">
          <div style="display: flex; justify-content: space-around; align-items: center; flex-wrap: wrap; gap: var(--space-5);">
            <div class="score-meter-wrap" style="margin: 0;">
              <div class="score-circle">
                ${evaluationResult.estimatedScore}%
              </div>
              <div class="score-sublabel" style="margin-top: var(--space-2); font-weight: 700;">
                ${i18n.t('pronounce.scoreLabel', 'Estimated Accuracy Score')}
              </div>
            </div>

            <div style="flex: 1; min-width: 260px;">
              <div style="display: flex; align-items: center; gap: 6px; font-weight: 700; color: var(--color-green-hover); margin-bottom: var(--space-1);">
                ${ICONS.lightbulb}
                <span>${i18n.t('pronounce.tips', 'Pronunciation & Mouth Tips')} (${nativeMeta.nativeName}):</span>
              </div>
              <p style="font-size: var(--text-sm); color: var(--color-navy); margin-bottom: var(--space-2);">
                ${nativeTip}
              </p>
              ${aiTips ? `
                <div style="background: var(--color-bg); padding: var(--space-3); border-radius: var(--radius-sm); border: 1px solid var(--color-card-border); font-size: var(--text-sm);">
                  <strong>AI Coach Tip:</strong> ${aiTips}
                </div>
              ` : (aiError ? `
                <div style="font-size: var(--text-xs); color: var(--color-text-muted); font-style: italic;">
                  (Detailed AI review unavailable right now — showing local phonetic comparison.)
                </div>
              ` : '')}
              <div style="font-size: var(--text-xs); color: var(--color-text-light); margin-top: var(--space-2);">
                Note: ${i18n.t('pronounce.scoreNote', 'Score is estimated via speech transcript comparison and AI review.')}
              </div>
            </div>
          </div>
        </div>
      ` : ''}

      <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: var(--space-6);">
        <button id="prev-btn" class="btn btn-outline btn-sm" ${currentIdx === 0 ? 'disabled' : ''}>
          <span class="flip-rtl">${ICONS.arrowLeft}</span>
          <span>Previous</span>
        </button>
        <button id="next-btn" class="btn btn-primary">
          <span>${i18n.t('pronounce.nextSentence', 'Next Practice Sentence')}</span>
          <span class="flip-rtl">${ICONS.arrowRight}</span>
        </button>
      </div>
    `;

    attachEvents(item);
  }

  function attachEvents(item) {
    container.querySelector('#back-home-btn').addEventListener('click', () => {
      speech.stopSpeaking();
      speech.stopListening();
      router.navigate('home');
    });

    container.querySelector('#listen-target-btn').addEventListener('click', () => {
      speech.speak(item.sentence, { lang: 'en-IN', rate: 0.92 });
    });

    container.querySelector('#listen-slow-btn').addEventListener('click', () => {
      speech.speak(item.sentence, { lang: 'en-IN', rate: 0.72 });
    });

    container.querySelectorAll('.stress-word-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        speech.speak(btn.dataset.word, { lang: 'en-IN', rate: 0.72 });
      });
    });

    const micBtn = container.querySelector('#mic-toggle-btn');
    if (micBtn) micBtn.addEventListener('click', () => toggleListening(item));

    container.querySelector('#next-btn').addEventListener('click', () => {
      currentIdx = (currentIdx + 1) % PRACTICE_SENTENCES.length;
      userTranscript = '';
      evaluationResult = null;
      aiTips = null;
      aiError = null;
      renderDom();
    });

    const prevBtn = container.querySelector('#prev-btn');
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (currentIdx > 0) {
          currentIdx--;
          userTranscript = '';
          evaluationResult = null;
          aiTips = null;
          aiError = null;
          renderDom();
        }
      });
    }
  }

  function toggleListening(item) {
    if (isListening) {
      micMeter.stop();
      speech.stopListening();
      isListening = false;
      renderDom();
    } else {
      speech.stopSpeaking();
      aiError = null;
      micMeter.start((level, bands) => {
        const bars = container.querySelectorAll('.audio-waveform .wave-bar');
        bars.forEach((bar, i) => {
          bar.style.height = `${Math.round(6 + (bands[i] || level) * 22)}px`;
          bar.style.backgroundColor = 'var(--color-danger)';
        });
      });

      speech.startListening({
        lang: 'en-IN',
        onStart: () => {
          isListening = true;
          renderDom();
        },
        onInterim: (interim) => {
          userTranscript = interim;
          const status = container.querySelector('#mic-status-label');
          if (status) status.innerText = `"${interim}..."`;
        },
        onResult: async (finalText) => {
          micMeter.stop();
          isListening = false;
          userTranscript = finalText;
          evaluationResult = PronunciationAnalyzer.evaluate(item.sentence, finalText);
          storage.markPronunciationPracticed();

          try {
            const aiEval = await ai.evaluatePronunciation({
              targetSentence: item.sentence,
              userTranscript: finalText,
              phoneticScore: evaluationResult.estimatedScore,
              nativeLanguage: nativeMeta.name
            });
            aiTips = aiEval.tips;
          } catch (e) {
            aiError = e.message;
          }

          renderDom();
        },
        onError: (err) => {
          micMeter.stop();
          isListening = false;
          aiError = err.message;
          renderDom();
        },
        onEnd: () => {
          micMeter.stop();
          isListening = false;
          renderDom();
        }
      });
    }
  }

  renderDom();
  return container;
}
