const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('.navigation');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
}

menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));

nav.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenu(false);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

document.addEventListener('click', (event) => {
  if (!event.target.closest('.topbar')) setMenu(false);
});

const mobile = matchMedia('(max-width: 800px)');
mobile.addEventListener('change', () => setMenu(false));

const heroScene = document.querySelector('.hero-scene');
const heroPan = heroScene.querySelector('.hero-pan');
const sceneMotion = matchMedia('(min-width: 801px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
let sceneFrame = 0;
let scenePointer;

heroScene.addEventListener('pointermove', (event) => {
  if (!sceneMotion.matches || event.pointerType === 'touch') return;
  scenePointer = event;
  if (sceneFrame) return;

  sceneFrame = requestAnimationFrame(() => {
    sceneFrame = 0;
    const { left, top, width, height } = heroScene.getBoundingClientRect();
    const x = (scenePointer.clientX - left) / width - .5;
    const y = (scenePointer.clientY - top) / height - .5;
    heroPan.style.transform = `translate(${x * 18}px, ${y * 12}px) scale(1.035)`;
  });
}, { passive: true });

function resetHeroParallax() {
  cancelAnimationFrame(sceneFrame);
  sceneFrame = 0;
  heroPan.style.removeProperty('transform');
}

heroScene.addEventListener('pointerleave', resetHeroParallax);
sceneMotion.addEventListener('change', resetHeroParallax);

const day = document.querySelector('[data-day]');
const dayControls = day.querySelector('.day-controls');
const dayTimes = [...day.querySelectorAll('.day-times button')];
const dayPanels = day.querySelector('.day-panels');
const play = day.querySelector('.day-play');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const dayDuration = 2800;
day.style.setProperty('--day-duration', dayDuration + 'ms');
let phase = 0;
let playing = !reducedMotion.matches;
let dayInView = false;
let dayTimer;

function showPhase(index, automatic) {
  dayPanels.setAttribute('aria-live', automatic ? 'off' : 'polite');
  day.toggleAttribute('data-automatic', automatic);
  day.toggleAttribute('data-sunrise', automatic && index === 0 && phase === dayTimes.length - 1);
  phase = index;
  day.dataset.phase = String(index);

  dayTimes.forEach((button, position) => {
    const selected = position === index;
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    button.setAttribute('aria-pressed', String(selected));
    panel.hidden = !selected;
    if (selected && automatic && !reducedMotion.matches && typeof panel.animate === 'function') {
      panel.animate([{ transform: 'translateY(4px)', opacity: 0 }, { transform: 'none', opacity: 1 }], {
        duration: 180,
        easing: 'cubic-bezier(.23, 1, .32, 1)'
      });
    }
  });
}

function schedulePhase() {
  clearTimeout(dayTimer);
  const running = playing && dayInView && !document.hidden;
  day.classList.toggle('is-playing', running);
  play.setAttribute('aria-label', playing ? 'Pausar sequência' : 'Reproduzir sequência');
  play.firstElementChild.textContent = playing ? 'Ⅱ' : '▶';
  if (!running) return;

  dayTimer = setTimeout(() => {
    showPhase((phase + 1) % dayTimes.length, true);
    schedulePhase();
  }, dayDuration);
}

dayControls.hidden = false;
dayTimes.forEach((button, index) => {
  button.addEventListener('click', () => {
    playing = false;
    showPhase(index, false);
    schedulePhase();
  });
});

play.addEventListener('click', () => {
  playing = !playing;
  schedulePhase();
});

reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) playing = false;
  schedulePhase();
});
document.addEventListener('visibilitychange', schedulePhase);

if ('IntersectionObserver' in window) {
  const dayObserver = new IntersectionObserver(([entry]) => {
    dayInView = entry.intersectionRatio >= .45;
    schedulePhase();
  }, { threshold: .45 });
  dayObserver.observe(day);
}
schedulePhase();

const plan = document.querySelector('.plan-dialog');
const planHeading = plan.querySelector('h2');
const planImage = plan.querySelector('img');
const fullDrawing = plan.querySelector('a');
const floatingContact = document.querySelector('.floating-contact');
const hero = document.querySelector('.hero');
const schedule = document.querySelector('#cronograma');
const contact = document.querySelector('#contato');
const footer = document.querySelector('.footer');

let heroInView = true;
let scheduleInView = false;
let contactReached = false;

function updateFloatingContact() {
  floatingContact.hidden = heroInView || scheduleInView || contactReached || plan.open;
}

if (typeof plan.showModal === 'function') {
  for (const link of document.querySelectorAll('[data-plan]')) {
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      planHeading.textContent = link.dataset.title || 'Planta do pavimento tipo';
      planImage.alt = planHeading.textContent + ' do North Shore';
      planImage.src = link.href;
      fullDrawing.href = link.href;
      plan.showModal();
      updateFloatingContact();
    });
  }

  plan.addEventListener('click', (event) => {
    if (event.target !== plan) return;
    const bounds = plan.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) {
      plan.close();
    }
  });

  plan.addEventListener('close', updateFloatingContact);
}

if ('IntersectionObserver' in window) {
  const reveals = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  });
  document.documentElement.classList.add('reveals-ready');
  document.querySelectorAll('[data-reveal]').forEach((element) => reveals.observe(element));

  const observed = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.target === hero) heroInView = entry.isIntersecting;
      if (entry.target === schedule) scheduleInView = entry.isIntersecting;
      if (entry.target === contact) {
        contactReached = entry.isIntersecting || entry.boundingClientRect.bottom <= 0;
      }
      if (entry.target === footer && entry.isIntersecting) contactReached = true;
    }
    updateFloatingContact();
  });

  floatingContact.hidden = true;
  [hero, schedule, contact, footer].forEach((element) => observed.observe(element));
  document.documentElement.classList.add('site-ready');
}
