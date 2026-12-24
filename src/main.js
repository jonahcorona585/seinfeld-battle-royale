import './style.css';
import './nextgen.js';

window.addEventListener('error', event => {
  window.__NY_LOAD_ERROR__ = event.error?.stack || event.message;
});
