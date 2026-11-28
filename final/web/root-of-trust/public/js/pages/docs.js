'use strict';
(async () => {
  await RoT.shell('System Documentation');
  RoT.$$('.docs-nav a').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    document.querySelector(a.getAttribute('href')).scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
})();
