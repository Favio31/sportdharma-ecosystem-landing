export const WMO_CODES = {
  0: { icon: '☀️', label: 'Despejado' },
  1: { icon: '🌤️', label: 'Mayormente despejado' },
  2: { icon: '⛅', label: 'Parcialmente nublado' },
  3: { icon: '☁️', label: 'Nublado' },
  45: { icon: '🌫️', label: 'Niebla' },
  48: { icon: '🌫️', label: 'Niebla con escarcha' },
  51: { icon: '🌦️', label: 'Llovizna ligera' },
  53: { icon: '🌦️', label: 'Llovizna moderada' },
  55: { icon: '🌧️', label: 'Llovizna densa' },
  61: { icon: '🌧️', label: 'Lluvia ligera' },
  63: { icon: '🌧️', label: 'Lluvia moderada' },
  65: { icon: '🌧️', label: 'Lluvia fuerte' },
  71: { icon: '🌨️', label: 'Nevada ligera' },
  73: { icon: '🌨️', label: 'Nevada moderada' },
  75: { icon: '❄️', label: 'Nevada fuerte' },
  77: { icon: '❄️', label: 'Granizo' },
  80: { icon: '🌦️', label: 'Chubascos ligeros' },
  81: { icon: '🌧️', label: 'Chubascos moderados' },
  82: { icon: '⛈️', label: 'Chubascos violentos' },
  95: { icon: '⛈️', label: 'Tormenta' },
  96: { icon: '⛈️', label: 'Tormenta con granizo' },
  99: { icon: '⛈️', label: 'Tormenta severa' }
};

export const fetchRouteWeather = async (coords) => {
  if (!coords || coords.length === 0) return null;
  const n = Math.min(5, coords.length);
  const step = Math.max(1, Math.floor(coords.length / n));
  const points = [];
  for (let i = 0; i < coords.length && points.length < n; i += step) {
    points.push(coords[i]);
  }
  const lats = points.map(p => p.lat.toFixed(4)).join(',');
  const lons = points.map(p => p.lng.toFixed(4)).join(',');
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,relative_humidity_2m,precipitation_probability,weather_code,wind_speed_10m,wind_direction_10m&timezone=auto`;
  try {
    const r = await fetch(url);
    const data = await r.json();
    return data;
  } catch (e) {
    console.error('Open-Meteo falló:', e);
    return null;
  }
};