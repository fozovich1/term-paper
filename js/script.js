// ===== 1. Плавна прокрутка =====
document.getElementById('scrollBtn').addEventListener('click', () => {
  document.getElementById('cards').scrollIntoView({ behavior: 'smooth' });
});

// ===== 2. Кошик (лічильник обраних) =====
const cartCount = document.getElementById('cartCount');
const STORAGE_KEY = 'webanim-selected';

function loadSelected() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveSelected(ids) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
}

function updateCart(ids) {
  cartCount.textContent = ids.length;
  cartCount.classList.remove('bump');
  void cartCount.offsetWidth;
  cartCount.classList.add('bump');
}

let selectedIds = loadSelected();
updateCart(selectedIds);

// ===== 3. Картки =====
document.querySelectorAll('[data-card]').forEach(card => {
  const counterEl = card.querySelector('[data-count]');
  const imageEl   = card.querySelector('.card__image');
  const toggleBtn = card.querySelector('[data-toggle]');
  const id        = card.dataset.id;
  let clicks = 0;

  // Відновлення стану з localStorage
  if (selectedIds.includes(id)) {
    card.classList.add('is-selected');
  }

  // Клік по картці
  card.addEventListener('click', (e) => {
    if (e.target.closest('[data-toggle]')) return;

    clicks++;
    counterEl.textContent = clicks;

    // Підстрибування
    card.animate([
      { transform: 'translateY(0) scale(1)' },
      { transform: 'translateY(-10px) scale(1.02)' },
      { transform: 'translateY(0) scale(1)' }
    ], { duration: 400, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' });

    // Перемикання стану «Обрано»
    card.classList.toggle('is-selected');
    if (card.classList.contains('is-selected')) {
      if (!selectedIds.includes(id)) selectedIds.push(id);
    } else {
      selectedIds = selectedIds.filter(x => x !== id);
    }
    saveSelected(selectedIds);
    updateCart(selectedIds);

    // Обертання зображення
    imageEl.classList.remove('is-spinning');
    void imageEl.offsetWidth;
    imageEl.classList.add('is-spinning');

    // Ripple
    const rect = card.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
    ripple.style.top  = `${e.clientY - rect.top  - size / 2}px`;
    card.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  });

  // Подвійний клік → 3D-переворот
  card.addEventListener('dblclick', (e) => {
    if (e.target.closest('[data-toggle]')) return;
    card.classList.remove('is-flipped');
    void card.offsetWidth;
    card.classList.add('is-flipped');
    card.addEventListener('animationend', () => card.classList.remove('is-flipped'), { once: true });
  });

  // Кнопка «Детальніше»
  toggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const details = card.querySelector('[data-details]');
    const isOpen = details.classList.toggle('is-open');
    toggleBtn.textContent = isOpen ? 'Згорнути' : 'Детальніше';
  });
});

// ===== 4. Фільтр карток =====
document.querySelectorAll('.filter').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter').forEach(b => b.classList.remove('is-active'));
    btn.classList.add('is-active');

    const filter = btn.dataset.filter;

    document.querySelectorAll('[data-card]').forEach(card => {
      const match = filter === 'all' || card.dataset.category === filter;

      // Скасувати попередню анімацію, якщо була
      if (card._filterAnim) {
        card._filterAnim.cancel();
        card._filterAnim = null;
      }

      if (match) {
        // Прибрати приглушення
        card.classList.remove('is-dimmed');
        // Анімація появи
        card._filterAnim = card.animate([
          { opacity: 0.3, transform: 'scale(0.95)', filter: 'grayscale(0.7)' },
          { opacity: 1, transform: 'scale(1)', filter: 'grayscale(0)' }
        ], { duration: 300, easing: 'ease-out' });
      } else {
        // Додати приглушення
        card.classList.add('is-dimmed');
        card._filterAnim = card.animate([
          { opacity: 1, transform: 'scale(1)', filter: 'grayscale(0)' },
          { opacity: 0.3, transform: 'scale(0.95)', filter: 'grayscale(0.7)' }
        ], { duration: 300, easing: 'ease-in' });
      }
    });
  });
});

// ===== 5. Карусель =====
(function initCarousel() {
  const carousel = document.querySelector('[data-carousel]');
  if (!carousel) return;

  const track = carousel.querySelector('[data-track]');
  const slides = carousel.querySelectorAll('.carousel__slide');
  const prevBtn = carousel.querySelector('[data-prev]');
  const nextBtn = carousel.querySelector('[data-next]');
  const dotsContainer = carousel.querySelector('[data-dots]');

  let index = 0;
  const total = slides.length;

  // Створення точок
  slides.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.className = 'carousel__dot' + (i === 0 ? ' is-active' : '');
    dot.addEventListener('click', () => goTo(i));
    dotsContainer.appendChild(dot);
  });
  const dots = dotsContainer.querySelectorAll('.carousel__dot');

  function goTo(i) {
    index = (i + total) % total;
    track.style.transform = `translateX(-${index * 100}%)`;
    dots.forEach((d, idx) => d.classList.toggle('is-active', idx === index));
  }

  prevBtn.addEventListener('click', () => goTo(index - 1));
  nextBtn.addEventListener('click', () => goTo(index + 1));

  // Автопрокрутка
  let auto = setInterval(() => goTo(index + 1), 4000);
  carousel.addEventListener('mouseenter', () => clearInterval(auto));
  carousel.addEventListener('mouseleave', () => {
    auto = setInterval(() => goTo(index + 1), 4000);
  });

  // Свайп (touch)
  let startX = 0;
  track.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
  track.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) goTo(index + (dx < 0 ? 1 : -1));
  });
})();

// ===== 6. Анімовані лічильники =====
(function initCounters() {
  const numbers = document.querySelectorAll('.stat__number');
  if (!numbers.length) return;

  function animateNumber(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    const target = +el.dataset.target;
    const duration = 1500;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.floor(eased * target).toLocaleString('uk-UA');
      if (progress < 1) requestAnimationFrame(tick);
      else el.textContent = target.toLocaleString('uk-UA');
    }
    requestAnimationFrame(tick);
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateNumber(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  numbers.forEach(n => observer.observe(n));
})();

// ===== 7. Акордеон =====
document.querySelectorAll('.accordion__header').forEach(header => {
  header.addEventListener('click', () => {
    const item = header.closest('.accordion__item');
    const isOpen = item.classList.contains('is-open');
    document.querySelectorAll('.accordion__item').forEach(el => {
      el.classList.remove('is-open');
    });
    if (!isOpen) item.classList.add('is-open');
  });
});

// ===== 8. Модалка =====
const modal = document.getElementById('modal');
const openModalBtn = document.getElementById('openModal');

function openModal() {
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

openModalBtn.addEventListener('click', openModal);
modal.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', closeModal));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
});

// ===== 9. Пульс заголовка (WAAPI) =====
document.querySelector('.hero__title').addEventListener('click', function () {
  this.animate([
    { transform: 'scale(1)' },
    { transform: 'scale(1.08)' },
    { transform: 'scale(1)' }
  ], { duration: 500, easing: 'ease-in-out' });
});

// ===== 10. Індикатор прокрутки =====
const progressBar = document.createElement('div');
progressBar.style.cssText = `
  position: fixed; top: 0; left: 0; height: 3px;
  background: #2563eb; width: 0%; z-index: 300;
  transition: width 100ms linear;
`;
document.body.appendChild(progressBar);

window.addEventListener('scroll', () => {
  const scrolled = window.scrollY;
  const total = document.documentElement.scrollHeight - window.innerHeight;
  progressBar.style.width = `${(scrolled / total) * 100}%`;
});

// ===== 11. Анімація появи карток при прокрутці (IntersectionObserver) =====
(function initCardAppear() {
  const cards = document.querySelectorAll('[data-card]');
  if (!cards.length) return;

  // Якщо браузер не підтримує IntersectionObserver — просто показуємо всі
  if (!('IntersectionObserver' in window)) {
    cards.forEach(c => c.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        // Невелика затримка для кожної картки — ефект «каскаду»
        setTimeout(() => {
          entry.target.classList.add('is-visible');
        }, i * 100);
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.15,
    rootMargin: '0px 0px -50px 0px'
  });

  cards.forEach(card => observer.observe(card));
})();