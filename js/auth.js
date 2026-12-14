/**
 * SpeakSmart - Local Multi-Account Auth Manager
 * Provides Sign Up, Sign In, Account Switching, and Sign Out with per-user isolated storage.
 */

import { storage } from './storage.js';
import { i18n } from './i18n.js';

const ACCOUNTS_STORAGE_KEY = 'SPEAKSMART_ACCOUNTS_V1';

async function hashPassword(password, salt) {
  const input = `${salt}:${password}`;
  try {
    if (typeof window !== 'undefined' && window.crypto?.subtle) {
      const data = new TextEncoder().encode(input);
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(hashBuffer))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch (e) { /* fallback below */ }

  // Deterministic non-subtle fallback hash (e.g. non-secure test contexts)
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

function safeUser(account) {
  if (!account) return null;
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    nativeLanguage: account.nativeLanguage || 'hi',
    createdAt: account.createdAt
  };
}

class AuthManager {
  readStore() {
    try {
      const raw = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          currentUserId: parsed.currentUserId || null,
          accounts: Array.isArray(parsed.accounts) ? parsed.accounts : []
        };
      }
    } catch (e) { /* ignore corrupt store */ }
    return { currentUserId: null, accounts: [] };
  }

  writeStore(store) {
    localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(store));
  }

  getCurrentUser() {
    if (this.isDemoActive()) {
      return {
        id: 'demo_visitor',
        name: 'Demo Visitor',
        email: 'demo@speaksmart.app',
        nativeLanguage: 'en'
      };
    }
    const store = this.readStore();
    if (!store.currentUserId) return null;
    const acc = store.accounts.find(a => a.id === store.currentUserId);
    return safeUser(acc);
  }

  isDemoActive() {
    try {
      if (typeof window !== 'undefined') {
        if (new URLSearchParams(window.location.search || '').get('demo') === '1') return true;
      }
      const ss = typeof sessionStorage !== 'undefined' ? sessionStorage : (typeof window !== 'undefined' ? window.sessionStorage : null);
      if (ss?.getItem('SPEAKSMART_DEMO_ACTIVE') === '1') return true;
    } catch (e) { /* ignore */ }
    return false;
  }

  listSavedAccounts() {
    return this.readStore().accounts.map(safeUser);
  }

  getInitials(name = '') {
    const parts = String(name).trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'SS';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  async createAccount({ name, email, password, nativeLanguage = 'en' }) {
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPass = String(password || '');

    if (cleanName.length < 2) {
      throw new Error('Please enter your full name (at least 2 characters).');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new Error('Please enter a valid email address.');
    }
    if (cleanPass.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }

    const store = this.readStore();
    if (store.accounts.some(a => a.email === cleanEmail)) {
      throw new Error('An account with this email already exists. Please sign in instead.');
    }

    const id = 'u_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    const passwordHash = await hashPassword(cleanPass, id);
    const currentApiKey = storage.get().settings?.localApiKey || '';

    const account = {
      id,
      name: cleanName,
      email: cleanEmail,
      passwordHash,
      nativeLanguage,
      createdAt: new Date().toISOString()
    };

    store.accounts.push(account);
    store.currentUserId = id;
    this.writeStore(store);

    storage.setAccountScope(id, {
      name: cleanName,
      email: cleanEmail,
      nativeLanguage,
      hasOnboarded: true,
      localApiKey: currentApiKey
    });
    await i18n.syncFromStorage();

    return safeUser(account);
  }

  async login({ email, password }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPass = String(password || '');

    if (!cleanEmail || !cleanPass) {
      throw new Error('Please enter both your email and password.');
    }

    const store = this.readStore();
    const account = store.accounts.find(a => a.email === cleanEmail);
    if (!account) {
      throw new Error('Incorrect email or password.');
    }

    const hash = await hashPassword(cleanPass, account.id);
    if (hash !== account.passwordHash) {
      throw new Error('Incorrect email or password.');
    }

    store.currentUserId = account.id;
    this.writeStore(store);

    storage.setAccountScope(account.id);
    storage.update(d => {
      d.profile.name = account.name;
      d.profile.email = account.email;
      d.profile.hasOnboarded = true;
    });
    await i18n.syncFromStorage();

    return safeUser(account);
  }

  async logout() {
    const store = this.readStore();
    store.currentUserId = null;
    this.writeStore(store);

    storage.setAccountScope(null);
    await i18n.syncFromStorage();
  }
}

export const auth = new AuthManager();
