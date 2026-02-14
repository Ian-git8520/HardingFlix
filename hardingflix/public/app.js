const state = {
  token: localStorage.getItem('hf_token') || '',
  user: JSON.parse(localStorage.getItem('hf_user') || 'null'),
  movies: [],
  genres: [],
  page: 1,
  totalPages: 1,
  activeGenre: '',
  activeQuery: '',
  stripe: null,
  stripeElements: null,
  stripeClientSecret: '',
  paymentConfig: {
    stripeEnabled: false,
    paypalEnabled: false,
    mpesaEnabled: false,
    demoPaymentsEnabled: true
  }
};

const page = document.body.dataset.page;

function setStatus(message, kind = '') {
  const status = document.getElementById('status');
  if (!status) return;
  status.className = `status ${kind}`.trim();
  status.textContent = message;
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;

  const response = await fetch(path, { ...options, headers });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function saveAuth(token, user) {
  state.token = token;
  state.user = user;
  localStorage.setItem('hf_token', token);
  localStorage.setItem('hf_user', JSON.stringify(user));
}

function logout() {
  localStorage.removeItem('hf_token');
  localStorage.removeItem('hf_user');
  window.location.href = '/';
}

function movieUrl(pageNum, genre = '', query = '') {
  const params = new URLSearchParams({ page: String(pageNum) });
  if (genre) params.set('genre', genre);
  if (query) params.set('query', query);
  return `/api/movies?${params.toString()}`;
}

async function loadMovies(pageNum = 1, genre = '', query = '') {
  const data = await api(movieUrl(pageNum, genre, query), { method: 'GET' });
  state.page = data.page || pageNum;
  state.totalPages = data.totalPages || 1;
  if (pageNum === 1) state.movies = data.movies || [];
  else state.movies = state.movies.concat(data.movies || []);
  return state.movies;
}

function renderMovieCard(movie, includeLink = true) {
  const href = includeLink ? `/movie.html?id=${encodeURIComponent(movie.id)}` : '#';
  return `
    <a class="card" href="${href}">
      <img src="${movie.thumbnail}" alt="${movie.title}" loading="lazy" />
      <div class="meta">
        <h3>${movie.title}</h3>
        <small>${movie.genre} | ${movie.year || 'N/A'} | ${movie.duration}</small>
      </div>
    </a>
  `;
}

async function loadGenres() {
  const data = await api('/api/movies/genres', { method: 'GET' });
  state.genres = data.genres || [];
  return state.genres;
}

function bindDashboardFilters() {
  const genreSelect = document.getElementById('genreSelect');
  const searchInput = document.getElementById('searchInput');
  const filterBtn = document.getElementById('filterBtn');
  const loadMoreBtn = document.getElementById('loadMoreBtn');

  filterBtn?.addEventListener('click', async () => {
    state.activeGenre = genreSelect.value;
    state.activeQuery = searchInput.value.trim();
    await loadMovies(1, state.activeGenre, state.activeQuery);
    renderDashboardGrid();
  });

  loadMoreBtn?.addEventListener('click', async () => {
    if (state.page >= state.totalPages) {
      setStatus('No more results to load.');
      return;
    }
    await loadMovies(state.page + 1, state.activeGenre, state.activeQuery);
    renderDashboardGrid();
  });
}

function renderDashboardGrid() {
  const grid = document.getElementById('movieGrid');
  if (!grid) return;
  grid.innerHTML = state.movies.map(m => renderMovieCard(m, true)).join('');
}

async function initLanding() {
  const movies = await loadMovies(1);
  const heroMovie = movies[0];
  const hero = document.getElementById('hero');
  if (!heroMovie) {
    hero.innerHTML = '<div class="overlay"><h1>HardingFlix</h1><p>No movies available right now.</p></div>';
    return;
  }

  hero.innerHTML = `
    <img src="${heroMovie.thumbnail}" alt="${heroMovie.title}" />
    <div class="overlay">
      <h1>${heroMovie.title}</h1>
      <p>${heroMovie.synopsis}</p>
      <a class="btn primary" href="/register.html">Watch Now</a>
      <a class="btn ghost" href="/login.html" style="margin-left: 8px;">I have an account</a>
    </div>
  `;

  const grid = document.getElementById('movieGrid');
  grid.innerHTML = movies.slice(0, 12).map(m => renderMovieCard(m, false)).join('');
}

async function initRegister() {
  const button = document.getElementById('registerBtn');
  button?.addEventListener('click', async () => {
    try {
      setStatus('Creating your account...');
      const payload = {
        name: document.getElementById('name').value,
        email: document.getElementById('email').value,
        password: document.getElementById('password').value
      };
      const data = await api('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) });
      saveAuth(data.token, data.user);
      setStatus('Account created. Redirecting...', 'success');
      setTimeout(() => (window.location.href = '/app.html'), 600);
    } catch (error) {
      setStatus(error.message, 'error');
    }
  });
}

async function initLogin() {
  const button = document.getElementById('loginBtn');
  button?.addEventListener('click', async () => {
    try {
      setStatus('Signing in...');
      const payload = {
        email: document.getElementById('email').value,
        password: document.getElementById('password').value
      };
      const data = await api('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) });
      saveAuth(data.token, data.user);
      setStatus('Welcome back. Redirecting...', 'success');
      setTimeout(() => (window.location.href = '/app.html'), 500);
    } catch (error) {
      setStatus(error.message, 'error');
    }
  });
}

async function protectPage() {
  if (!state.token) {
    window.location.href = '/login.html';
    return false;
  }
  try {
    const data = await api('/api/me', { method: 'GET' });
    saveAuth(state.token, data.user);
    return true;
  } catch {
    logout();
    return false;
  }
}

async function initDashboard() {
  if (!(await protectPage())) return;
  document.getElementById('welcome').textContent = `Welcome, ${state.user.name}`;
  document.getElementById('planInfo').textContent = `Current Plan: ${state.user.plan}`;
  document.getElementById('logoutBtn')?.addEventListener('click', logout);

  const genreSelect = document.getElementById('genreSelect');
  try {
    const genres = await loadGenres();
    genreSelect.innerHTML = `<option value="">All Genres</option>${genres
      .map(g => `<option value="${g.id}">${g.name}</option>`)
      .join('')}`;
  } catch {
    genreSelect.innerHTML = '<option value="">All Genres</option>';
  }

  await loadMovies(1);
  renderDashboardGrid();
  bindDashboardFilters();
}

async function initMovie() {
  if (!(await protectPage())) return;
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  if (!id) {
    window.location.href = '/app.html';
    return;
  }
  try {
    const data = await api(`/api/movies/${encodeURIComponent(id)}`, { method: 'GET' });
    const movie = data.movie;
    const detail = document.getElementById('movieDetail');
    detail.innerHTML = `
      <div class="hero" style="min-height: 60vh; margin-bottom: 18px;">
        <img src="${movie.thumbnail}" alt="${movie.title}" />
        <div class="overlay">
          <h1>${movie.title}</h1>
          <p>${movie.synopsis}</p>
          <div class="plan-strip">
            <span class="tag">${movie.genre}</span>
            <span class="tag">${movie.year || 'N/A'}</span>
            <span class="tag">${movie.rating}</span>
            <span class="tag">${movie.duration}</span>
          </div>
          <button class="btn primary" id="watchNowBtn">Watch Trailer</button>
          <a class="btn ghost" style="margin-left:8px;" href="/checkout.html">Upgrade Plan</a>
        </div>
      </div>
    `;

    document.getElementById('watchNowBtn')?.addEventListener('click', async () => {
      try {
        const play = await api(`/api/movies/${encodeURIComponent(id)}/watch`, { method: 'GET' });
        const panel = document.getElementById('playerPanel');
        const host = document.getElementById('playerHost');
        const title = document.getElementById('playerTitle');
        title.textContent = play.watch.title || 'Now Playing';

        if (play.watch.mode === 'youtube') {
          host.innerHTML = `
            <iframe
              width="100%"
              height="520"
              src="${play.watch.embedUrl}"
              title="Movie Trailer"
              frameborder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowfullscreen>
            </iframe>
          `;
        } else {
          host.innerHTML = `
            <video controls autoplay playsinline width="100%" style="border-radius:12px;">
              <source src="${play.watch.url}" type="video/mp4" />
              Your browser does not support video playback.
            </video>
          `;
        }
        panel.style.display = 'block';
        panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (error) {
        setStatus(error.message, 'error');
      }
    });
  } catch (error) {
    const detail = document.getElementById('movieDetail');
    detail.innerHTML = `<p class="status error">${error.message}</p>`;
  }
}

function planAmountUSD(planName) {
  if (planName === 'Basic') return 5;
  if (planName === 'Standard') return 10;
  return 15;
}

function togglePaymentFields(method) {
  document.getElementById('mpesaFields').style.display = method === 'mpesa' ? 'block' : 'none';
  document.getElementById('stripeFields').style.display = method === 'card' || method === 'apple-pay' ? 'block' : 'none';
  document.getElementById('paypalFields').style.display = method === 'paypal' ? 'block' : 'none';
}

async function setupStripePaymentElement(planName) {
  const amountInCents = Math.round(planAmountUSD(planName) * 100);
  const data = await api('/api/payments/stripe/intent', {
    method: 'POST',
    body: JSON.stringify({
      amount: amountInCents,
      currency: 'usd',
      planName
    })
  });

  if (!window.Stripe) throw new Error('Stripe.js did not load.');

  if (!state.stripe || !state.stripeElements || state.stripeClientSecret !== data.clientSecret) {
    state.stripe = window.Stripe(data.publishableKey);
    state.stripeClientSecret = data.clientSecret;
    const paymentElementHost = document.getElementById('payment-element');
    paymentElementHost.innerHTML = '';
    state.stripeElements = state.stripe.elements({ clientSecret: data.clientSecret });
    const paymentElement = state.stripeElements.create('payment');
    paymentElement.mount('#payment-element');
  }

  return data.paymentIntentId;
}

async function payWithFallback(method, planName) {
  const isMpesa = method === 'mpesa';
  const mpesaPhone = isMpesa ? document.getElementById('mpesaPhone').value.trim() : '';
  const amount = isMpesa ? Math.round(planAmountUSD(planName) * 130) : planAmountUSD(planName);
  const currency = isMpesa ? 'KES' : 'USD';
  const payload = { method, planName, amount, currency, mpesaPhone };
  const result = await api('/api/payments/fallback', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  saveAuth(state.token, result.user);
  return result;
}

async function payWithStripe(method, planName) {
  if (!state.paymentConfig.stripeEnabled) {
    return payWithFallback(method, planName);
  }

  const paymentIntentId = await setupStripePaymentElement(planName);
  const result = await state.stripe.confirmPayment({
    elements: state.stripeElements,
    redirect: 'if_required'
  });

  if (result.error) throw new Error(result.error.message || 'Stripe payment failed.');

  const verify = await api('/api/payments/stripe/confirm', {
    method: 'POST',
    body: JSON.stringify({ paymentIntentId, planName })
  });

  saveAuth(state.token, verify.user);
  return verify;
}

async function payWithPayPal(planName) {
  if (!state.paymentConfig.paypalEnabled) {
    return payWithFallback('paypal', planName);
  }

  const amount = planAmountUSD(planName);
  let inputOrderId = document.getElementById('paypalOrderId').value.trim();
  if (!inputOrderId) {
    const created = await api('/api/payments/paypal/create-order', {
      method: 'POST',
      body: JSON.stringify({ amount, currency: 'USD', planName })
    });
    if (created.mode === 'demo') {
      const captured = await api('/api/payments/paypal/capture', {
        method: 'POST',
        body: JSON.stringify({ orderId: created.orderId, planName })
      });
      saveAuth(state.token, captured.user);
      return captured;
    }
    if (created.approveUrl) {
      window.open(created.approveUrl, '_blank', 'noopener,noreferrer');
    }
    document.getElementById('paypalOrderId').value = created.orderId;
    throw new Error('Order created. Approve it in PayPal, then click Continue Payment again to capture.');
  }

  const captured = await api('/api/payments/paypal/capture', {
    method: 'POST',
    body: JSON.stringify({ orderId: inputOrderId, planName })
  });

  saveAuth(state.token, captured.user);
  return captured;
}

async function payWithMpesa(planName) {
  if (!state.paymentConfig.mpesaEnabled) {
    return payWithFallback('mpesa', planName);
  }

  const mpesaPhone = document.getElementById('mpesaPhone').value.trim();
  if (!mpesaPhone) throw new Error('Enter M-Pesa phone number.');

  const amountKES = Math.round(planAmountUSD(planName) * 130);
  const result = await api('/api/payments/mpesa/stk-push', {
    method: 'POST',
    body: JSON.stringify({
      planName,
      mpesaPhone,
      amount: amountKES
    })
  });
  return result;
}

async function initCheckout() {
  if (!(await protectPage())) return;

  const methodEl = document.getElementById('method');
  const planNameEl = document.getElementById('planName');
  const payBtn = document.getElementById('payBtn');
  state.paymentConfig = await api('/api/payments/config', { method: 'GET' });

  togglePaymentFields(methodEl.value);
  methodEl.addEventListener('change', () => {
    togglePaymentFields(methodEl.value);
    state.stripe = null;
    state.stripeElements = null;
    state.stripeClientSecret = '';
  });

  payBtn?.addEventListener('click', async () => {
    const planName = planNameEl.value;
    const method = methodEl.value;

    try {
      setStatus('Processing secure payment...');
      let result;

      if (method === 'mpesa') {
        result = await payWithMpesa(planName);
        if (result.mode === 'demo') {
          setStatus(`M-Pesa demo success. Ref: ${result.providerRef}. Receiver: ${result.receiverMpesa}`, 'success');
          setTimeout(() => (window.location.href = '/app.html'), 1200);
          return;
        }
        setStatus(`M-Pesa prompt sent. Receiver: ${result.receiverMpesa}. Complete on phone.`, 'success');
        return;
      }

      if (method === 'paypal') {
        result = await payWithPayPal(planName);
        setStatus(`PayPal success. Ref: ${result.providerRef}`, 'success');
        setTimeout(() => (window.location.href = '/app.html'), 1200);
        return;
      }

      result = await payWithStripe(method, planName);
      setStatus(`Stripe success. Ref: ${result.providerRef}`, 'success');
      setTimeout(() => (window.location.href = '/app.html'), 1200);
    } catch (error) {
      setStatus(error.message, 'error');
    }
  });
}

(async function init() {
  try {
    if (page === 'landing') await initLanding();
    if (page === 'register') await initRegister();
    if (page === 'login') await initLogin();
    if (page === 'dashboard') await initDashboard();
    if (page === 'movie') await initMovie();
    if (page === 'checkout') await initCheckout();
  } catch (error) {
    console.error(error);
    setStatus(error.message, 'error');
  }
})();
