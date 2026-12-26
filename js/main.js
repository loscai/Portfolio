import { initHeader, initBenchmarkTabs, initFaq, initPackageSelectors, initReveal } from './ui.js';
import { initContactForm } from './contact.js';

function bootstrap() {
  initHeader();
  initBenchmarkTabs();
  initFaq();
  initPackageSelectors();
  initReveal();
  initContactForm();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
