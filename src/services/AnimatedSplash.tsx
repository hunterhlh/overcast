import { LinearGradient } from "expo-linear-gradient";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
    Easing,
    interpolate,
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withRepeat,
    withTiming,
} from "react-native-reanimated";
import Svg, {
    Circle,
    Defs,
    G,
    RadialGradient,
    Rect,
    Stop,
    LinearGradient as SvgGradient,
} from "react-native-svg";

// Colors
const NIGHT_BG = "#152033"; // must match the splash backgroundColor in app.json
const DAY_BG = ["#82bcfc", "#98d8f9", "#f9edd5"] as const;
const TEXT = "#151b21";

// Timing
const CLOUD_SIZE = 200; // must match imageWidth in app.json so the handoff is seamless
const MIN_RAIN_MS = 1400; // always rain at least this long
const MAX_WAIT_MS = 6000; // if weather never loads, move on anyway

type Props = {
  ready: boolean; // true once the weather has loaded
  onFinish: () => void; // called when the animation is done
};

// The cloud, drawn the same way as the splash image
function Cloud({
  id,
  top,
  bottom,
  glow,
}: {
  id: string;
  top: string;
  bottom: string;
  glow?: boolean;
}) {
  return (
    <Svg width={CLOUD_SIZE} height={CLOUD_SIZE} viewBox="0 0 1024 1024">
      <Defs>
        <SvgGradient
          id={id}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="324"
          x2="0"
          y2="699"
        >
          <Stop offset="0" stopColor={top} />
          <Stop offset="1" stopColor={bottom} />
        </SvgGradient>
        <RadialGradient
          id={`${id}Glow`}
          gradientUnits="userSpaceOnUse"
          cx="512"
          cy="540"
          r="440"
        >
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0.22} />
          <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      {glow && <Circle cx="512" cy="540" r="440" fill={`url(#${id}Glow)`} />}
      <G fill={`url(#${id})`}>
        <Circle cx="292" cy="588" r="111" />
        <Circle cx="395" cy="516" r="95" />
        <Circle cx="585" cy="496" r="172" />
        <Circle cx="733" cy="588" r="110" />
        <Rect x="292" y="588" width="441" height="111" />
      </G>
    </Svg>
  );
}

// One raindrop that falls and fades on repeat
function Drop({
  left,
  height,
  delay,
}: {
  left: number;
  height: number;
  delay: number;
}) {
  const fall = useSharedValue(0);

  useEffect(() => {
    fall.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, { duration: 700, easing: Easing.in(Easing.quad) }),
        -1,
        false,
      ),
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: interpolate(fall.value, [0, 0.15, 1], [0, 1, 0]),
    transform: [{ translateY: fall.value * 70 }, { rotate: "15deg" }],
  }));

  return <Animated.View style={[styles.drop, { left, height }, style]} />;
}

export default function AnimatedSplash({ ready, onFinish }: Props) {
  const [rainedEnough, setRainedEnough] = useState(false);
  const [gaveUp, setGaveUp] = useState(false);

  // One shared value per part of the animation, each going 0 -> 1
  const rain = useSharedValue(1);
  const day = useSharedValue(0);
  const sun = useSharedValue(0);
  const lift = useSharedValue(0);
  const title = useSharedValue(0);
  const fadeOut = useSharedValue(1);

  // Timers: minimum rain time, and a safety net if weather never loads
  useEffect(() => {
    const rainTimer = setTimeout(() => setRainedEnough(true), MIN_RAIN_MS);
    const maxTimer = setTimeout(() => setGaveUp(true), MAX_WAIT_MS);
    return () => {
      clearTimeout(rainTimer);
      clearTimeout(maxTimer);
    };
  }, []);

  // When the weather is ready (and it has rained long enough), the sun comes out
  useEffect(() => {
    if (!rainedEnough || !(ready || gaveUp)) return;

    const smooth = Easing.out(Easing.cubic);
    rain.value = withTiming(0, { duration: 400 });
    day.value = withTiming(1, { duration: 900, easing: smooth });
    sun.value = withDelay(
      200,
      withTiming(1, { duration: 900, easing: Easing.out(Easing.back(1.4)) }),
    );
    lift.value = withDelay(
      400,
      withTiming(1, { duration: 600, easing: smooth }),
    );
    title.value = withDelay(
      650,
      withTiming(1, { duration: 600, easing: smooth }),
    );
    fadeOut.value = withDelay(1900, withTiming(0, { duration: 350 }));

    const doneTimer = setTimeout(onFinish, 2300);
    return () => clearTimeout(doneTimer);
  }, [ready, rainedEnough, gaveUp]);

  const containerStyle = useAnimatedStyle(() => ({ opacity: fadeOut.value }));
  const dayStyle = useAnimatedStyle(() => ({ opacity: day.value }));
  const rainStyle = useAnimatedStyle(() => ({ opacity: rain.value }));
  const groupStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.value * -40 }],
  }));
  const sunStyle = useAnimatedStyle(() => ({
    opacity: sun.value,
    transform: [
      { translateY: (1 - sun.value) * 40 },
      { scale: 0.5 + sun.value * 0.5 },
    ],
  }));
  const titleStyle = useAnimatedStyle(() => ({
    opacity: title.value,
    transform: [{ translateY: (1 - title.value) * 12 }],
  }));

  return (
    <Animated.View
      style={[styles.container, containerStyle]}
      onLayout={() => SplashScreen.hideAsync()} // swap the native splash for this one
    >
      <Animated.View style={[StyleSheet.absoluteFill, dayStyle]}>
        <LinearGradient
          colors={DAY_BG}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <Animated.View style={[styles.group, groupStyle]}>
        <Animated.View style={[styles.sunWrap, sunStyle]}>
          <View style={styles.sunGlow} />
          <LinearGradient
            colors={["#fff1c4", "#ffd27a", "#ffb94f"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.sun}
          />
        </Animated.View>

        <View style={StyleSheet.absoluteFill}>
          <Cloud id="night" top="#ffffff" bottom="#6b7a93" glow />
        </View>
        <Animated.View style={[StyleSheet.absoluteFill, dayStyle]}>
          <Cloud id="day" top="#ffffff" bottom="#e3edf7" />
        </Animated.View>

        <Animated.View style={[styles.rain, rainStyle]}>
          <Drop left={52} height={30} delay={0} />
          <Drop left={82} height={40} delay={250} />
          <Drop left={112} height={30} delay={100} />
          <Drop left={142} height={24} delay={400} />
        </Animated.View>
      </Animated.View>

      <Animated.Text style={[styles.title, titleStyle]}>overcast</Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: NIGHT_BG,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 100,
  },
  group: {
    width: CLOUD_SIZE,
    height: CLOUD_SIZE,
  },
  sunWrap: {
    position: "absolute",
    left: 92,
    top: 28,
    width: 96,
    height: 96,
  },
  sun: {
    width: 96,
    height: 96,
    borderRadius: 48,
  },
  sunGlow: {
    position: "absolute",
    left: -20,
    top: -20,
    width: 136,
    height: 136,
    borderRadius: 68,
    backgroundColor: "rgba(255, 227, 154, 0.35)",
  },
  rain: {
    position: "absolute",
    left: 0,
    top: 140,
    width: CLOUD_SIZE,
    height: 110,
  },
  drop: {
    position: "absolute",
    top: 0,
    width: 5,
    borderRadius: 3,
    backgroundColor: "#aab6c8",
  },
  title: {
    position: "absolute",
    top: "50%",
    marginTop: 48,
    fontSize: 44,
    fontWeight: "600", // swap in your FONTS here if you want
    letterSpacing: -0.5,
    color: TEXT,
  },
});
