import { useWeather } from "@/context/WeatherContext";
import { FONTS } from "@/services/fonts";
import { SwipeNav } from "@/services/SwipeNav";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "expo-router";
import { ComponentRef, useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import MapView, { UrlTile } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// RainViewer lists every radar frame it has in this one file
const MAPS_URL = "https://api.rainviewer.com/public/weather-maps.json";

const START_ZOOM = 7;
const RADAR_OPACITY = 0.8;
const PAST_FRAMES = 13; // how many past frames to show (10 minutes apart; 13 = 2 hours)
const TILE_SIZE = 512; // 256 or 512; 512 looks sharper on phones
const COLOR_SCHEME = 6; // 6 = NEXRAD colors, like NOAA. Try 2, 4 or 8 for other looks
const MAX_RADAR_ZOOM = 7; // past this, the map stretches tiles instead of asking for more
const FRAME_MS = 600; // how long each frame shows while playing
const END_HOLD_MS = 1500; // pause on the last frame before looping
const FORECAST_DOTS = 12; // how many dots make up the dotted forecast part of the line
const TEXT = "#151b21";
const ACCENT = "#62a0ca";

// Roughly the NEXRAD colors, light rain to heavy storms
const LEGEND_COLORS = [
  "#04e9e7",
  "#01c501",
  "#008e00",
  "#fdf802",
  "#fd9500",
  "#fd0000",
  "#f800fd",
] as const;

type Frame = {
  url: string;
  time: number; // seconds since 1970, like RainViewer gives it
  isForecast: boolean;
};

function formatClock(seconds: number) {
  return new Date(seconds * 1000)
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .replace(/\u202F/g, " ");
}

// Gets the frame list from RainViewer and turns it into tile URLs
async function fetchFrames() {
  const res = await fetch(MAPS_URL);
  if (!res.ok) throw new Error(`RainViewer ${res.status}`);
  const data = await res.json();

  const past = (data.radar?.past ?? []).slice(-PAST_FRAMES);
  const future = data.radar?.nowcast ?? [];

  function toFrame(f: any, isForecast: boolean): Frame {
    return {
      url: `${data.host}${f.path}/${TILE_SIZE}/{z}/{x}/{y}/${COLOR_SCHEME}/1_1.png`,
      time: f.time,
      isForecast,
    };
  }

  return {
    frames: [
      ...past.map((f: any) => toFrame(f, false)),
      ...future.map((f: any) => toFrame(f, true)),
    ],
    nowIndex: past.length - 1,
  };
}

export default function Radar() {
  const { lat, lon } = useWeather();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<ComponentRef<typeof MapView>>(null);

  const [frames, setFrames] = useState<Frame[]>([]);
  const [nowIndex, setNowIndex] = useState(0);
  const [frameIndex, setFrameIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [trackWidth, setTrackWidth] = useState(0);

  const frame = frames[frameIndex];
  const last = Math.max(frames.length - 1, 1);
  const progress = frameIndex / last; // 0 at the oldest frame, 1 at the last forecast
  const nowRatio = nowIndex / last; // where "Now" sits on the line
  const hasForecast = frames.some((f) => f.isForecast);
  const hoursBack = frames.length
    ? Math.round((frames[nowIndex].time - frames[0].time) / 3600)
    : 0;

  // What the small line under the big time says
  let subtitle = "Loading…";
  if (failed) subtitle = "Couldn't load radar";
  else if (frame?.isForecast) subtitle = "Forecast";
  else if (frame && frameIndex === nowIndex) subtitle = "Live radar";
  else if (frame) {
    const minutesAgo = Math.round((frames[nowIndex].time - frame.time) / 60);
    subtitle = `${minutesAgo} min ago`;
  }

  async function loadRadar() {
    setPlaying(false);
    try {
      const result = await fetchFrames();
      setFrames(result.frames);
      setNowIndex(result.nowIndex);
      setFrameIndex(result.nowIndex); // open on "Now"
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  function recenter() {
    if (!lat || !lon) return;
    mapRef.current?.animateToRegion(
      {
        latitude: lat,
        longitude: lon,
        latitudeDelta: START_ZOOM,
        longitudeDelta: START_ZOOM,
      },
      500,
    );
  }

  // Turns a finger position on the line into a frame number
  function indexFromX(x: number) {
    if (trackWidth === 0 || frames.length < 2) return frameIndex;
    const ratio = Math.min(Math.max(x / trackWidth, 0), 1);
    return Math.round(ratio * last);
  }

  // Tap or drag on the line to scrub (stops playback)
  const scrub = Gesture.Pan()
    .runOnJS(true)
    .minDistance(0)
    .onBegin((e) => {
      setPlaying(false);
      setFrameIndex(indexFromX(e.x));
    })
    .onUpdate((e) => {
      setFrameIndex(indexFromX(e.x));
    });

  // While playing, step forward. Hold longer on the last frame, then loop.
  useEffect(() => {
    if (!playing || frames.length < 2) return;
    const isEnd = frameIndex === frames.length - 1;
    const timer = setTimeout(
      () => setFrameIndex((i) => (i + 1) % frames.length),
      isEnd ? END_HOLD_MS : FRAME_MS,
    );
    return () => clearTimeout(timer);
  }, [playing, frameIndex, frames.length]);

  // Fresh frames every time you open the tab
  useFocusEffect(
    useCallback(() => {
      loadRadar();
    }, []),
  );

  if (!lat || !lon) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  const pastWidth = nowRatio * trackWidth;
  const thumbLeft = progress * trackWidth;

  return (
    <SwipeNav>
      <View style={{ flex: 1 }}>
        <MapView
          ref={mapRef}
          showsUserLocation={true}
          style={{ flex: 1 }}
          initialRegion={{
            latitude: lat,
            longitude: lon,
            latitudeDelta: START_ZOOM,
            longitudeDelta: START_ZOOM,
          }}
        >
          {/* Every frame is loaded at once; only the current one is visible */}
          {frames.map((f, i) => (
            <UrlTile
              key={f.url}
              urlTemplate={f.url}
              tileSize={TILE_SIZE}
              maximumNativeZ={MAX_RADAR_ZOOM}
              opacity={i === frameIndex ? RADAR_OPACITY : 0}
            />
          ))}
        </MapView>

        {/* Top bar: title + legend on the left, buttons on the right */}
        <View style={[styles.topRow, { top: insets.top + 8 }]}>
          <View style={styles.pill}>
            <BlurView intensity={50} tint="light" style={styles.pillBlur}>
              <Text style={styles.title}>Radar</Text>
              <View style={styles.legendRow}>
                <Text style={styles.legendText}>Light</Text>
                <LinearGradient
                  colors={LEGEND_COLORS}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.legendBar}
                />
                <Text style={styles.legendText}>Heavy</Text>
              </View>
            </BlurView>
          </View>

          <View style={styles.buttons}>
            <Pressable
              onPress={loadRadar}
              style={styles.iconButton}
              aria-label="Reload radar"
            >
              <BlurView intensity={50} tint="light" style={styles.iconBlur}>
                <MaterialCommunityIcons name="refresh" size={21} color={TEXT} />
              </BlurView>
            </Pressable>
          </View>
        </View>

        {/* Required credit, just above the time card */}
        <Pressable
          onPress={() => Linking.openURL("https://www.rainviewer.com")}
          style={styles.credit}
        >
          <Text style={styles.creditText}>Weather data by RainViewer</Text>
        </Pressable>

        {/* Recenter: right side, sitting just above the time card */}
        <Pressable
          onPress={recenter}
          style={styles.recenter}
          aria-label="Recenter map"
        >
          <BlurView intensity={50} tint="light" style={styles.iconBlur}>
            <MaterialCommunityIcons
              name="crosshairs-gps"
              size={21}
              color={TEXT}
            />
          </BlurView>
        </Pressable>

        {/* Time card: big time, play button, past/forecast line */}
        <View style={styles.card}>
          <BlurView intensity={50} tint="light" style={styles.cardBlur}>
            <View style={styles.cardTop}>
              <View>
                <Text style={styles.bigTime}>
                  {frame ? formatClock(frame.time) : "--"}
                </Text>
                <Text
                  style={[
                    styles.subtitle,
                    frame?.isForecast && { color: "#2f6f99", opacity: 1 },
                  ]}
                >
                  {subtitle}
                </Text>
              </View>

              <Pressable
                onPress={() => setPlaying((p) => !p)}
                disabled={frames.length < 2}
                style={styles.playButton}
                aria-label={playing ? "Pause radar" : "Play radar"}
              >
                <MaterialCommunityIcons
                  name={playing ? "pause" : "play"}
                  size={22}
                  color="#ffffff"
                />
              </Pressable>
            </View>

            <GestureDetector gesture={scrub}>
              <View
                style={styles.trackArea}
                onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
              >
                {/* Past: a solid line up to "Now" */}
                <View style={[styles.pastTrack, { width: pastWidth }]} />
                <View
                  style={[
                    styles.pastFill,
                    { width: Math.min(thumbLeft, pastWidth) },
                  ]}
                />

                {/* Forecast: a dotted line after "Now" (only when there are forecast frames) */}
                {hasForecast && (
                  <View style={[styles.dots, { left: pastWidth + 4 }]}>
                    {Array.from({ length: FORECAST_DOTS }).map((_, i) => {
                      const dotX =
                        pastWidth +
                        4 +
                        ((trackWidth - pastWidth - 4) * i) /
                          (FORECAST_DOTS - 1);
                      return (
                        <View
                          key={i}
                          style={[
                            styles.dot,
                            { opacity: dotX <= thumbLeft ? 1 : 0.35 },
                          ]}
                        />
                      );
                    })}
                  </View>
                )}

                <View style={[styles.thumb, { left: thumbLeft - 7 }]} />
              </View>
            </GestureDetector>

            <View style={styles.endLabels}>
              <Text style={styles.endText}>
                {hoursBack > 0 ? `${hoursBack} hr ago` : ""}
              </Text>
              <Text style={styles.endText}>
                {hasForecast ? "Forecast →" : "Now"}
              </Text>
            </View>
          </BlurView>
        </View>
      </View>
    </SwipeNav>
  );
}

const styles = StyleSheet.create({
  topRow: {
    position: "absolute",
    left: 16,
    right: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pill: {
    borderRadius: 22,
    overflow: "hidden",
  },
  pillBlur: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    gap: 4,
    backgroundColor: "rgba(255, 255, 255, 0.55)",
  },
  title: {
    fontFamily: FONTS.medium,
    fontSize: 18,
    color: TEXT,
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendBar: {
    width: 64,
    height: 5,
    borderRadius: 2.5,
  },
  legendText: {
    fontFamily: FONTS.regular,
    fontSize: 10,
    color: TEXT,
    opacity: 0.7,
  },
  buttons: {
    flexDirection: "row",
    gap: 8,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    overflow: "hidden",
  },
  iconBlur: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.55)",
  },
  recenter: {
    position: "absolute",
    right: 20,
    bottom: 244,
    width: 42,
    height: 42,
    borderRadius: 21,
    overflow: "hidden",
  },
  credit: {
    position: "absolute",
    left: 24,
    bottom: 258,
  },
  creditText: {
    fontFamily: FONTS.regular,
    fontSize: 10,
    color: TEXT,
    opacity: 0.6,
    textDecorationLine: "underline",
  },
  card: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: 112,
    borderRadius: 24,
    overflow: "hidden",
  },
  cardBlur: {
    paddingTop: 14,
    paddingBottom: 10,
    paddingHorizontal: 16,
    backgroundColor: "rgba(255, 255, 255, 0.72)",
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  bigTime: {
    fontFamily: FONTS.medium,
    fontSize: 24,
    letterSpacing: -0.3,
    color: TEXT,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    color: TEXT,
    opacity: 0.65,
  },
  playButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: TEXT,
    alignItems: "center",
    justifyContent: "center",
  },
  trackArea: {
    height: 28,
    marginTop: 6,
    justifyContent: "center",
  },
  pastTrack: {
    position: "absolute",
    left: 0,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(21, 27, 33, 0.12)",
  },
  pastFill: {
    position: "absolute",
    left: 0,
    height: 4,
    borderRadius: 2,
    backgroundColor: TEXT,
  },
  dots: {
    position: "absolute",
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: ACCENT,
  },
  thumb: {
    position: "absolute",
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#ffffff",
    borderWidth: 2,
    borderColor: TEXT,
  },
  endLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  endText: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    color: TEXT,
    opacity: 0.6,
  },
});
