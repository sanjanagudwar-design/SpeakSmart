/**
 * SpeakSmart - Internationalization (i18n) Engine
 * Supports clean English UI alongside full native-language UI + Urdu RTL.
 */

import { APP_CONFIG } from './config.js';
import { storage } from './storage.js';

class I18nManager {
  constructor() {
    const profile = storage.get().profile;
    this.nativeLang = profile.nativeLanguage || 'hi';
    this.uiInEnglish = profile.uiInEnglish !== undefined ? !!profile.uiInEnglish : true;
    this.currentLang = this.uiInEnglish ? 'en' : this.nativeLang;
    this.translations = {};
    this.listeners = new Set();
  }

  async init() {
    await this.loadLocaleFile('en');
    await this.loadLanguage(this.currentLang);
    this.applyDocumentDirection();
  }

  async syncFromStorage() {
    const profile = storage.get().profile;
    this.nativeLang = profile.nativeLanguage || 'hi';
    this.uiInEnglish = profile.uiInEnglish !== undefined ? !!profile.uiInEnglish : true;
    const targetDisplay = this.uiInEnglish ? 'en' : this.nativeLang;
    await this.loadLanguage(targetDisplay);
  }

  async loadLocaleFile(langId) {
    if (this.translations[langId]) return this.translations[langId];
    try {
      const response = await fetch(`./locales/${langId}.json`);
      if (!response.ok) throw new Error(`Failed to load locale ${langId}`);
      const data = await response.json();
      this.translations[langId] = data;
      return data;
    } catch (err) {
      console.warn(`Could not load locale ${langId}`, err);
      return {};
    }
  }

  async loadLanguage(langId) {
    await this.loadLocaleFile(langId);
    this.currentLang = this.translations[langId] ? langId : 'en';
    this.applyDocumentDirection();
    this.notifyListeners();
    return this.translations[this.currentLang];
  }

  async setLanguage(langId) {
    this.nativeLang = langId;
    storage.update(data => {
      data.profile.nativeLanguage = langId;
    });
    const targetDisplay = this.uiInEnglish ? 'en' : langId;
    await this.loadLanguage(targetDisplay);
  }

  async setUiInEnglish(enabled) {
    this.uiInEnglish = !!enabled;
    storage.update(data => {
      data.profile.uiInEnglish = this.uiInEnglish;
    });
    const targetDisplay = this.uiInEnglish ? 'en' : (storage.get().profile.nativeLanguage || 'hi');
    await this.loadLanguage(targetDisplay);
  }

  isUiInEnglish() {
    return this.uiInEnglish || this.currentLang === 'en';
  }

  getLanguage() {
    return this.currentLang;
  }

  getNativeLanguage() {
    return storage.get().profile.nativeLanguage || this.nativeLang || 'hi';
  }

  getLanguageMeta(langId = this.getNativeLanguage()) {
    if (langId === 'en') {
      return { id: 'en', name: 'English', nativeName: 'English', glyph: 'A', greeting: 'Hello!', speechCode: 'en-IN', dir: 'ltr' };
    }
    return APP_CONFIG.languages.find(l => l.id === langId) || APP_CONFIG.languages[0];
  }

  applyDocumentDirection() {
    const meta = this.getLanguageMeta(this.currentLang);
    const dir = meta ? meta.dir : 'ltr';
    document.documentElement.lang = this.currentLang;
    document.documentElement.dir = dir;

    if (dir === 'rtl') {
      document.body.classList.add('rtl-layout');
    } else {
      document.body.classList.remove('rtl-layout');
    }
  }

  t(key, fallback = '') {
    const langData = this.translations[this.currentLang] || this.translations['en'] || {};
    const keys = key.split('.');
    let value = langData;

    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        const enData = this.translations['en'];
        let enVal = enData;
        if (enData) {
          for (const ek of keys) {
            if (enVal && typeof enVal === 'object' && ek in enVal) {
              enVal = enVal[ek];
            } else {
              enVal = null;
              break;
            }
          }
        }
        return enVal || fallback || key;
      }
    }

    return typeof value === 'string' ? value : (fallback || key);
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notifyListeners() {
    this.listeners.forEach(fn => {
      try {
        fn(this.currentLang);
      } catch (e) {
        console.error('Error in i18n subscriber', e);
      }
    });
  }
}

export const i18n = new I18nManager();
