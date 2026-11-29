(() => {
  const clean = () => {
    document.querySelectorAll('.hosting-notice').forEach((node) => node.remove());
    document.querySelectorAll('.reviews-slider').forEach((section) => {
      const placeholder = section.querySelector('.content-card--muted');
      if (placeholder?.textContent.includes('Отзывы временно недоступны')) section.remove();
    });
  };
  clean();
  new MutationObserver(clean).observe(document.documentElement, { childList: true, subtree: true });
})();