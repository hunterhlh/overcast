// Shared alert helpers, used by Today (index.tsx) and the Alerts page

// Alert card colors (always with #151b21 text on top)
export const ALERT_COLORS = {
  warning: "#eb827b",
  watch: "#d49838",
  advisory: "#32b3e6",
};

export const ALERT_TEXT = "#151b21";

const TYPE_RANK = { warning: 0, watch: 1, advisory: 2 };
const SEVERITY_RANK: Record<string, number> = {
  EXTREME: 0,
  SEVERE: 1,
  MODERATE: 2,
  MINOR: 3,
};

// Reads the alert title to decide which kind it is
export function alertType(title: string): "warning" | "watch" | "advisory" {
  if (title?.includes("Warning")) return "warning";
  if (title?.includes("Watch")) return "watch";
  return "advisory";
}

// Warnings first, then watches, then advisories; most severe first within each
export function sortAlerts(alerts: any[]) {
  return [...alerts].sort((a, b) => {
    const typeA = TYPE_RANK[alertType(a.alertTitle?.text)];
    const typeB = TYPE_RANK[alertType(b.alertTitle?.text)];
    if (typeA !== typeB) return typeA - typeB;
    return (SEVERITY_RANK[a.severity] ?? 4) - (SEVERITY_RANK[b.severity] ?? 4);
  });
}

// Alert end time in the phone's own time zone, e.g. "Dec 2, 12:00 AM"
export function formatEndTime(utcTimestamp: string) {
  return new Date(utcTimestamp)
    .toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    })
    .replace(/\u202F/g, " ");
}

// One-sentence summary of the long NWS description.
// Watches/advisories use "* WHAT...", warnings use "HAZARD...".
// Anything else: the first paragraph that isn't an ALL CAPS headline.
export function briefDescription(description: string) {
  if (!description) return "";

  const labels = ["* WHAT...", "HAZARD...", "IMPACT..."];
  for (const label of labels) {
    const part = description.split(label)[1];
    if (part) {
      return part
        .split(/\*|\n\n|SOURCE\.\.\./)[0]
        .replace(/\n/g, " ")
        .trim();
    }
  }

  const paragraphs = description.split(/\n\s*\n/);
  const firstNormal = paragraphs.find((p) => p.trim() && p !== p.toUpperCase());
  return firstNormal ? firstNormal.replace(/\n/g, " ").trim() : "";
}

// The full NWS text, cleaned up: line breaks inside paragraphs joined,
// paragraphs kept apart, "* WHAT..." turned into "What:"
export function fullDescription(description: string) {
  if (!description) return "";
  return description
    .split(/\n\s*\n/)
    .map((p) =>
      p
        .replace(/\n/g, " ")
        .replace(/^\*\s*([A-Z ]+)\.\.\./, (_, word: string) => {
          const w = word.trim().toLowerCase();
          return w.charAt(0).toUpperCase() + w.slice(1) + ": ";
        })
        .trim(),
    )
    .filter(Boolean)
    .join("\n\n");
}
