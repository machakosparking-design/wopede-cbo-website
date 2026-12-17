import React from 'react';
import ReactDOM from 'react-dom/client';

const pathname = window.location.pathname;
const isBlogOrAdmin =
  pathname === '/blog' ||
  pathname.startsWith('/blog/') ||
  pathname === '/admin' ||
  pathname.startsWith('/admin/');

if (isBlogOrAdmin) {
  Promise.all([import('./index.css'), import('./App.jsx')]).then(([, { default: App }]) => {
    ReactDOM.createRoot(document.getElementById('root')).render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
  });
} else {
  // Load 100% original website CSS and JS from the uploaded zip
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.crossOrigin = 'anonymous';
  link.href = '/original/index--I1mYjd_.css';
  document.head.appendChild(link);

  // Ensure every client-side route change (including navbar links) in the original SPA scrolls to top
  const scrollToTop = () => window.scrollTo(0, 0);
  const origPushState = window.history.pushState;
  window.history.pushState = function (...args) {
    origPushState.apply(this, args);
    scrollToTop();
  };
  window.addEventListener('popstate', scrollToTop);

  // Intercept clicks on /blog or /admin links inside the original SPA so they load our Blog/Admin app
  document.addEventListener(
    'click',
    (e) => {
      const anchor = e.target.closest('a[href]');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (
        href === '/blog' ||
        href.startsWith('/blog/') ||
        href === '/admin' ||
        href.startsWith('/admin/')
      ) {
        e.preventDefault();
        e.stopPropagation();
        window.location.assign(href);
        return;
      }
      if (href && href.startsWith('/')) {
        requestAnimationFrame(scrollToTop);
      }
    },
    true
  );

  const script = document.createElement('script');
  script.type = 'module';
  script.crossOrigin = 'anonymous';
  script.src = '/original/index-BcKtUyGM.js';
  document.body.appendChild(script);
}
