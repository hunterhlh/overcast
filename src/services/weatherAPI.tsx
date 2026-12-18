export async function getCurrentWeather(
  lat: number,
  long: number,
  units = "IMPERIAL",
) {
  const urlCurrent =
    `https://weather.googleapis.com/v1/currentConditions:lookup` +
    `?key=${process.env.EXPO_PUBLIC_WEATHER_API_KEY}` +
    `&location.latitude=${lat}&location.longitude=${long}&units_system=${units}`;

  const res = await fetch(urlCurrent);
  const data = await res.json();
  console.log("Current Log:");
  //console.log(JSON.stringify(data, null, 2));

  const urlHourly =
    `https://weather.googleapis.com/v1/forecast/hours:lookup` +
    `?key=${process.env.EXPO_PUBLIC_WEATHER_API_KEY}` +
    `&location.latitude=${lat}&location.longitude=${long}&hours=24&units_system=IMPERIAL`;

  const resHourly = await fetch(urlHourly);
  const dataHourly = await resHourly.json();
  console.log(JSON.stringify(dataHourly.forecastHours?.[0], null, 2));

  const urlDaily =
    `https://weather.googleapis.com/v1/forecast/days:lookup` +
    `?key=${process.env.EXPO_PUBLIC_WEATHER_API_KEY}` +
    `&location.latitude=${lat}&location.longitude=${long}&days=8&pageSize=8&units_system=IMPERIAL`;

  const resDaily = await fetch(urlDaily);
  const dataDaily = await resDaily.json();
  //console.log(JSON.stringify(dataDaily.forecastDays?.[0], null, 2));

  const urlAlert =
    `https://weather.googleapis.com/v1/publicAlerts:lookup` +
    `?key=${process.env.EXPO_PUBLIC_WEATHER_API_KEY}` +
    `&location.latitude=${lat}&location.longitude=${long}`;

  const resAlert = await fetch(urlAlert);
  const dataAlert = await resAlert.json();
  //console.log(JSON.stringify(dataAlert.weatherAlerts));

  return {
    current: data,
    hourly: dataHourly,
    daily: dataDaily,
    alerts: dataAlert.weatherAlerts ?? [],
  };
}
