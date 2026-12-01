import { getUserLocation } from "@/services/location";
import { getCurrentWeather } from "@/services/weatherAPI";
import { createContext, useContext, useEffect, useState } from "react";

const WeatherContext = createContext<any>(null);

export function WeatherProvider({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState<any>(null);
  const [hourly, setHourly] = useState<any>(null);
  const [daily, setDaily] = useState<any>(null);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [city, setCity] = useState<string | null>(null);
  const [state, setState] = useState<string | null>(null);
  const [lat, setlat] = useState<any>(null);
  const [lon, setlon] = useState<any>(null);

  async function load() {
    const cords = await getUserLocation();
    if (!cords) return;

    setCity(cords.city);
    setState(cords.state);
    setlat(cords.locat.latitude);
    setlon(cords.locat.longitude);

    const weatherData = await getCurrentWeather(
      cords.locat.latitude,
      cords.locat.longitude,
    );
    setCurrent(weatherData.current);
    setHourly(weatherData.hourly);
    setDaily(weatherData.daily);
    setAlerts(weatherData.alerts);
  }

  useEffect(() => {
    load();
  }, []);
  return (
    <WeatherContext.Provider
      value={{
        current,
        hourly,
        daily,
        city,
        state,
        lat,
        lon,
        alerts,
        refresh: load,
      }}
    >
      {children}
    </WeatherContext.Provider>
  );
}

export function useWeather() {
  return useContext(WeatherContext);
}
