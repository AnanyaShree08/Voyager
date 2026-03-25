/* ════════════════════════════════════════════════
   VOYAGER — TRAVEL PLANNER  |  script.js
   ════════════════════════════════════════════════ */

'use strict';

/* ══════════════════════════════════════
   ⚙️  CONFIGURATION — Add your API keys
══════════════════════════════════════ */
const CONFIG = {

  OPENWEATHER_KEY: window.ENV?.OPENWEATHER_KEY || 'YOUR_OPENWEATHER_KEY',   
  MAPBOX_TOKEN:    window.ENV?.MAPBOX_TOKEN    || 'YOUR_MAPBOX_TOKEN',       
};

/* ══════════════════════════════════════
   📦  STATE
══════════════════════════════════════ */
const state = {
  currentCity: null,
  currentLat: null,
  currentLon: null,
  map: null,
  marker: null,
  favourites: [],
  theme: 'dark',
};

/* ══════════════════════════════════════
   🔗  DOM REFERENCES
══════════════════════════════════════ */
const $ = id => document.getElementById(id);

const dom = {
  navbar:           $('navbar'),
  scrollProgress:   $('scroll-progress'),
  cityInput:        $('city-input'),
  searchBtn:        $('search-btn'),
  searchError:      $('search-error'),
  loadingOverlay:   $('loading-overlay'),
  loaderCity:       $('loader-city'),
  cityBanner:       $('city-banner'),
  cityBannerName:   $('city-banner-name'),
  favBtn:           $('fav-btn'),
  heartIcon:        document.querySelector('.heart-icon'),

  // Weather
  weatherSkeleton:  $('weather-skeleton'),
  weatherContent:   $('weather-content'),
  wIcon:            $('w-icon'),
  wDesc:            $('w-desc'),
  wTemp:            $('w-temp'),
  wFeelslike:       $('w-feelslike'),
  wHumidity:        $('w-humidity'),
  wWind:            $('w-wind'),
  wPressure:        $('w-pressure'),
  wSunrise:         $('w-sunrise'),
  wSunset:          $('w-sunset'),
  wVisibility:      $('w-visibility'),

  // Map
  mapPlaceholder:   $('map-placeholder'),
  mapContainer:     $('map-container'),

  // Hotels
  hotelsSkeleton:   $('hotels-skeleton'),
  hotelsContent:    $('hotels-content'),
  hotelsPlaceholder: $('hotels-placeholder'),

  // Favourites
  favouritesContent: $('favourites-content'),
  favouritesEmpty:   $('favourites-empty'),

  themeToggle:      $('theme-toggle'),
  themeIcon:        $('theme-icon'),
  fab:              $('fab'),
  mainContent:      $('main-content'),
};

/* ══════════════════════════════════════
   🛠  UTILITY HELPERS
══════════════════════════════════════ */

/** Format Unix timestamp → "HH:MM AM/PM" */
function formatTime(unix, tz = 0) {
  const d = new Date((unix + tz) * 1000);
  const h = d.getUTCHours();
  const m = String(d.getUTCMinutes()).padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${m} ${ampm}`;
}

/** Return star string for rating */
function starRating(rating) {
  const full = Math.round(rating);
  return '★'.repeat(full) + '☆'.repeat(Math.max(0, 5 - full));
}

/** Smooth scroll to element */
function smoothScrollTo(el) {
  const top = el.getBoundingClientRect().top + window.scrollY - 88;
  window.scrollTo({ top, behavior: 'smooth' });
}

/** Show/hide element with fade */
function fadeInEl(el) {
  el.classList.remove('hidden');
  requestAnimationFrame(() => {
    el.classList.add('fade-in');
    setTimeout(() => el.classList.remove('fade-in'), 600);
  });
}

/** Add button ripple effect */
function addRipple(btn, e) {
  const container = btn.querySelector('.ripple-container');
  if (!container) return;
  const ripple = document.createElement('span');
  ripple.classList.add('ripple');
  const rect = btn.getBoundingClientRect();
  ripple.style.width = ripple.style.height = Math.max(rect.width, rect.height) + 'px';
  ripple.style.left = (e.clientX - rect.left - ripple.offsetWidth / 2) + 'px';
  ripple.style.top  = (e.clientY - rect.top - ripple.offsetHeight / 2) + 'px';
  container.appendChild(ripple);
  ripple.addEventListener('animationend', () => ripple.remove());
}

/* ══════════════════════════════════════
   🌗  THEME TOGGLE
══════════════════════════════════════ */
function initTheme() {
  const saved = localStorage.getItem('voyager_theme') || 'dark';
  setTheme(saved, false);
}

function setTheme(theme, animate = true) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  dom.themeIcon.textContent = theme === 'dark' ? '☀' : '☾';
  localStorage.setItem('voyager_theme', theme);
  if (animate && state.map) {
    state.map.setStyle(
      theme === 'dark'
        ? 'mapbox://styles/mapbox/dark-v11'
        : 'mapbox://styles/mapbox/light-v11'
    );
  }
}

dom.themeToggle.addEventListener('click', () => {
  setTheme(state.theme === 'dark' ? 'light' : 'dark');
});

/* ══════════════════════════════════════
   📜  SCROLL BEHAVIOURS
══════════════════════════════════════ */
function initScroll() {
  window.addEventListener('scroll', onScroll, { passive: true });
}

function onScroll() {
  const scrollY = window.scrollY;
  const docH = document.documentElement.scrollHeight - window.innerHeight;
  const pct = docH > 0 ? (scrollY / docH) * 100 : 0;
  dom.scrollProgress.style.width = pct + '%';

  // Navbar glass
  dom.navbar.classList.toggle('scrolled', scrollY > 40);

  // FAB
  dom.fab.classList.toggle('hidden', scrollY < 400);

  // Parallax on hero orbs
  const orbs = document.querySelectorAll('.orb');
  orbs.forEach((orb, i) => {
    const speed = 0.06 + i * 0.03;
    orb.style.transform = `translateY(${scrollY * speed}px)`;
  });
}

dom.fab.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

/* ══════════════════════════════════════
   👁  INTERSECTION OBSERVER — Reveal
══════════════════════════════════════ */
function initReveal() {
  const obs = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );

  document.querySelectorAll('.reveal').forEach(el => obs.observe(el));
}

/* ══════════════════════════════════════
   🔍  SEARCH
══════════════════════════════════════ */
function initSearch() {
  dom.searchBtn.addEventListener('click', e => {
    addRipple(dom.searchBtn, e);
    handleSearch();
  });

  dom.cityInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') handleSearch();
  });
}

async function handleSearch() {
  const city = dom.cityInput.value.trim();
  if (!city) {
    shakeInput();
    return;
  }
  dom.searchError.classList.add('hidden');
  await loadCityData(city);
}

function shakeInput() {
  dom.cityInput.parentElement.style.animation = 'none';
  requestAnimationFrame(() => {
    dom.cityInput.parentElement.style.animation = 'shake 0.4s ease';
    setTimeout(() => {
      dom.cityInput.parentElement.style.animation = '';
    }, 400);
  });
}

/* Inject shake keyframe once */
(function injectShake() {
  const style = document.createElement('style');
  style.textContent = `
    @keyframes shake {
      0%,100%{ transform:translateX(0); }
      20%{ transform:translateX(-8px); }
      40%{ transform:translateX(8px); }
      60%{ transform:translateX(-5px); }
      80%{ transform:translateX(5px); }
    }
  `;
  document.head.appendChild(style);
})();

/* ══════════════════════════════════════
   🌍  GEOCODING  (OpenWeather Geo API)
══════════════════════════════════════ */
async function geocodeCity(city) {
  const url = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=${CONFIG.OPENWEATHER_KEY}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Geocode request failed');
  const data = await res.json();
  if (!data.length) throw new Error('City not found');
  return { lat: data[0].lat, lon: data[0].lon, name: data[0].name, country: data[0].country };
}

/* ══════════════════════════════════════
   ☁️  WEATHER API
══════════════════════════════════════ */
async function fetchWeather(lat, lon) {
  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${CONFIG.OPENWEATHER_KEY}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Weather request failed');
  return res.json();
}

function renderWeather(data) {
  const tz = data.timezone;

  dom.wIcon.src = `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`;
  dom.wIcon.alt = data.weather[0].description;
  dom.wDesc.textContent = data.weather[0].description;
  dom.wTemp.textContent = Math.round(data.main.temp);
  dom.wFeelslike.textContent = `Feels like ${Math.round(data.main.feels_like)}°C`;
  dom.wHumidity.textContent = data.main.humidity + '%';
  dom.wWind.textContent = data.wind.speed + ' m/s';
  dom.wPressure.textContent = data.main.pressure + ' hPa';
  dom.wSunrise.textContent = formatTime(data.sys.sunrise, tz);
  dom.wSunset.textContent  = formatTime(data.sys.sunset, tz);
  dom.wVisibility.textContent = (data.visibility / 1000).toFixed(1) + ' km';

  // Show with animation
  dom.weatherSkeleton.classList.add('hidden');
  dom.weatherContent.classList.remove('hidden');
  dom.weatherContent.classList.add('fade-in');
  setTimeout(() => dom.weatherContent.classList.remove('fade-in'), 600);

  // Re-observe reveal elements inside
  document.querySelectorAll('#weather-content .reveal').forEach(el => {
    el.classList.remove('visible');
    setTimeout(() => el.classList.add('visible'), 100);
  });
}

/* ══════════════════════════════════════
   🗺  MAPBOX
══════════════════════════════════════ */
function initMap(lat, lon) {
  if (!CONFIG.MAPBOX_TOKEN || CONFIG.MAPBOX_TOKEN === 'YOUR_MAPBOX_TOKEN') {
    dom.mapPlaceholder.innerHTML = `
      <span class="map-placeholder-icon">🗺</span>
      <p>Add your Mapbox token in CONFIG to enable the map.</p>
    `;
    return;
  }

  mapboxgl.accessToken = CONFIG.MAPBOX_TOKEN;

  const mapStyle = state.theme === 'dark'
    ? 'mapbox://styles/mapbox/dark-v11'
    : 'mapbox://styles/mapbox/light-v11';

  if (!state.map) {
    // First time — create map
    state.map = new mapboxgl.Map({
      container: 'map-container',
      style: mapStyle,
      center: [lon, lat],
      zoom: 11,
      pitch: 30,
      bearing: 0,
      antialias: true,
    });

    state.map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'bottom-right');
  } else {
    // Smooth fly to new city
    state.map.flyTo({
      center: [lon, lat],
      zoom: 11,
      pitch: 30,
      duration: 2000,
      easing: t => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
    });
  }

  // Drop marker
  dropMarker(lat, lon);

  // Hide placeholder
  dom.mapPlaceholder.classList.add('hidden');
}

function dropMarker(lat, lon) {
  if (state.marker) {
    state.marker.remove();
  }

  const el = document.createElement('div');
  el.className = 'custom-marker';

  state.marker = new mapboxgl.Marker({ element: el, offset: [0, -18] })
    .setLngLat([lon, lat])
    .addTo(state.map);
}

/* ══════════════════════════════════════
   🏨  HOTELS  (Simulated / Public Data)
   NOTE: Real RapidAPI hotel endpoints require
   a paid subscription. We use curated mock data
   based on the searched city for a realistic demo.
   Replace `generateHotels()` with a real API call.
══════════════════════════════════════ */

const HOTEL_IMAGES = [
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400&q=80',
  'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=400&q=80',
  'https://images.unsplash.com/photo-1445019980597-93fa8acb246c?w=400&q=80',
  'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=400&q=80',
  'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=400&q=80',
  'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=400&q=80',
  'https://images.unsplash.com/photo-1614624532983-4ce03382d63d?w=400&q=80',
  'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?w=400&q=80',
];

const HOTEL_PREFIXES = [
  'Grand', 'Royal', 'Luxe', 'Vista', 'Serene', 'Elite', 'The Noble', 'Azure',
  'Golden', 'Prestige', 'La Maison', 'The Regent', 'Riviera', 'La Belle',
];

const HOTEL_TYPES = [
  'Luxury Hotel', 'Boutique Hotel', 'Resort & Spa', '5-Star Hotel',
  'Business Hotel', 'Heritage Hotel', 'City Hotel',
];

/** Generate deterministic mock hotels based on city name */
function generateHotels(cityName) {
  const seed = cityName.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const hotels = [];

  for (let i = 0; i < 8; i++) {
    const n = (seed * (i + 7) * 31337) % 1000;
    const prefix = HOTEL_PREFIXES[(seed + i * 13) % HOTEL_PREFIXES.length];
    const type   = HOTEL_TYPES[(seed + i * 7) % HOTEL_TYPES.length];
    const img    = HOTEL_IMAGES[(seed + i * 3) % HOTEL_IMAGES.length];
    const rating = 3.5 + ((n % 30) / 20);
    const price  = 80 + (n % 420);

    hotels.push({
      name:     `${prefix} ${cityName}`,
      type,
      img,
      rating:   Math.min(5, rating).toFixed(1),
      price:    `$${price}`,
      location: `${cityName} City Centre`,
    });
  }

  return hotels;
}

function renderHotels(cityName) {
  const hotels = generateHotels(cityName);
  dom.hotelsContent.innerHTML = '';

  hotels.forEach((hotel, i) => {
    const card = document.createElement('div');
    card.className = 'hotel-card';
    card.style.animationDelay = `${i * 0.07}s`;

    card.innerHTML = `
      <div class="hotel-img-wrap">
        <img
          src="${hotel.img}"
          alt="${hotel.name}"
          loading="lazy"
          onerror="this.src='https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400&q=80'"
        />
        <span class="hotel-price-badge">${hotel.price}/night</span>
      </div>
      <div class="hotel-body">
        <h3 class="hotel-name">${hotel.name}</h3>
        <p class="hotel-location">📍 ${hotel.location}</p>
        <div class="hotel-footer">
          <div class="hotel-rating">
            <span class="stars">${starRating(hotel.rating)}</span>
            <span>${hotel.rating}</span>
          </div>
          <span class="hotel-type-badge">${hotel.type}</span>
        </div>
      </div>
    `;

    dom.hotelsContent.appendChild(card);
  });

  dom.hotelsSkeleton.classList.add('hidden');
  dom.hotelsPlaceholder.classList.add('hidden');
  dom.hotelsContent.classList.remove('hidden');
  dom.hotelsContent.classList.add('fade-in');
  setTimeout(() => dom.hotelsContent.classList.remove('fade-in'), 600);
}

/* ══════════════════════════════════════
   ❤️  FAVOURITES
══════════════════════════════════════ */
function loadFavourites() {
  try {
    state.favourites = JSON.parse(localStorage.getItem('voyager_favourites') || '[]');
  } catch {
    state.favourites = [];
  }
  renderFavourites();
}

function saveFavourites() {
  localStorage.setItem('voyager_favourites', JSON.stringify(state.favourites));
}

function toggleFavourite(city) {
  const idx = state.favourites.findIndex(f => f.toLowerCase() === city.toLowerCase());

  if (idx === -1) {
    state.favourites.unshift(city);
    dom.favBtn.classList.add('active');
    dom.heartIcon.textContent = '♥';
  } else {
    state.favourites.splice(idx, 1);
    dom.favBtn.classList.remove('active');
    dom.heartIcon.textContent = '♡';
  }

  saveFavourites();
  renderFavourites();
}

function updateFavBtn(city) {
  const isFav = state.favourites.some(f => f.toLowerCase() === city.toLowerCase());
  dom.favBtn.classList.toggle('active', isFav);
  dom.heartIcon.textContent = isFav ? '♥' : '♡';
}

function renderFavourites() {
  dom.favouritesContent.innerHTML = '';

  if (!state.favourites.length) {
    dom.favouritesEmpty.classList.remove('hidden');
    return;
  }

  dom.favouritesEmpty.classList.add('hidden');

  const cityEmojis = ['🏙', '🌆', '🌇', '🌉', '🏝', '🗼', '🗺', '🏔', '🌊', '🌴'];

  state.favourites.forEach((city, i) => {
    const card = document.createElement('div');
    card.className = 'fav-city-card';
    card.style.animationDelay = `${i * 0.06}s`;
    card.style.animation = 'fadeIn 0.4s ease both';

    const emoji = cityEmojis[city.charCodeAt(0) % cityEmojis.length];

    card.innerHTML = `
      <div class="fav-city-icon">${emoji}</div>
      <span class="fav-city-name">${city}</span>
      <button class="fav-remove" data-city="${city}" title="Remove" aria-label="Remove favourite">✕</button>
    `;

    // Click to load
    card.addEventListener('click', e => {
      if (e.target.closest('.fav-remove')) return;
      dom.cityInput.value = city;
      loadCityData(city);
      smoothScrollTo(document.getElementById('weather-section'));
    });

    // Remove button
    card.querySelector('.fav-remove').addEventListener('click', e => {
      e.stopPropagation();
      toggleFavourite(city);
      if (state.currentCity && state.currentCity.toLowerCase() === city.toLowerCase()) {
        updateFavBtn(city);
      }
    });

    dom.favouritesContent.appendChild(card);
  });
}

dom.favBtn.addEventListener('click', () => {
  if (!state.currentCity) return;
  toggleFavourite(state.currentCity);
});

/* ══════════════════════════════════════
   🚀  MAIN LOAD ORCHESTRATOR
══════════════════════════════════════ */
async function loadCityData(city) {
  // Show loading overlay
  dom.loaderCity.textContent = city;
  dom.loadingOverlay.classList.remove('hidden');
  dom.loadingOverlay.classList.remove('fade-out');

  // Fade out existing content
  [dom.weatherContent, dom.hotelsContent].forEach(el => {
    if (!el.classList.contains('hidden')) {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.3s ease';
    }
  });

  try {
    // 1. Geocode
    const geo = await geocodeCity(city);
    state.currentCity = geo.name;
    state.currentLat  = geo.lat;
    state.currentLon  = geo.lon;

    // Update city banner
    dom.cityBanner.classList.remove('hidden');
    dom.cityBannerName.textContent = `${geo.name}, ${geo.country}`;
    updateFavBtn(geo.name);

    // Show skeletons
    dom.weatherSkeleton.classList.remove('hidden');
    dom.weatherContent.classList.add('hidden');
    dom.hotelsSkeleton.classList.remove('hidden');
    dom.hotelsContent.classList.add('hidden');
    dom.hotelsPlaceholder.classList.add('hidden');

    // Reset opacity
    dom.weatherContent.style.opacity = '';
    dom.hotelsContent.style.opacity  = '';

    // 2. Fetch weather
    const weather = await fetchWeather(geo.lat, geo.lon);

    // 3. Render all
    renderWeather(weather);
    renderHotels(geo.name);

    // 4. Update map
    setTimeout(() => initMap(geo.lat, geo.lon), 300);

    // Scroll to content
    setTimeout(() => {
      smoothScrollTo(document.getElementById('weather-section'));
    }, 500);

  } catch (err) {
    console.error('loadCityData error:', err);
    dom.searchError.classList.remove('hidden');

    // Hide skeletons
    dom.weatherSkeleton.classList.add('hidden');
    dom.hotelsSkeleton.classList.add('hidden');
    dom.hotelsPlaceholder.classList.remove('hidden');
  } finally {
    // Hide loader
    dom.loadingOverlay.classList.add('fade-out');
    setTimeout(() => {
      dom.loadingOverlay.classList.add('hidden');
      dom.loadingOverlay.classList.remove('fade-out');
    }, 400);
  }
}

/* ══════════════════════════════════════
   🧭  NAV SMOOTH SCROLL
══════════════════════════════════════ */
function initNavLinks() {
  document.querySelectorAll('.nav-links a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const target = document.querySelector(link.getAttribute('href'));
      if (target) smoothScrollTo(target);
    });
  });
}

/* ══════════════════════════════════════
   📣  DEMO MODE (no real API key)
   Renders mock weather so the UI looks
   complete when keys aren't set yet.
══════════════════════════════════════ */
function checkAPIKeys() {
  const noWeather = !CONFIG.OPENWEATHER_KEY || CONFIG.OPENWEATHER_KEY === 'YOUR_OPENWEATHER_KEY';
  if (noWeather) {
    // Patch fetchWeather to return mock data
    window._originalFetch = window.fetch;

    const mockWeather = city => ({
      weather: [{ description: 'clear sky', icon: '01d' }],
      main: { temp: 22, feels_like: 20, humidity: 58, pressure: 1015 },
      wind: { speed: 4.2 },
      visibility: 10000,
      sys: { sunrise: 1700000000, sunset: 1700040000 },
      timezone: 0,
    });

    window._mockGeocode = async city => {
      const cities = {
        paris:  { lat: 48.8566, lon: 2.3522,  name: 'Paris',  country: 'FR' },
        tokyo:  { lat: 35.6762, lon: 139.6503, name: 'Tokyo',  country: 'JP' },
        london: { lat: 51.5074, lon: -0.1278,  name: 'London', country: 'GB' },
        dubai:  { lat: 25.2048, lon: 55.2708,  name: 'Dubai',  country: 'AE' },
        bali:   { lat: -8.3405, lon: 115.0920, name: 'Bali',   country: 'ID' },
        sydney: { lat: -33.8688,lon: 151.2093, name: 'Sydney', country: 'AU' },
        rome:   { lat: 41.9028, lon: 12.4964,  name: 'Rome',   country: 'IT' },
        nyc:    { lat: 40.7128, lon: -74.0060, name: 'New York', country: 'US' },
      };
      const key = city.toLowerCase().replace(/\s+/, '');
      return cities[key] || {
        lat: 20 + Math.sin(city.length) * 15,
        lon: 80 + Math.cos(city.length) * 40,
        name: city.charAt(0).toUpperCase() + city.slice(1),
        country: '??',
      };
    };

    // Override functions with mock versions
    window._geocodeCity = geocodeCity;
    window._fetchWeather = fetchWeather;

    // Re-assign module-level references via the orchestrator patch
    window._loadCityDataMock = async function(city) {
      dom.loaderCity.textContent = city;
      dom.loadingOverlay.classList.remove('hidden', 'fade-out');

      [dom.weatherContent, dom.hotelsContent].forEach(el => {
        if (!el.classList.contains('hidden')) {
          el.style.opacity = '0';
          el.style.transition = 'opacity 0.3s ease';
        }
      });

      await new Promise(r => setTimeout(r, 1200)); // simulate latency

      try {
        const geo = await window._mockGeocode(city);
        state.currentCity = geo.name;
        state.currentLat  = geo.lat;
        state.currentLon  = geo.lon;

        dom.cityBanner.classList.remove('hidden');
        dom.cityBannerName.textContent = `${geo.name}, ${geo.country}`;
        updateFavBtn(geo.name);

        dom.weatherSkeleton.classList.remove('hidden');
        dom.weatherContent.classList.add('hidden');
        dom.hotelsSkeleton.classList.remove('hidden');
        dom.hotelsContent.classList.add('hidden');
        dom.hotelsPlaceholder.classList.add('hidden');

        dom.weatherContent.style.opacity = '';
        dom.hotelsContent.style.opacity  = '';

        await new Promise(r => setTimeout(r, 600));

        renderWeather({ ...mockWeather(geo.name), sys: { sunrise: 1700000000, sunset: 1700043200 }, timezone: 0 });
        renderHotels(geo.name);

        setTimeout(() => {
          if (CONFIG.MAPBOX_TOKEN && CONFIG.MAPBOX_TOKEN !== 'YOUR_MAPBOX_TOKEN') {
            initMap(geo.lat, geo.lon);
          }
        }, 300);

        setTimeout(() => smoothScrollTo(document.getElementById('weather-section')), 500);

      } catch (err) {
        console.error(err);
        dom.searchError.classList.remove('hidden');
        dom.weatherSkeleton.classList.add('hidden');
        dom.hotelsSkeleton.classList.add('hidden');
        dom.hotelsPlaceholder.classList.remove('hidden');
      } finally {
        dom.loadingOverlay.classList.add('fade-out');
        setTimeout(() => {
          dom.loadingOverlay.classList.add('hidden');
          dom.loadingOverlay.classList.remove('fade-out');
        }, 400);
      }
    };

    // Patch the search handler
    dom.searchBtn.addEventListener('click', () => {});
    dom.cityInput.addEventListener('keydown', () => {});

    // Replace click handler
    dom.searchBtn.replaceWith(dom.searchBtn.cloneNode(true));
    const newBtn = $('search-btn');
    dom.searchBtn = newBtn;

    newBtn.addEventListener('click', e => {
      addRipple(newBtn, e);
      const city = dom.cityInput.value.trim();
      if (!city) { shakeInput(); return; }
      dom.searchError.classList.add('hidden');
      window._loadCityDataMock(city);
    });

    dom.cityInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const city = dom.cityInput.value.trim();
        if (!city) { shakeInput(); return; }
        dom.searchError.classList.add('hidden');
        window._loadCityDataMock(city);
      }
    });

    // Show a subtle demo notice
    const notice = document.createElement('p');
    notice.style.cssText = `
      position:fixed; bottom:20px; left:50%; transform:translateX(-50%);
      font-size:0.75rem; color:var(--text-muted); background:var(--glass-bg);
      padding:8px 20px; border-radius:100px; border:1px solid var(--border-color);
      backdrop-filter:blur(12px); z-index:200; white-space:nowrap;
      pointer-events:none;
    `;
    notice.textContent = '⚡ Demo mode — add API keys in CONFIG for live data';
    document.body.appendChild(notice);
    setTimeout(() => { notice.style.opacity = '0'; notice.style.transition = 'opacity 1s'; setTimeout(() => notice.remove(), 1000); }, 8000);
  }
}

/* ══════════════════════════════════════
   🎬  INIT
══════════════════════════════════════ */
function init() {
  initTheme();
  initScroll();
  initReveal();
  initSearch();
  initNavLinks();
  loadFavourites();
  checkAPIKeys();

  // Preload a popular city
  setTimeout(() => {
    if (!state.currentCity) {
      dom.cityInput.value = 'Paris';
      const mockFn = window._loadCityDataMock || loadCityData;
      // Silently load hero content after a moment
      setTimeout(() => {
        // Don't auto-search — let user discover
      }, 2000);
    }
  }, 500);
}

document.addEventListener('DOMContentLoaded', init);
