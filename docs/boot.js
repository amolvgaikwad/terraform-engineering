/* Runs in <head>, before the libraries load. It lives in a file, not inline, so the page's
   Content-Security-Policy can refuse every inline script. */
window.Prism = { manual: true };

/* Label each cell of a stacked table with its column header, so narrow screens can show "Header: value". */
new MutationObserver(() => {
  for (const c of document.querySelectorAll('.stack td:not([data-l])')) {
    let i = 0, p = c;
    while ((p = p.previousElementSibling)) i += p.colSpan;
    c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || '';
  }
}).observe(document, { childList: true, subtree: true });
