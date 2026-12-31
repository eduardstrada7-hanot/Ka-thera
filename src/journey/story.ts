export const care = [
  {
    title: "Anxiety",
    slug: "outpatient",
    color: "#47dbff",
    second: "#8855ff",
    context: "When you’re waiting for news, your mind may keep rehearsing what could go wrong. You might notice tight shoulders or a racing heart.",
    now: "Feel your feet on the floor. Name three things you can see, two sounds you hear and one texture you can feel.",
    later: "Set aside ten minutes for worries. Pick one concern you can act on and write down the next step.",
    copy: "A crowded train, an unanswered message, a meeting you keep putting off. We can start with one moment when worry takes over and look at what you do next. Together we’ll choose something small to try between sessions.",
  },
  {
    title: "Mood",
    slug: "mood",
    color: "#fe7465",
    second: "#fc35af",
    context: "After a loss or a long stretch of stress, even things you usually enjoy can feel like work. Sometimes there’s no clear reason.",
    now: "Pick a small part of something you used to enjoy. Play one song or step outside for a few minutes.",
    later: "Plan one manageable activity with someone you like. Notice how you feel afterward, even if the change is small.",
    copy: "When even a familiar routine feels out of reach, we can look at what’s changed in your days. We’ll make room for the difficult parts and pick one manageable way to reconnect with something you miss.",
  },
  {
    title: "Stress",
    slug: "stress",
    color: "#95ffe2",
    second: "#0889ce",
    context: "When several demands feel urgent at once, it can be hard to concentrate or switch off, even after work ends.",
    now: "Write down what’s on your mind. Circle one thing you can start in five minutes. Let the rest wait for now.",
    later: "Decide what can wait until tomorrow. If the list still feels too long, ask for help with one specific task.",
    copy: "If the workday follows you home, we can map out where the pressure builds. We might practice a difficult conversation, set a boundary, or find a place in your week where rest is possible.",
  },
  {
    title: "Sleep",
    slug: "sleep",
    color: "#8b78ff",
    second: "#fb7dda",
    context: "A changing schedule or worries about tomorrow can keep your mind busy when you’re tired and want to sleep.",
    now: "Jot down tomorrow’s first task and put the list away. Dim the lights and try a few pages of a quiet book.",
    later: "Aim for a consistent wake-up time. If poor sleep keeps affecting your day, talk with a clinician.",
    copy: "We’ll talk through a typical evening, the hours you spend awake, and what happens the next morning. You can ask about cognitive behavioral therapy for insomnia and how it would fit your schedule.",
  },
  {
    title: "Trauma",
    slug: "trauma",
    color: "#ffbd61",
    second: "#f26469",
    context: "After a frightening experience, a familiar sound or smell can bring back memories and leave you feeling on guard.",
    now: "If it feels comfortable, look around. Say where you are and name an object you see. Stop if this feels upsetting.",
    later: "Notice which reminders are hard for you. A therapist can help you plan for them at your pace.",
    copy: "You choose what to share and when. We can begin with what feels difficult today, like sleep, getting through work, or going places you’ve started avoiding. You don’t need to tell the whole story in your first session.",
  },
  {
    title: "Family",
    slug: "family",
    color: "#f87ee3",
    second: "#8642ff",
    context: "Changes at home or an uneven share of responsibilities can turn a small disagreement into a familiar argument.",
    now: "If it feels safe, try saying, “I want to hear you. Can we take a break and come back to this in 20 minutes?”",
    later: "At a calmer time, take turns describing one concern. Repeat what you heard before offering a solution.",
    copy: "We work with adults on parenting and relationship patterns. Bring a conversation that keeps repeating. We can explore it together in an individual session or with a partner if you both want to take part.",
  },
  {
    title: "Substance use",
    slug: "substance",
    color: "#268aff",
    second: "#58ffe9",
    context: "Stress, a familiar place or a certain time of day can bring on an urge to drink or use other substances.",
    now: "If you can, move away from the cue. Text someone you trust, “I’m having a strong urge. Can you talk for a few minutes?”",
    later: "Write down what happened just before the urge. Ask a clinician to help you make a safe plan for the next one.",
    copy: "Outpatient counseling gives you time to look at what happens before and after using alcohol or other substances. We’ll discuss what you want to change and whether a different level of support would better meet your needs. This practice does not provide detox or medication.",
  },
  {
    title: "Coordinated care",
    slug: "coordination",
    color: "#ffcd73",
    second: "#d280ff",
    context: "When several providers are involved, you may get different instructions or feel unsure who will follow up. Care coordination helps everyone share a plan.",
    now: "Write down the one question you most want answered. Add the name of the person you can ask first.",
    later: "Ask your care team who will follow up and when. Keep the answer with your appointment notes.",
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
  draw: () => {},
  zoom: 0,
  selected: -1,
  hover: -1,
  x: 0,
  y: 0,
  navigate: (_stop: number) => {},
  open: (_index: number) => {},
};
