import { useWeather } from "@/context/WeatherContext";
import { FONTS } from "@/services/fonts";
import { getStyling } from "@/services/styling";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, G, Line, Path, Text as SvgText } from "react-native-svg";

// ---------- Plain-English helpers ----------

// 0-360 degrees -> "NW", "SSE", etc.
const DIRECTIONS = [
  "N",
  "NNE",
  "NE",
  "ENE",
  "E",
  "ESE",
  "SE",
  "SSE",
  "S",
  "SSW",
  "SW",
  "WSW",
  "W",
  "WNW",
  "NW",
  "NNW",
];
function compassDirection(degrees: number) {
  return DIRECTIONS[Math.round(degrees / 22.5) % 16];
}

function feelsLikeText(temp: number, feels: number, wind: number) {
  const diff = Math.round(feels - temp);
  if (Math.abs(diff) < 3) return "Pretty close to the actual temperature.";
  if (diff < 0 && wind >= 10)
    return `Wind makes it feel ${Math.abs(diff)}° colder than it is.`;
  if (diff < 0) return `Feels ${Math.abs(diff)}° colder than it is.`;
  return `Humidity makes it feel ${diff}° warmer.`;
}

function uvInfo(uv: number) {
  if (uv <= 2) return { word: "Low", tip: "No sunscreen needed today." };
  if (uv <= 5)
    return { word: "Moderate", tip: "Sunscreen if you're out a while." };
  if (uv <= 7)
    return { word: "High", tip: "Sunscreen and shade around midday." };
  if (uv <= 10)
    return { word: "Very High", tip: "Limit time in the midday sun." };
  return { word: "Extreme", tip: "Avoid the sun around midday." };
}

function humidityText(humidity: number, dewPoint: number, temp: number) {
  // Cool weather: humidity % is what you feel (damp vs dry)
  if (temp < 60) {
    if (humidity >= 85) return "Damp and raw.";
    if (humidity >= 65) return "A little damp.";
    if (humidity >= 35) return "Comfortable.";
    return "Dry air. Grab the lotion.";
  }

  // Warm weather: dew point is what you feel (comfy vs sticky)
  if (dewPoint < 55) return "Comfortable.";
  if (dewPoint < 62) return "A little humid.";
  if (dewPoint < 68) return "Sticky.";
  return "Muggy and gross.";
}

function pressureTrend(now: number, later: number) {
  const diff = later - now;
  if (diff > 3)
    return { arrow: "↑", text: "Rising fast. Clearer, drier air moving in." };
  if (diff > 1)
    return { arrow: "↑", text: "Rising. Weather should settle down." };
  if (diff < -3)
    return {
      arrow: "↓",
      text: "Falling fast. A storm or front may be coming.",
    };
  if (diff < -1)
    return { arrow: "↓", text: "Falling. Clouds or rain may be on the way." };
  return { arrow: "→", text: "Holding steady. No big changes coming." };
}

function visibilityText(miles: number) {
  if (miles >= 10) return "Perfectly clear.";
  if (miles >= 5) return "A little hazy.";
  if (miles >= 1) return "Hazy. Take it easy driving.";
  return "Very low. Fog or heavy rain.";
}

function rainText(percent: number) {
  if (percent < 20) return "No umbrella needed.";
  if (percent < 50) return "Maybe toss an umbrella in the car.";
  return "Bring an umbrella.";
}

function cloudText(percent: number) {
  if (percent < 20) return "Clear skies.";
  if (percent < 50) return "Mostly blue sky.";
  if (percent < 80) return "Pretty cloudy.";
  return "Gray all over.";
}

function formatClock(iso: string) {
  return new Date(iso)
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .replace(/\u202F/g, " ");
}

function formatLength(ms: number) {
  const totalMinutes = Math.round(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours} hr ${minutes} min`;
}

// ---------- Card and visuals ----------

type CardProps = {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  value?: string;
  unit?: string;
  description?: string;
  color: string;
  wide?: boolean;
  side?: ReactNode; // something to show to the right of the value
  children?: ReactNode; // something to show under the value
};

function DetailCard({
  icon,
  label,
  value,
  unit,
  description,
  color,
  wide,
  side,
  children,
}: CardProps) {
  return (
    <View style={[styles.card, wide && styles.cardWide]}>
      <View style={styles.labelRow}>
        <MaterialCommunityIcons name={icon} size={15} color={color} />
        <Text style={[styles.label, { color }]}>{label}</Text>
      </View>

      {value !== undefined && (
        <View style={styles.valueRow}>
          <Text style={[styles.value, { color }]}>
            {value}
            {unit ? <Text style={styles.unit}> {unit}</Text> : null}
          </Text>
          {side}
        </View>
      )}

      {children}

      {description ? (
        <Text style={[styles.description, { color }]}>{description}</Text>
      ) : null}
    </View>
  );
}

function Compass({ degrees, color }: { degrees: number; color: string }) {
  // Weather reports where wind comes FROM, so the arrow points the other way
  return (
    <Svg width={54} height={54} viewBox="0 0 54 54">
      <Circle
        cx={27}
        cy={27}
        r={24}
        fill="none"
        stroke={color + "40"}
        strokeWidth={2}
      />
      <SvgText
        x={27}
        y={11}
        fontSize={8}
        fontWeight="700"
        textAnchor="middle"
        fill={color}
      >
        N
      </SvgText>
      <G rotation={degrees + 180} origin="27, 27">
        <Path d="M27 9 L32 27 L27 24 L22 27 Z" fill={color} />
      </G>
    </Svg>
  );
}

function UvBar({ uv }: { uv: number }) {
  const percent = Math.min(uv / 11, 1) * 100;
  return (
    <View style={styles.uvWrap}>
      <LinearGradient
        colors={["#5fc77a", "#e3d24a", "#eb9a4b", "#eb6b6b", "#9a6be0"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.uvBar}
      />
      <View style={[styles.uvDot, { left: `${percent}%` }]} />
    </View>
  );
}

function SunArc({ progress, color }: { progress: number; color: string }) {
  // The sun's path is a curve from P0 (sunrise) through P1 (high point) to P2 (sunset)
  const p0 = { x: 10, y: 80 };
  const p1 = { x: 155, y: -20 };
  const p2 = { x: 300, y: 80 };
  const t = progress;

  // Where the sun is on that curve right now
  const sunX = (1 - t) ** 2 * p0.x + 2 * t * (1 - t) * p1.x + t ** 2 * p2.x;
  const sunY = (1 - t) ** 2 * p0.y + 2 * t * (1 - t) * p1.y + t ** 2 * p2.y;

  // The control point for the part of the curve the sun has already traveled
  const c = { x: p0.x + t * (p1.x - p0.x), y: p0.y + t * (p1.y - p0.y) };

  return (
    <Svg width="100%" height={90} viewBox="0 0 310 90">
      <Path
        d={`M${p0.x} ${p0.y} Q${p1.x} ${p1.y} ${p2.x} ${p2.y}`}
        stroke={color + "40"}
        strokeWidth={2}
        strokeDasharray="4 5"
        fill="none"
      />
      {t > 0 && (
        <Path
          d={`M${p0.x} ${p0.y} Q${c.x} ${c.y} ${sunX} ${sunY}`}
          stroke="#e3a33b"
          strokeWidth={3}
          fill="none"
        />
      )}
      <Line
        x1={0}
        y1={80}
        x2={310}
        y2={80}
        stroke={color + "33"}
        strokeWidth={1}
      />
      {t > 0 && t < 1 && (
        <Circle
          cx={sunX}
          cy={sunY}
          r={9}
          fill="#ffd27a"
          stroke="#ffffff"
          strokeWidth={3}
        />
      )}
    </Svg>
  );
}

// ---------- Screen ----------

export default function Details() {
  const { current, hourly, daily, city, state } = useWeather();

  if (!current) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  const theme = getStyling(current.weatherCondition?.type, current.isDaytime);
  const color = theme.text;

  // Feels like
  const temp = current.temperature?.degrees ?? 0;
  const feels = current.feelsLikeTemperature?.degrees ?? temp;

  // Wind
  const windSpeed = Math.round(current.wind?.speed?.value ?? 0);
  const windGust = Math.round(current.wind?.gust?.value ?? 0);
  const windDegrees = current.wind?.direction?.degrees ?? 0;

  // UV
  const uv = current.uvIndex ?? 0;
  const uvDetails = uvInfo(uv);

  // Humidity
  const humidity = current.relativeHumidity ?? 0;
  const dewPoint = Math.round(current.dewPoint?.degrees ?? 0);

  // Pressure: now vs 3 hours from now
  const pressureNow = current.airPressure?.meanSeaLevelMillibars ?? 0;
  const pressureLater =
    hourly?.forecastHours?.[3]?.airPressure?.meanSeaLevelMillibars ??
    pressureNow;
  const trend = pressureTrend(pressureNow, pressureLater);
  const pressureInches = (pressureNow * 0.02953).toFixed(2);

  // Visibility
  const visibility = Math.round(current.visibility?.distance ?? 0);

  // Rain today
  const today = daily?.forecastDays?.[0];
  const rainPercent =
    today?.daytimeForecast?.precipitation?.probability?.percent ?? 0;
  const rainAmount = today?.daytimeForecast?.precipitation?.qpf?.quantity ?? 0;

  // Clouds
  const cloudCover = current.cloudCover ?? 0;

  // Sunrise and sunset
  const sunrise = today?.sunEvents?.sunriseTime;
  const sunset = today?.sunEvents?.sunsetTime;
  let sunProgress = 0;
  let daylight = "";
  if (sunrise && sunset) {
    const rise = new Date(sunrise).getTime();
    const set = new Date(sunset).getTime();
    sunProgress = Math.min(Math.max((Date.now() - rise) / (set - rise), 0), 1);
    daylight = `${formatLength(set - rise)} of daylight today.`;
  }

  return (
    <LinearGradient
      colors={theme.colors}
      locations={[0, 0.45, 1]}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <View style={styles.header}>
            <Pressable
              onPress={() => router.back()}
              hitSlop={12}
              aria-label="Go back"
            >
              <MaterialCommunityIcons
                name="chevron-left"
                size={30}
                color={color}
              />
            </Pressable>
            <Text style={[styles.title, { color }]}>Details</Text>
          </View>
          <Text style={[styles.subtitle, { color }]}>
            {city}, {state} · {current.weatherCondition?.description?.text}
          </Text>

          <View style={styles.grid}>
            <DetailCard
              icon="thermometer"
              label="FEELS LIKE"
              value={`${Math.round(feels)}°`}
              description={feelsLikeText(temp, feels, windSpeed)}
              color={color}
            />

            <DetailCard
              icon="weather-windy"
              label="WIND"
              value={`${windSpeed}`}
              unit="mph"
              side={<Compass degrees={windDegrees} color={color} />}
              description={`From the ${compassDirection(windDegrees)}${
                windGust > windSpeed ? `, gusts to ${windGust} mph` : ""
              }.`}
              color={color}
            />

            <DetailCard
              icon="white-balance-sunny"
              label="UV INDEX"
              value={`${uv}`}
              unit={uvDetails.word}
              description={uvDetails.tip}
              color={color}
            >
              <UvBar uv={uv} />
            </DetailCard>

            <DetailCard
              icon="water-percent"
              label="HUMIDITY"
              value={`${humidity}%`}
              description={`Dew point ${dewPoint}°. ${humidityText(humidity, dewPoint, temp)}`}
              color={color}
            />

            <DetailCard
              icon="gauge"
              label="PRESSURE"
              value={pressureInches}
              unit="in"
              description={`${trend.arrow} ${trend.text}`}
              color={color}
            />

            <DetailCard
              icon="eye-outline"
              label="VISIBILITY"
              value={`${visibility}`}
              unit="mi"
              description={visibilityText(visibility)}
              color={color}
            />

            {sunrise && sunset && (
              <DetailCard
                icon="weather-sunset"
                label="SUNRISE & SUNSET"
                color={color}
                wide
              >
                <SunArc progress={sunProgress} color={color} />
                <View style={styles.sunRow}>
                  <Text style={[styles.sunText, { color }]}>
                    <Text style={styles.sunTime}>{formatClock(sunrise)}</Text>{" "}
                    sunrise
                  </Text>
                  <Text style={[styles.sunText, { color }]}>
                    <Text style={styles.sunTime}>{formatClock(sunset)}</Text>{" "}
                    sunset
                  </Text>
                </View>
                <Text style={[styles.description, { color }]}>{daylight}</Text>
              </DetailCard>
            )}

            <DetailCard
              icon="weather-rainy"
              label="RAIN TODAY"
              value={`${Math.round(rainPercent / 5) * 5}%`}
              description={`${rainAmount.toFixed(2)} in expected. ${rainText(rainPercent)}`}
              color={color}
            />

            <DetailCard
              icon="cloud-outline"
              label="CLOUD COVER"
              value={`${cloudCover}%`}
              description={cloudText(cloudCover)}
              color={color}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: FONTS.medium,
    fontSize: 27,
  },
  subtitle: {
    fontFamily: FONTS.light,
    fontSize: 17,
    opacity: 0.75,
    marginLeft: 30,
    marginBottom: 16,
  },
  label: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    letterSpacing: 0.8,
  },
  value: {
    fontFamily: FONTS.light,
    fontSize: 38,
  },
  unit: {
    fontFamily: FONTS.regular,
    fontSize: 18,
  },
  description: {
    fontFamily: FONTS.regular,
    fontSize: 15,
    lineHeight: 20,
    opacity: 0.85,
    marginTop: "auto",
  },
  sunText: {
    fontFamily: FONTS.regular,
    fontSize: 16,
  },

  content: {
    paddingTop: 8,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginLeft: -6,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
  },
  card: {
    width: "48.3%",
    minHeight: 150,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    borderRadius: 22,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 4,
  },
  cardWide: {
    width: "100%",
    minHeight: 0,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    opacity: 0.8,
  },
  valueRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  uvWrap: {
    height: 14,
    justifyContent: "center",
    marginVertical: 6,
  },
  uvBar: {
    height: 6,
    borderRadius: 3,
  },
  uvDot: {
    position: "absolute",
    width: 12,
    height: 12,
    marginLeft: -6,
    borderRadius: 6,
    backgroundColor: "#ffffff",
    borderWidth: 2,
    borderColor: "#151b21",
  },
  sunRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
  },
  sunTime: {
    fontFamily: FONTS.medium,
  },
});
