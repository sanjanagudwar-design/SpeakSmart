/**
 * SpeakSmart - Bilingual AI Voice Coach View
 * Features:
 * - Native & English speech recognition toggle
 * - Real-time Web Audio microphone physics
 * - Tap-Any-Word interactive popover inside coach replies
 * - "Need help replying?" live reply scaffolds
 * - Inline visual grammar diff + Session Receipt wrap-up
 */

import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';
import { ai } from '../ai.js';
import { ICONS } from '../icons.js';
import { micMeter } from '../audio-meter.js';
import {
  escapeHtml,
  renderInlineDiff,
  renderInteractiveWords,
  attachWordInspector,
  renderSessionReceipt
} from '../micro-ux.js';

export function renderCoachBilingual(router) {
  const container = document.createElement('div');
  container.className = 'coach-view-container coach-studio-height view-enter';
  container.style.position = 'relative';

  let isListening = false;
  let isAiSpeaking = false;
  let isProcessing = false;
  let showScaffolds = false;
  let isSessionEnded = false;

  let conversationHistory = [];
  let currentFeedback = null;
  let currentScaffolds = [
    { english: 'I want to learn how to say...', nativeHint: 'Native thought to English' },
    { english: 'Today at work I need to...', nativeHint: 'Office / daily conversation' }
  ];
  let lastUserEnglishReference = '';
  let lastError = null;
  let lastFailedMessage = null;
  let inputMode = 'native';
  let turnStartTime = 0;

  const sessionStartedAt = Date.now();
  const sessionSavedWords = [];
  let bestUpgrade = null;

  const data = storage.get();
  const nativeLang = data.profile.nativeLanguage || 'hi';
  const nativeMeta = i18n.getLanguageMeta(nativeLang);
  const userLevel = data.profile.level || 'Basic';
  const voiceRate = data.settings.speechRate || 0.95;

  const initialGreeting = `Hello! I am your bilingual coach. You can speak or type in ${nativeMeta.name} or English, and I will translate your thoughts into natural English.`;

  function init() {
    conversationHistory.push({
      sender: 'ai',
      text: initialGreeting,
      nativeExplanation: `${nativeMeta.greeting || ''} ${i18n.t('home.cards.coachBilingual.desc', 'Speak or type in your native language anytime.')}`
    });
    setTimeout(() => {
      speakAiResponse(initialGreeting);
    }, 350);
    renderDom();
    attachWordInspector(container, nativeMeta);
  }

  function renderDom() {
    if (isSessionEnded) {
      container.classList.remove('coach-studio-height');
      container.innerHTML = '';
      const receipt = renderSessionReceipt({
        title: `Bilingual AI Coach (${nativeMeta.nativeName} + English)`,
        durationSeconds: Math.round((Date.now() - sessionStartedAt) / 1000),
        turnsCount: conversationHistory.filter(m => m.sender === 'user').length,
        savedWords: sessionSavedWords,
        bestUpgrade,
        streak: storage.get().stats.streak || 1,
        onDone: () => router.navigate('home'),
        onPracticeAgain: () => router.navigate('coach-bilingual')
      });
      container.appendChild(receipt);
      return;
    }

    container.innerHTML = `
      <div class="coach-header-bar">
        <div style="display: flex; align-items: center; gap: var(--space-2);">
          <button id="back-home-btn" class="btn btn-outline btn-sm">
            <span class="flip-rtl">${ICONS.arrowLeft}</span>
            <span>${i18n.t('nav.home', 'Home')}</span>
          </button>
          <span style="font-weight: 700; color: var(--color-navy); display: inline-flex; align-items: center; gap: 6px;">
            <span style="color: var(--color-green);">${ICONS.translate}</span>
            <span>${i18n.t('coach.bilingualTitle', 'Bilingual AI Voice Coach')}</span>
          </span>
        </div>
        <div style="display: flex; gap: 6px; align-items: center;">
          <button id="toggle-mute-btn" class="btn btn-outline btn-sm" title="${speech.isMuted ? 'Unmute' : 'Mute'}">
            ${speech.isMuted ? ICONS.speakerMute : ICONS.speaker}
          </button>
          <button id="end-call-btn" class="btn btn-outline btn-sm" style="color: var(--color-danger); border-color: #f3c4c4;">
            ${i18n.t('coach.endCall', 'End Session')}
          </button>
        </div>
      </div>

      <div style="display: flex; gap: 6px; align-items: center; justify-content: center; margin-bottom: var(--space-2); flex-wrap: wrap;">
        <span style="font-size: var(--text-xs); color: var(--color-text-muted); font-weight: 700;">Mic Input Language:</span>
        <button id="mode-native-btn" class="btn btn-sm ${inputMode === 'native' ? 'btn-primary' : 'btn-outline'}">
          ${escapeHtml(nativeMeta.nativeName)} (${escapeHtml(nativeMeta.name)})
        </button>
        <button id="mode-en-btn" class="btn btn-sm ${inputMode === 'en' ? 'btn-primary' : 'btn-outline'}">
          English (en-IN)
        </button>
      </div>

      ${lastError ? `
        <div class="alert-banner alert-danger" style="justify-content: space-between; align-items: center;">
          <div style="display: flex; align-items: flex-start; gap: 8px;">
            <span style="flex-shrink: 0; margin-top: 2px;">${ICONS.alert}</span>
            <div>
              <strong>AI is unavailable, try again.</strong>
              <div style="font-size: var(--text-xs); margin-top: 2px;">${escapeHtml(lastError)}</div>
            </div>
          </div>
          <div style="display: flex; gap: 6px; flex-shrink: 0;">
            ${lastFailedMessage ? `<button id="retry-ai-btn" class="btn btn-outline btn-sm">${ICONS.refresh} ${i18n.t('coach.retry', 'Retry')}</button>` : ''}
            <button id="open-profile-key-btn" class="btn btn-navy btn-sm">Settings</button>
          </div>
        </div>
      ` : ''}

      <div class="chat-messages-stream" id="messages-stream">
        ${conversationHistory.map(msg => `
          <div class="chat-bubble ${msg.sender === 'ai' ? 'chat-bubble-ai' : 'chat-bubble-user'}">
            <div>
              <span>${msg.sender === 'ai' ? renderInteractiveWords(msg.text) : escapeHtml(msg.text)}</span>
              ${msg.sender === 'ai' ? `
                <button class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(msg.text)}" title="Listen again">
                  ${ICONS.speaker}
                </button>
              ` : ''}
            </div>

            ${msg.userTranslation ? `
              <div class="native-trans-chip">
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                  <div>
                    <strong style="font-size: var(--text-xs); text-transform: uppercase; letter-spacing: 0.04em;">${i18n.t('coach.translation', 'English Translation')}:</strong>
                    <div style="font-weight: 600;">"${renderInteractiveWords(msg.userTranslation)}"</div>
                  </div>
                  <button class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(msg.userTranslation)}" title="Listen in English" style="background: rgba(255,255,255,0.9); color: var(--color-navy);">
                    ${ICONS.speaker}
                  </button>
                </div>
              </div>
            ` : ''}

            ${msg.nativeExplanation ? `
              <div style="font-size: var(--text-sm); color: var(--color-navy); margin-top: var(--space-2); padding-top: var(--space-2); border-top: 1px dashed var(--color-card-border);">
                <strong style="color: var(--color-green-hover);">${i18n.t('coach.nativeExplanation', 'Explanation')}:</strong> ${escapeHtml(msg.nativeExplanation)}
              </div>
            ` : ''}
          </div>
        `).join('')}

        ${currentFeedback ? `
          <div class="feedback-box">
            <div class="feedback-header">
              <span style="font-weight: 700; font-size: var(--text-sm); color: var(--color-navy); display: inline-flex; align-items: center; gap: 6px;">
                ${ICONS.lightbulb}
                <span>${i18n.t('coach.feedbackTitle', 'Coach Feedback & Corrections')}</span>
              </span>
              <span class="badge badge-green">${escapeHtml(nativeMeta.nativeName)} Bridge</span>
            </div>

            ${currentFeedback.betterSentence && lastUserEnglishReference ? `
              <div style="background: #FFFFFF; border: 1px solid var(--color-card-border); border-radius: var(--radius-md); padding: var(--space-3) var(--space-4);">
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
                  <span style="font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--color-green-hover);">
                    ${i18n.t('coach.betterSentence', 'Better Way to Say This')}
                  </span>
                  <button class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(currentFeedback.betterSentence)}" title="Listen">
                    ${ICONS.speaker}
                  </button>
                </div>
                <div style="font-size: var(--text-base); line-height: 1.65; color: var(--color-navy);">
                  ${renderInlineDiff(lastUserEnglishReference, currentFeedback.betterSentence)}
                </div>
              </div>
            ` : ''}

            <div class="feedback-grid">
              <div class="feedback-item">
                <div class="feedback-icon-box icon-correction">${ICONS.target}</div>
                <div class="feedback-body">
                  <div class="feedback-label" style="color: #b91c1c;">${i18n.t('coach.correction', 'Grammar Correction')}</div>
                  <div class="feedback-content">${escapeHtml(currentFeedback.correction)}</div>
                </div>
              </div>

              <div class="feedback-item">
                <div class="feedback-icon-box icon-pronunciation">${ICONS.speaker}</div>
                <div class="feedback-body">
                  <div class="feedback-label" style="color: #0369a1;">${i18n.t('coach.pronunciation', 'Pronunciation Tip')}</div>
                  <div class="feedback-content">${escapeHtml(currentFeedback.pronunciationTip)}</div>
                </div>
              </div>

              ${currentFeedback.vocabWord ? `
                <div class="feedback-item" style="grid-column: 1 / -1;">
                  <div class="feedback-icon-box icon-vocab">${ICONS.book}</div>
                  <div class="feedback-body">
                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px;">
                      <div class="feedback-label" style="color: #9c6504;">${i18n.t('coach.savedWord', 'New Word Saved')}</div>
                      <button class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(currentFeedback.vocabWord.word)}" title="Listen">
                        ${ICONS.speaker}
                      </button>
                    </div>
                    <div style="display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap; margin-block: 3px;">
                      <span class="vocab-chip">${escapeHtml(currentFeedback.vocabWord.word)}</span>
                      <span style="font-size: var(--text-sm); font-weight: 600; color: var(--color-green-hover);">
                        ${escapeHtml(currentFeedback.vocabWord.nativeMeaning)}
                      </span>
                    </div>
                    <div style="font-size: var(--text-xs); color: var(--color-text-muted);">
                      ${escapeHtml(currentFeedback.vocabWord.meaning)}
                    </div>
                  </div>
                </div>
              ` : ''}
            </div>
          </div>
        ` : ''}
      </div>

      ${showScaffolds && currentScaffolds.length ? `
        <div class="scaffolds-box">
          <div style="display: flex; align-items: center; justify-content: space-between;">
            <span style="font-size: var(--text-xs); font-weight: 700; color: var(--color-navy); text-transform: uppercase; letter-spacing: 0.04em;">
              Reply Starters (Tap to fill)
            </span>
            <button id="close-scaffolds-btn" class="btn btn-ghost btn-sm" style="min-height: 30px; min-width: 30px; padding: 0 8px;">&times;</button>
          </div>
          <div class="scaffolds-grid">
            ${currentScaffolds.map(s => `
              <button type="button" class="scaffold-pill" data-en="${escapeHtml(s.english)}">
                <span class="scaffold-pill-en">"${escapeHtml(s.english)}"</span>
                <span class="scaffold-pill-hint">${escapeHtml(s.nativeHint || '')}</span>
              </button>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div class="mic-control-center">
        <div class="audio-waveform ${isAiSpeaking || isProcessing ? 'active' : ''}" id="live-waveform">
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
        </div>

        <div class="mic-btn-pulse-wrap" id="mic-halo-wrap">
          <button id="mic-toggle-btn" class="mic-btn-main ${isListening ? 'listening' : ''}" title="Tap to Speak" ${isProcessing ? 'disabled' : ''}>
            ${isListening ? ICONS.stop : ICONS.micLarge}
          </button>
          <div class="pulse-ring"></div>
        </div>

        <div style="display: flex; align-items: center; gap: var(--space-3); flex-wrap: wrap; justify-content: center;">
          <div id="mic-status-label" style="font-weight: 600; font-size: var(--text-sm); color: var(--color-navy); text-align: center;">
            ${isProcessing
              ? i18n.t('coach.statusProcessing', 'AI Coach is thinking...')
              : (isListening
                  ? i18n.t('coach.statusListening', 'Listening... Speak clearly into your mic')
                  : (isAiSpeaking ? i18n.t('coach.statusSpeaking', 'AI Coach is speaking...') : `Tap mic to speak in ${inputMode === 'native' ? nativeMeta.nativeName : 'English'}`))}
          </div>
          <button id="toggle-scaffolds-btn" class="btn btn-outline btn-sm" style="min-height: 36px; font-size: var(--text-xs); padding: 0.25rem 0.7rem;">
            ${ICONS.lightbulb}
            <span>${showScaffolds ? 'Hide Hints' : 'Need help replying?'}</span>
          </button>
        </div>
      </div>

      <div class="chat-input-bar">
        <input
          type="text"
          id="chat-text-input"
          class="chat-text-input"
          placeholder="${i18n.t('coach.bilingualTypePlaceholder', 'Type in English or your native language...')}"
          ${isProcessing ? 'disabled' : ''}
        />
        <button id="send-text-btn" class="btn btn-primary btn-sm" ${isProcessing ? 'disabled' : ''}>
          ${ICONS.send}
          <span>${i18n.t('coach.send', 'Send')}</span>
        </button>
      </div>
    `;

    attachEvents();
    scrollChatToBottom();
  }

  function attachEvents() {
    container.querySelector('#back-home-btn').addEventListener('click', () => {
      cleanupAudio();
      router.navigate('home');
    });

    container.querySelector('#end-call-btn').addEventListener('click', () => {
      cleanupAudio();
      isSessionEnded = true;
      renderDom();
    });

    container.querySelector('#toggle-mute-btn').addEventListener('click', () => {
      speech.setMuted(!speech.isMuted);
      renderDom();
    });

    container.querySelector('#mode-native-btn').addEventListener('click', () => {
      inputMode = 'native';
      renderDom();
    });
    container.querySelector('#mode-en-btn').addEventListener('click', () => {
      inputMode = 'en';
      renderDom();
    });

    container.querySelector('#toggle-scaffolds-btn').addEventListener('click', () => {
      showScaffolds = !showScaffolds;
      renderDom();
    });

    const closeScaf = container.querySelector('#close-scaffolds-btn');
    if (closeScaf) {
      closeScaf.addEventListener('click', () => {
        showScaffolds = false;
        renderDom();
      });
    }

    container.querySelectorAll('.scaffold-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        const input = container.querySelector('#chat-text-input');
        if (input) {
          input.value = `${pill.dataset.en.replace(/\.\.\.$/, '')} `;
          input.focus();
          speech.speak(pill.dataset.en.replace(/\.\.\./g, ''), { lang: 'en-IN', rate: 0.9 });
        }
      });
    });

    const retryBtn = container.querySelector('#retry-ai-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        if (lastFailedMessage) {
          const msgObj = conversationHistory.find(m => m.sender === 'user' && m.text === lastFailedMessage);
          const msg = lastFailedMessage;
          lastError = null;
          lastFailedMessage = null;
          requestAiReply(msg, msgObj);
        }
      });
    }

    const profileBtn = container.querySelector('#open-profile-key-btn');
    if (profileBtn) {
      profileBtn.addEventListener('click', () => {
        cleanupAudio();
        router.navigate('profile');
      });
    }

    container.querySelectorAll('.replay-speech-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        speakAiResponse(decodeURIComponent(btn.dataset.text));
      });
    });

    const micBtn = container.querySelector('#mic-toggle-btn');
    if (micBtn) micBtn.addEventListener('click', toggleListening);

    const input = container.querySelector('#chat-text-input');
    const sendBtn = container.querySelector('#send-text-btn');

    sendBtn.addEventListener('click', () => {
      const val = input.value.trim();
      if (val) {
        handleUserMessage(val);
        input.value = '';
      }
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const val = input.value.trim();
        if (val) {
          handleUserMessage(val);
          input.value = '';
        }
      }
    });
  }

  function startAcousticMeter() {
    micMeter.start((level, bands) => {
      const waveform = container.querySelector('#live-waveform');
      const halo = container.querySelector('#mic-halo-wrap');
      if (waveform) {
        const bars = waveform.querySelectorAll('.wave-bar');
        bars.forEach((bar, i) => {
          const h = Math.round(6 + (bands[i] || level) * 22);
          bar.style.height = `${h}px`;
          bar.style.backgroundColor = 'var(--color-danger)';
        });
      }
      if (halo) {
        halo.style.transform = `scale(${1 + level * 0.14})`;
      }
    });
  }

  function toggleListening() {
    if (isListening) {
      micMeter.stop();
      speech.stopListening();
      isListening = false;
      renderDom();
    } else {
      speech.stopSpeaking();
      lastError = null;
      turnStartTime = Date.now();
      startAcousticMeter();
      const speechLang = inputMode === 'native' ? nativeMeta.speechCode : 'en-IN';

      speech.startListening({
        lang: speechLang,
        onStart: () => {
          isListening = true;
          renderDom();
        },
        onInterim: (interim) => {
          const status = container.querySelector('#mic-status-label');
          if (status) status.innerText = `"${interim}..."`;
        },
        onResult: (finalText) => {
          micMeter.stop();
          isListening = false;
          if (turnStartTime) {
            const spokenSecs = (Date.now() - turnStartTime) / 1000;
            storage.addSpokenSeconds(spokenSecs);
          }
          handleUserMessage(finalText);
        },
        onError: (err) => {
          micMeter.stop();
          isListening = false;
          lastError = err.message || i18n.t('errors.micDenied', 'Microphone access issue.');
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

  async function handleUserMessage(message) {
    lastError = null;
    lastFailedMessage = null;
    showScaffolds = false;
    const userMsgObj = {
      sender: 'user',
      text: message,
      userTranslation: null
    };
    conversationHistory.push(userMsgObj);
    await requestAiReply(message, userMsgObj);
  }

  async function requestAiReply(message, userMsgObj) {
    isProcessing = true;
    renderDom();

    try {
      const aiResponse = await ai.coachBilingualTurn({
        userMessage: message,
        history: conversationHistory,
        nativeLanguage: nativeMeta.name,
        level: userLevel
      });

      if (!aiResponse || !aiResponse.reply) {
        throw new Error('AI returned an invalid response.');
      }

      if (aiResponse.userTranslation && userMsgObj) {
        userMsgObj.userTranslation = aiResponse.userTranslation;
      }

      lastUserEnglishReference = aiResponse.userTranslation || message;

      conversationHistory.push({
        sender: 'ai',
        text: aiResponse.reply,
        nativeExplanation: aiResponse.nativeExplanation
      });

      if (Array.isArray(aiResponse.replyScaffolds) && aiResponse.replyScaffolds.length) {
        currentScaffolds = aiResponse.replyScaffolds;
      }

      currentFeedback = aiResponse.feedback;

      if (currentFeedback?.betterSentence) {
        bestUpgrade = { original: lastUserEnglishReference, better: currentFeedback.betterSentence };
      }

      if (currentFeedback?.vocabWord?.word) {
        const wordItem = {
          word: currentFeedback.vocabWord.word,
          meaning: currentFeedback.vocabWord.meaning,
          nativeMeaning: currentFeedback.vocabWord.nativeMeaning,
          example: currentFeedback.vocabWord.example
        };
        storage.addVocabularyWord(wordItem);
        sessionSavedWords.push(wordItem);
      }

      if (currentFeedback?.correction && currentFeedback.betterSentence) {
        storage.logMistake({
          original: message,
          corrected: currentFeedback.betterSentence,
          explanation: currentFeedback.correction
        });
      }

      isProcessing = false;
      renderDom();

      if (aiResponse.userTranslation) {
        speakAiResponse(`${aiResponse.userTranslation}. ${aiResponse.reply}`);
      } else {
        speakAiResponse(aiResponse.reply);
      }
    } catch (err) {
      console.error('Bilingual AI Turn error:', err);
      isProcessing = false;
      lastError = err.message || i18n.t('errors.aiUnavailable', 'AI is unavailable, try again.');
      lastFailedMessage = message;
      renderDom();
    }
  }

  function speakAiResponse(text) {
    isAiSpeaking = true;
    speech.speak(text, {
      lang: 'en-IN',
      rate: voiceRate,
      onStart: () => {
        isAiSpeaking = true;
        const statusLabel = container.querySelector('#mic-status-label');
        if (statusLabel) statusLabel.innerText = i18n.t('coach.statusSpeaking', 'AI Coach is speaking...');
      },
      onEnd: () => {
        isAiSpeaking = false;
        const statusLabel = container.querySelector('#mic-status-label');
        if (statusLabel) statusLabel.innerText = `Tap mic to speak in ${inputMode === 'native' ? nativeMeta.nativeName : 'English'}`;
      },
      onError: () => {
        isAiSpeaking = false;
      }
    });
  }

  function scrollChatToBottom() {
    const stream = container.querySelector('#messages-stream');
    if (stream) stream.scrollTop = stream.scrollHeight;
  }

  function cleanupAudio() {
    micMeter.stop();
    speech.stopSpeaking();
    speech.stopListening();
  }

  init();
  return container;
}
