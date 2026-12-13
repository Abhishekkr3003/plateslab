import {PLAY_LISTING_LIVE, PLAY_STORE_URL} from './config.js';

if (PLAY_LISTING_LIVE) {
  for (const badge of document.querySelectorAll('[data-play-listing]')) {
    const link = document.createElement('a');
    link.className = 'button';
    link.href = PLAY_STORE_URL;
    link.textContent = 'Get it on Google Play';
    badge.replaceWith(link);
  }
}
