/**
 * SpeakSmart - Bilingual AI Voice Coach View
 * Feature: The AI speaks English and explains in the user's native language.
 * If the user speaks or types in their native language, show the English translation and speak it.
 */

import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';
import { ai } from '../ai.js';

export function renderCoachBilingual(router) {
  const container = document.createElement('div');
  container.className = 'coach-view-container';

  let isListening = false;
  let isAiSpeaking = false;
  let conversationHistory = [];
  let currentFeedback = null;
  let inputMode = 'native'; // 'native' or 'en'
  let turnStartTime = 0;

  const data = storage.get();
  const nativeLang = data.profile.nativeLanguage || 'hi';
  const nativeMeta = i18n.getLanguageMeta(nativeLang);
  const userLevel = data.profile.level || 'Basic';

  const initialGreeting = `Hello! I am your bilingual English coach. You can speak to me in English, ${nativeMeta.nativeName}, or mixed Hinglish. Whenever you get stuck, speak in your language and I will teach you the English phrase!`;

  function init() {
    conversationHistory.push({
      sender: 'ai',
      text: initialGreeting,
      nativeExplanation: `नमस्ते! मी/मी तुमचा द्विभाषिक कोच आहे. इंग्रजीत किंवा तुमच्या भाषेत बोला.`
    });
    setTimeout(() => {
      speakAiResponse(initialGreeting);
    }, 400);
    renderDom();
  }

  function renderDom() {
    container.innerHTML = `
      <!-- Top Session Header -->
      <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: var(--space-3); border-bottom: 1px solid var(--color-card-border); margin-bottom: var(--space-2);">
        <div>
          <button id="back-home-btn" class="btn btn-outline btn-sm">← ${i18n.t('nav.home', 'Home')}</button>
          <span style="font-weight: 700; margin-inline-start: var(--space-3); color: var(--color-navy);">
            🗣️ ${i18n.t('coach.bilingualTitle', 'Bilingual AI Voice Coach')}
          </span>
        </div>
        <div style="display: flex; gap: var(--space-2); align-items: center;">
          <span class="badge badge-green">${nativeMeta.nativeName} + English</span>
          <button id="end-call-btn" class="btn btn-outline btn-sm" style="color: var(--color-danger); border-color: #fca5a5;">
            ${i18n.t('coach.endCall', 'End Session')}
          </button>
        </div>
      </div>

      <!-- Input Language Selector Chip -->
      <div style="display: flex; gap: var(--space-2); align-items: center; justify-content: center; margin-block: var(--space-2);">
        <span style="font-size: var(--text-xs); color: var(--color-text-muted); font-weight: 600;">Speaking Language:</span>
        <button id="mode-native-btn" class="btn btn-sm ${inputMode === 'native' ? 'btn-primary' : 'btn-outline'}">
          ${nativeMeta.nativeName} (${nativeMeta.name})
        </button>
        <button id="mode-en-btn" class="btn btn-sm ${inputMode === 'en' ? 'btn-primary' : 'btn-outline'}">
          English
        </button>
      </div>

      <!-- Live Error / Alert Banner -->
      <div id="coach-alert-zone"></div>

      <!-- Messages Stream -->
      <div class="chat-messages-stream" id="messages-stream">
        ${conversationHistory.map(msg => `
          <div class="chat-bubble ${msg.sender === 'ai' ? 'chat-bubble-ai' : 'chat-bubble-user'}">
            <div>${msg.text}</div>

            ${msg.userTranslation ? `
              <div class="native-trans-chip">
                <strong>🇬🇧 ${i18n.t('coach.translation', 'English Translation')}:</strong> "${msg.userTranslation}"
                <button class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(msg.userTranslation)}" title="Listen in English">
                  🔊
                </button>
              </div>
            ` : ''}

            ${msg.nativeExplanation ? `
              <div style="font-size: var(--text-sm); color: var(--color-navy); margin-top: var(--space-2); padding-top: var(--space-2); border-top: 1px dashed var(--color-card-border);">
                <strong>🇮🇳 ${i18n.t('coach.nativeExplanation', 'Native Explanation')}:</strong> ${msg.nativeExplanation}
              </div>
            ` : ''}

            ${msg.sender === 'ai' ? `
              <button class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(msg.text)}" title="Listen again">
                🔊
              </button>
            ` : ''}
          </div>
        `).join('')}

        <!-- Latest Structured Feedback -->
        ${currentFeedback ? `
          <div class="feedback-box">
            <div class="feedback-header">
              <span style="font-weight: 700; font-size: var(--text-sm); color: var(--color-navy);">
                💡 ${i18n.t('coach.feedbackTitle', 'Coach Feedback & Corrections')}
              </span>
              <span class="badge badge-green">Bilingual Tip</span>
            </div>

            <!-- Correction -->
            <div class="feedback-item">
              <div class="feedback-icon-box icon-correction">🎯</div>
              <div class="feedback-body">
                <div class="feedback-label" style="color: #b91c1c;">${i18n.t('coach.correction', 'Grammar Correction')}</div>
                <div class="feedback-content">${currentFeedback.correction}</div>
              </div>
            </div>

            <!-- Pronunciation -->
            <div class="feedback-item">
              <div class="feedback-icon-box icon-pronunciation">🗣️</div>
              <div class="feedback-body">
                <div class="feedback-label" style="color: #0369a1;">${i18n.t('coach.pronunciation', 'Pronunciation Tip')}</div>
                <div class="feedback-content">${currentFeedback.pronunciationTip}</div>
              </div>
            </div>

            <!-- Better sentence -->
            <div class="feedback-item">
              <div class="feedback-icon-box icon-better">✨</div>
              <div class="feedback-body">
                <div class="feedback-label" style="color: #15803d;">${i18n.t('coach.betterSentence', 'Better Way to Say This')}</div>
                <div class="feedback-content" style="font-style: italic;">"${currentFeedback.betterSentence}"</div>
              </div>
            </div>

            <!-- Saved vocab -->
            ${currentFeedback.vocabWord ? `
              <div class="feedback-item">
                <div class="feedback-icon-box icon-vocab">📚</div>
                <div class="feedback-body">
                  <div class="feedback-label" style="color: #b45309;">${i18n.t('coach.savedWord', 'New Word Saved')}</div>
                  <div style="display: flex; align-items: center; gap: var(--space-2); margin-block: 2px;">
                    <span class="vocab-chip">${currentFeedback.vocabWord.word}</span>
                    <span style="font-size: var(--text-sm); font-weight: 600; color: var(--color-green);">
                      (${currentFeedback.vocabWord.nativeMeaning})
                    </span>
                  </div>
                  <div style="font-size: var(--text-xs); color: var(--color-text-muted);">
                    ${currentFeedback.vocabWord.meaning} - <em>"${currentFeedback.vocabWord.example}"</em>
                  </div>
                </div>
              </div>
            ` : ''}
          </div>
        ` : ''}
      </div>

      <!-- Voice Interaction Center -->
      <div class="mic-control-center">
        <div class="audio-waveform ${isListening || isAiSpeaking ? 'active' : ''}">
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
          <div class="wave-bar"></div>
        </div>

        <div class="mic-btn-pulse-wrap">
          <button id="mic-toggle-btn" class="mic-btn-main ${isListening ? 'listening' : ''}" title="Tap to Speak">
            ${isListening ? '⏹️' : '🎙️'}
          </button>
          <div class="pulse-ring"></div>
        </div>

        <div id="mic-status-label" style="font-weight: 600; font-size: var(--text-sm); color: var(--color-navy); text-align: center;">
          ${isListening 
            ? i18n.t('coach.statusListening', 'Listening... Speak clearly into your mic') 
            : (isAiSpeaking ? i18n.t('coach.statusSpeaking', 'AI Coach is speaking...') : `Tap mic to speak in ${inputMode === 'native' ? nativeMeta.nativeName : 'English'}`)}
        </div>
      </div>

      <!-- Typed Input Bar -->
      <div class="chat-input-bar">
        <input 
          type="text" 
          id="chat-text-input" 
          class="chat-text-input" 
          placeholder="${i18n.t('coach.bilingualTypePlaceholder', 'Type in English or your native language...')}"
        />
        <button id="send-text-btn" class="btn btn-primary btn-sm">
          ${i18n.t('coach.send', 'Send')}
        </button>
      </div>
    `;

    attachEvents();
    scrollChatToBottom();
  }

  function attachEvents() {
    container.querySelector('#back-home-btn').addEventListener('click', endSession);
    container.querySelector('#end-call-btn').addEventListener('click', endSession);

    // Language toggle chips
    container.querySelector('#mode-native-btn').addEventListener('click', () => {
      inputMode = 'native';
      renderDom();
    });
    container.querySelector('#mode-en-btn').addEventListener('click', () => {
      inputMode = 'en';
      renderDom();
    });

    // Replay speech
    container.querySelectorAll('.replay-speech-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const text = decodeURIComponent(btn.dataset.text);
        speakAiResponse(text);
      });
    });

    // Mic toggle
    const micBtn = container.querySelector('#mic-toggle-btn');
    if (micBtn) {
      micBtn.addEventListener('click', toggleListening);
    }

    // Typed input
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
      turnStartTime = Date.now();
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
          isListening = false;
          if (turnStartTime) {
            const spokenSecs = (Date.now() - turnStartTime) / 1000;
            storage.addSpokenSeconds(spokenSecs);
          }
          handleUserMessage(finalText);
        },
        onError: (err) => {
          isListening = false;
          showAlert(err.message || i18n.t('errors.micDenied', 'Microphone issue.'));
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
    const userMsgObj = {
      sender: 'user',
      text: message,
      userTranslation: null
    };
    conversationHistory.push(userMsgObj);
    renderDom();

    const statusLabel = container.querySelector('#mic-status-label');
    if (statusLabel) {
      statusLabel.innerText = i18n.t('coach.statusProcessing', 'AI Coach is thinking...');
    }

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

      // If user spoke in native/Hinglish, attach English translation to user bubble
      if (aiResponse.userTranslation) {
        userMsgObj.userTranslation = aiResponse.userTranslation;
      }

      conversationHistory.push({
        sender: 'ai',
        text: aiResponse.reply,
        nativeExplanation: aiResponse.nativeExplanation
      });

      currentFeedback = aiResponse.feedback;

      // Save vocabulary
      if (currentFeedback?.vocabWord?.word) {
        storage.addVocabularyWord({
          word: currentFeedback.vocabWord.word,
          meaning: currentFeedback.vocabWord.meaning,
          nativeMeaning: currentFeedback.vocabWord.nativeMeaning,
          example: currentFeedback.vocabWord.example
        });
      }

      // Log correction
      if (currentFeedback?.correction && currentFeedback.betterSentence) {
        storage.logMistake({
          original: message,
          corrected: currentFeedback.betterSentence,
          explanation: currentFeedback.correction
        });
      }

      renderDom();

      // Speak response in English
      speakAiResponse(aiResponse.reply);
    } catch (err) {
      console.error('Bilingual AI Turn error:', err);
      showAlert(err.message || i18n.t('errors.aiUnavailable', 'AI service is currently unavailable. Please try again.'));
      renderDom();
    }
  }

  function speakAiResponse(text) {
    isAiSpeaking = true;
    speech.speak(text, {
      lang: 'en-IN',
      rate: 0.95,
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

  function showAlert(msg) {
    const alertZone = container.querySelector('#coach-alert-zone');
    if (alertZone) {
      alertZone.innerHTML = `
        <div class="alert-banner alert-danger">
          <span>⚠️</span>
          <div>${msg}</div>
        </div>
      `;
    }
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
