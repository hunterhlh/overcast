import { getUserLocation } from "@/services/location";
import { getCurrentWeather } from "@/services/weatherAPI";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useState } from "react";

const WeatherContext = createContext<any>(null);

// Days before today get dropped (Google's "day" runs 7 AM to 7 AM)
function isTodayOrLater(day: any) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = new Date(
    day.displayDate.year,
    day.displayDate.month - 1,
    day.displayDate.day,
  );
  return date >= today;
}

// Alerts that have expired, or that say they ended early, get dropped
function isActiveAlert(a: any) {
  const stillActive = new Date(a.expirationTime) > new Date();
  const text = a.description?.toLowerCase() ?? "";
  const endedEarly =
    text.includes("allowed to expire") || text.includes("has been cancelled");
  return stillActive && !endedEarly;
}

export function WeatherProvider({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState<any>(null);
  const [hourly, setHourly] = useState<any>(null);
  const [daily, setDaily] = useState<any>(null);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [city, setCity] = useState<string | null>(null);
  const [state, setState] = useState<string | null>(null);
  const [lat, setlat] = useState<any>(null);
  const [lon, setlon] = useState<any>(null);

  const [savedPlaces, setSavedPlaces] = useState<any[]>([]);
  const [placesLoaded, setPlacesLoaded] = useState(false);

  // "IMPERIAL" (°F, mph) or "METRIC" (°C, km/h)
  const [units, setUnitsState] = useState("IMPERIAL");
  const [unitsLoaded, setUnitsLoaded] = useState(false);

  function setUnits(value: string) {
    setUnitsState(value);
    AsyncStorage.setItem("units", value);
  }

  async function loadSaved() {
    const saved = await AsyncStorage.getItem("savedPlaces");
    const list = saved ? JSON.parse(saved) : [];

    const withWeather = await Promise.all(
      list.map(async (place: any) => {
        const weatherData = await getCurrentWeather(
          place.lat,
          place.lng,
          units,
        );
        const days = (weatherData.daily?.forecastDays ?? []).filter(
          isTodayOrLater,
        );
        return {
          ...place,
          weather: weatherData.current,
          high: days[0]?.maxTemperature?.degrees ?? 0,
          low: days[0]?.minTemperature?.degrees ?? 0,
        };
      }),
    );

    setSavedPlaces(withWeather);
    setPlacesLoaded(true);
  }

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
      units,
    );
    setCurrent(weatherData.current);
    setHourly(weatherData.hourly);
    setDaily({
      ...weatherData.daily,
      forecastDays: (weatherData.daily?.forecastDays ?? [])
        .filter(isTodayOrLater)
        .slice(0, 7),
    });
    setAlerts((weatherData.alerts ?? []).filter(isActiveAlert));
  }

  // Read the saved units once, at startup
  useEffect(() => {
    AsyncStorage.getItem("units").then((saved) => {
      if (saved) setUnitsState(saved);
      setUnitsLoaded(true);
    });
  }, []);

  // Load the weather once the units are known, and again whenever they change
  useEffect(() => {
    if (!unitsLoaded) return;
    load();
    loadSaved();
  }, [units, unitsLoaded]);

  // Save the list of places whenever it changes
  useEffect(() => {
    if (!placesLoaded) return;

    const toSave = savedPlaces.map((place) => ({
      city: place.city,
      state: place.state,
      lat: place.lat,
      lng: place.lng,
    }));

    AsyncStorage.setItem("savedPlaces", JSON.stringify(toSave));
  }, [savedPlaces, placesLoaded]);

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
        savedPlaces,
        setSavedPlaces,
        units,
        setUnits,
        refresh: () => Promise.all([load(), loadSaved()]),
      }}
    >
      {children}
    </WeatherContext.Provider>
  );
}

export function useWeather() {
  return useContext(WeatherContext);
}
