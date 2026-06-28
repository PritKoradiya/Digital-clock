import React, { useState, useEffect, useCallback, useRef } from 'react';
import './App.css';

const TIMEZONES = {
  local: { label: 'Local', offset: 0 },
  india: { label: 'India (IST)', offset: 5.5 },
  usa: { label: 'USA (EST)', offset: -5 },
  uk: { label: 'UK (GMT)', offset: 0 },
  japan: { label: 'Japan (JST)', offset: 9 }
};

const THEMES = {
  classic: { name: 'Classic', primary: '#00ff88', secondary: '#00cc6a', bg: '#0a0a0a', card: '#111' },
  modern: { name: 'Modern', primary: '#6c5ce7', secondary: '#a29bfe', bg: '#0f0f23', card: '#1a1a2e' },
  futuristic: { name: 'Futuristic', primary: '#00d4ff', secondary: '#7b2ff7', bg: '#050510', card: '#0d0d2b' }
};

function formatAlarmTime(time24) {
  if (!time24) return '';
  const [h, m] = time24.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

function ClockDisplay({ time, date, theme }) {
  return (
    <div className="clock-card" style={{ '--glow-color': theme.primary, '--glow-secondary': theme.secondary }}>
      <div className="time-display">{time}</div>
      <div className="date-display">{date}</div>
    </div>
  );
}

function ThemeSelector({ themes, activeTheme, onSelect }) {
  return (
    <div className="card controls-card">
      <h3>Theme</h3>
      <div className="button-group">
        {Object.entries(themes).map(([key, t]) => (
          <button
            key={key}
            className={`theme-btn ${activeTheme === key ? 'active' : ''}`}
            style={{ '--btn-color': t.primary }}
            onClick={() => onSelect(key)}
          >
            <span className="theme-dot" style={{ background: t.primary }}></span>
            {t.name}
          </button>
        ))}
      </div>
    </div>
  );
}

function TimezoneSelector({ timezones, activeTimezone, onSelect }) {
  return (
    <div className="card controls-card">
      <h3>Timezone</h3>
      <select
        className="timezone-select"
        value={activeTimezone}
        onChange={(e) => onSelect(e.target.value)}
      >
        {Object.entries(timezones).map(([key, tz]) => (
          <option key={key} value={key}>{tz.label}</option>
        ))}
      </select>
    </div>
  );
}

function AlarmSystem({ onSetAlarm, onConfirmAlarm, onStopAlarm, alarmState, alarmTime }) {
  const [inputTime, setInputTime] = useState('');
  const displayTime = formatAlarmTime(alarmTime);

  return (
    <div className={`card alarm-card ${alarmState === 'ringing' ? 'ringing' : ''}`}>
      <h3>Alarm</h3>
      {alarmState === 'idle' && (
        <div className="alarm-setup">
          <input
            type="time"
            className="alarm-input"
            value={inputTime}
            onChange={(e) => setInputTime(e.target.value)}
          />
          <button
            className="alarm-btn set"
            onClick={() => { onSetAlarm(inputTime); setInputTime(''); }}
            disabled={!inputTime}
          >
            Set Alarm
          </button>
        </div>
      )}
      {alarmState === 'set' && (
        <div className="alarm-status">
          <span className="alarm-time-display">Alarm set for {displayTime}</span>
          <div className="alarm-actions">
            <button className="alarm-btn confirm" onClick={onConfirmAlarm}>Confirm</button>
            <button className="alarm-btn cancel" onClick={() => onSetAlarm('')}>Cancel</button>
          </div>
        </div>
      )}
      {alarmState === 'ringing' && (
        <div className="alarm-ringing">
          <div className="ringing-text">WAKE UP!</div>
          <div className="ringing-time">{displayTime}</div>
          <button className="alarm-btn stop" onClick={onStopAlarm}>Stop Alarm</button>
        </div>
      )}
      {alarmState === 'confirmed' && (
        <div className="alarm-status">
          <span className="alarm-time-display confirmed">Alarm active for {displayTime}</span>
          <button className="alarm-btn cancel" onClick={() => onSetAlarm('')}>Cancel</button>
        </div>
      )}
    </div>
  );
}

function WeatherPanel({ weather, theme }) {
  const getWeatherEmoji = (code) => {
    if (code === undefined || code === null) return '🌡️';
    if (code === 0) return '☀️';
    if (code <= 3) return '⛅';
    if (code <= 49) return '🌫️';
    if (code <= 69) return '🌧️';
    if (code <= 77) return '❄️';
    if (code <= 82) return '🌦️';
    if (code <= 86) return '🌨️';
    if (code <= 99) return '⛈️';
    return '🌡️';
  };

  const getDescription = (code) => {
    if (code === undefined || code === null) return '';
    if (code === 0) return 'Clear Sky';
    if (code <= 3) return 'Partly Cloudy';
    if (code <= 49) return 'Foggy';
    if (code <= 59) return 'Drizzle';
    if (code <= 69) return 'Rain';
    if (code <= 77) return 'Snow';
    if (code <= 82) return 'Rain Showers';
    if (code <= 86) return 'Snow Showers';
    if (code <= 99) return 'Thunderstorm';
    return '';
  };

  return (
    <div className="card weather-card" style={{ '--glow-color': theme.primary }}>
      {weather.status === 'loading' && (
        <div className="weather-loading">Detecting location...</div>
      )}
      {weather.status === 'denied' && (
        <div className="weather-error">Location access denied</div>
      )}
      {weather.status === 'error' && (
        <div className="weather-error">Weather unavailable</div>
      )}
      {weather.status === 'success' && weather.data && (
        <div className="weather-info">
          <div className="weather-location">
            📍 {weather.data.city}{weather.data.region ? `, ${weather.data.region}` : ''}
          </div>
          <div className="weather-temp">
            {getWeatherEmoji(weather.data.code)} {Math.round(weather.data.temp)}°C
            {weather.data.code !== undefined && ` • ${getDescription(weather.data.code)}`}
          </div>
        </div>
      )}
    </div>
  );
}

function App() {
  const [time, setTime] = useState('');
  const [date, setDate] = useState('');
  const [theme, setTheme] = useState('classic');
  const [timezone, setTimezone] = useState('local');
  const [alarmState, setAlarmState] = useState('idle');
  const [alarmTime, setAlarmTime] = useState('');
  const [alarmTriggered, setAlarmTriggered] = useState(false);
  const [weather, setWeather] = useState({ status: 'loading', data: null });
  const audioRef = useRef(null);

  const getTimeForTimezone = useCallback((tz) => {
    const now = new Date();
    const offset = TIMEZONES[tz].offset;
    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    const local = new Date(utc + (offset * 3600000));
    return local;
  }, []);

  useEffect(() => {
    const tick = () => {
      const tzDate = getTimeForTimezone(timezone);
      setTime(tzDate.toLocaleTimeString('en-US', { hour12: true }));
      setDate(tzDate.toLocaleDateString('en-US', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
      }));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [timezone, getTimeForTimezone]);

  useEffect(() => {
    if (alarmState !== 'confirmed' || !alarmTime) return;
    const [alarmHour, alarmMinute] = alarmTime.split(':').map(Number);
    const check = setInterval(() => {
      const now = new Date();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      if (currentHour === alarmHour && currentMinute === alarmMinute && !alarmTriggered) {
        setAlarmState('ringing');
        setAlarmTriggered(true);
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch(() => {});
        }
        alert('Alarm! Time to wake up!');
      } else if (currentHour !== alarmHour || currentMinute !== alarmMinute) {
        if (alarmTriggered) setAlarmTriggered(false);
      }
    }, 1000);
    return () => clearInterval(check);
  }, [alarmState, alarmTime, alarmTriggered]);

  useEffect(() => {
    const fetchWeather = async (lat, lon) => {
      try {
        const geoRes = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`
        );
        const geoData = await geoRes.json();
        const addr = geoData.address || {};

        const weatherRes = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`
        );
        const weatherJson = await weatherRes.json();
        const cw = weatherJson.current_weather;

        setWeather({
          status: 'success',
          data: {
            city: addr.city || addr.town || addr.village || addr.county || 'Unknown',
            region: addr.state || addr.country || '',
            temp: cw.temperature,
            code: cw.weathercode,
          },
        });
      } catch {
        setWeather({ status: 'error', data: null });
      }
    };

    if (!navigator.geolocation) {
      setWeather({ status: 'error', data: null });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => fetchWeather(pos.coords.latitude, pos.coords.longitude),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setWeather({ status: 'denied', data: null });
        } else {
          setWeather({ status: 'error', data: null });
        }
      }
    );
  }, []);

  const handleSetAlarm = (time) => {
    if (!time) {
      setAlarmState('idle');
      setAlarmTime('');
      return;
    }
    setAlarmTime(time);
    setAlarmState('set');
    setAlarmTriggered(false);
  };

  const handleConfirmAlarm = () => {
    setAlarmState('confirmed');
  };

  const handleStopAlarm = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setAlarmState('idle');
    setAlarmTime('');
    setAlarmTriggered(false);
  };

  const currentTheme = THEMES[theme];

  return (
    <div className="app" style={{
      '--theme-primary': currentTheme.primary,
      '--theme-secondary': currentTheme.secondary,
      '--theme-bg': currentTheme.bg,
      '--theme-card': currentTheme.card
    }}>
      <audio ref={audioRef} src="/alarm-beep.wav" preload="auto" />

      <div className="container">
        <h1 className="title" style={{ color: currentTheme.primary }}>
          <span className="title-icon">&#9201;</span> Digital Clock
        </h1>

        <ClockDisplay time={time} date={date} theme={currentTheme} />

        <WeatherPanel weather={weather} theme={currentTheme} />

        <div className="controls-grid">
          <ThemeSelector themes={THEMES} activeTheme={theme} onSelect={setTheme} />
          <TimezoneSelector timezones={TIMEZONES} activeTimezone={timezone} onSelect={setTimezone} />
        </div>

        <AlarmSystem
          onSetAlarm={handleSetAlarm}
          onConfirmAlarm={handleConfirmAlarm}
          onStopAlarm={handleStopAlarm}
          alarmState={alarmState}
          alarmTime={alarmTime}
        />
      </div>
    </div>
  );
}

export default App;
