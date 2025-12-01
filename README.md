# Weather Dashboard

Simple Weather Dashboard using OpenWeatherMap APIs. Shows current weather, 5-day forecast, search with autocomplete, favorites, unit and theme toggles, automatic refresh every 5 minutes, and manual refresh.

**Setup**
- **API Key**: Copy `config.example.js` to `config.js` and set `window.OPENWEATHER_API_KEY = 'YOUR_KEY';`
- **Serve files**: Some browsers block network calls from `file://`. Use a local server.

Windows `cmd.exe` example (from project root):
```
python -m http.server 8000
```
Open `http://localhost:8000` in your browser.

Alternatively install VS Code Live Server and open the folder, then click "Go Live".

**Files**
- `index.html`: main HTML and DOM skeleton
- `src/styles.css`: styles and theme rules
- `src/app.js`: main JavaScript (search, fetch, render, favorites)
- `config.example.js`: copy to `config.js` and insert your OpenWeatherMap API key

**DOM Structure (important nodes)**
- `#searchInput`: text input for city search
- `#suggestions`: dropdown container for autocomplete results
- `#favoritesList`: `ul` for saved favorite cities
- `#cityName`: currently displayed city name
- `#timeStamp`: timestamp of data
- `#temperature`, `#description`, `#humidity`, `#wind`, `#weatherIcon`: current weather fields
- `#forecastList`: container for 5-day forecast items
- `#unitToggle`: checkbox — checked = Fahrenheit
- `#themeToggle`: checkbox — checked = Dark theme
- `#refreshBtn`: manual refresh button

**Behavior / Notes**
- Autocomplete uses OpenWeatherMap geocoding (`/geo/1.0/direct`).
- Weather data uses One Call API (`/data/2.5/onecall`).
- Favorites are persisted to `localStorage` under `weather_favorites`.
- Automatic refresh: every 5 minutes for the currently opened city.

If you want, I can:
- run a quick smoke test (start a local server and open the page), or
- add a small `config.js` for you if you paste an API key here.
