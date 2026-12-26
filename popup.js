/* Popup: test a number, set the prefilled message and the country code. */

const DEFAULTS = { country: '20', message: '' };
const el = {
  number: document.getElementById('number'),
  open: document.getElementById('openBtn'),
  preview: document.getElementById('preview'),
  message: document.getElementById('message'),
  country: document.getElementById('country'),
  status: document.getElementById('status')
};

let saveTimer = null;

function load() {
  chrome.storage.sync.get(DEFAULTS, (settings) => {
    el.message.value = settings.message || '';
    el.country.value = settings.country || '20';
    updatePreview();
  });
}

function save() {
  const settings = {
    country: el.country.value.replace(/\D/g, '') || '20',
    message: el.message.value
  };
  chrome.storage.sync.set(settings, () => {
    el.status.textContent = 'تم الحفظ · Saved';
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { el.status.textContent = ''; }, 1400);
  });
}

function updatePreview() {
  const raw = el.number.value.trim();
  if (!raw) {
    el.preview.textContent = '';
    el.preview.className = 'preview';
    return;
  }
  const country = el.country.value.replace(/\D/g, '') || '20';
  const result = WAPhone.normalizePhone(raw, country);
  if (result.ok) {
    el.preview.textContent = WAPhone.pretty(result.intl) + '  ·  wa.me/' + result.digits;
    el.preview.className = 'preview ok';
  } else {
    el.preview.textContent = 'رقم غير صالح · not a valid number';
    el.preview.className = 'preview bad';
  }
}

function openChat() {
  const country = el.country.value.replace(/\D/g, '') || '20';
  const result = WAPhone.normalizePhone(el.number.value, country);
  if (!result.ok) {
    updatePreview();
    return;
  }
  chrome.tabs.create({ url: WAPhone.chatUrl(result.digits, el.message.value) });
}

el.number.addEventListener('input', updatePreview);
el.country.addEventListener('input', () => { updatePreview(); save(); });
el.message.addEventListener('input', () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 400);
});
el.open.addEventListener('click', openChat);
el.number.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') openChat();
});

load();
