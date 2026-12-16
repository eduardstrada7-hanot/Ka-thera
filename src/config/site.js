/**
 * Practice details Eddie should replace before launch.
 * Bracketed values are placeholders. The page reads this file on load.
 */
export const site = {
  name: "Kamela",
  practiceLabel: "Behavioral psychology",
  license: "[Pennsylvania license type and number]",
  cityLine: "Philadelphia, PA",
  regionServed: "In person in Philadelphia and virtual — [confirm the Pennsylvania license covers this]",
  languages: "[Languages]",
  address: "[Philadelphia street address, or city only]",
  phoneDisplay: "[Phone number]",
  email: "[email@example.com]",
  feeIndividual: "[Individual session fee]",
  feeDue: "[When payment is due]",
  insurance:
    "[Private pay, out of network, or enrolled with Medicaid / Community Behavioral Health — replace this sentence.]",
  cancellation: "[Cancellation policy — for example, please give 24 hours’ notice]",
  sessionLength: "50 minutes",
  virtualPlatform: "[HIPAA-ready video platform]",
  /** Full site origin, including https, once a domain exists. Leave blank until then. */
  url: "",

  booking: {
    /**
     * "local" keeps the request in this browser and says so.
     * "endpoint" POSTs the JSON described in the README to `endpoint`.
     */
    delivery: "local",
    endpoint: "",
  },

  scheduler: {
    /**
     * "builtin" uses the on-site calendar.
     * "calendly", "calcom", or "link" send people to externalUrl instead.
     * embed: true shows an iframe (Calendly and Cal.com).
     */
    mode: "builtin",
    externalUrl: "",
    embed: false,
    embedHeight: 760,
  },
};

export function isPlaceholder(value) {
  return !value || String(value).includes("[");
}
