// services/radarFrames.ts

const HRRR_BASE = "https://mesonet.agron.iastate.edu/cache/tile.py/1.0.0";

// How far ahead of right now each forecast frame should be
const FUTURE_MINUTES = [15, 30, 60, 90, 120];

// HRRR runs every hour. Going back 2 hours guarantees the run is published.
const RUN_DELAY_HOURS = 2;

export type RadarFrame = {
  label: string;
  isForecast: boolean;
  url: string | null; // null = "Now" (NOAA WMS layer)
};

export function buildRadarFrames(now: Date): RadarFrame[] {
  // The model run to use: top of the hour, 2 hours ago (in UTC)
  const run = new Date(now);
  run.setUTCMinutes(0, 0, 0);
  run.setUTCHours(run.getUTCHours() - RUN_DELAY_HOURS);

  // "2026-12-12T11:00:00.000Z" -> "202612121100"
  const runStamp = run.toISOString().slice(0, 13).replace(/[-T]/g, "") + "00";

  const future = FUTURE_MINUTES.map((m) => {
    const target = now.getTime() + m * 60 * 1000;
    const minutesFromRun = (target - run.getTime()) / 60000;
    const step = Math.round(minutesFromRun / 15) * 15; // HRRR has 15-minute steps
    const code = String(step).padStart(4, "0");

    return {
      label: m < 60 ? `+${m} min` : `+${m / 60} hr`,
      isForecast: true,
      url: `${HRRR_BASE}/hrrr::REFD-F${code}-${runStamp}/{z}/{x}/{y}.png`,
    };
  });

  return [{ label: "Now", isForecast: false, url: null }, ...future];
}
