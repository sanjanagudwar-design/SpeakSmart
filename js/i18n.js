/**
 * SpeakSmart - Internationalization (i18n) Engine
 * Manages reactive language switching, translations, and RTL layout direction.
 */

import { APP_CONFIG } from './config.js';
import { storage } from './storage.js';

class I18nManager {
  constructor() {
    this.currentLang = storage.get().profile.nativeLanguage || 'hi';
    this.translations = {};
    this.listeners = new Set();
  }

  async init() {
    await this.loadLanguage(this.currentLang);
    this.applyDocumentDirection();
  }

  async loadLanguage(langId) {
    if (this.translations[langId]) {
      this.currentLang = langId;
      this.applyDocumentDirection();
      this.notifyListeners();
      return this.translations[langId];
    }

    try {
      const response = await fetch(`./locales/${langId}.json`);
      if (!response.ok) {
        throw new Error(`Failed to load translations for ${langId}`);
      }
      const data = await response.json();
      this.translations[langId] = data;
      this.currentLang = langId;
      this.applyDocumentDirection();
      this.notifyListeners();
      return data;
    } catch (err) {
      console.warn(`Could not load locale ${langId}, falling back to English`, err);
      if (langId !== 'en') {
        return this.loadLanguage('en');
      }
      return {};
    }
  }

  async setLanguage(langId) {
    if (this.currentLang === langId && this.translations[langId]) {
      return;
    }
    await this.loadLanguage(langId);
    storage.update(data => {
      data.profile.nativeLanguage = langId;
    });
  }

  getLanguage() {
    return this.currentLang;
  }

  getLanguageMeta(langId = this.currentLang) {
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
        // Fallback to English if missing in selected native language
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
