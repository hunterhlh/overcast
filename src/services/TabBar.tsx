import { useWeather } from "@/context/WeatherContext";
import { FONTS } from "@/services/fonts";
import { BlurView } from "expo-blur";
import { router, Tabs } from "expo-router";
import { ComponentProps, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from "react-native-reanimated";

type BottomTabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>["tabBar"]>
>[0];

const BAR_HEIGHT = 66;
const BUBBLE_INSET = 6; // space between the bubble and the edge of its tab

const TAB_PATHS = {
  index: "/",
  radar: "/radar",
  chat: "/chat",
  locations: "/locations",
} as const;

export function TabBar({ state, descriptors }: any) {
  const { current } = useWeather();
  const isDay = current?.isDaytime ?? true;

  // Colors for day vs night
  const active = isDay ? "#151b21" : "#ffffff";
  const inactive = isDay
    ? "rgba(21, 27, 33, 0.5)"
    : "rgba(255, 255, 255, 0.55)";
  const bubble = isDay
    ? "rgba(255, 255, 255, 0.6)"
    : "rgba(255, 255, 255, 0.16)";
  const border = isDay
    ? "rgba(255, 255, 255, 0.55)"
    : "rgba(255, 255, 255, 0.12)";

  // How wide each tab is, measured once the bar is drawn
  const [barWidth, setBarWidth] = useState(0);
  const tabWidth = barWidth / state.routes.length;

  // The bubble slides to the active tab with a little spring
  const bubbleX = useSharedValue(0);
  useEffect(() => {
    bubbleX.value = withTiming(state.index * tabWidth, {
      duration: 160,
      easing: Easing.out(Easing.cubic),
    });
  }, [state.index, tabWidth]);

  const bubbleStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: bubbleX.value }],
  }));

  return (
    <View style={[styles.wrapper, { borderColor: border }]}>
      <BlurView
        intensity={50}
        tint={isDay ? "light" : "dark"}
        style={styles.blur}
        onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
      >
        {tabWidth > 0 && (
          <Animated.View
            style={[
              styles.bubble,
              { width: tabWidth - BUBBLE_INSET * 2, backgroundColor: bubble },
              bubbleStyle,
            ]}
          />
        )}

        {state.routes.map((route: any, index: number) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const color = focused ? active : inactive;
          const label = options.title ?? route.name;

          function onPress() {
            if (focused) return;
            router.navigate(TAB_PATHS[route.name as keyof typeof TAB_PATHS]);
          }

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              style={styles.tab}
              aria-label={label}
              aria-selected={focused}
            >
              {options.tabBarIcon?.({ focused, color, size: 24 })}
              <Text style={[styles.label, { color }]}>{label}</Text>
            </Pressable>
          );
        })}
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: 30,
    height: BAR_HEIGHT,
    borderRadius: BAR_HEIGHT / 2,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  blur: {
    flex: 1,
    flexDirection: "row",
  },
  bubble: {
    position: "absolute",
    top: BUBBLE_INSET,
    bottom: BUBBLE_INSET,
    left: BUBBLE_INSET,
    borderRadius: (BAR_HEIGHT - BUBBLE_INSET * 2) / 2,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  label: {
    fontFamily: FONTS.medium,
    fontSize: 11,
  },
});
