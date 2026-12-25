export type TimezoneGroup = {
  region: string;
  options: { value: string; label: string }[];
};

/** For example `America/Argentina/Buenos_Aires` in the region `America`. */
function describe(timezone: string) {
  const [region, ...place] = timezone.replaceAll("_", " ").split("/");
  return place.length > 0
    ? { region, label: place.join(", ") }
    : { region: "Other", label: region };
}

/**
 * Every timezone by region. Browsers differ in the names they know, so the
 * ones already in use are passed in and always part of the list.
 */
export function timezoneGroups(inUse: string[]): TimezoneGroup[] {
  const names = new Set([...Intl.supportedValuesOf("timeZone"), ...inUse]);
  const groups = new Map<string, TimezoneGroup>();

  for (const value of [...names].sort()) {
    const { region, label } = describe(value);
    const group = groups.get(region) ?? { region, options: [] };
    group.options.push({ value, label });
    groups.set(region, group);
  }
  return [...groups.values()];
}
