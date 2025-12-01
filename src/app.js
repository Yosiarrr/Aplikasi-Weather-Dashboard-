/* Weather Dashboard
   - Requires a `config.js` that sets window.OPENWEATHER_API_KEY
   - Uses OpenWeatherMap Geocoding + One Call API
*/
(function(){
  const API_KEY = window.OPENWEATHER_API_KEY || '';
  if(!API_KEY || API_KEY === 'YOUR_API_KEY_HERE'){
    console.warn('OpenWeatherMap API key not found. Copy config.example.js to config.js and set your key.');
  }

  // DOM
  const searchInput = document.getElementById('searchInput');
  const suggestionsEl = document.getElementById('suggestions');
  const favoritesListEl = document.getElementById('favoritesList');
  const cityNameEl = document.getElementById('cityName');
  const timeStampEl = document.getElementById('timeStamp');
  const tempEl = document.getElementById('temperature');
  const descEl = document.getElementById('description');
  const humidityEl = document.getElementById('humidity');
  const windEl = document.getElementById('wind');
  const weatherIconEl = document.getElementById('weatherIcon');
  const forecastListEl = document.getElementById('forecastList');
  const saveFavBtn = document.getElementById('saveFavBtn');
  const unitToggle = document.getElementById('unitToggle');
  const themeToggle = document.getElementById('themeToggle');
  const refreshBtn = document.getElementById('refreshBtn');
  const loadingEl = document.getElementById('loading');

  // State
  let state = {
    current: null, // {name, lat, lon}
    units: 'metric',
    favorites: [],
    timerId: null
  };

  // Initialize
  function init(){
    loadSettings();
    bindEvents();
    renderFavorites();
    // Optionally load default city
    if(state.favorites.length>0){
      loadCity(state.favorites[0]);
    }
  }

  function loadSettings(){
    try{
      const s = localStorage.getItem('weather_favorites');
      state.favorites = s?JSON.parse(s):[];
    }catch(e){ state.favorites = []; }
    const unit = localStorage.getItem('weather_units');
    if(unit==='imperial'){ state.units='imperial'; unitToggle.checked = true; }
    const theme = localStorage.getItem('weather_theme');
    if(theme==='dark'){ document.body.classList.add('dark'); themeToggle.checked=true; }
  }

  function bindEvents(){
    let debounceTimer = null;
    searchInput.addEventListener('input', (e)=>{
      const q = e.target.value.trim();
      clearTimeout(debounceTimer);
      if(!q){ suggestionsEl.innerHTML=''; return; }
      debounceTimer = setTimeout(()=>{ fetchSuggestions(q); }, 350);
    });

    refreshBtn.addEventListener('click', ()=>{ if(state.current) loadCity(state.current); });
    saveFavBtn.addEventListener('click', ()=>{ if(state.current) saveFavorite(state.current); });

    unitToggle.addEventListener('change', ()=>{
      state.units = unitToggle.checked ? 'imperial' : 'metric';
      localStorage.setItem('weather_units', state.units);
      if(state.current) loadCity(state.current);
    });

    themeToggle.addEventListener('change', ()=>{
      if(themeToggle.checked){ document.body.classList.add('dark'); localStorage.setItem('weather_theme','dark'); }
      else{ document.body.classList.remove('dark'); localStorage.setItem('weather_theme','light'); }
    });
  }

  // Suggestions (geocoding)
  async function fetchSuggestions(q){
    if(!API_KEY){ renderSuggestionMessage('Configure API key in config.js'); return; }
    const url = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(q)}&limit=6&appid=${API_KEY}`;
    try{
      const res = await fetch(url);
      const data = await res.json();
      renderSuggestions(data);
    }catch(err){ renderSuggestionMessage('Error fetching suggestions'); }
  }

  function renderSuggestionMessage(msg){
    suggestionsEl.innerHTML = `<div class="item">${msg}</div>`;
  }

  function renderSuggestions(list=[]){
    suggestionsEl.innerHTML = '';
    if(!Array.isArray(list) || list.length===0){ return; }
    list.forEach(item=>{
      const name = `${item.name}${item.state?(', '+item.state):''}, ${item.country}`;
      const div = document.createElement('div');
      div.className = 'item';
      div.textContent = name;
      div.addEventListener('click', ()=>{
        const city = { name, lat: item.lat, lon: item.lon };
        searchInput.value = name;
        suggestionsEl.innerHTML = '';
        loadCity(city);
      });
      suggestionsEl.appendChild(div);
    });
  }

  // Load city: set state.current and fetch weather
  function loadCity(city){
    state.current = city;
    // clear any existing timer and start new interval
    if(state.timerId) clearInterval(state.timerId);
    fetchAndRender(city);
    state.timerId = setInterval(()=>{ fetchAndRender(city); }, 5*60*1000);
  }

  async function fetchAndRender(city){
    if(!API_KEY){ alert('OpenWeatherMap API key not configured. See README.'); return; }
    try{
      showLoading(true);
      const {lat, lon, name} = city;
      const units = state.units;
      const url = `https://api.openweathermap.org/data/2.5/onecall?lat=${lat}&lon=${lon}&units=${units}&exclude=minutely,hourly,alerts&appid=${API_KEY}`;
      const res = await fetch(url);
      if(!res.ok) throw new Error('Failed to fetch weather');
      const data = await res.json();
      renderWeather(name, data);
    }catch(err){ console.error(err); alert('Error loading weather.'); }
    finally{ showLoading(false); }
  }

  function showLoading(v){ if(v) loadingEl.classList.remove('hidden'); else loadingEl.classList.add('hidden'); }

  function renderWeather(displayName, data){
    cityNameEl.textContent = displayName;
    // timestamp
    try{
      const tz = data.timezone || undefined;
      const dt = data.current.dt * 1000;
      const opts = { hour: '2-digit', minute:'2-digit', day:'numeric', month:'short', year:'numeric' };
      timeStampEl.textContent = new Date(dt).toLocaleString(undefined, opts);
      // If timezone available, attempt better display
      if(tz){
        try{ timeStampEl.textContent = new Date(dt).toLocaleString(undefined, {...opts, timeZone: tz}); }catch(e){}
      }
    }catch(e){ timeStampEl.textContent = '--'; }

    const cur = data.current;
    tempEl.textContent = Math.round(cur.temp) + (state.units==='metric'?'°C':'°F');
    descEl.textContent = cur.weather[0].description;
    humidityEl.textContent = cur.humidity;
    windEl.textContent = (cur.wind_speed!==undefined?cur.wind_speed:'--');
    const icon = cur.weather[0].icon;
    weatherIconEl.src = `https://openweathermap.org/img/wn/${icon}@2x.png`;
    weatherIconEl.alt = cur.weather[0].description || 'weather';

    // forecast: take next 5 days (exclude today or include depending)
    forecastListEl.innerHTML = '';
    const days = data.daily.slice(1,6); // next 5 days
    days.forEach(d=>{
      const date = new Date(d.dt*1000);
      const dayName = date.toLocaleDateString(undefined, {weekday:'short', month:'short', day:'numeric'});
      const icon = d.weather && d.weather[0] ? d.weather[0].icon : '';
      const desc = d.weather && d.weather[0] ? d.weather[0].description : '';
      const min = Math.round(d.temp.min);
      const max = Math.round(d.temp.max);
      const item = document.createElement('div');
      item.className = 'forecast-item';
      item.innerHTML = `
        <div class="f-day">${dayName}</div>
        <img src="https://openweathermap.org/img/wn/${icon}@2x.png" alt="" />
        <div class="f-desc">${desc}</div>
        <div class="f-temp">${min}/${max} ${state.units==='metric'?'°C':'°F'}</div>
      `;
      forecastListEl.appendChild(item);
    });
  }

  // Favorites
  function saveFavorite(city){
    const exists = state.favorites.findIndex(f=>f.name===city.name && f.lat===city.lat && f.lon===city.lon) !== -1;
    if(exists){ alert('City already in favorites'); return; }
    state.favorites.unshift(city);
    if(state.favorites.length>10) state.favorites.pop();
    persistFavorites();
    renderFavorites();
  }

  function persistFavorites(){ localStorage.setItem('weather_favorites', JSON.stringify(state.favorites)); }

  function renderFavorites(){
    favoritesListEl.innerHTML = '';
    state.favorites.forEach((f, idx)=>{
      const li = document.createElement('li');
      li.innerHTML = `<span class="fav-name">${f.name}</span>`;
      const controls = document.createElement('div');
      const openBtn = document.createElement('button');
      openBtn.textContent = 'Open';
      openBtn.style.marginRight='6px';
      openBtn.addEventListener('click', ()=> loadCity(f));
      const rmBtn = document.createElement('button');
      rmBtn.textContent = 'Remove'; rmBtn.className='secondary';
      rmBtn.addEventListener('click', ()=>{ state.favorites.splice(idx,1); persistFavorites(); renderFavorites(); });
      controls.appendChild(openBtn);
      controls.appendChild(rmBtn);
      li.appendChild(controls);
      favoritesListEl.appendChild(li);
    });
  }

  // Start
  init();

})();
