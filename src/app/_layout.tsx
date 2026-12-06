import { WeatherProvider } from "@/context/WeatherContext";
import { FONT_FILES } from "@/services/fonts";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";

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
        </WeatherProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
