export function convertDay(year: number, month: number, day: number) {
  const dayOfMonth = new Date().getDate();
  const daysOfWeek = ["Sun", "Mon", "Tues", "Wed", "Thurs", "Fri", "Sat"];
  const date = new Date(year, month - 1, day);
  const dayName = daysOfWeek[date.getDay()];

  if (dayOfMonth === day) {
    return "Today";
  } else {
    return dayName;
  }
}

export const formatTime = (hourlyHour: Date) => {
  return hourlyHour.toLocaleTimeString("en-US", {
    hour: "numeric",
    hour12: true,
  });
};

export function buildDailyData(daily: any) {
  return (daily?.forecastDays ?? []).slice(0, 7).map((daily: any) => ({
    dayName: convertDay(
      daily.displayDate.year,
      daily.displayDate.month,
      daily.displayDate.day,
    ),
    condition: daily.daytimeForecast?.weatherCondition?.description?.text,
    rainPercent: daily.daytimeForecast?.precipitation?.probability?.percent,
    tempHigh: Math.round(daily.maxTemperature?.degrees),
    tempLow: Math.round(daily.minTemperature?.degrees),
    snowQpf: daily.daytimeForecast?.precipitation?.snowQpf?.quantity,
    liquidQpf: daily.daytimeForecast?.precipitation?.qpf?.quantity,
    windDirection: daily.daytimeForecast?.wind?.direction?.cardinal,
    windSpeed: daily.daytimeForecast?.wind?.speed?.value,
    windGust: daily.daytimeForecast?.wind?.gust?.value,
    relHumidity: daily.daytimeForecast?.relativeHumidity,
    uvIndex: daily.daytimeForecast?.uvIndex,
    cloudCover: daily.daytimeForecast?.cloudCover,
    startTimeNight: daily.nighttimeForecast?.interval?.startTime,
    endTimeNight: daily.nighttimeForecast?.interval?.endTime,
    conditionNight:
      daily.nighttimeForecast?.weatherCondition?.description?.text,
    rainPercentNight:
      daily.nighttimeForecast?.precipitation?.probability?.percent,
    snowQpfNight: daily.nighttimeForecast?.precipitation?.snowQpf?.quantity,
    liquidQpfNight: daily.nighttimeForecast?.precipitation?.qpf?.quantity,
    pressure: daily.airPressure?.meanSeaLevelMillibars,
  }));
}

function buildHourlyData(hourly: any) {
  return (hourly?.forecastHours ?? []).slice(0, 12).map((hour: any) => ({
    time: formatTime(
      new Date(
        hour.displayDateTime.year,
        hour.displayDateTime.month - 1,
        hour.displayDateTime.day,
        hour.displayDateTime.hours,
      ),
    ),
    isDaytime: hour.isDaytime,
    condition: hour.weatherCondition?.description?.text,
    temp: Math.round(hour.temperature?.degrees),
    feelsLike: Math.round(hour.feelsLikeTemperature?.degrees),
    rainPercent: hour.precipitation?.probability?.percent,
    precipType: hour.precipitation?.probability?.type,
    liquidQpf: hour.precipitation?.qpf?.quantity,
    snowQpf: hour.precipitation?.snowQpf?.quantity,
    thunderPercent: hour.thunderstormProbability,
    windDirection: hour.wind?.direction?.cardinal,
    windSpeed: hour.wind?.speed?.value,
    windGust: hour.wind?.gust?.value,
    relHumidity: hour.relativeHumidity,
    uvIndex: hour.uvIndex,
    cloudCover: hour.cloudCover,
    pressure: hour.airPressure?.meanSeaLevelMillibars,
  }));
}

function buildAlertData(alerts: any) {
  return (alerts ?? []).map((a: any) => ({
    title: a.alertTitle?.text,
    severity: a.severity,
    ends: a.expirationTime,
  }));
}

export function buildClaudeData(daily: any, hourly: any, currentAlerts: any) {
  return {
    nextHours: buildHourlyData(hourly),
    nextDays: buildDailyData(daily),
    alerts: buildAlertData(currentAlerts),
  };
}
