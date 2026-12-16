// Warsztat Motława: drobne usprawnienia. Strona działa także bez JS.

// ---------- 1. Status "otwarte / zamknięte" (czas polski) ----------
const HOURS = { 1: [8, 18], 2: [8, 18], 3: [8, 18], 4: [8, 18], 5: [8, 18], 6: [9, 14] }; // 0 = niedziela
const DAY_NAMES = ['niedzielę', 'poniedziałek', 'wtorek', 'środę', 'czwartek', 'piątek', 'sobotę'];

function nowInPoland() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Warsaw', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type).value;
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { day, time: Number(get('hour')) + Number(get('minute')) / 60 };
}

function updateOpenStatus() {
  const el = document.querySelector('[data-open-status]');
  if (!el) return;
  const { day, time } = nowInPoland();
  const today = HOURS[day];

  if (today && time >= today[0] && time < today[1]) {
    el.textContent = `Teraz otwarte · do ${today[1]}:00`;
    el.classList.add('is-open');
  } else {
    for (let d = 0; d < 8; d++) {
      const idx = (day + d) % 7;
      const h = HOURS[idx];
      if (!h || (d === 0 && time >= h[0])) continue;
      const when = d === 0 ? 'dziś' : d === 1 ? 'jutro' : `w ${DAY_NAMES[idx]}`;
      el.textContent = `Teraz zamknięte · otwieramy ${when} o ${h[0]}:00`;
      break;
    }
  }

  document.querySelectorAll('.hours [data-days]').forEach((row) => {
    row.classList.toggle('today', row.dataset.days.split(',').map(Number).includes(day));
  });
}
updateOpenStatus();

// ---------- 2. Mapa Google ładowana dopiero po kliknięciu ----------
// Zapytanie mapy bierzemy z atrybutu data-map-query w HTML.
// Prawdziwy klient: wpisz tam dokładną nazwę firmy + adres (tak jak w wizytówce Google),
// wtedy mapa pokaże pinezkę z nazwą firmy.
const map = document.querySelector('[data-map]');
map?.querySelector('[data-map-load]')?.addEventListener('click', () => {
  const iframe = document.createElement('iframe');
  iframe.src = `https://www.google.com/maps?q=${encodeURIComponent(map.dataset.mapQuery)}&z=13&output=embed`;
  iframe.title = 'Mapa Google: dojazd do warsztatu';
  iframe.referrerPolicy = 'no-referrer-when-downgrade';
  iframe.allowFullscreen = true;
  map.replaceChildren(iframe);
  map.classList.add('loaded');
});

// ---------- 3. Formularz (Web3Forms) bez przeładowania strony ----------
const form = document.querySelector('[data-form]');
const statusEl = document.querySelector('[data-form-status]');

form?.addEventListener('submit', async (e) => {
  e.preventDefault(); // przeglądarka już sprawdziła wymagane pola
  const button = form.querySelector('[type="submit"]');
  const show = (msg, cls) => { statusEl.textContent = msg; statusEl.className = `form-status ${cls}`; };

  if (form.elements.access_key.value === 'DEMO') {
    show('Wersja demonstracyjna: formularz działa, ale wiadomość nie została wysłana.', 'ok');
    form.reset();
    return;
  }

  button.disabled = true;
  button.textContent = 'Wysyłanie…';
  try {
    const res = await fetch(form.action, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new FormData(form),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);
    show('Dziękujemy! Oddzwonimy najszybciej, jak to możliwe.', 'ok');
    form.reset();
  } catch {
    show('Nie udało się wysłać wiadomości. Zadzwoń do nas: 58 000 00 00.', 'err');
  } finally {
    button.disabled = false;
    button.textContent = 'Wyślij zapytanie';
  }
});
