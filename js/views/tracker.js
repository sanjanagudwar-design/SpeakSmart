/**
 * SpeakSmart - Learning Tracker & Daily Tasks View
 * Preset and custom tasks, streak records, minutes spoken, and saved vocabulary vault.
 */

import { storage } from '../storage.js';
import { i18n } from '../i18n.js';
import { speech } from '../speech.js';

export function renderTracker(router) {
  const container = document.createElement('div');
  container.className = 'coach-view-container';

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
      v.nativeMeaning.toLowerCase().includes(vocabSearch.toLowerCase())
    );

    container.innerHTML = `
      <!-- Header -->
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-4);">
        <button id="back-home-btn" class="btn btn-outline btn-sm">← ${i18n.t('nav.home', 'Home')}</button>
        <span class="badge badge-amber">🔥 ${stats.streak} ${i18n.t('tracker.streak', 'Day Streak')}</span>
      </div>

      <h1 class="serif-heading" style="margin-bottom: var(--space-6);">
        ${i18n.t('tracker.title', 'Learning Tracker & Daily Tasks')}
      </h1>

      <!-- Top Stats Grid -->
      <div class="tracker-stats-grid">
        <div class="stat-metric-card">
          <div class="stat-metric-icon">🔥</div>
          <div>
            <div class="stat-metric-val">${stats.streak}</div>
            <div style="font-size: var(--text-xs); color: var(--color-text-muted); font-weight: 600;">
              ${i18n.t('tracker.streak', 'Day Streak')}
            </div>
          </div>
        </div>

        <div class="stat-metric-card">
          <div class="stat-metric-icon">⏱️</div>
          <div>
            <div class="stat-metric-val">${stats.minutesSpoken}</div>
            <div style="font-size: var(--text-xs); color: var(--color-text-muted); font-weight: 600;">
              ${i18n.t('tracker.minutesSpoken', 'Minutes Spoken')}
            </div>
          </div>
        </div>

        <div class="stat-metric-card">
          <div class="stat-metric-icon">📚</div>
          <div>
            <div class="stat-metric-val">${vocabulary.length}</div>
            <div style="font-size: var(--text-xs); color: var(--color-text-muted); font-weight: 600;">
              ${i18n.t('tracker.wordsLearned', 'Words Saved')}
            </div>
          </div>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <div style="display: flex; gap: var(--space-2); border-bottom: 2px solid var(--color-card-border); margin-bottom: var(--space-6);">
        <button id="tab-tasks-btn" class="btn btn-sm ${currentTab === 'tasks' ? 'btn-primary' : 'btn-outline'}" style="border-radius: var(--radius-sm) var(--radius-sm) 0 0;">
          ✅ Daily Tasks (${tasks.filter(t => t.completed).length}/${tasks.length})
        </button>
        <button id="tab-vocab-btn" class="btn btn-sm ${currentTab === 'vocab' ? 'btn-primary' : 'btn-outline'}" style="border-radius: var(--radius-sm) var(--radius-sm) 0 0;">
          📖 Vocabulary Vault (${vocabulary.length})
        </button>
        <button id="tab-mistakes-btn" class="btn btn-sm ${currentTab === 'mistakes' ? 'btn-primary' : 'btn-outline'}" style="border-radius: var(--radius-sm) var(--radius-sm) 0 0;">
          🎯 Mistake Log (${mistakes.length})
        </button>
      </div>

      <!-- Tab 1: Daily Tasks -->
      ${currentTab === 'tasks' ? `
        <div class="card" style="margin-bottom: var(--space-6);">
          <h3 style="margin-bottom: var(--space-4); color: var(--color-navy);">
            ${i18n.t('tracker.dailyTasks', 'Daily Speaking Tasks')}
          </h3>

          <div style="display: flex; flex-direction: column; gap: var(--space-2);">
            ${tasks.map(task => `
              <div class="task-item ${task.completed ? 'completed' : ''}">
                <div style="display: flex; align-items: center; gap: var(--space-3);">
                  <input 
                    type="checkbox" 
                    class="task-checkbox" 
                    data-id="${task.id}" 
                    ${task.completed ? 'checked' : ''} 
                    style="width: 20px; height: 20px; cursor: pointer;"
                  />
                  <div>
                    <strong style="color: var(--color-navy);">${task.title}</strong>
                    ${task.target > 1 ? `
                      <div style="font-size: var(--text-xs); color: var(--color-text-muted);">
                        Progress: ${task.current} / ${task.target}
                      </div>
                    ` : ''}
                  </div>
                </div>
                ${task.isCustom ? `
                  <button class="delete-task-btn" data-id="${task.id}" style="border: none; background: transparent; cursor: pointer; color: var(--color-danger); font-size: 1.125rem;">
                    ✕
                  </button>
                ` : ''}
              </div>
            `).join('')}
          </div>

          <!-- Add Custom Task Form -->
          <form class="custom-task-form" id="custom-task-form">
            <input 
              type="text" 
              id="new-task-title" 
              class="chat-text-input" 
              style="background: var(--color-bg); padding: var(--space-2) var(--space-3); border-radius: var(--radius-sm);" 
              placeholder="${i18n.t('tracker.taskName', 'Add custom task, e.g. Call friend in English...')}"
              required
            />
            <button type="submit" class="btn btn-primary btn-sm">
              + ${i18n.t('tracker.addTask', 'Add Task')}
            </button>
          </form>
        </div>
      ` : ''}

      <!-- Tab 2: Vocabulary Vault -->
      ${currentTab === 'vocab' ? `
        <div class="card" style="margin-bottom: var(--space-6);">
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: var(--space-3); margin-bottom: var(--space-4);">
            <h3>${i18n.t('tracker.vocabVault', 'Saved Vocabulary Vault')}</h3>
            <input 
              type="text" 
              id="vocab-search-input" 
              class="chat-text-input" 
              style="max-width: 260px; background: var(--color-bg); padding: var(--space-2); border-radius: var(--radius-sm);"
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
                      🔊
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

      <!-- Tab 3: Mistake Log -->
      ${currentTab === 'mistakes' ? `
        <div class="card" style="margin-bottom: var(--space-6);">
          <h3 style="margin-bottom: var(--space-4); color: var(--color-navy);">
            ${i18n.t('tracker.mistakesVault', 'Past Mistakes & Corrections')}
          </h3>

          ${mistakes.length === 0 ? `
            <p style="text-align: center; padding: var(--space-6); color: var(--color-text-muted);">
              No logged mistakes yet. When the AI Coach detects grammar corrections, they are recorded here for review!
            </p>
          ` : `
            <div style="display: flex; flex-direction: column; gap: var(--space-3);">
              ${mistakes.map(m => `
                <div style="padding: var(--space-4); background: var(--color-bg); border-radius: var(--radius-md); border-inline-start: 4px solid #b91c1c;">
                  <div style="font-size: var(--text-sm); color: #991b1b; text-decoration: line-through; margin-bottom: 2px;">
                    "${m.original}"
                  </div>
                  <div style="font-size: var(--text-base); color: var(--color-green); font-weight: 700; margin-bottom: var(--space-2);">
                    ✓ "${m.corrected}"
                  </div>
                  <div style="font-size: var(--text-xs); color: var(--color-navy);">
                    💡 ${m.explanation}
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

    // Tabs
    const tabTasks = container.querySelector('#tab-tasks-btn');
    const tabVocab = container.querySelector('#tab-vocab-btn');
    const tabMistakes = container.querySelector('#tab-mistakes-btn');

    if (tabTasks) tabTasks.addEventListener('click', () => { currentTab = 'tasks'; renderDom(); });
    if (tabVocab) tabVocab.addEventListener('click', () => { currentTab = 'vocab'; renderDom(); });
    if (tabMistakes) tabMistakes.addEventListener('click', () => { currentTab = 'mistakes'; renderDom(); });

    // Task toggles
    container.querySelectorAll('.task-checkbox').forEach(cb => {
      cb.addEventListener('change', () => {
        storage.toggleTask(cb.dataset.id);
        renderDom();
      });
    });

    // Delete custom task
    container.querySelectorAll('.delete-task-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        storage.deleteTask(btn.dataset.id);
        renderDom();
      });
    });

    // Add custom task form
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

    // Vocab search
    const searchInput = container.querySelector('#vocab-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        vocabSearch = e.target.value;
        const data = storage.get();
        const filtered = data.vocabulary.filter(v => 
          v.word.toLowerCase().includes(vocabSearch.toLowerCase()) ||
          v.nativeMeaning.toLowerCase().includes(vocabSearch.toLowerCase())
        );
        const grid = container.querySelector('.vocab-grid');
        if (grid) {
          grid.innerHTML = filtered.map(v => `
            <div class="vocab-card">
              <div style="display: flex; justify-content: space-between; align-items: flex-start;">
                <div class="vocab-word">${v.word}</div>
                <button class="chat-audio-btn replay-speech-btn" data-text="${encodeURIComponent(v.word)}">🔊</button>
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
