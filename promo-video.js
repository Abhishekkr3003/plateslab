const button = document.querySelector('[data-promo-play]');

button?.addEventListener('click', () => {
  const frame = document.createElement('iframe');
  frame.src = `https://www.youtube-nocookie.com/embed/${button.dataset.promoPlay}?autoplay=1&rel=0`;
  frame.title = 'Plates Lab Pro — electroplating calculator demo';
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen = true;
  // YouTube requires an origin referrer, even with privacy-enhanced embedding.
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.tabIndex = 0;
  button.replaceWith(frame);
  frame.focus();
}, {once: true});
