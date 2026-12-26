(() => {
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // Monochrome local fallback if a Simple Icons CDN request fails.
  document.querySelectorAll('.brand-cdn').forEach(img => {
    img.addEventListener('error', () => {
      img.style.display = 'none';
      const fallback = img.nextElementSibling;
      if (fallback) fallback.style.display = 'grid';
    }, { once: true });
  });
})();
