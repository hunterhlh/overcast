import { getSummary } from "@/services/claudeAPI";
import { FONTS, HERO } from "@/services/fonts";
import { getUserLocation } from "@/services/location";
import { getStyling } from "@/services/styling";
import { getCurrentWeather } from "@/services/weatherAPI";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function convertDay(year: number, month: number, day: number) {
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

const formatTime = (hourlyHour: Date) => {
  return hourlyHour.toLocaleTimeString("en-US", {
    hour: "numeric",
    hour12: true,
  });
};

const formatCurrentTime = (currentTime: string) => {
  return new Date(currentTime)
    .toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .replace(/\u202F/g, " ");
};

function buildClaudeData(daily: any) {
  return (daily?.forecastDays ?? []).slice(0, 7).map((info: any) => ({
    startTime: info.interval.startTime,
    endTime: info.interval.endTime,
    condition: info.daytimeForecast.weatherCondition.description.text,
    rainPercent: info.daytimeForecast.precipitation.probability.percent,
    tempHigh: Math.round(info.maxTemperature.degrees),
    tempLow: Math.round(info.minTemperature.degrees),
    snowQpf: info.daytimeForecast.precipitation.snowQpf.quantity,
    liquidQpf: info.daytimeForecast.precipitation.qpf.quantity,
    windDirection: info.daytimeForecast.wind.direction.cardinal,
    windSpeed: info.daytimeForecast.wind?.speed?.value,
    windGust: info.daytimeForecast.wind?.gust?.value,
    relHumidity: info.daytimeForecast.relativeHumidity,
    uvIndex: info.daytimeForecast.uvIndex,
    cloudCover: info.daytimeForecast.cloudCover,
    startTimeNight: info.nighttimeForecast.interval.startTime,
    endTimeNight: info.nighttimeForecast.interval.endTime,
    conditionNight: info.nighttimeForecast.weatherCondition.description.text,
    rainPercentNight: info.nighttimeForecast.precipitation.probability.percent,
    snowQpfNight: info.nighttimeForecast.precipitation.snowQpf.quantity,
    liquidQpfNight: info.nighttimeForecast.precipitation.qpf.quantity,
  }));
}

export default function HomeScreen() {
  const [weather, setWeatherCurrent] = useState<any>(null);

  const [weatherHourly, setWeatherHourly] = useState<any>(null);

  const [weatherDaily, setWeatherDaily] = useState<any>(null);

  const [summary, setSummary] = useState<any>(null);

  const [city, setCity] = useState<any>(null);

  const [state, setState] = useState<any>(null);

  const [text, onChangeText] = useState("");

  const [refreshing, setRefreshing] = useState(false);

  const hours = (weatherHourly?.forecastHours ?? [])
    .slice(1, 9)
    .map((hour: any) => ({
      time: formatTime(
        new Date(
          hour.displayDateTime.year,
          hour.displayDateTime.month - 1,
          hour.displayDateTime.day,
          hour.displayDateTime.hours,
        ),
      ),
      temp: Math.round(hour.temperature.degrees),
      condition: hour.weatherCondition.type,
    }));

  const days = (weatherDaily?.forecastDays ?? []).map((day: any) => ({
    dayName: convertDay(
      day.displayDate.year,
      day.displayDate.month,
      day.displayDate.day,
    ),
    condition: day.daytimeForecast.weatherCondition.description.text,
    rainPercent: day.daytimeForecast.precipitation.probability.percent,
    tempHigh: Math.round(day.maxTemperature.degrees),
    tempLow: Math.round(day.minTemperature.degrees),
  }));

  async function load() {
    //The driver that gets the data: location, weather, Claude chat
    const cords = await getUserLocation();
    if (!cords) return;

    setCity(cords.city);
    setState(cords.state);

    const weatherData = await getCurrentWeather(
      cords.locat.latitude,
      cords.locat.longitude,
    );
    setWeatherCurrent(weatherData.current);
    setWeatherHourly(weatherData.hourly);
    setWeatherDaily(weatherData.daily);

    const claudeData = buildClaudeData(weatherData.daily);
    const summaryText = await getSummary(JSON.stringify(claudeData));
    setSummary(summaryText);
  }

  const onRefresh = async () => {
    //Gets called when the user refreshes the page with pull down
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  useEffect(() => {
    //Gets called on the page load
    load();
  }, []);

  const maxTemp = Math.max(...hours.map((hour: any) => hour.temp));
  const minTemp = Math.min(...hours.map((hour: any) => hour.temp));

  const theme = getStyling(weather?.weatherCondition?.type, weather?.isDaytime);

  return (
    <LinearGradient
      colors={theme.colors}
      locations={[0, 0.45, 1]}
      style={styles.gradient}
    >
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          <Text style={[styles.city, { color: theme.text }]}>
            {city}, {state}
          </Text>
          <Text style={[styles.update, { color: theme.text }]}>
            Last updated: {formatCurrentTime(weather?.currentTime)}
          </Text>
          <View style={styles.heroRow}>
            <Text style={[styles.hero, { color: theme.text }]}>
              {Math.round(weather?.temperature?.degrees ?? 0)}
            </Text>
            <Text
              style={[styles.hero, styles.heroDegree, { color: theme.text }]}
            >
              °
            </Text>
          </View>
          <Text style={[styles.condition, { color: theme.text }]}>
            {weather?.weatherCondition?.description?.text}
          </Text>
          <View style={styles.rangeRow}>
            <Text style={[styles.range, { color: theme.text + "D9" }]}>
              High:{" "}
              {Math.round(
                weatherDaily?.forecastDays?.[0]?.maxTemperature?.degrees,
              )}
              °
            </Text>
            <Text style={[styles.range, { color: theme.text + "D9" }]}>
              Low:{" "}
              {Math.round(
                weatherDaily?.forecastDays?.[0]?.minTemperature?.degrees,
              )}
              °
            </Text>
            <Text style={[styles.range, { color: theme.text + "D9" }]}>
              Feels like: {Math.round(weather?.feelsLikeTemperature?.degrees)}°
            </Text>
          </View>
          <Text style={[styles.body, { color: theme.text }]}>
            {summary ?? "Loading Forecast..."}
          </Text>
          <View style={styles.inputRow}>
            <TextInput
              value={text}
              onChangeText={onChangeText}
              onSubmitEditing={() => {
                if (!text) return;
                router.navigate({
                  pathname: "/chat",
                  params: { question: text },
                });
                onChangeText("");
              }}
              style={[styles.aiBar, { color: theme.text }]}
              placeholderTextColor={theme.text + "70"}
              placeholder="Ask about the weather"
            />

            <Pressable
              style={styles.radarButton}
              onPress={() => router.navigate("/details")}
            >
              <Text style={[styles.buttonText, { color: theme.text }]}>
                Details
              </Text>
            </Pressable>
          </View>
          <View style={styles.hourlyCard}>
            <Text style={[styles.cardLabel, { color: theme.text }]}>
              HOURLY
            </Text>
            <View style={{ flexDirection: "row", gap: 6, paddingTop: 10 }}>
              {hours.map((hour: any) => (
                <View key={hour.time} style={styles.hourCol}>
                  <Text style={[styles.hourText, { color: theme.text }]}>
                    {hour.temp}°
                  </Text>
                  <View
                    style={[
                      styles.bar,
                      {
                        backgroundColor: getStyling(hour.condition).colors[0],
                        height:
                          30 +
                          ((hour.temp - minTemp) / (maxTemp - minTemp)) * 66,
                      },
                    ]}
                  />
                  <Text style={[styles.hourText, { color: theme.text }]}>
                    {hour.time}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.dailyCard}>
            <Text style={[styles.cardLabel, { color: theme.text }]}>
              7 DAY FORECAST
            </Text>
            {days.map((day: any, i: number) => (
              <View
                key={day.dayName}
                style={[
                  styles.dayRow,
                  { borderBottomColor: theme.text + "80" },
                  i === days.length - 1 && { borderBottomWidth: 0 },
                ]}
              >
                <Text style={[styles.dayName, { color: theme.text }]}>
                  {day.dayName}
                </Text>
                <Text style={[styles.dayCondition, { color: theme.text }]}>
                  {day.condition}
                </Text>
                {day.rainPercent > 15 && (
                  <Text style={styles.dayRain}>{day.rainPercent}%</Text>
                )}
                <Text style={[styles.dayHigh, { color: theme.text }]}>
                  {day.tempHigh}°
                </Text>
                <Text style={[styles.dayLow, { color: theme.text }]}>
                  {day.tempLow}°
                </Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  content: {
    alignItems: "flex-start",
    paddingTop: 16,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  city: {
    fontFamily: FONTS.medium,
    fontSize: 20,
  },
  update: {
    fontFamily: FONTS.light,
    fontSize: 16,
    paddingTop: 5,
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingTop: "10%",
    paddingLeft: "7%",
  },
  hero: {
    fontFamily: FONTS.light,
    fontSize: 135,
    letterSpacing: HERO.letterSpacing,
    lineHeight: HERO.lineHeight,
  },
  heroDegree: {
    fontSize: 80,
    lineHeight: 93,
    letterSpacing: 0,
    marginLeft: 6,
  },
  condition: {
    fontFamily: FONTS.regular,
    fontSize: 28,
    lineHeight: 132,
    marginTop: "-10%",
  },
  rangeRow: {
    flexDirection: "row",
    gap: 12,
  },
  range: {
    fontFamily: FONTS.light,
    fontSize: 18,
    lineHeight: 20,
    fontVariant: ["tabular-nums"],
    marginTop: "-11%",
  },
  body: {
    fontFamily: FONTS.light,
    fontSize: 18,
    lineHeight: 25,
    marginTop: "1%",
  },
  aiBar: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    borderRadius: 25,
    paddingVertical: 16,
    paddingHorizontal: 16,
    fontFamily: FONTS.regular,
    fontSize: 17,
    marginTop: "3%",
  },
  inputRow: {
    flexDirection: "row",
    alignSelf: "stretch",
    alignItems: "center",
    gap: 15,
    marginTop: "5%",
  },
  radarButton: {
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    borderRadius: 25,
    paddingVertical: 16,
    paddingHorizontal: 22,
    marginTop: "3%",
  },
  buttonText: {
    fontFamily: FONTS.regular,
    fontSize: 17,
  },
  cardLabel: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    letterSpacing: 0.7,
  },
  hourText: {
    fontFamily: FONTS.regular,
    fontSize: 14,
  },
  hourlyCard: {
    alignSelf: "stretch",
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    borderRadius: 24,
    marginTop: 15,
    padding: 16,
  },
  bar: {
    width: 35,
    height: 100,
    borderRadius: 10,
  },
  hourCol: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    justifyContent: "flex-end",
  },
  dailyCard: {
    flexDirection: "column",
    gap: 6,
    alignSelf: "stretch",
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    borderRadius: 24,
    marginTop: 20,
    marginBottom: 80,
    padding: 16,
  },
  dayRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dayName: {
    width: 60,
    fontFamily: FONTS.regular,
    fontSize: 17,
  },
  dayCondition: {
    flex: 1,
    fontFamily: FONTS.light,
    fontSize: 17,
  },
  dayRain: {
    width: 40,
    fontFamily: FONTS.regular,
    fontSize: 15,
    color: "#1799f0",
  },
  dayHigh: {
    width: 40,
    textAlign: "right",
    fontFamily: FONTS.medium,
    fontSize: 17,
    fontVariant: ["tabular-nums"],
  },
  dayLow: {
    width: 34,
    textAlign: "right",
    fontFamily: FONTS.light,
    fontSize: 17,
    fontVariant: ["tabular-nums"],
  },
});
