/**
 * SpeakSmart v2 - Versioned Local Storage Manager
 * Stores learner bridge language, level, daily streak, weekly active dates,
 * spoken minutes, daily tasks, vocabulary deck, and phrasing upgrades.
 */

import { APP_CONFIG } from './config.js';

function todayIso() {
  return new Date().toISOString().split('T')[0];
}

const DEFAULT_STATE = {
  version: 2,
  profile: {
    name: '',
    email: '',
    nativeLanguage: 'en',
    uiInEnglish: true,
    hasOnboarded: false,
    level: 'Basic',
    levelTestCompleted: false,
    levelTestScore: null
  },
  stats: {
    minutesSpoken: 0,
    todayMinutes: 0,
    wordsLearned: 2,
    streak: 1,
    lastActiveDate: todayIso(),
    activeDates: [todayIso()],
    wpmHistory: [],
    completedScenarios: []
  },
  skills: {
    fluency: 54,
    vocabulary: 56,
    grammar: 52,
    pronunciation: 55,
    confidence: 58
  },
  tasks: [
    { id: 'task-voice-5', title: 'Speak 5 mins with AI Coach', target: 5, current: 0, completed: false, isCustom: false },
    { id: 'task-words-3', title: 'Collect 3 new vocabulary words', target: 3, current: 0, completed: false, isCustom: false },
    { id: 'task-pronounce-1', title: 'Complete 1 Sound Lab pronunciation drill', target: 1, current: 0, completed: false, isCustom: false }
  ],
  vocabulary: [
    {
      id: 'v1',
      word: 'Articulate',
      meaning: 'Expressing ideas clearly and fluently in speech',
      nativeMeaning: 'Clear, well-spoken',
      example: 'She gave an articulate answer in the meeting.',
      dateAdded: new Date().toISOString()
    },
    {
      id: 'v2',
      word: 'Concise',
      meaning: 'Clear and brief without unnecessary words',
      nativeMeaning: 'Brief & to the point',
      example: 'Try to keep your introduction concise and friendly.',
      dateAdded: new Date().toISOString()
    }
  ],
  mistakes: [],
  soundScores: {},
  settings: {
    speechRate: 0.95,
    preferredVoiceURI: '',
    voiceProvider: 'auto',
    elevenLabsVoiceId: 'EXAVITQu4vr4xnSDxMaL',
    localElevenLabsKey: '',
    gentleMode: false,
    handsFreeMode: false,
    localApiKey: ''
  }
};

class StorageManager {
  constructor() {
    this.key = this.resolveInitialKey();
    this.data = this.load();
    this.checkStreak();
  }

  resolveInitialKey() {
    try {
      if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('SPEAKSMART_DEMO_ACTIVE') === '1') {
        return 'SPEAKSMART_DEMO_V2';
      }
      const raw = localStorage.getItem('SPEAKSMART_ACCOUNTS_V1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.currentUserId) {
          return `${APP_CONFIG.storageKey}_USER_${parsed.currentUserId}`;
        }
      }
    } catch (e) { /* fallback to guest key */ }
    return APP_CONFIG.storageKey;
  }

  enableDemoScope() {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem('SPEAKSMART_DEMO_ACTIVE', '1');
      }
    } catch (e) { /* ignore sessionStorage errors */ }
    const existingApiKey = this.data?.settings?.localApiKey || '';
    this.key = 'SPEAKSMART_DEMO_V2';
    const hasSeeded = Boolean(localStorage.getItem(this.key));
    if (!hasSeeded) {
      const days = [4, 3, 2, 1, 0].map(offset => {
        const d = new Date();
        d.setDate(d.getDate() - offset);
        return d.toISOString().split('T')[0];
      });
      const demoState = JSON.parse(JSON.stringify(DEFAULT_STATE));
      demoState.profile = {
        ...demoState.profile,
        name: 'Demo Visitor',
        email: 'demo@speaksmart.app',
        nativeLanguage: 'en',
        uiInEnglish: true,
        hasOnboarded: true,
        level: 'Intermediate',
        levelTestCompleted: true,
        levelTestScore: 4
      };
      demoState.stats = {
        minutesSpoken: 24.5,
        todayMinutes: 6.2,
        wordsLearned: 4,
        streak: 5,
        lastActiveDate: days[days.length - 1],
        activeDates: days,
        wpmHistory: [112, 118, 124, 121],
        completedScenarios: ['daily-talk', 'interview-intro']
      };
      demoState.skills = {
        fluency: 76,
        vocabulary: 74,
        grammar: 72,
        pronunciation: 78,
        confidence: 80
      };
      demoState.tasks = demoState.tasks.map((t, i) => i < 2 ? { ...t, current: t.target, completed: true } : t);
      demoState.vocabulary = [
        ...demoState.vocabulary,
        {
          id: 'v3',
          word: 'Initiative',
          meaning: 'Taking action proactively to solve a problem before being asked',
          nativeMeaning: 'Proactive ownership',
          example: 'Our lead appreciated that I took the initiative on the release.',
          dateAdded: new Date().toISOString()
        },
        {
          id: 'v4',
          word: 'Elaborate',
          meaning: 'To explain a point with clearer supporting detail',
          nativeMeaning: 'Explain in detail',
          example: 'Could you elaborate on how you resolved that bottleneck?',
          dateAdded: new Date().toISOString()
        }
      ];
      demoState.mistakes = [
        {
          id: 'm_demo_1',
          original: 'Myself working in backend team since two years.',
          corrected: 'I have been working on the backend team for two years.',
          explanation: 'Start introductions with "I have been..." rather than "Myself...", and use "for" with time durations.',
          dateAdded: new Date().toISOString()
        },
        {
          id: 'm_demo_2',
          original: 'Yesterday I did not went to the client meeting.',
          corrected: 'Yesterday I did not attend the client meeting.',
          explanation: 'After "did not", always use the base verb form ("go" or "attend") rather than past tense "went".',
          dateAdded: new Date().toISOString()
        }
      ];
      if (existingApiKey) demoState.settings.localApiKey = existingApiKey;
      this.save(demoState);
    } else {
      this.data = this.load();
    }
    return this.data;
  }

  exitDemoScope() {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem('SPEAKSMART_DEMO_ACTIVE');
      }
    } catch (e) { /* ignore */ }
    this.key = this.resolveInitialKey();
    this.data = this.load();
    this.checkStreak();
    return this.data;
  }

  setAccountScope(userId = null, seedDefaults = {}) {
    this.key = userId ? `${APP_CONFIG.storageKey}_USER_${userId}` : APP_CONFIG.storageKey;
    const isFresh = !localStorage.getItem(this.key);
    this.data = this.load();
    if (isFresh && seedDefaults && typeof seedDefaults === 'object') {
      if (seedDefaults.name !== undefined) this.data.profile.name = seedDefaults.name;
      if (seedDefaults.email !== undefined) this.data.profile.email = seedDefaults.email;
      if (seedDefaults.nativeLanguage) this.data.profile.nativeLanguage = seedDefaults.nativeLanguage;
      if (seedDefaults.hasOnboarded !== undefined) this.data.profile.hasOnboarded = seedDefaults.hasOnboarded;
      if (seedDefaults.localApiKey) this.data.settings.localApiKey = seedDefaults.localApiKey;
      this.save(this.data);
    }
    this.checkStreak();
    return this.data;
  }

  load() {
    try {
      const stored = localStorage.getItem(this.key);
      if (!stored) {
        // Migrate vocabulary/stats softly from v1 if present
        const legacyRaw = localStorage.getItem('SPEAKSMART_V1');
        if (legacyRaw) {
          try {
            const legacy = JSON.parse(legacyRaw);
            const migrated = JSON.parse(JSON.stringify(DEFAULT_STATE));
            if (legacy.profile?.nativeLanguage && legacy.profile.nativeLanguage !== 'en') {
              migrated.profile.nativeLanguage = legacy.profile.nativeLanguage;
            }
            if (legacy.settings?.localApiKey) {
              migrated.settings.localApiKey = legacy.settings.localApiKey;
            }
            if (Array.isArray(legacy.vocabulary) && legacy.vocabulary.length) {
              migrated.vocabulary = legacy.vocabulary;
              migrated.stats.wordsLearned = legacy.vocabulary.length;
            }
            this.save(migrated);
            return migrated;
          } catch (e) { /* ignore migration errors */ }
        }
        this.save(DEFAULT_STATE);
        return JSON.parse(JSON.stringify(DEFAULT_STATE));
      }
      const parsed = JSON.parse(stored);
      return {
        ...DEFAULT_STATE,
        ...parsed,
        profile: { ...DEFAULT_STATE.profile, ...(parsed.profile || {}) },
        stats: { ...DEFAULT_STATE.stats, ...(parsed.stats || {}) },
        skills: { ...DEFAULT_STATE.skills, ...(parsed.skills || {}) },
        settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) }
      };
    } catch (e) {
      return JSON.parse(JSON.stringify(DEFAULT_STATE));
    }
  }

  save(data = this.data) {
    try {
      this.data = data;
      localStorage.setItem(this.key, JSON.stringify(data));
    } catch (e) {
      console.error('Failed to save state', e);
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

  checkStreak() {
    const today = todayIso();
    const lastActive = this.data.stats.lastActiveDate;
    if (!Array.isArray(this.data.stats.activeDates)) {
      this.data.stats.activeDates = [today];
    }

    if (lastActive === today) return;

    const diffDays = lastActive
      ? Math.round((new Date(today) - new Date(lastActive)) / 86400000)
      : 0;

    if (diffDays === 1) {
      this.data.stats.streak += 1;
    } else if (diffDays > 1) {
      this.data.stats.streak = 1;
    }

    this.data.stats.todayMinutes = 0;
    this.data.stats.lastActiveDate = today;
    if (!this.data.stats.activeDates.includes(today)) {
      this.data.stats.activeDates.push(today);
      if (this.data.stats.activeDates.length > 30) {
        this.data.stats.activeDates.shift();
      }
    }
    this.resetDailyTasks();
    this.save();
  }

  resetDailyTasks() {
    this.data.tasks = this.data.tasks.map(t => ({ ...t, current: 0, completed: false }));
  }

  addSpokenSeconds(seconds) {
    const mins = +(Math.max(0.05, seconds / 60)).toFixed(1);
    this.data.stats.minutesSpoken = +(this.data.stats.minutesSpoken + mins).toFixed(1);
    this.data.stats.todayMinutes = +(this.data.stats.todayMinutes + mins).toFixed(1);

    const today = todayIso();
    if (!this.data.stats.activeDates.includes(today)) {
      this.data.stats.activeDates.push(today);
    }

    const voiceTask = this.data.tasks.find(t => t.id === 'task-voice-5');
    if (voiceTask) {
      voiceTask.current = Math.min(voiceTask.target, +(voiceTask.current + mins).toFixed(1));
      if (voiceTask.current >= voiceTask.target) voiceTask.completed = true;
    }
    this.save();
  }

  addVocabularyWord(wordObj) {
    if (!wordObj?.word) return false;
    const exists = this.data.vocabulary.some(v => v.word.toLowerCase() === wordObj.word.toLowerCase());
    if (exists) return false;

    this.data.vocabulary.unshift({
      id: 'vocab-' + Date.now(),
      dateAdded: new Date().toISOString(),
      ...wordObj
    });
    this.data.stats.wordsLearned = this.data.vocabulary.length;

    const wordsTask = this.data.tasks.find(t => t.id === 'task-words-3');
    if (wordsTask) {
      wordsTask.current += 1;
      if (wordsTask.current >= wordsTask.target) wordsTask.completed = true;
    }
    this.save();
    return true;
  }

  removeVocabularyWord(id) {
    this.data.vocabulary = this.data.vocabulary.filter(v => v.id !== id);
    this.data.stats.wordsLearned = this.data.vocabulary.length;
    this.save();
  }

  logMistake(mistakeObj) {
    this.data.mistakes.unshift({
      id: 'mistake-' + Date.now(),
      dateAdded: new Date().toISOString(),
      ...mistakeObj
    });
    if (this.data.mistakes.length > 50) this.data.mistakes.pop();
    this.save();
  }

  markPronunciationPracticed(category = null, score = null) {
    const task = this.data.tasks.find(t => t.id === 'task-pronounce-1');
    if (task && !task.completed) {
      task.current = Math.min(task.target, task.current + 1);
      if (task.current >= task.target) task.completed = true;
    }
    if (category && typeof score === 'number') {
      if (!this.data.soundScores) this.data.soundScores = {};
      this.data.soundScores[category] = score;
      const cur = this.data.skills?.pronunciation ?? 55;
      this.data.skills.pronunciation = Math.round(cur * 0.7 + score * 0.3);
    }
    this.save();
  }

  recordTurnMetrics({ wpm = null, wordCount = 0, grammarScore = null, scenarioId = null } = {}) {
    if (!this.data.skills) this.data.skills = { ...DEFAULT_STATE.skills };
    if (!Array.isArray(this.data.stats.wpmHistory)) this.data.stats.wpmHistory = [];
    if (!Array.isArray(this.data.stats.completedScenarios)) this.data.stats.completedScenarios = [];

    if (typeof wpm === 'number' && wpm >= 25 && wpm <= 240) {
      this.data.stats.wpmHistory.push(wpm);
      if (this.data.stats.wpmHistory.length > 25) this.data.stats.wpmHistory.shift();
      // Natural conversational English is ~100-145 WPM
      const paceScore = wpm >= 95 && wpm <= 155 ? 86 : (wpm >= 70 ? 74 : 62);
      this.data.skills.fluency = Math.min(98, Math.round(this.data.skills.fluency * 0.75 + paceScore * 0.25));
    } else if (wordCount >= 6) {
      this.data.skills.fluency = Math.min(98, this.data.skills.fluency + 1);
    }

    if (typeof grammarScore === 'number' && grammarScore >= 20 && grammarScore <= 100) {
      this.data.skills.grammar = Math.min(98, Math.round(this.data.skills.grammar * 0.72 + grammarScore * 0.28));
    }

    // Confidence grows steadily with turns and streaks
    this.data.skills.confidence = Math.min(98, Math.round(this.data.skills.confidence + 1));
    // Vocabulary reflects deck size up to 96
    const vocabTarget = Math.min(96, 52 + this.data.vocabulary.length * 3);
    this.data.skills.vocabulary = Math.round(this.data.skills.vocabulary * 0.7 + vocabTarget * 0.3);

    if (scenarioId && !this.data.stats.completedScenarios.includes(scenarioId)) {
      this.data.stats.completedScenarios.push(scenarioId);
    }
    this.save();
  }

  getAverageWpm() {
    const arr = this.data.stats?.wpmHistory || [];
    if (!arr.length) return null;
    return Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
  }

  getPersonalFocus() {
    const mistakes = this.data.mistakes || [];
    const soundScores = this.data.soundScores || {};

    // Check lowest pronunciation category first if < 85%
    let lowestCat = null;
    let lowestScore = 100;
    for (const [cat, sc] of Object.entries(soundScores)) {
      if (sc < lowestScore) {
        lowestScore = sc;
        lowestCat = cat;
      }
    }

    const joined = mistakes.slice(0, 12).map(m => `${m.original} ${m.explanation}`).join(' ').toLowerCase();
    if (/since|for|from|preposition|in |on |at /.test(joined)) {
      return {
        tag: 'Prepositions & Time',
        summary: 'Practice using "since", "for", "in", and "on" naturally in sentences.',
        topic: 'Practice talking about my daily schedule and how long I have worked or studied using since and for'
      };
    }
    if (/tense|yesterday|was|were|did|went|had/.test(joined)) {
      return {
        tag: 'Past Tense Storytelling',
        summary: 'Smoothly describe past events without mixing present and past verbs.',
        topic: 'Tell a short story about what I did yesterday and last weekend'
      };
    }
    if (lowestCat && lowestScore < 85) {
      return {
        tag: `${lowestCat} Clarity`,
        summary: `Your recent ${lowestCat} drill scored ${lowestScore}% — let us weave those sounds into conversation.`,
        topic: `Have a conversation focusing on clear ${lowestCat} pronunciation`
      };
    }
    return {
      tag: 'Natural Daily Fluency',
      summary: 'Build effortless confidence with warm 3-sentence answers and follow-ups.',
      topic: 'Warm everyday conversation to build smooth spoken English flow'
    };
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

  resetAll() {
    localStorage.removeItem(this.key);
    localStorage.removeItem('SPEAKSMART_V1');
    this.data = JSON.parse(JSON.stringify(DEFAULT_STATE));
    this.save(this.data);
  }
}

export const storage = new StorageManager();
