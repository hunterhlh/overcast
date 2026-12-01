import { useWeather } from "@/context/WeatherContext";
import { getRadar } from "@/services/radarAPI";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import MapView, { UrlTile } from "react-native-maps";

export default function Radar() {
  const [radarData, setRadar] = useState<any>(null);

  const { lat, lon } = useWeather();

  useEffect(() => {
    async function getRadarData() {
      const radar = await getRadar();
      setRadar(radar);
    }

    getRadarData();
  }, []);

  if (!radarData || !lat || !lon) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <MapView
      style={{ flex: 1 }}
      initialRegion={{
        latitude: lat,
        longitude: lon,
        latitudeDelta: 7,
        longitudeDelta: 7,
      }}
      scrollEnabled={false}
      zoomEnabled={false}
      rotateEnabled={false}
      pitchEnabled={false}
      scrollDuringRotateOrZoomEnabled={false}
    >
      {radarData?.snapshot && (
        <UrlTile
          urlTemplate={`https://api.rainbow.ai/tiles/v1/precip/${radarData.snapshot}/0/{z}/{x}/{y}?token=${process.env.EXPO_PUBLIC_RAINBOW_API_KEY}&color=1`}
        />
      )}
    </MapView>
  );
}
