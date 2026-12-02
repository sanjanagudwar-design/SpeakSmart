/**
 * SpeakSmart - Learning Tracker & Daily Tasks View
 * Preset and custom tasks, streak records, minutes spoken, and saved vocabulary vault.
 */

import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';
import { ICONS } from '../icons.js';

export function renderTracker(router) {
  const container = document.createElement('div');
  container.className = 'coach-view-container view-enter';

  let currentTab = 'tasks'; // 'tasks', 'vocab', 'mistakes'
  let vocabSearch = '';

  function renderDom() {
    const data = storage.get();
    const stats = data.stats;
    const tasks = data.tasks;
    const vocabulary = data.vocabulary;
    const mistakes = data.mistakes;

    const filteredVocab = vocabulary.filter(v =>
      v.word.toLowerCase().includes(vocabSearch.toLowerCase()) ||
      (v.nativeMeaning || '').toLowerCase().includes(vocabSearch.toLowerCase())
    );

    container.innerHTML = `
      <div class="coach-header-bar" style="border-bottom: none; margin-bottom: var(--space-2);">
        <button id="back-home-btn" class="btn btn-outline btn-sm">
          <span class="flip-rtl">${ICONS.arrowLeft}</span>
          <span>${i18n.t('nav.home', 'Home')}</span>
        </button>
        <span class="badge badge-amber">${ICONS.flame} ${stats.streak} ${i18n.t('tracker.streak', 'Day Streak')}</span>
      </div>

      <h1 class="serif-heading" style="margin-bottom: var(--space-5);">
        ${i18n.t('tracker.title', 'Learning Tracker & Daily Tasks')}
      </h1>

      <div class="tracker-stats-grid">
        <div class="stat-metric-card">
          <div class="icon-pill icon-pill-amber" style="width: 52px; height: 52px;">${ICONS.flame}</div>
          <div>
            <div class="stat-metric-val">${stats.streak}</div>
            <div style="font-size: var(--text-xs); color: var(--color-text-muted); font-weight: 600;">
              ${i18n.t('tracker.streak', 'Day Streak')}
            </div>
          </div>
        </div>

        <div class="stat-metric-card">
          <div class="icon-pill icon-pill-green" style="width: 52px; height: 52px;">${ICONS.clock}</div>
          <div>
            <div class="stat-metric-val">${stats.minutesSpoken}</div>
            <div style="font-size: var(--text-xs); color: var(--color-text-muted); font-weight: 600;">
              ${i18n.t('tracker.minutesSpoken', 'Minutes Spoken')}
            </div>
          </div>
        </div>

        <div class="stat-metric-card">
          <div class="icon-pill icon-pill-navy" style="width: 52px; height: 52px;">${ICONS.book}</div>
          <div>
            <div class="stat-metric-val">${vocabulary.length}</div>
            <div style="font-size: var(--text-xs); color: var(--color-text-muted); font-weight: 600;">
              ${i18n.t('tracker.wordsLearned', 'Words Saved')}
            </div>
          </div>
        </div>
      </div>

      <!-- Tabs -->
      <div style="display: flex; gap: 6px; flex-wrap: wrap; border-bottom: 1px solid var(--color-card-border); padding-bottom: var(--space-3); margin-bottom: var(--space-5);">
        <button id="tab-tasks-btn" class="btn btn-sm ${currentTab === 'tasks' ? 'btn-primary' : 'btn-outline'}">
          ${ICONS.check}
          <span>Daily Tasks (${tasks.filter(t => t.completed).length}/${tasks.length})</span>
        </button>
        <button id="tab-vocab-btn" class="btn btn-sm ${currentTab === 'vocab' ? 'btn-primary' : 'btn-outline'}">
          ${ICONS.book}
          <span>Vocabulary Vault (${vocabulary.length})</span>
        </button>
        <button id="tab-mistakes-btn" class="btn btn-sm ${currentTab === 'mistakes' ? 'btn-primary' : 'btn-outline'}">
          ${ICONS.target}
          <span>Recent Fixes (${mistakes.length})</span>
        </button>
      </div>

      ${currentTab === 'tasks' ? `
        <div class="card" style="margin-bottom: var(--space-6);">
          <h3 style="margin-bottom: var(--space-4); color: var(--color-navy);">
            ${i18n.t('tracker.dailyTasks', 'Daily Speaking Tasks')}
          </h3>

          <div style="display: flex; flex-direction: column; gap: var(--space-2);">
            ${tasks.map(task => `
              <div class="task-item ${task.completed ? 'completed' : ''}">
                <label style="display: flex; align-items: center; gap: var(--space-3); cursor: pointer; flex: 1;">
                  <input
                    type="checkbox"
                    class="task-checkbox"
                    data-id="${task.id}"
                    ${task.completed ? 'checked' : ''}
                    style="width: 20px; height: 20px; accent-color: var(--color-green); cursor: pointer;"
                  />
                  <div>
                    <span class="task-title-text" style="font-weight: 600; color: var(--color-navy);">${task.title}</span>
                    ${task.target > 1 ? `
                      <div style="font-size: var(--text-xs); color: var(--color-text-muted);">
                        Progress: ${task.current} / ${task.target}
                      </div>
                    ` : ''}
                  </div>
                </label>
                ${task.isCustom ? `
                  <button class="btn btn-ghost btn-sm delete-task-btn" data-id="${task.id}" style="color: var(--color-danger);" title="Delete task">
                    ${ICONS.trash}
                  </button>
                ` : ''}
              </div>
            `).join('')}
          </div>

          <form class="custom-task-form" id="custom-task-form">
            <input
              type="text"
              id="new-task-title"
              class="chat-text-input"
              style="background: var(--color-bg); border: 1px solid var(--color-card-border); padding: var(--space-2) var(--space-3); border-radius: var(--radius-md);"
              placeholder="${i18n.t('tracker.taskName', 'Add custom task, e.g. Speak 5 mins with a friend...')}"
              required
            />
            <button type="submit" class="btn btn-primary btn-sm">
              + ${i18n.t('tracker.addTask', 'Add Task')}
            </button>
          </form>
        </div>
      ` : ''}

      ${currentTab === 'vocab' ? `
        <div class="card" style="margin-bottom: var(--space-6);">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: var(--space-3); margin-bottom: var(--space-4);">
            <h3>${i18n.t('tracker.vocabVault', 'Saved Vocabulary Vault')}</h3>
            <input
              type="text"
              id="vocab-search-input"
              class="chat-text-input"
              style="max-width: 260px; background: var(--color-bg); border: 1px solid var(--color-card-border); padding: var(--space-2) var(--space-3); border-radius: var(--radius-md);"
              placeholder="Search words..."
              value="${vocabSearch}"
            />
          </div>

          ${filteredVocab.length === 0 ? `
            <p style="text-align: center; padding: var(--space-6); color: var(--color-text-muted);">
              ${i18n.t('tracker.noVocab', 'No words saved yet. Practice with the AI coach to automatically save new vocabulary!')}
            </p>
          ` : `
            <div class="vocab-grid">
              ${filteredVocab.map(v => `
                <div class="vocab-card">
                  <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                    <div class="vocab-word">${v.word}</div>
                    <button class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(v.word)}" title="Hear pronunciation">
                      ${ICONS.speaker}
                    </button>
                  </div>
                  <div class="vocab-meaning">${v.meaning}</div>
                  <div class="vocab-native">${v.nativeMeaning}</div>
                  ${v.example ? `
                    <div style="font-size: var(--text-xs); color: var(--color-navy); margin-top: var(--space-2); font-style: italic;">
                      "${v.example}"
                    </div>
                  ` : ''}
                </div>
              `).join('')}
            </div>
          `}
        </div>
      ` : ''}

      ${currentTab === 'mistakes' ? `
        <div class="card" style="margin-bottom: var(--space-6);">
          <h3 style="margin-bottom: var(--space-4); color: var(--color-navy);">
            ${i18n.t('tracker.mistakesVault', 'Past Mistakes & Corrections')}
          </h3>

          ${mistakes.length === 0 ? `
            <p style="text-align: center; padding: var(--space-6); color: var(--color-text-muted);">
              No logged corrections yet. Practice with the AI Coach and helpful improvements will appear here!
            </p>
          ` : `
            <div style="display: flex; flex-direction: column; gap: var(--space-3);">
              ${mistakes.map(m => `
                <div style="padding: var(--space-4); background: var(--color-bg); border-radius: var(--radius-md); border-inline-start: 4px solid var(--color-green);">
                  <div style="font-size: var(--text-sm); color: #991b1b; text-decoration: line-through; margin-bottom: 2px;">
                    "${m.original}"
                  </div>
                  <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: var(--space-2);">
                    <div style="font-size: var(--text-base); color: var(--color-green-hover); font-weight: 700;">
                      "${m.corrected}"
                    </div>
                    <button class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(m.corrected)}" title="Hear corrected sentence">
                      ${ICONS.speaker}
                    </button>
                  </div>
                  <div style="font-size: var(--text-xs); color: var(--color-navy);">
                    ${m.explanation}
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      ` : ''}
    `;

    attachEvents();
  }

  function attachEvents() {
    container.querySelector('#back-home-btn').addEventListener('click', () => router.navigate('home'));

    container.querySelector('#tab-tasks-btn').addEventListener('click', () => { currentTab = 'tasks'; renderDom(); });
    container.querySelector('#tab-vocab-btn').addEventListener('click', () => { currentTab = 'vocab'; renderDom(); });
    container.querySelector('#tab-mistakes-btn').addEventListener('click', () => { currentTab = 'mistakes'; renderDom(); });

    container.querySelectorAll('.task-checkbox').forEach(cb => {
      cb.addEventListener('change', () => {
        storage.toggleTask(cb.dataset.id);
        renderDom();
      });
    });

    container.querySelectorAll('.delete-task-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        storage.deleteTask(btn.dataset.id);
        renderDom();
      });
    });

    const form = container.querySelector('#custom-task-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = container.querySelector('#new-task-title');
        const title = input.value.trim();
        if (title) {
          storage.addCustomTask(title, 1);
          renderDom();
        }
      });
    }

    const searchInput = container.querySelector('#vocab-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        vocabSearch = e.target.value;
        const data = storage.get();
        const filtered = data.vocabulary.filter(v =>
          v.word.toLowerCase().includes(vocabSearch.toLowerCase()) ||
          (v.nativeMeaning || '').toLowerCase().includes(vocabSearch.toLowerCase())
        );
        const grid = container.querySelector('.vocab-grid');
        if (grid) {
          grid.innerHTML = filtered.map(v => `
            <div class="vocab-card">
              <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                <div class="vocab-word">${v.word}</div>
                <button class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(v.word)}">${ICONS.speaker}</button>
              </div>
              <div class="vocab-meaning">${v.meaning}</div>
              <div class="vocab-native">${v.nativeMeaning}</div>
            </div>
          `).join('');
          attachSpeechButtons();
        }
      });
    }

    attachSpeechButtons();
  }

  function attachSpeechButtons() {
    container.querySelectorAll('.replay-speech-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        speech.speak(decodeURIComponent(btn.dataset.text), { lang: 'en-IN' });
      });
    });
  }

  renderDom();
  return container;
}
