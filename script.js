(() => {
  'use strict';

  // Canvas particles - optimized for 240Hz
  const canvas = document.getElementById('bg-canvas');
  const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
  let particles = [];
  let mouse = { x: -9999, y: -9999 };
  let lastTime = 0;
  let rafId = null;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    ctx.scale(dpr, dpr);
  }
  resizeCanvas();

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resizeCanvas, 150);
  }, { passive: true });

  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  }, { passive: true });

  window.addEventListener('mouseleave', () => {
    mouse.x = -9999;
    mouse.y = -9999;
  }, { passive: true });

  const W = () => window.innerWidth;
  const H = () => window.innerHeight;

  class Particle {
    constructor() { this.reset(); }

    reset() {
      this.x = Math.random() * W();
      this.y = Math.random() * H();
      this.size = Math.random() * 1.8 + 0.4;
      this.speedX = (Math.random() - 0.5) * 0.4;
      this.speedY = (Math.random() - 0.5) * 0.4;
      this.opacity = Math.random() * 0.4 + 0.1;
    }

    update(dt) {
      const factor = dt * 60;
      this.x += this.speedX * factor;
      this.y += this.speedY * factor;

      if (mouse.x > 0) {
        const dx = mouse.x - this.x;
        const dy = mouse.y - this.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < 22500) {
          const force = 0.002 * factor;
          this.x -= dx * force;
          this.y -= dy * force;
        }
      }

      if (this.x < -10 || this.x > W() + 10 || this.y < -10 || this.y > H() + 10) {
        this.reset();
      }
    }
  }

  function initParticles() {
    const count = Math.min(Math.floor((W() * H()) / 12000), 80);
    particles = [];
    for (let i = 0; i < count; i++) {
      particles.push(new Particle());
    }
  }

  const GOLD_R = 229, GOLD_G = 57, GOLD_B = 53;

  function animate(time) {
    rafId = requestAnimationFrame(animate);

    const dt = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;

    const w = W(), h = H();
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < particles.length; i++) {
      particles[i].update(dt);
    }

    // Draw connections
    ctx.lineWidth = 0.5;
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const distSq = dx * dx + dy * dy;
        if (distSq < 14400) {
          const opacity = (1 - Math.sqrt(distSq) / 120) * 0.12;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(${GOLD_R},${GOLD_G},${GOLD_B},${opacity})`;
          ctx.stroke();
        }
      }
    }

    // Draw particles
    ctx.beginPath();
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      ctx.moveTo(p.x + p.size, p.y);
      ctx.arc(p.x, p.y, p.size, 0, 6.2832);
    }
    ctx.fillStyle = `rgba(${GOLD_R},${GOLD_G},${GOLD_B},0.35)`;
    ctx.fill();
  }

  initParticles();
  rafId = requestAnimationFrame(animate);

  // Header scroll + scroll indicator + nav active - throttled
  const header = document.getElementById('header');
  const scrollIndicator = document.querySelector('.scroll-indicator');
  const navLinks = document.querySelectorAll('.nav-link[href^="#"]');
  const sections = document.querySelectorAll('section[id]');
  let headerTicking = false;
  window.addEventListener('scroll', () => {
    if (!headerTicking) {
      requestAnimationFrame(() => {
        var y = window.scrollY;
        header.classList.toggle('scrolled', y > 50);

        if (scrollIndicator) {
          scrollIndicator.classList.toggle('hidden', y > 120);
        }

        var current = '';
        sections.forEach(function(sec) {
          if (y >= sec.offsetTop - 200) {
            current = sec.getAttribute('id');
          }
        });
        navLinks.forEach(function(link) {
          link.classList.remove('active');
          if (link.getAttribute('href') === '#' + current) {
            link.classList.add('active');
          }
        });

        headerTicking = false;
      });
      headerTicking = true;
    }
  }, { passive: true });

  // Mobile menu
  const menuToggle = document.getElementById('menuToggle');
  const nav = document.getElementById('nav');

  menuToggle.addEventListener('click', () => {
    nav.classList.toggle('active');
  });

  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => nav.classList.remove('active'));
  });

  // Scroll reveal - batch processed
  const revealElements = document.querySelectorAll(
    '.about-grid, .service-card, .pricing-card, .testimonial-card, .contact-grid, .stat-card, .results-card, .coach-feature, .faq-item'
  );

  const revealObserver = new IntersectionObserver((entries) => {
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        revealObserver.unobserve(entry.target);
      }
    }
  }, { threshold: 0.08, rootMargin: '40px' });

  revealElements.forEach(el => {
    el.classList.add('reveal');
    revealObserver.observe(el);
  });

  // Counter animation - 240Hz smooth
  const statNumbers = document.querySelectorAll('.stat-number');
  const counterObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        const el = entry.target;
        const target = parseInt(el.getAttribute('data-target'));
        const duration = 1200;
        const start = performance.now();

        function tick(now) {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          el.textContent = Math.floor(eased * target);
          if (progress < 1) requestAnimationFrame(tick);
          else el.textContent = target;
        }

        requestAnimationFrame(tick);
        counterObserver.unobserve(el);
      }
    }
  }, { threshold: 0.5 });

  statNumbers.forEach(num => counterObserver.observe(num));

  // Contact form
  const contactForm = document.getElementById('contactForm');
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const btn = contactForm.querySelector('button');
    const originalText = btn.textContent;
    btn.textContent = 'Sent!';
    btn.style.background = '#e53935';
    setTimeout(() => {
      btn.textContent = originalText;
      btn.style.background = '';
      contactForm.reset();
    }, 2500);
  });

  // Premium Payment Modal
  const overlay = document.getElementById('paymentOverlay');
  const closeBtn = document.getElementById('paymentClose');
  const payPage = overlay.querySelector('.payment-page');
  const steps = document.querySelectorAll('.pay-step');
  const views = document.querySelectorAll('.pay-view');
  const cardInput = document.getElementById('pay-card');
  const expiryInput = document.getElementById('pay-expiry');
  const cvvInput = document.getElementById('pay-cvv');
  const nameCardInput = document.getElementById('pay-namecard');
  const payCardDisplay = document.getElementById('payCardDisplay');
  const payCardName = document.getElementById('payCardName');
  const payCardExpiry = document.getElementById('payCardExpiry');
  const payOrderPlan = document.getElementById('payOrderPlan');
  const payOrderPeriod = document.getElementById('payOrderPeriod');
  const payOrderTotal = document.getElementById('payOrderTotal');

  let currentStep = 1;
  let currentMethod = 'card';

  // Clear all validation errors
  function clearErrors() {
    document.querySelectorAll('.pay-field.error').forEach(f => f.classList.remove('error'));
    document.querySelectorAll('.pay-game-select.error').forEach(g => g.classList.remove('error'));
    document.querySelectorAll('.pay-plan-list.error').forEach(p => p.classList.remove('error'));
  }

  // Validate step 1 (Account)
  function validateStep1() {
    clearErrors();
    let valid = true;

    const name = document.getElementById('pay-name');
    const email = document.getElementById('pay-email');
    const ign = document.getElementById('pay-ign');
    const game = document.querySelector('input[name="game"]:checked');

    if (!name.value.trim()) {
      name.closest('.pay-field').classList.add('error');
      valid = false;
    }
    if (!email.value.trim() || !email.value.includes('@')) {
      email.closest('.pay-field').classList.add('error');
      valid = false;
    }
    if (!ign.value.trim()) {
      ign.closest('.pay-field').classList.add('error');
      valid = false;
    }
    if (!game) {
      document.querySelector('.pay-game-select').classList.add('error');
      valid = false;
    }
    return valid;
  }

  // Validate step 2 (Plan)
  function validateStep2() {
    clearErrors();
    const plan = document.querySelector('input[name="plan"]:checked');
    if (!plan) {
      document.querySelector('.pay-plan-list').classList.add('error');
      return false;
    }
    return true;
  }

  // Validate step 3 (Payment)
  function validateStep3() {
    clearErrors();
    if (currentMethod === 'card') {
      let valid = true;
      const card = document.getElementById('pay-card');
      const expiry = document.getElementById('pay-expiry');
      const cvv = document.getElementById('pay-cvv');
      const namecard = document.getElementById('pay-namecard');

      if (!card.value.trim() || card.value.replace(/\s/g, '').length < 16) {
        card.closest('.pay-field').classList.add('error');
        valid = false;
      }
      if (!expiry.value.trim() || expiry.value.length < 5) {
        expiry.closest('.pay-field').classList.add('error');
        valid = false;
      }
      if (!cvv.value.trim() || cvv.value.length < 3) {
        cvv.closest('.pay-field').classList.add('error');
        valid = false;
      }
      if (!namecard.value.trim()) {
        namecard.closest('.pay-field').classList.add('error');
        valid = false;
      }
      return valid;
    }
    if (currentMethod === 'gift') {
      const gift = document.getElementById('pay-gift');
      if (!gift.value.trim()) {
        gift.closest('.pay-field').classList.add('error');
        return false;
      }
    }
    return true;
  }

  window.openPayment = function(el) {
    return;
    const plan = el.getAttribute('data-plan');
    const price = el.getAttribute('data-price');
    const period = el.getAttribute('data-period');

    // Scroll to top FIRST before showing
    window.scrollTo(0, 0);
    if (payPage) payPage.scrollTop = 0;

    // Reset to step 1
    currentStep = 1;
    payGoStep(1, true);

    // Pre-select plan
    const planRadio = document.querySelector('input[name="plan"][value="' + plan + '"]');
    if (planRadio) {
      planRadio.checked = true;
      updateOrderSummary();
    }

    // Update subtitle
    document.getElementById('payStep3Subtitle').textContent =
      price === '0' ? "You won't be charged anything today." : "You won't be charged until your next billing date.";

    // Reset fields
    cardInput.value = '';
    expiryInput.value = '';
    cvvInput.value = '';
    if (nameCardInput) nameCardInput.value = '';
    payCardDisplay.textContent = '\u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022';
    payCardName.textContent = 'YOUR NAME';
    payCardExpiry.textContent = 'MM/YY';

    // Reset method
    currentMethod = 'card';
    paySwitchMethod('card');
    clearErrors();

    // Show overlay
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  };

  window.closePayment = function() {
    overlay.classList.remove('active');
    document.body.style.overflow = '';
    clearErrors();
  };

  closeBtn.addEventListener('click', closePayment);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closePayment(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay.classList.contains('active')) closePayment();
  });

  // Step navigation with validation
  window.payGoStep = function(n, skipValidation) {
    // Validate current step before moving forward
    if (!skipValidation && n > currentStep) {
      if (currentStep === 1 && !validateStep1()) return;
      if (currentStep === 2 && !validateStep2()) return;
      if (currentStep === 3 && !validateStep3()) return;
    }

    currentStep = n;

    // Update views
    views.forEach(v => v.classList.remove('active'));
    const targetView = document.getElementById('payStep' + n);
    if (targetView) targetView.classList.add('active');

    // Update step indicators
    steps.forEach(s => {
      const stepNum = parseInt(s.getAttribute('data-step'));
      s.classList.remove('active', 'done');
      if (stepNum === n) s.classList.add('active');
      else if (stepNum < n) s.classList.add('done');
    });

    // Update order summary on step 3
    if (n === 3) updateOrderSummary();

    // Scroll to top of modal
    if (payPage) payPage.scrollTop = 0;
    clearErrors();
  };

  function updateOrderSummary() {
    const selected = document.querySelector('input[name="plan"]:checked');
    if (selected) {
      payOrderPlan.textContent = selected.value;
      payOrderPeriod.textContent = selected.getAttribute('data-period');
      payOrderTotal.innerHTML = '&euro;' + selected.getAttribute('data-price');
    }
  }

  document.querySelectorAll('input[name="plan"]').forEach(radio => {
    radio.addEventListener('change', () => {
      updateOrderSummary();
      document.querySelector('.pay-plan-list').classList.remove('error');
    });
  });

  // Clear game error on selection
  document.querySelectorAll('input[name="game"]').forEach(radio => {
    radio.addEventListener('change', () => {
      document.querySelector('.pay-game-select').classList.remove('error');
    });
  });

  // Clear field errors on input
  document.querySelectorAll('.pay-field input').forEach(input => {
    input.addEventListener('input', () => {
      input.closest('.pay-field').classList.remove('error');
    });
  });

  // Switch payment method
  window.paySwitchMethod = function(method) {
    currentMethod = method;
    document.querySelectorAll('.pay-method-tab').forEach(tab => {
      tab.classList.toggle('active', tab.getAttribute('data-method') === method);
    });
    document.querySelectorAll('.pay-method-content').forEach(content => {
      content.classList.remove('active');
    });
    const targetId = 'payMethod' + method.charAt(0).toUpperCase() + method.slice(1);
    const targetContent = document.getElementById(targetId);
    if (targetContent) targetContent.classList.add('active');
    clearErrors();
  };

  // Card number formatting + live preview
  cardInput.addEventListener('input', (e) => {
    let v = e.target.value.replace(/\D/g, '').substring(0, 16);
    e.target.value = v.replace(/(\d{4})(?=\d)/g, '$1 ');
    if (v.length > 0) {
      const formatted = v.replace(/(.{4})/g, '$1 ').trim();
      payCardDisplay.textContent = formatted.padEnd(19, '\u2022');
    } else {
      payCardDisplay.textContent = '\u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022 \u2022\u2022\u2022\u2022';
    }
    e.target.closest('.pay-field').classList.remove('error');
  });

  // Expiry formatting + live preview
  expiryInput.addEventListener('input', (e) => {
    let v = e.target.value.replace(/\D/g, '').substring(0, 4);
    if (v.length >= 2) v = v.substring(0, 2) + '/' + v.substring(2);
    e.target.value = v;
    payCardExpiry.textContent = v || 'MM/YY';
    e.target.closest('.pay-field').classList.remove('error');
  });

  // CVV numbers only
  cvvInput.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/\D/g, '').substring(0, 4);
    e.target.closest('.pay-field').classList.remove('error');
  });

  // Cardholder name live preview
  if (nameCardInput) {
    nameCardInput.addEventListener('input', (e) => {
      payCardName.textContent = e.target.value.toUpperCase() || 'YOUR NAME';
      e.target.closest('.pay-field').classList.remove('error');
    });
  }

  // Gift card formatting
  const giftInput = document.getElementById('pay-gift');
  if (giftInput) {
    giftInput.addEventListener('input', (e) => {
      let v = e.target.value.replace(/[^A-Za-z0-9]/g, '').substring(0, 16);
      e.target.value = v.replace(/(.{4})(?=.)/g, '$1-');
      e.target.closest('.pay-field').classList.remove('error');
    });
  }

  // Process payment
  window.payProcess = function() {
    if (!validateStep3()) return;

    const btn = document.getElementById('paySubmitBtn');
    const btnSpan = btn.querySelector('span');
    const btnSvg = btn.querySelector('svg');
    const originalHTML = btn.innerHTML;

    btn.disabled = true;
    btn.classList.add('loading');
    btnSpan.textContent = 'Processing...';
    btnSvg.style.display = 'none';

    setTimeout(() => {
      // Show success
      views.forEach(v => v.classList.remove('active'));
      document.getElementById('paySuccess').classList.add('active');
      steps.forEach(s => s.classList.remove('active', 'done'));
      currentStep = 4;

      btn.disabled = false;
      btn.classList.remove('loading');
      btn.innerHTML = originalHTML;

      if (payPage) payPage.scrollTop = 0;
    }, 2400);
  };

  document.querySelectorAll('.faq-question').forEach(function(btn) {
    btn.addEventListener('click', function() {
      var item = this.parentElement;
      var isActive = item.classList.contains('active');

      document.querySelectorAll('.faq-item.active').forEach(function(el) {
        el.classList.remove('active');
        el.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
      });

      if (!isActive) {
        item.classList.add('active');
        this.setAttribute('aria-expanded', 'true');
      }
    });
  });

  document.querySelectorAll('.contact-detail[data-copy]').forEach(function(el) {
    function doCopy() {
      var text = el.getAttribute('data-copy');
      navigator.clipboard.writeText(text).then(function() {
        var toast = el.querySelector('.copy-toast');
        if (toast) {
          toast.classList.add('show');
          setTimeout(function() { toast.classList.remove('show'); }, 1500);
        }
      });
    }
    el.addEventListener('click', doCopy);
    el.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); doCopy(); }
    });
  });
})();
