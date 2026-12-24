import './style.css';

window.addEventListener('error', event => {
  window.__NY_LOAD_ERROR__ = event.error?.stack || event.message;
});
window.addEventListener('unhandledrejection', event => {
  window.__NY_LOAD_ERROR__ = event.reason?.stack || String(event.reason);
});
import('./nextgen.js').catch(error => {
  window.__NY_LOAD_ERROR__ = error?.stack || String(error);
  const status = document.querySelector('#loading-status');
  if (status) status.textContent = 'GAME RUNTIME FAILED';
  console.error('Unable to start the 3D game runtime', error);
});
