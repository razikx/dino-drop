/** ResizeObserver with a window resize/orientation fallback for older WebViews. */
export function observeResize(target: Element, onResize: () => void): () => void {
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => onResize());
    ro.observe(target);
    return () => ro.disconnect();
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);
  return () => {
    window.removeEventListener('resize', onResize);
    window.removeEventListener('orientationchange', onResize);
  };
}
