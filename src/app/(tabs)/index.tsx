import { useWeather } from "@/context/WeatherContext";
import {
  ALERT_COLORS,
  ALERT_TEXT,
  alertType,
  briefDescription,
  formatEndTime,
  sortAlerts,
} from "@/services/alerts";
import { getSummary } from "@/services/claudeAPI";
import { FONTS, HERO } from "@/services/fonts";
import { buildClaudeData, convertDay, formatTime } from "@/services/format";
import { getStyling } from "@/services/styling";
import { SwipeNav } from "@/services/SwipeNav";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import AsyncStorage from "@react-native-async-storage/async-storage";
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

const RAIN_COLOR = "#62a0ca";

// How long a Claude summary is reused before asking for a new one
const SUMMARY_HOURS = 3;
const SUMMARY_MAX_AGE = SUMMARY_HOURS * 60 * 60 * 1000;

const formatCurrentTime = (currentTime: string) => {
  return new Date(currentTime)
    .toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .replace(/\u202F/g, " ");
};

export default function HomeScreen() {
  const {
    current: weather,
    hourly: weatherHourly,
    daily: weatherDaily,
    city,
    state,
    refresh,
    alerts,
  } = useWeather();

  const sortedAlerts = sortAlerts(alerts);

  const topAlerts = sortedAlerts.slice(0, 2);
  const extraCount = sortedAlerts.length - topAlerts.length;

  const [summary, setSummary] = useState<any>(null);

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

  async function makeSummary() {
    const saved = await AsyncStorage.getItem("summary");

    if (saved) {
      const { text, savedAt } = JSON.parse(saved);
      const age = Date.now() - savedAt;

      if (age < SUMMARY_MAX_AGE) {
        setSummary(text);
        return;
      }
    }

    const claudeData = buildClaudeData(weatherDaily, weatherHourly, topAlerts);
    const summaryText = await getSummary(JSON.stringify(claudeData));
    setSummary(summaryText);

    if (summaryText) {
      await AsyncStorage.setItem(
        "summary",
        JSON.stringify({ text: summaryText, savedAt: Date.now() }),
      );
    }
  }

  // Runs when the weather first loads and after every refresh
  useEffect(() => {
    if (!weatherDaily) return;
    makeSummary();
  }, [weatherDaily, weatherHourly]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const maxTemp = Math.max(...hours.map((hour: any) => hour.temp));
  const minTemp = Math.min(...hours.map((hour: any) => hour.temp));

  const theme = getStyling(weather?.weatherCondition?.type, weather?.isDaytime);

  return (
    <SwipeNav>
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
            <View style={styles.topRow}>
              <View>
                <Text style={[styles.city, { color: theme.text }]}>
                  {city}, {state}
                </Text>
                <Text style={[styles.update, { color: theme.text }]}>
                  Last updated: {formatCurrentTime(weather?.currentTime)}
                </Text>
              </View>

              <View style={styles.topButtons}>
                <Pressable
                  onPress={() => router.navigate("/alerts")}
                  style={styles.iconButton}
                  aria-label="Alerts"
                >
                  <MaterialCommunityIcons
                    name="bell-outline"
                    size={21}
                    color={theme.text}
                  />
                  {alerts.length > 0 && <View style={styles.badge} />}
                </Pressable>

                <Pressable
                  onPress={() => router.navigate("/settings")}
                  style={styles.iconButton}
                  aria-label="Settings"
                >
                  <MaterialCommunityIcons
                    name="cog-outline"
                    size={21}
                    color={theme.text}
                  />
                </Pressable>
              </View>
            </View>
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
                Feels like: {Math.round(weather?.feelsLikeTemperature?.degrees)}
                °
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

            {alerts.length > 0 && (
              <View style={styles.alertList}>
                {topAlerts.map((alert: any) => {
                  const type = alertType(alert.alertTitle?.text);

                  return (
                    <View
                      key={alert.alertId}
                      style={[
                        styles.alertCard,
                        { backgroundColor: ALERT_COLORS[type] },
                      ]}
                    >
                      <View style={styles.alertTopRow}>
                        <MaterialCommunityIcons
                          name="alert-outline"
                          size={16}
                          color={ALERT_TEXT}
                        />
                        <Text style={styles.alertLabel}>
                          {type.toUpperCase()}
                        </Text>
                        <Text style={styles.alertTime}>
                          Ending {formatEndTime(alert.expirationTime)}
                        </Text>
                      </View>

                      <Text style={styles.alertTitle}>
                        {alert.alertTitle?.text}
                      </Text>

                      <Text style={styles.alertDescription} numberOfLines={2}>
                        {briefDescription(alert.description)}
                      </Text>
                    </View>
                  );
                })}
                {extraCount > 0 && (
                  <Text style={[styles.alertMore, { color: theme.text }]}>
                    +{extraCount} more alert{extraCount > 1 ? "s" : ""}
                  </Text>
                )}
              </View>
            )}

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
                    <Text style={styles.dayRain}>
                      {Math.round(day.rainPercent / 5) * 5}%
                    </Text>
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
    </SwipeNav>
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
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    alignSelf: "stretch",
  },
  topButtons: {
    flexDirection: "row",
    gap: 8,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: 9,
    right: 10,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#eb827b",
  },
  detailsPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingVertical: 8,
    paddingLeft: 14,
    paddingRight: 8,
    borderRadius: 999,
    backgroundColor: "rgba(255, 255, 255, 0.25)",
  },
  detailsText: {
    fontFamily: FONTS.medium,
    fontSize: 15,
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
  alertList: {
    alignSelf: "stretch",
    gap: 10,
    marginTop: 15,
  },
  alertCard: {
    borderRadius: 22,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 4,
  },
  alertTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  alertLabel: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    letterSpacing: 0.8,
    color: ALERT_TEXT,
  },
  alertTime: {
    marginLeft: "auto",
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: ALERT_TEXT,
    opacity: 0.75,
  },
  alertTitle: {
    fontFamily: FONTS.bold,
    fontSize: 18,
    color: ALERT_TEXT,
    marginTop: 2,
  },
  alertDescription: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 19,
    color: ALERT_TEXT,
    opacity: 0.85,
  },
  alertMore: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    opacity: 0.8,
    paddingLeft: 4,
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
    color: RAIN_COLOR,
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
