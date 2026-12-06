import { useWeather } from "@/context/WeatherContext";
import { SwipeNav } from "@/services/SwipeNav";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { ComponentRef, useCallback, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import MapView, { UrlTile } from "react-native-maps";

export default function Radar() {
  const RADAR_URL =
    "https://mesonet.agron.iastate.edu/cache/tile.py/1.0.0/nexrad-n0q-900913/{z}/{x}/{y}.png";

  const { lat, lon } = useWeather();
  const [stamp, setStamp] = useState(Date.now());
  const mapRef = useRef<ComponentRef<typeof MapView>>(null);

  function recenter() {
    mapRef.current?.animateToRegion(
      {
        latitude: lat,
        longitude: lon,
        latitudeDelta: 0.5,
        longitudeDelta: 0.5,
      },
      500,
    );
  }

  useFocusEffect(
    useCallback(() => {
      setStamp(Date.now());
    }, []),
  );

  if (!RADAR_URL || !lat || !lon) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <SwipeNav>
      <MapView
        ref={mapRef}
        showsUserLocation={true}
        style={{ flex: 1 }}
        initialRegion={{
          latitude: lat,
          longitude: lon,
          latitudeDelta: 7,
          longitudeDelta: 7,
        }}
      >
        {stamp && (
          <UrlTile
            opacity={0.65}
            key={stamp}
            urlTemplate={`${RADAR_URL}?t=${stamp}`}
          />
        )}
      </MapView>
      <Pressable
        onPress={recenter}
        style={styles.recenter}
        aria-label="Recenter map"
      >
        <MaterialCommunityIcons
          name="crosshairs-gps"
          size={22}
          color="#151b21"
        />
      </Pressable>
    </SwipeNav>
  );
}

const styles = StyleSheet.create({
  recenter: {
    position: "absolute",
    right: 20,
    bottom: 120,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255, 255, 255, 0.85)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
});
