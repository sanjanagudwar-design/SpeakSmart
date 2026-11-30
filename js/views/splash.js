/**
 * SpeakSmart - Splash View
 * Screen 1: Splash screen with the official bridge logo SVG and wordmark.
 */

import { APP_CONFIG } from '../config.js';
import { storage } from '../storage.js';

export function renderSplash(router) {
  const container = document.createElement('div');
  container.className = 'splash-view';

  container.innerHTML = `
    <div class="splash-logo-wrap" style="width: 120px; height: 88px;">
      ${APP_CONFIG.logoSvg}
    </div>
    <h1 class="splash-title">
      <span style="color: #ffffff;">${APP_CONFIG.nameWordmark.first}</span><span style="color: var(--color-amber);">${APP_CONFIG.nameWordmark.second}</span>
    </h1>
    <p class="splash-tagline">${APP_CONFIG.tagline}</p>
  `;

  // Auto transition after 1.4 seconds
  const timer = setTimeout(() => {
    navigateNext();
  }, 1400);

  container.addEventListener('click', () => {
    clearTimeout(timer);
    navigateNext();
  });

  function navigateNext() {
    const data = storage.get();
    if (!data.profile.hasSeenIntro) {
      router.navigate('intro');
    } else if (!data.profile.nativeLanguage) {
      router.navigate('lang-picker');
    } else if (!data.profile.levelTestCompleted) {
      router.navigate('level-test');
    } else {
      router.navigate('home');
    }
  }

  return container;
}
