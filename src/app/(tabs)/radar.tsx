import { useWeather } from "@/context/WeatherContext";
import { FONTS } from "@/services/fonts";
import { buildRadarFrames } from "@/services/radarFrames";
import { SwipeNav } from "@/services/SwipeNav";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { useFocusEffect } from "expo-router";
import {
  ComponentRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import MapView, { UrlTile, WMSTile } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// NOAA / NWS quality-controlled radar (current only), served as WMS
const RADAR_URL =
  "https://mapservices.weather.noaa.gov/eventdriven/services/radar/radar_base_reflectivity/MapServer/WMSServer" +
  "?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=1&STYLES=" +
  "&FORMAT=image/png&TRANSPARENT=true&CRS=EPSG:3857" +
  "&BBOX={minX},{minY},{maxX},{maxY}&WIDTH={width}&HEIGHT={height}";

const START_ZOOM = 7;
const RADAR_OPACITY = 0.7;
const FRAME_MS = 800; // how long each frame shows while playing
const END_HOLD_MS = 1500; // pause on the last frame before looping
const ACCENT = "#62a0ca";

export default function Radar() {
  const { lat, lon } = useWeather();
  const insets = useSafeAreaInsets();
  const [stamp, setStamp] = useState(Date.now());
  const [frameIndex, setFrameIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [trackWidth, setTrackWidth] = useState(0);
  const mapRef = useRef<ComponentRef<typeof MapView>>(null);

  const frames = useMemo(() => buildRadarFrames(new Date(stamp)), [stamp]);
  const frame = frames[frameIndex];
  const progress = frameIndex / (frames.length - 1); // 0 at "Now", 1 at the last frame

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

  // Turns a finger position on the track into a frame number
  function indexFromX(x: number) {
    if (trackWidth === 0) return frameIndex;
    const ratio = Math.min(Math.max(x / trackWidth, 0), 1);
    return Math.round(ratio * (frames.length - 1));
  }

  // Tap or drag on the track to scrub (stops playback)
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
    if (!playing) return;
    const isEnd = frameIndex === frames.length - 1;
    const timer = setTimeout(
      () => setFrameIndex((i) => (i + 1) % frames.length),
      isEnd ? END_HOLD_MS : FRAME_MS,
    );
    return () => clearTimeout(timer);
  }, [playing, frameIndex, frames.length]);

  // Only the current frame is visible; the rest stay loaded but hidden
  function opacityFor(i: number) {
    return i === frameIndex ? RADAR_OPACITY : 0;
  }

  // Fresh radar every time you open the tab, back on "Now", paused
  useFocusEffect(
    useCallback(() => {
      setStamp(Date.now());
      setFrameIndex(0);
      setPlaying(false);
    }, []),
  );

  if (!lat || !lon) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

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
          {/* Every frame is loaded at once so switching is instant */}
          <WMSTile
            key={`now-${stamp}`}
            urlTemplate={`${RADAR_URL}&t=${stamp}`}
            tileSize={512}
            opacity={opacityFor(0)}
          />
          {frames.slice(1).map((f, i) => (
            <UrlTile
              key={f.url!}
              urlTemplate={f.url!}
              opacity={opacityFor(i + 1)}
            />
          ))}
        </MapView>

        {/* Recenter: top right, just below the status bar */}
        <Pressable
          onPress={recenter}
          style={[styles.recenter, { top: insets.top + 12 }]}
          aria-label="Recenter map"
        >
          <BlurView intensity={40} tint="dark" style={styles.recenterBlur}>
            <MaterialCommunityIcons
              name="crosshairs-gps"
              size={20}
              color="#ffffff"
            />
          </BlurView>
        </Pressable>

        {/* Timeline: slim frosted pill above the tab bar */}
        <View style={styles.bar}>
          <BlurView intensity={40} tint="dark" style={styles.barBlur}>
            <Pressable
              onPress={() => setPlaying((p) => !p)}
              style={styles.playButton}
              aria-label={playing ? "Pause radar" : "Play radar"}
            >
              <MaterialCommunityIcons
                name={playing ? "pause" : "play"}
                size={18}
                color="#151b21"
              />
            </Pressable>

            <GestureDetector gesture={scrub}>
              <View
                style={styles.trackArea}
                onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
              >
                <View style={styles.track} />
                <View
                  style={[styles.trackFill, { width: progress * trackWidth }]}
                />
                <View style={styles.ticks}>
                  {frames.map((f, i) => (
                    <View
                      key={f.label}
                      style={[
                        styles.tick,
                        i <= frameIndex && styles.tickActive,
                      ]}
                    />
                  ))}
                </View>
                <View
                  style={[styles.thumb, { left: progress * trackWidth - 8 }]}
                />
              </View>
            </GestureDetector>

            <View style={styles.labelBox}>
              <Text style={styles.frameLabel}>{frame.label}</Text>
              {frame.isForecast && (
                <Text style={styles.forecastText}>FORECAST</Text>
              )}
            </View>
          </BlurView>
        </View>

        <Text style={styles.attribution}>
          {frame.isForecast
            ? "Forecast: NOAA HRRR via IEM"
            : "Radar: NOAA / NWS"}
        </Text>
      </View>
    </SwipeNav>
  );
}

const styles = StyleSheet.create({
  recenter: {
    position: "absolute",
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: "hidden",
  },
  recenterBlur: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(21, 27, 33, 0.45)",
  },
  bar: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 116,
    height: 56,
    borderRadius: 28,
    overflow: "hidden",
  },
  barBlur: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingLeft: 9,
    paddingRight: 16,
    backgroundColor: "rgba(21, 27, 33, 0.45)",
  },
  playButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  trackArea: {
    flex: 1,
    height: 36,
    justifyContent: "center",
  },
  track: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "rgba(255, 255, 255, 0.25)",
  },
  trackFill: {
    position: "absolute",
    left: 0,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: ACCENT,
  },
  ticks: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  tick: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "rgba(255, 255, 255, 0.35)",
  },
  tickActive: {
    backgroundColor: "#ffffff",
  },
  thumb: {
    position: "absolute",
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#ffffff",
  },
  labelBox: {
    width: 70,
    alignItems: "flex-end",
  },
  frameLabel: {
    fontFamily: FONTS.medium,
    fontSize: 16,
    color: "#ffffff",
  },
  forecastText: {
    fontFamily: FONTS.medium,
    fontSize: 9,
    letterSpacing: 0.8,
    color: ACCENT,
  },
  attribution: {
    position: "absolute",
    left: 20,
    bottom: 178,
    fontSize: 10,
    color: "#151b21",
    opacity: 0.6,
  },
});
