import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { BlurView } from "expo-blur";
import { Tabs } from "expo-router";
import { StyleSheet } from "react-native";

export default function TabLayout() {
  return (
    <Tabs
      safeAreaInsets={{ bottom: 0 }}
      screenOptions={{
        headerShown: false,
        animation: "shift",
        tabBarActiveTintColor: "#0a0c0f",
        tabBarInactiveTintColor: "#151b2171",
        tabBarBackground: () => (
          <BlurView
            intensity={60}
            tint="light"
            style={StyleSheet.absoluteFill}
          />
        ),
        tabBarStyle: {
          position: "absolute",
          marginHorizontal: 24,
          bottom: 30,
          height: 70,
          paddingBottom: 0,
          backgroundColor: "transparent",
          overflow: "hidden",
          borderTopWidth: 0,
          elevation: 0,
          boxShadow: "0px 10px 32px rgba(30, 40, 60, 0.16)",
          borderRadius: 34,
        },
        tabBarItemStyle: {
          paddingTop: 11,
          justifyContent: "center",
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "500",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Today",
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons
              name="weather-partly-cloudy"
              size={26}
              color={color as string}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="radar"
        options={{
          title: "Radar",
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons
              name="radar"
              size={26}
              color={color as string}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: "Nimbus",
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons
              name="robot-happy-outline"
              size={26}
              color={color as string}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="locations"
        options={{
          title: "Places",
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons
              name="map-marker-outline"
              size={26}
              color={color as string}
            />
          ),
        }}
      />
    </Tabs>
  );
}
