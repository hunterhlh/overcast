import { useWeather } from "@/context/WeatherContext";
import {
  ALERT_COLORS,
  ALERT_TEXT,
  alertType,
  formatEndTime,
  fullDescription,
  sortAlerts,
} from "@/services/alerts";
import { FONTS } from "@/services/fonts";
import { getStyling } from "@/services/styling";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Alerts() {
  const { current, alerts, city, state } = useWeather();
  const [openId, setOpenId] = useState<string | null>(null);

  const theme = getStyling(current?.weatherCondition?.type, current?.isDaytime);
  const color = theme.text;
  const sorted = sortAlerts(alerts ?? []);

  return (
    <LinearGradient colors={theme.colors} locations={[0, 0.45, 1]} style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <View style={styles.header}>
            <Pressable onPress={() => router.back()} hitSlop={12} aria-label="Go back">
              <MaterialCommunityIcons name="chevron-left" size={30} color={color} />
            </Pressable>
            <Text style={[styles.title, { color }]}>Alerts</Text>
          </View>
          <Text style={[styles.subtitle, { color }]}>
            {city}, {state}
          </Text>

          {sorted.length === 0 ? (
            <View style={styles.empty}>
              <MaterialCommunityIcons name="check-circle-outline" size={44} color={color} />
              <Text style={[styles.emptyTitle, { color }]}>No active alerts</Text>
              <Text style={[styles.emptyText, { color }]}>
                Nothing from the National Weather Service for your area right now.
              </Text>
            </View>
          ) : (
            <View style={styles.list}>
              {sorted.map((alert: any) => {
                const type = alertType(alert.alertTitle?.text);
                const isOpen = openId === alert.alertId;

                return (
                  <Pressable
                    key={alert.alertId}
                    onPress={() => setOpenId(isOpen ? null : alert.alertId)}
                    style={[styles.card, { backgroundColor: ALERT_COLORS[type] }]}
                  >
                    <View style={styles.topRow}>
                      <MaterialCommunityIcons name="alert-outline" size={16} color={ALERT_TEXT} />
                      <Text style={styles.cardLabel}>{type.toUpperCase()}</Text>
                      <Text style={styles.cardTime}>
                        Ending {formatEndTime(alert.expirationTime)}
                      </Text>
                    </View>

                    <Text style={styles.cardTitle}>{alert.alertTitle?.text}</Text>

                    <Text
                      style={styles.cardDescription}
                      numberOfLines={isOpen ? undefined : 4}
                    >
                      {fullDescription(alert.description)}
                    </Text>

                    <View style={styles.moreRow}>
                      <Text style={styles.moreText}>
                        {isOpen ? "Show less" : "Read full alert"}
                      </Text>
                      <MaterialCommunityIcons
                        name={isOpen ? "chevron-up" : "chevron-down"}
                        size={18}
                        color={ALERT_TEXT}
                      />
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}

          <Text style={[styles.source, { color }]}>
            Alerts from the National Weather Service.
          </Text>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 8,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginLeft: -6,
  },
  title: {
    fontFamily: FONTS.medium,
    fontSize: 27,
  },
  subtitle: {
    fontFamily: FONTS.light,
    fontSize: 17,
    opacity: 0.75,
    marginLeft: 30,
    marginBottom: 16,
  },
  list: {
    gap: 12,
  },
  card: {
    borderRadius: 22,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 6,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  cardLabel: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    letterSpacing: 0.8,
    color: ALERT_TEXT,
  },
  cardTime: {
    marginLeft: "auto",
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: ALERT_TEXT,
    opacity: 0.75,
  },
  cardTitle: {
    fontFamily: FONTS.bold,
    fontSize: 19,
    color: ALERT_TEXT,
  },
  cardDescription: {
    fontFamily: FONTS.regular,
    fontSize: 15,
    lineHeight: 21,
    color: ALERT_TEXT,
    opacity: 0.9,
  },
  moreRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    marginTop: 2,
  },
  moreText: {
    fontFamily: FONTS.medium,
    fontSize: 14,
    color: ALERT_TEXT,
  },
  empty: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 48,
    paddingHorizontal: 24,
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
  },
  emptyTitle: {
    fontFamily: FONTS.medium,
    fontSize: 20,
  },
  emptyText: {
    fontFamily: FONTS.regular,
    fontSize: 15,
    lineHeight: 21,
    textAlign: "center",
    opacity: 0.8,
  },
  source: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    opacity: 0.6,
    textAlign: "center",
    marginTop: 20,
  },
});