/** Keep the original CSS timeline on one clock, including while playback is paused. */
export function attachCareerTraceMotion(root, preference) {
  const player = root.querySelector('[data-career-player]');
  if (!player) return () => {};
  const viewport = player.querySelector('[data-career-viewport]');
  const steps = player.querySelector('[data-career-steps]');
  const button = player.querySelector('[data-career-playback]');
  const search = player.querySelector('[data-career-search]');
  let visible = false;
  let hovered = false;
  let paused = Boolean(window.location.hash);

  const measure = () => {
    const style = getComputedStyle(viewport);
    const contentHeight = viewport.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    player.style.setProperty('--trace-travel', `${Math.max(0, steps.offsetHeight - contentHeight)}px`);
  };
  const sync = () => {
    const focused = player.contains(document.activeElement) && document.activeElement !== button;
    player.toggleAttribute(
      'data-trace-running',
      visible && !document.hidden && !preference.matches && !hovered && !focused && !paused && !search.value
    );
    player.toggleAttribute('data-trace-paused', paused);
    button.hidden = preference.matches;
    button.disabled = Boolean(search.value);
    button.setAttribute('aria-pressed', String(paused));
    button.setAttribute('aria-label', paused ? button.dataset.resumeLabel : button.dataset.pauseLabel);
  };
  const stop = () => {
    // Transfer the current animated position to the scroll container for manual browsing.
    const transform = new DOMMatrixReadOnly(getComputedStyle(steps).transform);
    const top = viewport.scrollTop - transform.m42;
    player.removeAttribute('data-trace-demo');
    viewport.scrollTop = top;
    paused = true;
    sync();
  };
  const toggle = () => {
    paused = !paused;
    if (!paused && !player.hasAttribute('data-trace-demo')) {
      viewport.scrollTop = 0;
      player.setAttribute('data-trace-demo', '');
    }
    sync();
  };
  const pointerEnter = () => {
    hovered = true;
    sync();
  };
  const pointerLeave = () => {
    hovered = false;
    sync();
  };
  const focusIn = (event) => {
    if (event.target.closest('[data-career-trace]')) stop();
    else sync();
  };
  const focusOut = () => queueMicrotask(sync);
  const filter = () => {
    stop();
    viewport.scrollTop = 0;
  };
  const navigate = (event) => {
    if (event.target instanceof Element && event.target.closest('[data-career-trace], [data-career-return]')) stop();
  };
  const configure = () => {
    if (preference.matches) stop();
    sync();
  };
  const observer =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          ([entry]) => {
            visible = entry.isIntersecting;
            sync();
          },
          { threshold: 0.25 }
        )
      : null;
  const resizeObserver = 'ResizeObserver' in window ? new ResizeObserver(measure) : null;

  player.setAttribute('data-trace-ready', '');
  if (!paused && !preference.matches) player.setAttribute('data-trace-demo', '');
  measure();
  player.addEventListener('pointerenter', pointerEnter);
  player.addEventListener('pointerleave', pointerLeave);
  player.addEventListener('focusin', focusIn);
  player.addEventListener('focusout', focusOut);
  viewport.addEventListener('wheel', stop, { passive: true });
  viewport.addEventListener('touchstart', stop, { passive: true });
  button.addEventListener('click', toggle);
  search.addEventListener('input', filter);
  root.addEventListener('click', navigate);
  document.addEventListener('visibilitychange', sync);
  preference.addEventListener('change', configure);
  resizeObserver?.observe(viewport);
  if (observer) observer.observe(player);
  else visible = true;
  sync();

  return () => {
    observer?.disconnect();
    resizeObserver?.disconnect();
    player.removeEventListener('pointerenter', pointerEnter);
    player.removeEventListener('pointerleave', pointerLeave);
    player.removeEventListener('focusin', focusIn);
    player.removeEventListener('focusout', focusOut);
    viewport.removeEventListener('wheel', stop);
    viewport.removeEventListener('touchstart', stop);
    button.removeEventListener('click', toggle);
    search.removeEventListener('input', filter);
    root.removeEventListener('click', navigate);
    document.removeEventListener('visibilitychange', sync);
    preference.removeEventListener('change', configure);
    player.removeAttribute('data-trace-ready');
    player.removeAttribute('data-trace-demo');
    player.removeAttribute('data-trace-running');
    player.removeAttribute('data-trace-paused');
    player.style.removeProperty('--trace-travel');
    button.hidden = true;
  };
}
