/** Pure scheduling helpers. Times are practice wall-clock times, not the visitor's, once `timezone` is set. */

export function toISODateFromParts(year, monthIndex, day) {
  const m = String(monthIndex + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

export function addISODays(iso, days) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function dayOfWeek(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function isValidTimeZone(timeZone) {
  if (!timeZone) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function todayISO(now, timeZone) {
  const zone = isValidTimeZone(timeZone) ? timeZone : undefined;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type) => parts.find((part) => part.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function zoneOffsetMs(epoch, timeZone) {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = Object.fromEntries(
    dtf
      .formatToParts(new Date(epoch))
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );
  let hour = Number(parts.hour);
  let day = Number(parts.day);
  let month = Number(parts.month);
  let year = Number(parts.year);
  if (hour === 24) {
    hour = 0;
    const rolled = new Date(Date.UTC(year, month - 1, day));
    rolled.setUTCDate(rolled.getUTCDate() + 1);
    year = rolled.getUTCFullYear();
    month = rolled.getUTCMonth() + 1;
    day = rolled.getUTCDate();
  }
  const asUTC = Date.UTC(year, month - 1, day, hour, Number(parts.minute), Number(parts.second));
  return asUTC - epoch;
}

/** Wall-clock time on a calendar date, in `timeZone` or in the runtime's local zone when timeZone is empty. */
export function wallTimeToDate(iso, hhmm, timeZone) {
  const [y, m, d] = iso.split("-").map(Number);
  const [hh, mm] = hhmm.split(":").map(Number);
  if ([y, m, d, hh, mm].some((n) => Number.isNaN(n))) return null;
  if (!isValidTimeZone(timeZone)) {
    return new Date(y, m - 1, d, hh, mm, 0, 0);
  }
  const desired = Date.UTC(y, m - 1, d, hh, mm, 0);
  let epoch = desired - zoneOffsetMs(desired, timeZone);
  epoch = desired - zoneOffsetMs(epoch, timeZone);
  return new Date(epoch);
}

export function formatTimeLabel(hhmm) {
  const [hStr, m] = hhmm.split(":");
  let h = Number(hStr);
  const suffix = h >= 12 ? "PM" : "AM";
  h %= 12;
  if (h === 0) h = 12;
  return `${h}:${m} ${suffix}`;
}

export function formatLongDate(iso, timeZone) {
  const zone = isValidTimeZone(timeZone) ? timeZone : undefined;
  const instant = wallTimeToDate(iso, "12:00", zone || "");
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: zone,
  }).format(instant);
}

export function formatMonthLabel(year, monthIndex, timeZone) {
  const zone = isValidTimeZone(timeZone) ? timeZone : undefined;
  const instant = wallTimeToDate(toISODateFromParts(year, monthIndex, 1), "12:00", zone || "");
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: zone,
  }).format(instant);
}

export function slotKey(iso, time) {
  return `${iso}T${time}`;
}

export function getSlotsForDay(iso, config, now, taken) {
  const zone = isValidTimeZone(config.timezone) ? config.timezone : "";
  const today = todayISO(now, zone);
  if (iso < today) return [];
  const last = addISODays(today, config.bookingWindowDays ?? 56);
  if (iso > last) return [];

  let times;
  if (Object.prototype.hasOwnProperty.call(config.dateOverrides || {}, iso)) {
    times = config.dateOverrides[iso] || [];
  } else if ((config.blockedDates || []).includes(iso)) {
    times = [];
  } else {
    times = (config.weeklyHours && config.weeklyHours[dayOfWeek(iso)]) || [];
  }

  const leadMs = (config.leadTimeHours ?? 0) * 60 * 60 * 1000;
  const earliest = now.getTime() + leadMs;

  return times.filter((time) => {
    if (!/^\d{2}:\d{2}$/.test(time)) return false;
    const instant = wallTimeToDate(iso, time, zone);
    if (!instant || instant.getTime() < earliest) return false;
    if (taken && taken.has(slotKey(iso, time))) return false;
    return true;
  });
}

export function buildMonth(year, monthIndex, weekStartsOn = 0) {
  const firstDow = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const startPad = (firstDow - weekStartsOn + 7) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells = [];

  for (let i = startPad; i > 0; i -= 1) {
    const date = new Date(Date.UTC(year, monthIndex, 1 - i));
    cells.push({
      iso: date.toISOString().slice(0, 10),
      inMonth: false,
      day: date.getUTCDate(),
    });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({
      iso: toISODateFromParts(year, monthIndex, day),
      inMonth: true,
      day,
    });
  }

  let next = 1;
  while (cells.length % 7 !== 0) {
    const date = new Date(Date.UTC(year, monthIndex + 1, next));
    cells.push({
      iso: date.toISOString().slice(0, 10),
      inMonth: false,
      day: date.getUTCDate(),
    });
    next += 1;
  }

  return cells;
}

export function initialMonth(now, config) {
  const zone = isValidTimeZone(config.timezone) ? config.timezone : "";
  const iso = todayISO(now, zone);
  const [year, month] = iso.split("-").map(Number);
  return { year, monthIndex: month - 1 };
}
