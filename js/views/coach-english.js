/**
 * SpeakSmart - AI Coach (English Only) View
 * Hero Feature: 1-on-1 spoken conversation in English with structured 4-part feedback,
 * conversation starter pills, speed control, and voice-first studio ergonomics.
 */

import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';
import { ai } from '../ai.js';
import { ICONS } from '../icons.js';

export function renderCoachEnglish(router, params = {}) {
  const container = document.createElement('div');
  container.className = 'coach-view-container coach-studio-height view-enter';

  let isListening = false;
  let isAiSpeaking = false;
  let isProcessing = false;
  let conversationHistory = [];
  let currentFeedback = null;
  let lastError = null;
  let lastFailedMessage = null;
  let turnStartTime = 0;

  const data = storage.get();
  const nativeLang = data.profile.nativeLanguage || 'hi';
  const nativeMeta = i18n.getLanguageMeta(nativeLang);
  const userLevel = data.profile.level || 'Basic';
  let voiceRate = data.settings.speechRate || 0.95;

  const starterTopics = [
    'Tell me about your morning routine today',
    'Let us practice small talk with a new colleague',
    'Help me describe my favorite hobby in English'
  ];

  const initialGreeting = params?.topic
    ? `Hello! I am your SpeakSmart coach. Let us practice this topic together: "${params.topic}". Whenever you are ready, tap the mic and start speaking in English!`
    : `Hello! I am your SpeakSmart AI English coach. How is your day going today, and what would you like to talk about?`;

  function init() {
    conversationHistory.push({
      sender: 'ai',
      text: initialGreeting
    });
    setTimeout(() => {
      speakAiResponse(initialGreeting);
    }, 350);
    renderDom();
  }

  function renderDom() {
    const hasUserSpoken = conversationHistory.some(m => m.sender === 'user');
    const isSlow = voiceRate <= 0.85;

    container.innerHTML = `
      <div class="coach-header-bar">
        <div style="display: flex; align-items: center; gap: var(--space-2);">
          <button id="back-home-btn" class="btn btn-outline btn-sm">
            <span class="flip-rtl">${ICONS.arrowLeft}</span>
            <span>${i18n.t('nav.home', 'Home')}</span>
          </button>
          <span style="font-weight: 700; color: var(--color-navy); display: inline-flex; align-items: center; gap: 6px;">
            <span style="color: var(--color-green);">${ICONS.mic}</span>
            <span>${i18n.t('coach.englishTitle', '1-on-1 AI Voice Coach (English)')}</span>
          </span>
        </div>
        <div style="display: flex; gap: 6px; align-items: center;">
          <button id="toggle-speed-btn" class="btn btn-outline btn-sm" title="Toggle voice speed">
            ${isSlow ? '0.8x Slow' : '0.95x Normal'}
          </button>
          <button id="toggle-mute-btn" class="btn btn-outline btn-sm" title="${speech.isMuted ? 'Unmute' : 'Mute'}">
            ${speech.isMuted ? ICONS.speakerMute : ICONS.speaker}
          </button>
          <button id="end-call-btn" class="btn btn-outline btn-sm" style="color: var(--color-danger); border-color: #f3c4c4;">
            ${i18n.t('coach.endCall', 'End Session')}
          </button>
        </div>
      </div>

      ${lastError ? `
        <div class="alert-banner alert-danger" style="justify-content: space-between; align-items: center;">
          <div style="display: flex; align-items: flex-start; gap: 8px;">
            <span style="flex-shrink: 0; margin-top: 2px;">${ICONS.alert}</span>
            <div>
              <strong>AI is unavailable, try again.</strong>
              <div style="font-size: var(--text-xs); margin-top: 2px;">${lastError}</div>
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
            <span>${msg.text}</span>
            ${msg.sender === 'ai' ? `
              <button class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(msg.text)}" title="Listen again">
                ${ICONS.speaker}
              </button>
            ` : ''}
          </div>
        `).join('')}

        ${!hasUserSpoken ? `
          <div style="padding: var(--space-2) 0;">
            <div style="font-size: var(--text-xs); font-weight: 700; color: var(--color-text-muted); text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: var(--space-2);">
              Need an icebreaker? Tap any starter:
            </div>
            <div class="starter-chips-row">
              ${starterTopics.map(t => `<button class="starter-chip topic-starter-btn" data-text="${t}">${t}</button>`).join('')}
            </div>
          </div>
        ` : ''}

        ${currentFeedback ? `
          <div class="feedback-box">
            <div class="feedback-header">
              <span style="font-weight: 700; font-size: var(--text-sm); color: var(--color-navy); display: inline-flex; align-items: center; gap: 6px;">
                ${ICONS.lightbulb}
                <span>${i18n.t('coach.feedbackTitle', 'Coach Feedback & Corrections')}</span>
              </span>
              <span class="badge badge-green">${nativeMeta.nativeName} Tips</span>
            </div>

            <div class="feedback-grid">
              <div class="feedback-item">
                <div class="feedback-icon-box icon-correction">${ICONS.target}</div>
                <div class="feedback-body">
                  <div class="feedback-label" style="color: #b91c1c;">${i18n.t('coach.correction', 'Grammar Correction')}</div>
                  <div class="feedback-content">${currentFeedback.correction}</div>
                </div>
              </div>

              <div class="feedback-item">
                <div class="feedback-icon-box icon-pronunciation">${ICONS.speaker}</div>
                <div class="feedback-body">
                  <div class="feedback-label" style="color: #0369a1;">${i18n.t('coach.pronunciation', 'Pronunciation Tip')}</div>
                  <div class="feedback-content">${currentFeedback.pronunciationTip}</div>
                </div>
              </div>

              <div class="feedback-item">
                <div class="feedback-icon-box icon-better">${ICONS.sparkle}</div>
                <div class="feedback-body">
                  <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px;">
                    <div class="feedback-label" style="color: var(--color-green-hover);">${i18n.t('coach.betterSentence', 'Better Way to Say This')}</div>
                    <button class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(currentFeedback.betterSentence)}" title="Listen to better sentence">
                      ${ICONS.speaker}
                    </button>
                  </div>
                  <div class="feedback-content" style="font-style: italic;">"${currentFeedback.betterSentence}"</div>
                </div>
              </div>

              ${currentFeedback.vocabWord ? `
                <div class="feedback-item">
                  <div class="feedback-icon-box icon-vocab">${ICONS.book}</div>
                  <div class="feedback-body">
                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px;">
                      <div class="feedback-label" style="color: #9c6504;">${i18n.t('coach.savedWord', 'New Word Saved')}</div>
                      <button class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(currentFeedback.vocabWord.word)}" title="Listen to word">
                        ${ICONS.speaker}
                      </button>
                    </div>
                    <div style="display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap; margin-block: 3px;">
                      <span class="vocab-chip">${currentFeedback.vocabWord.word}</span>
                      <span style="font-size: var(--text-sm); font-weight: 600; color: var(--color-green-hover);">
                        ${currentFeedback.vocabWord.nativeMeaning}
                      </span>
                    </div>
                    <div style="font-size: var(--text-xs); color: var(--color-text-muted);">
                      ${currentFeedback.vocabWord.meaning} &bull; <em>"${currentFeedback.vocabWord.example}"</em>
                    </div>
                  </div>
                </div>
              ` : ''}
            </div>
          </div>
        ` : ''}
      </div>

      <div class="mic-control-center">
        <div class="audio-waveform ${isListening || isAiSpeaking || isProcessing ? 'active' : ''}">
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
        </div>

        <div class="mic-btn-pulse-wrap">
          <button id="mic-toggle-btn" class="mic-btn-main ${isListening ? 'listening' : ''}" title="Tap to Speak" ${isProcessing ? 'disabled' : ''}>
            ${isListening ? ICONS.stop : ICONS.micLarge}
          </button>
          <div class="pulse-ring"></div>
        </div>

        <div id="mic-status-label" style="font-weight: 600; font-size: var(--text-sm); color: var(--color-navy); text-align: center;">
          ${isProcessing
            ? i18n.t('coach.statusProcessing', 'AI Coach is thinking...')
            : (isListening
                ? i18n.t('coach.statusListening', 'Listening... Speak clearly into your mic')
                : (isAiSpeaking ? i18n.t('coach.statusSpeaking', 'AI Coach is speaking...') : i18n.t('coach.statusIdle', 'Tap the mic and speak in English...')))}
        </div>
      </div>

      <div class="chat-input-bar">
        <input
          type="text"
          id="chat-text-input"
          class="chat-text-input"
          placeholder="${i18n.t('coach.typePlaceholder', 'Or type your message here in English...')}"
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
    container.querySelector('#back-home-btn').addEventListener('click', endSession);
    container.querySelector('#end-call-btn').addEventListener('click', endSession);

    container.querySelector('#toggle-speed-btn').addEventListener('click', () => {
      voiceRate = voiceRate <= 0.85 ? 0.95 : 0.8;
      storage.update(d => { d.settings.speechRate = voiceRate; });
      renderDom();
    });

    container.querySelector('#toggle-mute-btn').addEventListener('click', () => {
      speech.setMuted(!speech.isMuted);
      renderDom();
    });

    const retryBtn = container.querySelector('#retry-ai-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        if (lastFailedMessage) {
          const msg = lastFailedMessage;
          lastError = null;
          lastFailedMessage = null;
          requestAiReply(msg);
        }
      });
    }

    const profileBtn = container.querySelector('#open-profile-key-btn');
    if (profileBtn) {
      profileBtn.addEventListener('click', () => {
        speech.stopSpeaking();
        router.navigate('profile');
      });
    }

    container.querySelectorAll('.topic-starter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        handleUserMessage(btn.dataset.text);
      });
    });

    container.querySelectorAll('.replay-speech-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const text = decodeURIComponent(btn.dataset.text);
        speakAiResponse(text);
      });
    });

    const micBtn = container.querySelector('#mic-toggle-btn');
    if (micBtn) {
      micBtn.addEventListener('click', toggleListening);
    }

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

  function toggleListening() {
    if (isListening) {
      speech.stopListening();
      isListening = false;
      renderDom();
    } else {
      speech.stopSpeaking();
      lastError = null;
      turnStartTime = Date.now();
      speech.startListening({
        lang: 'en-IN',
        onStart: () => {
          isListening = true;
          renderDom();
        },
        onInterim: (interim) => {
          const status = container.querySelector('#mic-status-label');
          if (status) status.innerText = `"${interim}..."`;
        },
        onResult: (finalText) => {
          isListening = false;
          if (turnStartTime) {
            const spokenSecs = (Date.now() - turnStartTime) / 1000;
            storage.addSpokenSeconds(spokenSecs);
          }
          handleUserMessage(finalText);
        },
        onError: (err) => {
          isListening = false;
          lastError = err.message || i18n.t('errors.micDenied', 'Microphone access issue.');
          renderDom();
        },
        onEnd: () => {
          isListening = false;
          renderDom();
        }
      });
    }
  }

  async function handleUserMessage(message) {
    lastError = null;
    lastFailedMessage = null;
    conversationHistory.push({
      sender: 'user',
      text: message
    });
    await requestAiReply(message);
  }

  async function requestAiReply(message) {
    isProcessing = true;
    renderDom();

    try {
      const aiResponse = await ai.coachEnglishTurn({
        userMessage: message,
        history: conversationHistory,
        nativeLanguage: nativeMeta.name,
        level: userLevel
      });

      if (!aiResponse || !aiResponse.reply) {
        throw new Error('AI returned an invalid response.');
      }

      conversationHistory.push({
        sender: 'ai',
        text: aiResponse.reply
      });

      currentFeedback = aiResponse.feedback;

      if (currentFeedback?.vocabWord?.word) {
        storage.addVocabularyWord({
          word: currentFeedback.vocabWord.word,
          meaning: currentFeedback.vocabWord.meaning,
          nativeMeaning: currentFeedback.vocabWord.nativeMeaning,
          example: currentFeedback.vocabWord.example
        });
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
      speakAiResponse(aiResponse.reply);
    } catch (err) {
      console.error('AI Turn error:', err);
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
        if (statusLabel) statusLabel.innerText = i18n.t('coach.statusIdle', 'Tap the mic and speak in English...');
      },
      onError: () => {
        isAiSpeaking = false;
      }
    });
  }

  function scrollChatToBottom() {
    const stream = container.querySelector('#messages-stream');
    if (stream) {
      stream.scrollTop = stream.scrollHeight;
    }
  }

  function endSession() {
    speech.stopSpeaking();
    speech.stopListening();
    router.navigate('home');
  }

  init();
  return container;
}
