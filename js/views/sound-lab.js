/**
 * SpeakSmart v2 - Sound Lab (Pronunciation & Syllable Clarity Gym)
 * Includes guided Indian-accent sound drills (V vs W, TH, SH vs S, Stress)
 * plus a Custom Sentence Tester so learners can rehearse any real-life line.
 */

import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';
import { ai } from '../ai.js';
import { PRACTICE_SENTENCES, ECHO_DIALOGUES, PronunciationAnalyzer } from '../pronunciation.js';
import { ICONS } from '../icons.js';
import { micMeter } from '../audio-meter.js';
import { escapeHtml, computeWpmStats } from '../micro-ux.js';

export function renderSoundLab() {
  const container = document.createElement('div');
  container.className = 'sound-lab-shell view-enter';

  let currentIdx = 0;
  let customMode = false;
  let echoMode = false;
  let echoIdx = 0;
  let customSentence = 'I would like to share a quick update about our project timeline.';
  let isListening = false;
  let userTranscript = '';
  let userAudioUrl = null;
  let lastLabWpm = null;
  let labTurnStartTime = 0;
  let labRecTimerInterval = null;
  let activeLabPlayer = null;
  let evaluationResult = null;
  let aiTips = null;
  let aiError = null;

  const nativeLang = storage.get().profile.nativeLanguage || 'hi';
  const nativeMeta = i18n.getLanguageMeta(nativeLang);

  function getActiveTarget() {
    if (customMode) {
      return {
        category: 'Custom Real-Life Sentence',
        sentence: customSentence,
        focusSound: 'Speak smoothly at an even pace without rushing endings',
        stressGuides: [],
        nativeTipGuide: {
          [nativeLang]: `Speak calmly and pronounce word endings clearly. Tap "0.72x Slow" first to match the rhythm.`
        }
      };
    }
    if (echoMode) {
      const e = ECHO_DIALOGUES[echoIdx];
      return {
        category: e.title,
        cue: e.cue,
        sentence: e.sentence,
        focusSound: e.focusSound,
        stressGuides: e.stressGuides || [],
        nativeTipGuide: {
          [nativeLang]: `Hear the prompt cue, then echo the reply smoothly with natural pauses.`
        }
      };
    }
    return PRACTICE_SENTENCES[currentIdx];
  }

  function renderDom() {
    const item = getActiveTarget();
    const nativeTip = item.focusSound || `Speak calmly, keep word endings crisp, and tap "0.72x Slow" to match rhythm.`;

    container.innerHTML = `
      <div>
        <span class="badge badge-green" style="margin-bottom: 6px;">${ICONS.target} ${i18n.t('soundLab.badge', 'Sound Lab')}</span>
        <h1 class="serif-heading" style="margin-bottom: 4px;">${i18n.t('soundLab.title', 'Clean Pronunciation & Clarity')}</h1>
        <p style="font-size: var(--text-sm); margin-bottom: 0;">
          ${i18n.t('soundLab.subtitle', 'Train tricky Indian-English sounds, hear syllable stress, or test any real sentence you need to say.')}
        </p>
      </div>

      <!-- Drill Switcher Tabs -->
      <div class="drill-tabs">
        ${PRACTICE_SENTENCES.map((s, idx) => `
          <button type="button" class="drill-tab ${!customMode && !echoMode && currentIdx === idx ? 'active' : ''}" data-idx="${idx}">
            ${escapeHtml(s.category)}
          </button>
        `).join('')}
        <button type="button" class="drill-tab ${echoMode ? 'active' : ''}" id="echo-mode-tab">
          ${i18n.t('soundLab.echoTab', 'Echo Dialogues')}
        </button>
        <button type="button" class="drill-tab ${customMode ? 'active' : ''}" id="custom-mode-tab">
          ${i18n.t('soundLab.customTab', '+ Test Your Own Sentence')}
        </button>
      </div>

      ${echoMode ? `
        <div class="card" style="padding: var(--space-4);">
          <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: var(--space-2);">
            ${ECHO_DIALOGUES.map((e, i) => `
              <button type="button" class="btn btn-sm ${i === echoIdx ? 'btn-navy' : 'btn-outline'} echo-pick-btn" data-eidx="${i}" style="min-height: 36px; font-size: var(--text-xs);">
                ${escapeHtml(e.title.replace('Echo: ', ''))}
              </button>
            `).join('')}
          </div>
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;">
            <div style="font-size: var(--text-sm); color: var(--color-text-muted);">
              <strong>Context:</strong> ${escapeHtml(item.cue || '')}
            </div>
            <button type="button" id="listen-cue-btn" class="btn btn-outline btn-sm" style="min-height: 36px; font-size: var(--text-xs);">
              ${ICONS.speaker}
              <span>Hear Cue</span>
            </button>
          </div>
        </div>
      ` : ''}

      ${customMode ? `
        <div class="card" style="padding: var(--space-4);">
          <label style="display: block; font-size: var(--text-xs); font-weight: 700; color: var(--color-text-muted); text-transform: uppercase; margin-bottom: 6px;">
            Enter any English sentence to practice:
          </label>
          <div class="chat-input-bar" style="padding: 4px 6px 4px 12px;">
            <input type="text" id="custom-sentence-input" class="chat-text-input" value="${escapeHtml(customSentence)}" />
            <button type="button" id="apply-custom-btn" class="btn btn-navy btn-sm">Set Line</button>
          </div>
        </div>
      ` : ''}

      <!-- Target Sentence Stage -->
      <div class="card" style="text-align: center; padding: var(--space-8) var(--space-6);">
        <span class="badge badge-amber" style="margin-bottom: var(--space-2);">${escapeHtml(item.category)}</span>
        <div class="target-sentence">
          ${evaluationResult
            ? evaluationResult.wordsComparison.map(w => `<span class="word-chip ${w.status}">${escapeHtml(w.word)}</span>`).join(' ')
            : `"${escapeHtml(item.sentence)}"`
          }
        </div>

        <div style="font-size: var(--text-sm); color: var(--color-text-muted); margin-bottom: var(--space-4); display: inline-flex; align-items: center; gap: 6px;">
          <span style="color: var(--color-green);">${ICONS.target}</span>
          <span>${escapeHtml(item.focusSound)}</span>
        </div>

        ${item.stressGuides && item.stressGuides.length ? `
          <div style="display: flex; justify-content: center; flex-wrap: wrap; gap: 6px; margin-bottom: var(--space-4);">
            ${item.stressGuides.map(g => `
              <button type="button" class="stress-pill stress-word-btn" data-word="${escapeHtml(g.word)}" title="Hear syllable stress">
                <strong>${escapeHtml(g.word)}:</strong>
                <span style="color: var(--color-green-hover);">${escapeHtml(g.syllables)}</span>
                ${ICONS.speaker}
              </button>
            `).join('')}
          </div>
        ` : ''}

        <div style="display: flex; justify-content: center; gap: 8px; flex-wrap: wrap;">
          <button type="button" id="listen-target-btn" class="btn btn-outline btn-sm">
            ${ICONS.speaker}
            <span>${i18n.t('soundLab.listenNatural', 'Listen (Natural)')}</span>
          </button>
          <button type="button" id="listen-slow-btn" class="btn btn-outline btn-sm">
            ${ICONS.speaker}
            <span>${i18n.t('soundLab.listenSlow', '0.72x Slow')}</span>
          </button>
        </div>
      </div>

      <!-- Mic Control Card -->
      <div class="card" style="text-align: center;">
        <div class="audio-waveform dark-wave ${isListening ? 'active' : ''}" id="lab-waveform" style="margin-bottom: var(--space-3);">
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
        </div>

        <div style="display: flex; justify-content: center; margin-bottom: var(--space-3);">
          <button type="button" id="mic-toggle-btn" class="mic-btn-main ${isListening ? 'listening' : ''}">
            ${isListening ? ICONS.stop : ICONS.micLarge}
          </button>
        </div>

        <div id="mic-status-label" aria-live="polite" style="font-weight: 600; font-size: var(--text-sm); color: var(--color-navy);">
          ${isListening ? i18n.t('speakRoom.listening', 'Listening... speak the sentence aloud') : i18n.t('soundLab.promptSpeak', 'Tap mic & repeat the sentence clearly')}
        </div>

        <div id="lab-rec-timer-pill" class="recording-timer-pill light" style="display: ${isListening ? 'inline-flex' : 'none'};">
          <span class="rec-dot"></span>
          <span id="lab-rec-timer-text">00:00</span>
        </div>

        ${userTranscript ? `
          <div style="background: var(--color-bg); border: 1px solid var(--color-card-border); padding: var(--space-3); border-radius: var(--radius-md); margin-top: var(--space-4); font-size: var(--text-sm);">
            <strong>Heard:</strong> "${escapeHtml(userTranscript)}"
            ${userAudioUrl ? `
              <div style="margin-top: 8px; display: flex; justify-content: center; gap: 8px; flex-wrap: wrap;">
                <button type="button" id="play-my-voice-btn" class="self-replay-pill light" data-url="${escapeHtml(userAudioUrl)}" title="Hear your own recording">
                  ${ICONS.speaker}
                  <span>Play My Voice</span>
                </button>
              </div>
            ` : ''}
          </div>
        ` : ''}

        ${aiError && !evaluationResult ? `
          <div class="alert-banner alert-danger" style="margin-top: var(--space-4); text-align: start;">
            <span style="flex-shrink: 0;">${ICONS.alert}</span>
            <div>${escapeHtml(aiError)}</div>
          </div>
        ` : ''}
      </div>

      <!-- Results Card -->
      ${evaluationResult ? `
        <div class="card">
          <div style="display: flex; align-items: center; gap: var(--space-6); flex-wrap: wrap;">
            <div style="text-align: center;">
              <div class="score-circle">${evaluationResult.estimatedScore}%</div>
              <div style="font-size: var(--text-xs); font-weight: 700; color: var(--color-text-muted); text-transform: uppercase; margin-top: 6px;">
                ${i18n.t('soundLab.estimatedClarity', 'Estimated Clarity')}
              </div>
              ${lastLabWpm?.wpm && lastLabWpm.words >= 3 ? `
                <div>
                  <span class="badge badge-navy" style="margin-top: 8px;">${lastLabWpm.wpm} WPM &bull; ${escapeHtml(lastLabWpm.label)}</span>
                </div>
              ` : ''}
            </div>

            <div style="flex: 1; min-width: 240px;">
              <div style="display: flex; align-items: center; gap: 6px; font-weight: 700; color: var(--color-green-hover); margin-bottom: 4px;">
                ${ICONS.lightbulb}
                <span>${i18n.t('soundLab.mouthGuide', 'Mouth & Sound Guide')}:</span>
              </div>
              <p style="font-size: var(--text-sm); color: var(--color-navy); margin-bottom: var(--space-2);">
                ${escapeHtml(nativeTip)}
              </p>
              ${aiTips ? `
                <div style="background: var(--color-bg); border: 1px solid var(--color-card-border); padding: var(--space-3); border-radius: var(--radius-sm); font-size: var(--text-sm);">
                  <strong>AI Tip:</strong> ${escapeHtml(aiTips)}
                </div>
              ` : (aiError ? `
                <div style="font-size: var(--text-xs); color: var(--color-text-muted); font-style: italic;">
                  Showing local phonetic score (connect AI for live syllable coaching).
                </div>
              ` : '')}
              <div style="font-size: var(--text-xs); color: var(--color-text-light); margin-top: 8px;">
                Note: Score is estimated via speech recognition comparison and AI review.
              </div>
            </div>
          </div>
        </div>
      ` : ''}
    `;

    attachEvents(item);
  }

  function attachEvents(item) {
    container.querySelectorAll('.drill-tab[data-idx]').forEach(tab => {
      tab.addEventListener('click', () => {
        customMode = false;
        echoMode = false;
        currentIdx = parseInt(tab.dataset.idx, 10);
        resetAttempt();
        renderDom();
      });
    });

    container.querySelector('#echo-mode-tab')?.addEventListener('click', () => {
      echoMode = true;
      customMode = false;
      resetAttempt();
      renderDom();
    });

    container.querySelectorAll('.echo-pick-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        echoIdx = parseInt(btn.dataset.eidx, 10);
        resetAttempt();
        renderDom();
      });
    });

    container.querySelector('#custom-mode-tab')?.addEventListener('click', () => {
      customMode = true;
      echoMode = false;
      resetAttempt();
      renderDom();
    });

    container.querySelector('#apply-custom-btn')?.addEventListener('click', () => {
      const val = container.querySelector('#custom-sentence-input').value.trim();
      if (val) {
        customSentence = val;
        resetAttempt();
        renderDom();
      }
    });

    container.querySelector('#listen-cue-btn')?.addEventListener('click', () => {
      if (item.cue) {
        const cleanCue = item.cue.replace(/^[^:]+:\s*/, '');
        speech.speak(cleanCue, { lang: 'en-IN', rate: 0.94 });
      }
    });

    container.querySelector('#listen-target-btn')?.addEventListener('click', () => {
      speech.speak(item.sentence, { lang: 'en-IN', rate: 0.92 });
    });

    container.querySelector('#listen-slow-btn')?.addEventListener('click', () => {
      speech.speak(item.sentence, { lang: 'en-IN', rate: 0.72 });
    });

    container.querySelectorAll('.stress-word-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        speech.speak(btn.dataset.word, { lang: 'en-IN', rate: 0.72 });
      });
    });

    container.querySelector('#mic-toggle-btn')?.addEventListener('click', () => toggleListening(item));

    container.querySelector('#play-my-voice-btn')?.addEventListener('click', (e) => {
      const url = e.currentTarget.dataset.url;
      if (!url) return;
      if (activeLabPlayer) {
        activeLabPlayer.pause();
        activeLabPlayer = null;
      }
      speech.stopSpeaking();
      activeLabPlayer = new Audio(url);
      activeLabPlayer.play().catch(() => {});
    });
  }

  function resetAttempt() {
    userTranscript = '';
    userAudioUrl = null;
    lastLabWpm = null;
    evaluationResult = null;
    aiTips = null;
    aiError = null;
    if (activeLabPlayer) {
      activeLabPlayer.pause();
      activeLabPlayer = null;
    }
  }

  function startLabRecTimer() {
    stopLabRecTimer();
    const pill = container.querySelector('#lab-rec-timer-pill');
    const txt = container.querySelector('#lab-rec-timer-text');
    if (pill) pill.style.display = 'inline-flex';
    const started = Date.now();
    const update = () => {
      const secs = Math.floor((Date.now() - started) / 1000);
      const mm = String(Math.floor(secs / 60)).padStart(2, '0');
      const ss = String(secs % 60).padStart(2, '0');
      if (txt) txt.textContent = `${mm}:${ss}`;
    };
    update();
    labRecTimerInterval = setInterval(update, 500);
  }

  function stopLabRecTimer() {
    if (labRecTimerInterval) {
      clearInterval(labRecTimerInterval);
      labRecTimerInterval = null;
    }
    const pill = container.querySelector('#lab-rec-timer-pill');
    if (pill) pill.style.display = 'none';
  }

  function applyLabListeningUi(active, text) {
    const micBtn = container.querySelector('#mic-toggle-btn');
    const wave = container.querySelector('#lab-waveform');
    const status = container.querySelector('#mic-status-label');
    if (micBtn) {
      micBtn.classList.toggle('listening', active);
      micBtn.innerHTML = active ? ICONS.stop : ICONS.micLarge;
    }
    if (wave) {
      wave.classList.toggle('active', active);
      if (!active) {
        wave.querySelectorAll('.wave-bar').forEach(b => {
          b.style.height = '';
          b.style.backgroundColor = '';
        });
      }
    }
    if (status && text) status.innerText = text;
    if (active) startLabRecTimer();
    else stopLabRecTimer();
  }

  async function processSpokenSentence(item, finalText, elapsedSecs = 0, audioUrl = null) {
    userTranscript = finalText;
    userAudioUrl = audioUrl || null;
    lastLabWpm = elapsedSecs > 0 ? computeWpmStats(finalText, elapsedSecs) : null;
    evaluationResult = PronunciationAnalyzer.evaluate(item.sentence, finalText);
    storage.markPronunciationPracticed(item.category, evaluationResult.estimatedScore);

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
  }

  function toggleListening(item) {
    if (isListening || speech.isListening) {
      speech.stopListening(false);
      isListening = false;
      applyLabListeningUi(false, 'Checking pronunciation...');
      return;
    }

    speech.stopSpeaking();
    aiError = null;
    labTurnStartTime = Date.now();
    let handled = false;

    speech.startListening({
      lang: 'en-IN',
      onStart: (mode) => {
        isListening = true;
        applyLabListeningUi(true, mode === 'recorder' ? 'Recording... tap Stop when done' : 'Listening... speak the sentence aloud');
        const startMeter = () => micMeter.start((level, bands) => {
          container.querySelectorAll('#lab-waveform .wave-bar').forEach((bar, i) => {
            bar.style.height = `${Math.round(6 + (bands[i] || level) * 20)}px`;
            bar.style.backgroundColor = 'var(--color-danger)';
          });
        }, mode === 'recorder' ? speech.mediaStream : null);

        if (mode === 'recorder' && speech.mediaStream) {
          startMeter();
        } else {
          setTimeout(() => { if (isListening) startMeter(); }, 150);
        }
      },
      onInterim: (interim) => {
        userTranscript = interim;
        const status = container.querySelector('#mic-status-label');
        if (status) status.innerText = `"${interim}"`;
      },
      onResult: async (finalText) => {
        if (handled) return;
        handled = true;
        isListening = false;
        stopLabRecTimer();
        const elapsedSecs = labTurnStartTime ? Math.max(1, (Date.now() - labTurnStartTime) / 1000) : 0;
        if (elapsedSecs > 0) storage.addSpokenSeconds(elapsedSecs);
        const audioUrl = await micMeter.stopAndGetAudioUrl();
        await processSpokenSentence(item, finalText, elapsedSecs, audioUrl);
      },
      onRecordedAudio: async (blob, mimeType, url) => {
        if (handled) return;
        handled = true;
        micMeter.stop();
        stopLabRecTimer();
        isListening = false;
        userAudioUrl = url || null;
        const elapsedSecs = labTurnStartTime ? Math.max(1, (Date.now() - labTurnStartTime) / 1000) : 0;

        if (!(await ai.hasLiveAiConfigured())) {
          if (elapsedSecs > 0) storage.addSpokenSeconds(elapsedSecs);
          aiError = 'Microphone recorded your voice cleanly (tap Play My Voice above), but this browser blocked built-in live speech-to-text. Use Chrome or Edge for automatic word scoring.';
          renderDom();
          return;
        }

        applyLabListeningUi(false, 'Analyzing speech...');
        try {
          const transcript = await ai.transcribeAudio(blob, mimeType, 'English (India)');
          if (!transcript) {
            aiError = 'No speech detected in recording. Please try again.';
            renderDom();
            return;
          }
          if (elapsedSecs > 0) storage.addSpokenSeconds(elapsedSecs);
          await processSpokenSentence(item, transcript, elapsedSecs, url);
        } catch (err) {
          aiError = err.message || 'Could not transcribe audio.';
          renderDom();
        }
      },
      onError: (err) => {
        micMeter.stop();
        stopLabRecTimer();
        isListening = false;
        aiError = err.message || 'Microphone access error.';
        renderDom();
      },
      onEnd: () => {
        micMeter.stop();
        stopLabRecTimer();
        isListening = false;
        if (!handled) {
          applyLabListeningUi(false, 'Tap mic & repeat the sentence clearly');
        }
      }
    });
  }

  renderDom();
  return container;
}
