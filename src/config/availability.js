/**
 * EDIT AVAILABILITY HERE.
 *
 * Times are start times in 24-hour "HH:MM" form.
 * weeklyHours keys are days of the week: 0 Sunday … 6 Saturday.
 * Leave a day as [] when the practice is closed.
 *
 * blockedDates: "YYYY-MM-DD" strings with no openings.
 * dateOverrides: a date mapped to its own list of times.
 *   An override replaces that day's weekly hours.
 *   Use [] to close a date that would otherwise be open.
 *   A date in both lists follows the override.
 *
 * timezone: an IANA name such as "America/Chicago".
 *   Leave "" until you know it. Empty means the visitor's device clock,
 *   and the calendar says so.
 * timezoneLabel: what people should read, such as "Central Time".
 *
 * Space slots far enough apart for your longest session.
 * A 15-minute consultation uses the same grid so the hour is not double-booked.
 */
export const availability = {
  timezone: "",
  timezoneLabel: "[Time zone — e.g. Central Time]",
  weekStartsOn: 0,
  bookingWindowDays: 56,
  leadTimeHours: 24,
  weeklyHours: {
    0: [],
    1: ["09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"],
    2: ["09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"],
    3: ["10:00", "11:00", "13:00", "14:00", "15:00"],
    4: ["09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"],
    5: ["09:00", "10:00", "11:00"],
    6: [],
  },
  blockedDates: [],
  dateOverrides: {},
  sessionTypes: [
    {
      id: "consult",
      name: "Free 15-minute consultation",
      duration: "15 min",
      detail: "Virtual · a fit conversation, not a full session",
    },
    {
      id: "individual-virtual",
      name: "Individual session — virtual",
      duration: "50 min",
      detail: "Video",
    },
    {
      id: "individual-inperson",
      name: "Individual session — in person",
      duration: "50 min",
      detail: "At the office",
    },
    {
      id: "relationship",
      name: "Relationship session",
      duration: "50 min",
      detail: "Virtual or in person — say which in notes",
    },
  ],
};
