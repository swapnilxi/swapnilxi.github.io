(() => {
  const menu = document.querySelector('.mobile-nav');
  menu?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => { menu.open = false; }));

  if (!window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const enterTargets = document.querySelectorAll('[data-enter]');
  if (enterTargets.length) {
    gsap.from(enterTargets, {
      opacity: 0,
      y: 22,
      duration: 0.85,
      ease: 'power3.out',
      stagger: 0.1,
      clearProps: 'all'
    });
  }
  const diagramTargets = document.querySelectorAll('.diagram-node');
  if (diagramTargets.length) {
    gsap.from(diagramTargets, {
      opacity: 0,
      scale: 0.94,
      duration: 0.85,
      delay: 0.35,
      ease: 'power3.out',
      stagger: 0.13,
      clearProps: 'all'
    });
  }
})();
