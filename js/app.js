// Main App Entry Point
document.addEventListener('DOMContentLoaded', () => {
  const game = new PreferansGame();
  window.game = game;
  game.init();
});

// Register service worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(reg => console.log('SW registered:', reg.scope))
      .catch(err => console.log('SW registration failed:', err));
  });
}

// Install prompt handling
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  showInstallButton();
});

function showInstallButton() {
  const btn = document.createElement('button');
  btn.className = 'btn install-btn';
  btn.textContent = '📱 Установить приложение';
  btn.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:1000;width:90%;max-width:300px;';
  btn.onclick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        console.log('User accepted install');
      }
      deferredPrompt = null;
      btn.remove();
    }
  };
  document.body.appendChild(btn);
}

// Fullscreen on iOS
function enterFullscreen() {
  if (window.navigator.standalone === false) {
    const elem = document.documentElement;
    if (elem.requestFullscreen) {
      elem.requestFullscreen().catch(() => {});
    }
  }
}

document.addEventListener('touchstart', enterFullscreen, { once: true });

// Prevent zoom on double tap
let lastTouchEnd = 0;
document.addEventListener('touchend', (e) => {
  const now = Date.now();
  if (now - lastTouchEnd <= 300) {
    e.preventDefault();
  }
  lastTouchEnd = now;
}, { passive: false });

// Handle visibility change
document.addEventListener('visibilitychange', () => {
  if (document.hidden && window.game) {
    window.game.saveState();
  }
});