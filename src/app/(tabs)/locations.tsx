import { useWeather } from "@/context/WeatherContext";
import { getCityLocation } from "@/services/location";
import { getStyling } from "@/services/styling";
import { SwipeNav } from "@/services/SwipeNav";
import { getCurrentWeather } from "@/services/weatherAPI";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import { SafeAreaView } from "react-native-safe-area-context";

const FONT = Platform.select({ ios: "Helvetica Neue", android: "sans-serif" });

export default function Locations() {
  const {
    current: weatherDataLocal,
    daily: weatherDaily,
    city: cityLocal,
    state: stateLocal,
    lat: latLocal,
    lon: lonLocal,
    refresh,
  } = useWeather();

  const [refreshing, setRefreshing] = useState(false);

  const [hasLoaded, setHasLoaded] = useState(false);

  const [weather, setWeatherCurrent] = useState<any>(null);

  const [text, onChangeText] = useState("");

  const [city, setCity] = useState<any>(null);
  const [state, setState] = useState<any>(null);

  const isDay = weatherDataLocal?.isDaytime ?? true;

  const pageBackground = isDay ? "#f5f5f5" : "#1f2226";
  const searchBackground = isDay ? "#ffffff" : "rgba(255, 255, 255, 0.08)";
  const pageText = isDay ? "#151b21" : "#ebeff4";

  const [places, setPlaces] = useState<any[]>([]);

  const theme = getStyling(
    weatherDataLocal?.weatherCondition?.type,
    weatherDataLocal?.isDaytime,
  );

  async function searchCity() {
    const cords = await getCityLocation(text);
    if (!cords) return;

    setCity(cords.city);
    setState(cords.state);

    const weatherData = await getCurrentWeather(
      cords.locat.latitude,
      cords.locat.longitude,
    );

    const newPlace = {
      city: cords.city,
      state: cords.state,
      lat: cords.locat.latitude,
      lng: cords.locat.longitude,
      weather: weatherData.current,
      condition: weatherData?.current?.weatherCondition?.text,
      high: weatherData?.daily?.forecastDays?.[0]?.maxTemperature?.degrees ?? 0,
      low: weatherData?.daily?.forecastDays?.[0]?.minTemperature?.degrees ?? 0,
    };

    setPlaces([...places, newPlace]);
    onChangeText("");
  }

  function removePlace(placeToRemove: any) {
    const updatedPlaces = places.filter(
      (place) =>
        !(
          place.city === placeToRemove.city &&
          place.state === placeToRemove.state
        ),
    );
    setPlaces(updatedPlaces);
  }

  async function load() {
    const currentPlace = {
      city: cityLocal,
      state: stateLocal,
      lat: latLocal,
      lng: lonLocal,
      weather: weatherDataLocal,
      condition: weatherDataLocal?.weatherCondition?.text,
      high: weatherDaily.forecastDays?.[0]?.maxTemperature?.degrees ?? 0,
      low: weatherDaily.forecastDays?.[0]?.minTemperature?.degrees ?? 0,
      isCurrent: true,
    };

    setPlaces((prev) => [
      currentPlace,
      ...prev.filter((place) => !place.isCurrent),
    ]);
  }

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  useEffect(() => {
    if (!weatherDataLocal) return;
    load();
  }, [weatherDataLocal, weatherDaily]);

  useEffect(() => {
    if (!hasLoaded) return;

    const toSave = places
      .filter((place) => !place.isCurrent)
      .map((place) => ({
        city: place.city,
        state: place.state,
        lat: place.lat,
        lng: place.lng,
      }));

    AsyncStorage.setItem("savedPlaces", JSON.stringify(toSave));
  }, [places]);

  useEffect(() => {
    async function loadSaved() {
      const saved = await AsyncStorage.getItem("savedPlaces");
      const savedPlaces = saved ? JSON.parse(saved) : [];

      const withWeather = await Promise.all(
        savedPlaces.map(async (place: any) => {
          const weatherData = await getCurrentWeather(place.lat, place.lng);
          return {
            ...place,
            weather: weatherData.current,
            high:
              weatherData.daily?.forecastDays?.[0]?.maxTemperature?.degrees ??
              0,
            low:
              weatherData.daily?.forecastDays?.[0]?.minTemperature?.degrees ??
              0,
          };
        }),
      );

      setPlaces((prev) => [...prev.filter((p) => p.isCurrent), ...withWeather]);
      setHasLoaded(true);
    }

    loadSaved();
  }, []);

  if (!weatherDataLocal || !cityLocal || !stateLocal) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <SwipeNav>
      <SafeAreaView
        style={{ flex: 1, backgroundColor: pageBackground }}
        edges={["top"]}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          <Text style={[styles.places, { color: theme.text }]}>Places</Text>

          <TextInput
            onChangeText={onChangeText}
            value={text}
            style={[
              styles.searchBar,
              { color: pageText, backgroundColor: searchBackground },
            ]}
            placeholderTextColor={pageText + "70"}
            placeholder="Search for a City"
            onSubmitEditing={searchCity}
            returnKeyType="search"
          />
          {places.map((place) => {
            const placeTheme = getStyling(
              place.weather?.weatherCondition?.type,
              place.weather?.isDaytime,
            );
            return (
              <ReanimatedSwipeable
                key={`${place.city}-${place.state}`}
                enabled={!place.isCurrent}
                containerStyle={{ alignSelf: "stretch", marginTop: "5%" }}
                renderRightActions={() => (
                  <Pressable
                    style={styles.deleteButton}
                    onPress={() => removePlace(place)}
                  >
                    <Text style={{ color: "white" }}>Delete</Text>
                  </Pressable>
                )}
              >
                <LinearGradient
                  colors={placeTheme.colors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.placeCard}
                >
                  <View style={styles.placeLeft}>
                    <Text
                      style={[styles.placeLocation, { color: placeTheme.text }]}
                    >
                      {place.isCurrent
                        ? `${place.city}, ${place.state}`
                        : `${place.city}, ${place.state}`}
                    </Text>
                    <Text
                      style={[styles.description, { color: placeTheme.text }]}
                    >
                      {place.weather?.weatherCondition?.description?.text ??
                        "null"}
                    </Text>
                    <View style={styles.highlowCard}>
                      <Text
                        style={[styles.highLow, { color: placeTheme.text }]}
                      >
                        H: {Math.round(place.high ?? 0)}°
                      </Text>
                      <Text
                        style={[styles.highLow, { color: placeTheme.text }]}
                      >
                        L: {Math.round(place.low ?? 0)}°
                      </Text>
                    </View>
                  </View>
                  <Text
                    style={[styles.currentTemp, { color: placeTheme.text }]}
                  >
                    {Math.round(place.weather?.temperature?.degrees ?? 0)}°
                  </Text>
                </LinearGradient>
              </ReanimatedSwipeable>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    </SwipeNav>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  content: {
    alignItems: "flex-start",
    paddingTop: 16,
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  places: {
    fontFamily: FONT,
    fontSize: 45,
    fontWeight: "600",
  },
  update: {
    fontFamily: FONT,
    fontSize: 16,
    fontWeight: "300",
    paddingTop: 5,
    marginBottom: 20,
  },
  searchBar: {
    flex: 1,
    alignSelf: "stretch",
    backgroundColor: "rgba(255, 255, 255)",
    borderRadius: 25,
    paddingVertical: 16,
    paddingHorizontal: 16,
    fontFamily: FONT,
    fontSize: 17,
    marginTop: "6%",
    marginBottom: "3%",
  },
  placeCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    alignSelf: "stretch",
    borderRadius: 25,
    paddingVertical: 18,
    paddingHorizontal: 20,
    overflow: "hidden",
  },
  placeLocation: {
    fontFamily: FONT,
    fontSize: 25,
    fontWeight: "700",
    paddingTop: 5,
    marginBottom: 3,
  },
  description: {
    fontFamily: FONT,
    fontSize: 20,
    fontWeight: "300",
    marginBottom: 15,
  },
  currentTemp: {
    fontFamily: FONT,
    fontSize: 60,
    fontWeight: "300",
  },
  highlowCard: {
    flexDirection: "row",
    gap: 12,
  },
  highLow: {
    fontFamily: FONT,
    fontSize: 16,
    fontWeight: "400",
  },
  placeLeft: {
    flex: 1,
    gap: 4,
  },
  deleteButton: {
    backgroundColor: "#eb827b",
    justifyContent: "center",
    alignItems: "center",
    width: 90,
    borderRadius: 25,
    marginLeft: 10,
  },
});
