/**
 * SpeakSmart - Versioned Local Storage Manager
 * All app data persists under a unified schema without external logins.
 */

import { APP_CONFIG } from './config.js';

const DEFAULT_STATE = {
  version: 1,
  profile: {
    nativeLanguage: 'en', // Starts in clean English until user picks native language in Step 3
    languageSelected: false,
    uiInEnglish: false,
    level: null, // Beginner, Basic, Intermediate
    levelTestScore: null,
    levelTestCompleted: false,
    hasSeenIntro: false
  },
  stats: {
    minutesSpoken: 0,
    wordsLearned: 0,
    streak: 1,
    lastActiveDate: new Date().toISOString().split('T')[0]
  },
  tasks: [
    { id: 'task-voice-5', title: '5 mins AI Voice Conversation', target: 5, current: 0, completed: false, isCustom: false },
    { id: 'task-words-3', title: 'Save 3 new vocabulary words', target: 3, current: 0, completed: false, isCustom: false },
    { id: 'task-pronounce-1', title: 'Practice 1 pronunciation sentence', target: 1, current: 0, completed: false, isCustom: false }
  ],
  vocabulary: [
    {
      id: 'v1',
      word: 'Articulate',
      meaning: 'Expressing ideas clearly and fluently in speech',
      nativeMeaning: 'स्पष्ट आणि प्रभावीपणे बोलणे / विचारों को स्पष्टता से व्यक्त करना',
      example: 'She gave an articulate response in the job interview.',
      dateAdded: new Date().toISOString()
    },
    {
      id: 'v2',
      word: 'Perseverance',
      meaning: 'Persistence in doing something despite difficulty',
      nativeMeaning: 'जिद्द, चिकाटी / लगन और निरंतर प्रयास',
      example: 'Consistent daily speaking practice requires perseverance.',
      dateAdded: new Date().toISOString()
    }
  ],
  mistakes: [],
  interviewHistory: [],
  settings: {
    speechRate: 0.95,
    autoPlayVoice: true,
    localApiKey: '' // optional client override for development
  }
};

class StorageManager {
  constructor() {
    this.key = APP_CONFIG.storageKey;
    this.data = this.load();
    this.checkStreak();
  }

  load() {
    try {
      const stored = localStorage.getItem(this.key);
      if (!stored) {
        this.save(DEFAULT_STATE);
        return JSON.parse(JSON.stringify(DEFAULT_STATE));
      }
      const parsed = JSON.parse(stored);
      // Merge with default in case new fields were added
      return { ...DEFAULT_STATE, ...parsed };
    } catch (e) {
      console.warn('Failed to parse localStorage, resetting to defaults', e);
      return JSON.parse(JSON.stringify(DEFAULT_STATE));
    }
  }

  save(data = this.data) {
    try {
      this.data = data;
      localStorage.setItem(this.key, JSON.stringify(data));
    } catch (e) {
      console.error('Failed to write to localStorage', e);
    }
  }

  get() {
    return this.data;
  }

  update(updater) {
    if (typeof updater === 'function') {
      updater(this.data);
    } else {
      this.data = { ...this.data, ...updater };
    }
    this.save();
    return this.data;
  }

  // Daily Streak Logic
  checkStreak() {
    const today = new Date().toISOString().split('T')[0];
    const lastActive = this.data.stats.lastActiveDate;

    if (!lastActive) {
      this.data.stats.lastActiveDate = today;
      this.data.stats.streak = 1;
      this.save();
      return;
    }

    if (lastActive === today) {
      return; // Already recorded today
    }

    const lastDate = new Date(lastActive);
    const currentDate = new Date(today);
    const diffTime = Math.abs(currentDate - lastDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      // Consecutive day!
      this.data.stats.streak += 1;
      this.data.stats.lastActiveDate = today;
      this.resetDailyTasks();
    } else if (diffDays > 1) {
      // Streak broken
      this.data.stats.streak = 1;
      this.data.stats.lastActiveDate = today;
      this.resetDailyTasks();
    }
    this.save();
  }

  resetDailyTasks() {
    this.data.tasks = this.data.tasks.map(t => ({
      ...t,
      current: 0,
      completed: false
    }));
  }

  addSpokenSeconds(seconds) {
    const additionalMins = +(seconds / 60).toFixed(1);
    this.data.stats.minutesSpoken = +(this.data.stats.minutesSpoken + additionalMins).toFixed(1);
    
    // Update daily voice task if present
    const voiceTask = this.data.tasks.find(t => t.id === 'task-voice-5');
    if (voiceTask) {
      voiceTask.current = Math.min(voiceTask.target, +(voiceTask.current + additionalMins).toFixed(1));
      if (voiceTask.current >= voiceTask.target) voiceTask.completed = true;
    }
    this.save();
  }

  addVocabularyWord(wordObj) {
    const exists = this.data.vocabulary.some(v => v.word.toLowerCase() === wordObj.word.toLowerCase());
    if (!exists) {
      this.data.vocabulary.unshift({
        id: 'vocab-' + Date.now(),
        dateAdded: new Date().toISOString(),
        ...wordObj
      });
      this.data.stats.wordsLearned = this.data.vocabulary.length;

      // Update words task
      const wordsTask = this.data.tasks.find(t => t.id === 'task-words-3');
      if (wordsTask) {
        wordsTask.current += 1;
        if (wordsTask.current >= wordsTask.target) wordsTask.completed = true;
      }
      this.save();
    }
  }

  logMistake(mistakeObj) {
    this.data.mistakes.unshift({
      id: 'mistake-' + Date.now(),
      dateAdded: new Date().toISOString(),
      ...mistakeObj
    });
    // Keep max 50 recent mistakes
    if (this.data.mistakes.length > 50) {
      this.data.mistakes.pop();
    }
    this.save();
  }

  addCustomTask(title, target = 1) {
    this.data.tasks.push({
      id: 'custom-' + Date.now(),
      title,
      target,
      current: 0,
      completed: false,
      isCustom: true
    });
    this.save();
  }

  toggleTask(taskId) {
    const task = this.data.tasks.find(t => t.id === taskId);
    if (task) {
      task.completed = !task.completed;
      task.current = task.completed ? task.target : 0;
      this.save();
    }
  }

  deleteTask(taskId) {
    this.data.tasks = this.data.tasks.filter(t => t.id !== taskId);
    this.save();
  }

  markPronunciationPracticed() {
    const task = this.data.tasks.find(t => t.id === 'task-pronounce-1');
    if (task && !task.completed) {
      task.current = Math.min(task.target, task.current + 1);
      if (task.current >= task.target) task.completed = true;
      this.save();
    }
  }
}

export const storage = new StorageManager();
