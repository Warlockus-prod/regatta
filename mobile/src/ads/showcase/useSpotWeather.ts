import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchWeatherNow, type WeatherNow } from '../../api/weather';

export type SpotWeather = { status: 'loading' } | { status: 'ok'; data: WeatherNow } | { status: 'error' };

/** Live wind, waves and current for a coordinate from /api/weather; the last request wins. */
export function useSpotWeather(lat: number, lon: number): { weather: SpotWeather; retry: () => void } {
  const [weather, setWeather] = useState<SpotWeather>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const latest = useRef(0);
  useEffect(() => {
    const id = latest.current + 1;
    latest.current = id;
    setWeather({ status: 'loading' });
    fetchWeatherNow(lat, lon).then((result) => {
      if (latest.current !== id) return;
      setWeather(result.ok && result.data ? { status: 'ok', data: result.data } : { status: 'error' });
    });
  }, [lat, lon, attempt]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { weather, retry };
}
