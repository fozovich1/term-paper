// ===== Сховище даних =====
const STORAGE_KEY = 'crm-clients-v1';

let clients = loadClients();

function loadClients() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(data)) return data;
  } catch {}
  // Демо-дані при першому запуску
  return [
    { id: 'c1', name: 'Олена Коваленко', email: 'olena@example.com', phone: '+380501112233', status: 'vip', dealSum: 25000 },
    { id: 'c2', name: 'Іван Петренко', email: 'ivan@example.com', phone: '+380671234567', status: 'active', dealSum: 8400 },
    { id: 'c3', name: 'Марія Іваненко', email: 'maria@example.com', phone: '+380931234567', status: 'new', dealSum: 0 },
    { id: 'c4', name: 'Андрій Сидоренко', email: 'andriy@example.com', phone: '+380991112233', status: 'lost', dealSum: 0 },
  ];
}

function saveClients() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(clients));
}

// ===== Навігація між розділами =====
const pageTitle = document.getElementById('pageTitle');
const navBtns = document.querySelectorAll('.nav__btn');
const views = document.querySelectorAll('.view');

const TITLES = {
  dashboard: 'Дашборд',
  clients: 'Клієнти',
  deals: 'Угоди',
};

navBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const view = btn.dataset.view;
    navBtns.forEach(b => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    views.forEach(v => v.classList.remove('is-active'));
    document.getElementById('view-' + view).classList.add('is-active');
    pageTitle.textContent = TITLES[view];
  });
});

// ===== Дашборд: статистика + останні клієнти =====
function renderDashboard() {
  document.getElementById('statClients').textContent = clients.length;
  const active = clients.filter(c => c.status === 'active' || c.status === 'vip');
  document.getElementById('statDeals').textContent = active.length;
  const sum = clients.reduce((acc, c) => acc + (c.dealSum || 0), 0);
  document.getElementById('statSum').textContent = sum.toLocaleString('uk-UA');

  const recent = document.getElementById('recentClients');
  recent.innerHTML = '';
  clients.slice(-5).reverse().forEach(c => {
    const li = document.createElement('li');
    li.innerHTML = `<b>${c.name}</b><span>${c.email}</span>`;
    recent.appendChild(li);
  });
}

// ===== Клієнти: таблиця =====
const clientsBody = document.getElementById('clientsBody');
const searchInput = document.getElementById('searchInput');
const statusFilter = document.getElementById('statusFilter');

const STATUS_LABEL = { new: 'Новий', active: 'Активний', vip: 'VIP', lost: 'Втрачений' };

function renderClients() {
  const q = searchInput.value.trim().toLowerCase();
  const status = statusFilter.value;

  const filtered = clients.filter(c => {
    const matchStatus = status === 'all' || c.status === status;
    const matchQuery = !q ||
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.includes(q);
    return matchStatus && matchQuery;
  });

  clientsBody.innerHTML = '';
  if (!filtered.length) {
    clientsBody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:#94a3b8;padding:24px;">Нічого не знайдено</td></tr>`;
    return;
  }

  filtered.forEach(c => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${c.name}</td>
      <td>${c.email}</td>
      <td>${c.phone}</td>
      <td><span class="badge badge--${c.status}">${STATUS_LABEL[c.status]}</span></td>
      <td>
        <div class="actions">
          <button title="Редагувати" data-edit="${c.id}">✏️</button>
          <button class="delete" title="Видалити" data-del="${c.id}">🗑️</button>
        </div>
      </td>
    `;
    clientsBody.appendChild(tr);
  });
}

// Обробка кнопок у таблиці
clientsBody.addEventListener('click', e => {
  const editId = e.target.dataset.edit;
  const delId = e.target.dataset.del;
  if (editId) openModal(editId);
  if (delId) {
    if (confirm('Видалити клієнта?')) {
      clients = clients.filter(c => c.id !== delId);
      saveClients();
      renderAll();
    }
  }
});

// ===== Угоди (канбан) =====
function renderDeals() {
  document.querySelectorAll('.deals-list').forEach(l => l.innerHTML = '');
  clients.forEach(c => {
    const list = document.querySelector(`.deals-list[data-list="${c.status}"]`);
    if (!list) return;
    const card = document.createElement('div');
    card.className = 'deal-card';
    card.innerHTML = `
      <div class="deal-card__name">${c.name}</div>
      <div class="deal-card__email">${c.email}</div>
    `;
    list.appendChild(card);
  });
}

// ===== Модалка =====
const modal = document.getElementById('clientModal');
const clientForm = document.getElementById('clientForm');
const modalTitle = document.getElementById('modalTitle');
const addClientBtn = document.getElementById('addClientBtn');

function openModal(id = null) {
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  clientForm.reset();

  if (id) {
    const c = clients.find(x => x.id === id);
    modalTitle.textContent = 'Редагувати клієнта';
    document.getElementById('clientId').value = c.id;
    document.getElementById('clientName').value = c.name;
    document.getElementById('clientEmail').value = c.email;
    document.getElementById('clientPhone').value = c.phone;
    document.getElementById('clientStatus').value = c.status;
  } else {
    modalTitle.textContent = 'Новий клієнт';
    document.getElementById('clientId').value = '';
  }
}

function closeModal() {
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
}

addClientBtn.addEventListener('click', () => openModal());
modal.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', closeModal));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
});

// Збереження форми
clientForm.addEventListener('submit', e => {
  e.preventDefault();
  const id = document.getElementById('clientId').value;
  const name = document.getElementById('clientName').value.trim();
  const email = document.getElementById('clientEmail').value.trim();
  const phone = document.getElementById('clientPhone').value.trim();
  const status = document.getElementById('clientStatus').value;

  if (id) {
    const c = clients.find(x => x.id === id);
    Object.assign(c, { name, email, phone, status });
  } else {
    clients.push({
      id: 'c' + Date.now(),
      name, email, phone, status,
      dealSum: 0
    });
  }
  saveClients();
  renderAll();
  closeModal();
});

// ===== Скидання даних =====
document.getElementById('resetData').addEventListener('click', () => {
  if (confirm('Скинути всі дані до демо-стану?')) {
    localStorage.removeItem(STORAGE_KEY);
    clients = loadClients();
    saveClients();
    renderAll();
  }
});

// ===== Загальний рендер =====
function renderAll() {
  renderDashboard();
  renderClients();
  renderDeals();
}

// ===== Пошук та фільтр =====
searchInput.addEventListener('input', renderClients);
statusFilter.addEventListener('change', renderClients);

// ===== Старт =====
renderAll();