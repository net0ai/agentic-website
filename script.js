/* Agentic.ae — coming-soon landing
 * Light client behaviour: reveal on load, ambient sand particles,
 * and form submission to the platform Brain lead-capture API.
 */

(() => {
  // Same-origin proxy: nginx forwards /api/edge/marketing-interest to Brain.
  const ENDPOINT =
    (typeof window !== 'undefined' && window.AGENTIC_INTEREST_ENDPOINT) ||
    '/api/edge/marketing-interest';

  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const reveals = document.querySelectorAll('.reveal');
  requestAnimationFrame(() => {
    reveals.forEach((el) => {
      const delay = Number(el.dataset.revealDelay || 0);
      window.setTimeout(() => el.classList.add('is-in'), delay);
    });
  });

  const form = document.getElementById('interest-form');
  const status = document.getElementById('form-status');

  /** @param {"info"|"error"|"success"} state @param {string} message */
  const setStatus = (state, message) => {
    if (!status) return;
    status.dataset.state = state;
    status.textContent = message;
  };

  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      const formEl = /** @type {HTMLFormElement} */ (form);
      const data = new FormData(formEl);
      const payload = {
        name: String(data.get('name') || '').trim(),
        email: String(data.get('email') || '').trim(),
        message: String(data.get('message') || '').trim(),
      };

      if (!payload.name || !payload.email) {
        setStatus('error', 'Please share your name and email.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
        setStatus('error', 'That email looks off — mind double-checking?');
        return;
      }

      const button = formEl.querySelector("button[type='submit']");
      if (button) button.setAttribute('disabled', 'true');
      setStatus('info', 'Sending…');

      try {
        const res = await fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...payload,
            source: 'agentic.ae/coming-soon',
            referrer: document.referrer || null,
            user_agent: navigator.userAgent,
          }),
        });

        if (!res.ok) {
          const text = await res.text().catch(() => '');
          throw new Error(text || `${res.status} ${res.statusText}`);
        }

        setStatus('success', "You're on the list. We'll be in touch soon — شكراً.");
        formEl.reset();
      } catch (err) {
        console.error('[interest] submit failed', err);
        setStatus('error', 'Something went wrong. Please try again in a moment.');
      } finally {
        if (button) button.removeAttribute('disabled');
      }
    });
  }

  const canvas = /** @type {HTMLCanvasElement | null} */ (document.getElementById('particles'));
  if (canvas && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      let width = 0;
      let height = 0;
      let dpr = Math.min(window.devicePixelRatio || 1, 2);
      const motes = [];

      const COUNT = window.innerWidth < 720 ? 36 : 64;

      const resize = () => {
        width = window.innerWidth;
        height = window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };

      const seed = () => {
        motes.length = 0;
        for (let i = 0; i < COUNT; i++) {
          motes.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: Math.random() * 1.6 + 0.4,
            vx: (Math.random() - 0.5) * 0.12,
            vy: -Math.random() * 0.25 - 0.05,
            a: Math.random() * 0.5 + 0.2,
            phase: Math.random() * Math.PI * 2,
          });
        }
      };

      let rafId = 0;
      const tick = (now) => {
        ctx.clearRect(0, 0, width, height);
        for (const m of motes) {
          m.x += m.vx + Math.sin(now / 1400 + m.phase) * 0.08;
          m.y += m.vy;
          if (m.y < -10) {
            m.y = height + 10;
            m.x = Math.random() * width;
          }
          if (m.x < -10) m.x = width + 10;
          if (m.x > width + 10) m.x = -10;

          ctx.beginPath();
          ctx.fillStyle = `rgba(255, 222, 160, ${m.a})`;
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
        rafId = requestAnimationFrame(tick);
      };

      const start = () => {
        resize();
        seed();
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(tick);
      };

      window.addEventListener('resize', () => {
        resize();
        seed();
      });

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) cancelAnimationFrame(rafId);
        else rafId = requestAnimationFrame(tick);
      });

      start();
    }
  }
})();
