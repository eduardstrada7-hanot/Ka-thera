export const care = [
  {
    title: "Anxiety",
    slug: "outpatient",
    color: "#47dbff",
    second: "#8855ff",
    copy: "A crowded train, an unanswered message, a meeting you keep putting off. We can start with one moment when worry takes over and look at what you do next. Together we’ll choose something small to try between sessions.",
  },
  {
    title: "Mood",
    slug: "mood",
    color: "#fe7465",
    second: "#fc35af",
    copy: "When even a familiar routine feels out of reach, we can look at what’s changed in your days. We’ll make room for the difficult parts and pick one manageable way to reconnect with something you miss.",
  },
  {
    title: "Stress",
    slug: "stress",
    color: "#95ffe2",
    second: "#0889ce",
    copy: "If the workday follows you home, we can map out where the pressure builds. We might practice a difficult conversation, set a boundary, or find a place in your week where rest is possible.",
  },
  {
    title: "Sleep",
    slug: "sleep",
    color: "#8b78ff",
    second: "#fb7dda",
    copy: "We’ll talk through a typical evening, the hours you spend awake, and what happens the next morning. You can ask about cognitive behavioral therapy for insomnia and how it would fit your schedule.",
  },
  {
    title: "Trauma",
    slug: "trauma",
    color: "#ffbd61",
    second: "#f26469",
    copy: "You choose what to share and when. We can begin with what feels difficult today, like sleep, getting through work, or going places you’ve started avoiding. You don’t need to tell the whole story in your first session.",
  },
  {
    title: "Family",
    slug: "family",
    color: "#f87ee3",
    second: "#8642ff",
    copy: "We work with adults on parenting and relationship patterns. Bring a conversation that keeps repeating. We can explore it together in an individual session or with a partner if you both want to take part.",
  },
  {
    title: "Substance use",
    slug: "substance",
    color: "#268aff",
    second: "#58ffe9",
    copy: "Outpatient counseling gives you time to look at what happens before and after using alcohol or other substances. We’ll discuss what you want to change and whether a different level of support would better meet your needs. This practice does not provide detox or medication.",
  },
  {
    title: "Coordinated care",
    slug: "coordination",
    color: "#ffcd73",
    second: "#d280ff",
    copy: "With your permission, Kamela can talk with your physician or psychiatrist about a shared plan. If your needs go beyond weekly appointments, a consultation can help you decide where to seek additional care.",
  },
];

export const gallery = 2;
export const lab = gallery + care.length;
export const end = lab + 2;
export const chapters = [
  ["Introduction", 0],
  ["Practice", 1],
  ["Areas of care", gallery],
  ["About", lab],
  ["Reflection", lab + 1],
  ["Contact", end],
] as const;
export const pad = (n: number) => String(n).padStart(2, "0");
export const clamp = (n: number, min = 0, max = 1) => Math.max(min, Math.min(max, n));
export const step = (a: number, b: number, n: number) => {
  const x = clamp((n - a) / (b - a));
  return x * x * (3 - 2 * x);
};

// The scroll driver and the render loop share continuous values without React re-renders.
export const motion = {
  position: 0,
  zoom: 0,
  selected: -1,
  hover: -1,
  x: 0,
  y: 0,
  navigate: (_stop: number) => {},
  open: (_index: number) => {},
};
