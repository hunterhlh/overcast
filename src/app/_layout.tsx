import { useWeather, WeatherProvider } from "@/context/WeatherContext";
import AnimatedSplash from "@/services/AnimatedSplash";
import { FONT_FILES } from "@/services/fonts";
import { useFonts } from "expo-font";
import { SplashScreen, Stack } from "expo-router";
import { useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";

function SplashGate() {
  const { current } = useWeather();
  const [show, setShow] = useState(true);

  if (!show) return null;

  return <AnimatedSplash ready={!!current} onFinish={() => setShow(false)} />;
}

SplashScreen.preventAutoHideAsync();
export default function RootLayout() {
  const [fontsLoaded] = useFonts(FONT_FILES);

  if (!fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <WeatherProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen
              name="details"
              options={{ headerShown: false, title: "Details" }}
            />
          </Stack>
          <SplashGate />
        </WeatherProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
