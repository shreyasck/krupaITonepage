/* Mobile nav toggle */
(function () {
  const toggle = document.querySelector('.nav-toggle');
  const list = document.getElementById('nav-list');
  if (!toggle || !list) return;
  toggle.addEventListener('click', () => {
    const open = list.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  list.addEventListener('click', (e) => {
    if (e.target.closest('a')) {
      list.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });
})();

/* Sticky header: always visible; compact when scrolled */
(function () {
  const header = document.querySelector('.site-header');
  if (!header) return;
  let lastY = window.scrollY || 0;
  let ticking = false;
  const compactAt = 80;

  function update() {
    const y = window.scrollY || 0;
    // Compact & stuck states; keep header always visible
    if (y > 10) header.classList.add('is-stuck'); else header.classList.remove('is-stuck');
    if (y > compactAt) header.classList.add('is-compact'); else header.classList.remove('is-compact');
    lastY = y;
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(update);
      ticking = true;
    }
  }, { passive: true });

  update();
})();

/* Slider logic */
(function () {
  const slider = document.querySelector('.slider');
  if (!slider) return;
  const slides = Array.from(slider.querySelectorAll('.slide'));
  const prev = slider.querySelector('.slider-btn.prev');
  const next = slider.querySelector('.slider-btn.next');
  const dotsWrap = slider.querySelector('.slider-dots');
  let idx = 0;
  let timer = null;
  const delay = parseInt(slider.getAttribute('data-autoplay') || '6000', 10);

  function go(to) {
    const nextIndex = (to + slides.length) % slides.length;
    slides[idx].classList.remove('is-active');
    slides[nextIndex].classList.add('is-active');
    idx = nextIndex;
    updateDots();
  }

  function updateDots() {
    if (!dotsWrap) return;
    dotsWrap.querySelectorAll('button').forEach((b, i) => {
      b.setAttribute('aria-selected', String(i === idx));
      b.setAttribute('tabindex', i === idx ? '0' : '-1');
    });
  }

  function start() {
    stop();
    timer = setInterval(() => go(idx + 1), delay);
  }
  function stop() { if (timer) clearInterval(timer); timer = null; }

  // Build dots
  if (dotsWrap) {
    slides.forEach((_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-label', `Go to slide ${i + 1}`);
      b.addEventListener('click', () => { go(i); start(); });
      dotsWrap.appendChild(b);
    });
  }
  updateDots();

  prev?.addEventListener('click', () => { go(idx - 1); start(); });
  next?.addEventListener('click', () => { go(idx + 1); start(); });

  // Pause on hover/focus
  slider.addEventListener('mouseenter', stop);
  slider.addEventListener('mouseleave', start);
  slider.addEventListener('focusin', stop);
  slider.addEventListener('focusout', start);

  // Keyboard navigation
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { go(idx - 1); start(); }
    if (e.key === 'ArrowRight') { go(idx + 1); start(); }
  });

  start();
})();

/* Reveal on scroll */
(function () {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || els.length === 0) {
    els.forEach(el => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('is-visible');
        io.unobserve(e.target);
      }
    }
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
  els.forEach(el => io.observe(el));
})();

/* Footer year */
(function () {
  const span = document.getElementById('year');
  if (span) span.textContent = String(new Date().getFullYear());
})();

/* Contact form AJAX */
(function () {
  const form = document.getElementById('contact-form');
  if (!form) return;
  const status = form.querySelector('.form-status');
  const btn = form.querySelector('button[type="submit"]');

  function setStatus(text, isError = false) {
    if (status) {
      status.textContent = text;
      status.style.color = isError ? 'var(--danger)' : 'var(--muted)';
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    setStatus('Sending…');
    btn?.setAttribute('disabled', 'true');
    try {
      const fd = new FormData(form);
      // Basic client-side guard
      if (!fd.get('name') || !fd.get('email') || !fd.get('message')) {
        setStatus('Please fill the required fields.', true);
        btn?.removeAttribute('disabled');
        return;
      }
      const res = await fetch(form.getAttribute('action') || 'contact.php', {
        method: 'POST',
        body: fd,
        headers: { 'X-Requested-With': 'fetch' }
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success) {
        setStatus('Thanks! We will get back to you shortly.');
        form.reset();
      } else {
        setStatus(json.message || 'Failed to send. Please try again.', true);
      }
    } catch (err) {
      console.error(err);
      setStatus('Network error. Please try again.', true);
    } finally {
      btn?.removeAttribute('disabled');
    }
  });
})();
