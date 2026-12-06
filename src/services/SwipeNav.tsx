import { router, usePathname } from "expo-router";
import type { ReactNode } from "react";
import { View } from "react-native";
import {
    Directions,
    Gesture,
    GestureDetector,
} from "react-native-gesture-handler";

// The tabs in order, left to right, by their address.
// Today is "/" because the (tabs) folder name doesn't show up in addresses.
const TAB_ORDER = ["/", "/radar", "/chat", "/locations"];

export function SwipeNav({ children }: { children: ReactNode }) {
  // Which screen we're on right now, e.g. "/radar"
  const pathname = usePathname();

  // Its position in the list: Today = 0, Radar = 1, Ask = 2, Places = 3
  const index = TAB_ORDER.indexOf(pathname);

  // Jump to a tab by position, but don't go past either end
  function goTo(newIndex: number) {
    if (newIndex < 0 || newIndex >= TAB_ORDER.length) return;
    router.navigate(TAB_ORDER[newIndex] as any);
  }

  // Quick flick to the left = next tab (like turning a page forward)
  const flickLeft = Gesture.Fling()
    .direction(Directions.LEFT)
    .runOnJS(true)
    .onEnd(() => goTo(index + 1));

  // Quick flick to the right = previous tab
  const flickRight = Gesture.Fling()
    .direction(Directions.RIGHT)
    .runOnJS(true)
    .onEnd(() => goTo(index - 1));

  return (
    <GestureDetector gesture={Gesture.Simultaneous(flickLeft, flickRight)}>
      <View style={{ flex: 1 }}>{children}</View>
    </GestureDetector>
  );
}
