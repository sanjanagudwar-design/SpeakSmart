/**
 * SpeakSmart v2 - Splash Screen
 */

import { APP_CONFIG } from '../config.js';
import { storage } from '../storage.js';
import { auth } from '../auth.js';

export function renderSplash(router) {
  const container = document.createElement('div');
  container.className = 'splash-view';

  container.innerHTML = `
    <div class="splash-logo-wrap">
      ${APP_CONFIG.logoSvg}
    </div>
    <h1 class="splash-title">
      <span style="color: #ffffff;">${APP_CONFIG.nameWordmark.first}</span><span style="color: var(--color-amber);">${APP_CONFIG.nameWordmark.second}</span>
    </h1>
    <p class="splash-tagline">${APP_CONFIG.tagline}</p>
  `;

  const timer = setTimeout(goNext, 1100);

  container.addEventListener('click', () => {
    clearTimeout(timer);
    goNext();
  });

  function goNext() {
    const data = storage.get();
    const user = auth.getCurrentUser();
    if (user || data.profile.hasOnboarded) {
      router.navigate('home');
    } else {
      router.navigate('welcome');
    }
  }

  return container;
}
