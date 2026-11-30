/**
 * SpeakSmart - Pronunciation Corrector View
 * User speaks a sentence, shows an estimated score and tips in the native language.
 * Pronunciation scoring is clearly labeled "Estimated".
 */

import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';
import { ai } from '../ai.js';
import { PRACTICE_SENTENCES, PronunciationAnalyzer } from '../pronunciation.js';

export function renderPronunciationView(router) {
  const container = document.createElement('div');
  container.className = 'coach-view-container';

  let currentIdx = 0;
  let isListening = false;
  let userTranscript = '';
  let evaluationResult = null;
  let aiTips = null;
  let isEvaluating = false;

  const data = storage.get();
  const nativeLang = data.profile.nativeLanguage || 'hi';
  const nativeMeta = i18n.getLanguageMeta(nativeLang);

  function renderDom() {
    const item = PRACTICE_SENTENCES[currentIdx];
    const nativeTip = item.nativeTipGuide[nativeLang] || item.nativeTipGuide['hi'];

    container.innerHTML = `
      <!-- Header -->
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-4);">
        <button id="back-home-btn" class="btn btn-outline btn-sm">← ${i18n.t('nav.home', 'Home')}</button>
        <span class="badge badge-green">Sentence ${currentIdx + 1} of ${PRACTICE_SENTENCES.length}</span>
      </div>

      <div class="pronounce-card">
        <span class="badge badge-amber" style="margin-bottom: var(--space-2);">${item.category}</span>
        <div class="target-sentence">
          ${evaluationResult 
            ? evaluationResult.wordsComparison.map(w => `<span class="word-chip ${w.status}">${w.word}</span>`).join(' ')
            : `"${item.sentence}"`
          }
        </div>

        <div style="font-size: var(--text-sm); color: var(--color-text-muted); margin-bottom: var(--space-4);">
          🎯 Focus: ${item.focusSound}
        </div>

        <!-- Audio Player Button -->
        <button id="listen-target-btn" class="btn btn-outline btn-sm">
          🔊 ${i18n.t('pronounce.listenTarget', 'Listen to Native Audio')}
        </button>
      </div>

      <!-- Live Mic / Recording Card -->
      <div class="card" style="text-align: center; margin-bottom: var(--space-6);">
        <div class="mic-control-center" style="padding: var(--space-3);">
          <div class="mic-btn-pulse-wrap">
            <button id="mic-toggle-btn" class="mic-btn-main ${isListening ? 'listening' : ''}">
              ${isListening ? '⏹️' : '🎙️'}
            </button>
            <div class="pulse-ring"></div>
          </div>
          <div id="mic-status-label" style="font-weight: 600; font-size: var(--text-sm); color: var(--color-navy);">
            ${isListening ? 'Listening... Speak the sentence now' : i18n.t('pronounce.speakBtn', 'Tap & Speak Sentence')}
          </div>
        </div>

        ${userTranscript ? `
          <div style="background: var(--color-bg); padding: var(--space-3); border-radius: var(--radius-md); margin-top: var(--space-3); font-size: var(--text-sm);">
            <strong>You said:</strong> "${userTranscript}"
          </div>
        ` : ''}
      </div>

      <!-- Evaluation Result Section -->
      ${evaluationResult ? `
        <div class="card" style="margin-bottom: var(--space-6);">
          <div style="display: flex; justify-content: space-around; align-items: center; flex-wrap: wrap; gap: var(--space-4);">
            <div class="score-meter-wrap" style="margin: 0;">
              <div class="score-circle">
                ${evaluationResult.estimatedScore}%
              </div>
              <div class="score-sublabel" style="margin-top: var(--space-2); font-weight: 700;">
                ${i18n.t('pronounce.scoreLabel', 'Estimated Accuracy Score')}
              </div>
            </div>

            <div style="flex: 1; min-width: 260px;">
              <div style="font-weight: 700; color: var(--color-green); margin-bottom: var(--space-1);">
                🗣️ ${i18n.t('pronounce.tips', 'Pronunciation & Mouth Movement Tips')} (${nativeMeta.nativeName}):
              </div>
              <p style="font-size: var(--text-sm); color: var(--color-navy); margin-bottom: var(--space-2);">
                ${nativeTip}
              </p>
              ${aiTips ? `
                <div style="background: #F8FBFA; padding: var(--space-3); border-radius: var(--radius-sm); border: 1px solid var(--color-card-border); font-size: var(--text-sm);">
                  <strong>AI Note:</strong> ${aiTips}
                </div>
              ` : ''}
              <div style="font-size: var(--text-xs); color: var(--color-text-muted); margin-top: var(--space-2);">
                ℹ️ ${i18n.t('pronounce.scoreNote', 'Score is estimated via phonetic transcript comparison.')}
              </div>
            </div>
          </div>
        </div>
      ` : ''}

      <!-- Next Sentence Button -->
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <button id="prev-btn" class="btn btn-outline btn-sm" ${currentIdx === 0 ? 'disabled' : ''}>
          ← Previous
        </button>
        <button id="next-btn" class="btn btn-primary">
          ${i18n.t('pronounce.nextSentence', 'Next Practice Sentence')} →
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
      speech.speak(item.sentence, { lang: 'en-IN', rate: 0.85 });
    });

    const micBtn = container.querySelector('#mic-toggle-btn');
    if (micBtn) {
      micBtn.addEventListener('click', () => toggleListening(item));
    }

    container.querySelector('#next-btn').addEventListener('click', () => {
      if (currentIdx < PRACTICE_SENTENCES.length - 1) {
        currentIdx++;
        userTranscript = '';
        evaluationResult = null;
        aiTips = null;
        renderDom();
      } else {
        currentIdx = 0;
        userTranscript = '';
        evaluationResult = null;
        aiTips = null;
        renderDom();
      }
    });

    const prevBtn = container.querySelector('#prev-btn');
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (currentIdx > 0) {
          currentIdx--;
          userTranscript = '';
          evaluationResult = null;
          aiTips = null;
          renderDom();
        }
      });
    }
  }

  function toggleListening(item) {
    if (isListening) {
      speech.stopListening();
      isListening = false;
      renderDom();
    } else {
      speech.stopSpeaking();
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
          isListening = false;
          userTranscript = finalText;
          // Analyze pronunciation accuracy
          evaluationResult = PronunciationAnalyzer.evaluate(item.sentence, finalText);

          // Get AI enhancement if needed
          try {
            const aiEval = await ai.evaluatePronunciation({
              targetSentence: item.sentence,
              userTranscript: finalText,
              phoneticScore: evaluationResult.estimatedScore,
              nativeLanguage: nativeMeta.name
            });
            aiTips = aiEval.tips;
          } catch (e) {
            // Keep rule-based native tip
          }

          renderDom();
        },
        onError: () => {
          isListening = false;
          renderDom();
        },
        onEnd: () => {
          isListening = false;
          renderDom();
        }
      });
    }
  }

  renderDom();
  return container;
}
