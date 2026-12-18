import { useWeather } from "@/context/WeatherContext";
import { FONTS } from "@/services/fonts";
import { getStyling } from "@/services/styling";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import Constants from "expo-constants";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { ReactNode } from "react";
import {
    Linking,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Change this to the email you want feedback sent to
const FEEDBACK_EMAIL = "you@example.com";

const DATA_SOURCES = [
  { label: "Weather & alerts", value: "Google Weather · NWS" },
  { label: "Radar", value: "NOAA / NWS" },
  { label: "Forecast radar", value: "NOAA HRRR via IEM" },
  { label: "Nimbus & summaries", value: "Claude by Anthropic" },
];

// A labeled group of rows, styled like the Details cards
function Section({
  icon,
  label,
  color,
  children,
}: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  color: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionLabelRow}>
        <MaterialCommunityIcons name={icon} size={16} color={color} />
        <Text style={[styles.sectionLabel, { color }]}>{label}</Text>
      </View>
      {children}
    </View>
  );
}

export default function Settings() {
  const { current, units, setUnits } = useWeather();

  const theme = getStyling(current?.weatherCondition?.type, current?.isDaytime);
  const color = theme.text;
  const version = Constants.expoConfig?.version ?? "1.0.0";

  const unitOptions = [
    { value: "IMPERIAL", label: "°F · mph" },
    { value: "METRIC", label: "°C · km/h" },
  ];

  return (
    <LinearGradient
      colors={theme.colors}
      locations={[0, 0.45, 1]}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <View style={styles.header}>
            <Pressable
              onPress={() => router.back()}
              hitSlop={12}
              aria-label="Go back"
            >
              <MaterialCommunityIcons
                name="chevron-left"
                size={30}
                color={color}
              />
            </Pressable>
            <Text style={[styles.title, { color }]}>Settings</Text>
          </View>

          <Section icon="thermometer" label="UNITS" color={color}>
            <View style={styles.segment}>
              {unitOptions.map((option) => {
                const selected = units === option.value;
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => setUnits(option.value)}
                    style={[
                      styles.segmentButton,
                      selected && styles.segmentSelected,
                    ]}
                    aria-label={`Use ${option.label}`}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        { color: selected ? "#151b21" : color },
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={[styles.hint, { color }]}>
              Changes temperatures, wind and rain amounts everywhere in the app.
            </Text>
          </Section>

          <Section icon="message-outline" label="FEEDBACK" color={color}>
            <Pressable
              onPress={() =>
                Linking.openURL(
                  `mailto:${FEEDBACK_EMAIL}?subject=overcast feedback`,
                )
              }
              style={styles.row}
            >
              <Text style={[styles.rowLabel, { color }]}>Send feedback</Text>
              <MaterialCommunityIcons
                name="chevron-right"
                size={20}
                color={color}
              />
            </Pressable>
          </Section>

          <Section icon="information-outline" label="ABOUT" color={color}>
            <View style={styles.row}>
              <Text style={[styles.rowLabel, { color }]}>Version</Text>
              <Text style={[styles.rowValue, { color }]}>{version}</Text>
            </View>
            {DATA_SOURCES.map((source) => (
              <View key={source.label} style={styles.row}>
                <Text style={[styles.rowLabel, { color }]}>{source.label}</Text>
                <Text style={[styles.rowValue, { color }]}>{source.value}</Text>
              </View>
            ))}
          </Section>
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
    gap: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginLeft: -6,
    marginBottom: 8,
  },
  title: {
    fontFamily: FONTS.medium,
    fontSize: 27,
  },
  section: {
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    borderRadius: 22,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 6,
  },
  sectionLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    opacity: 0.8,
    marginBottom: 4,
  },
  sectionLabel: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    letterSpacing: 0.8,
  },
  segment: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 999,
    backgroundColor: "rgba(21, 27, 33, 0.08)",
  },
  segmentButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 999,
  },
  segmentSelected: {
    backgroundColor: "#ffffff",
  },
  segmentText: {
    fontFamily: FONTS.medium,
    fontSize: 16,
  },
  hint: {
    fontFamily: FONTS.regular,
    fontSize: 14,
    lineHeight: 19,
    opacity: 0.75,
    marginTop: 4,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    gap: 12,
  },
  rowLabel: {
    fontFamily: FONTS.regular,
    fontSize: 16,
  },
  rowValue: {
    fontFamily: FONTS.regular,
    fontSize: 15,
    opacity: 0.7,
    flexShrink: 1,
    textAlign: "right",
  },
});
