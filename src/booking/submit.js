const STORAGE_KEY = "kamela.bookingRequests.v1";

export function loadRequests() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function takenKeysFrom(requests) {
  return new Set(requests.map((request) => `${request.date}T${request.time}`));
}

export function validateRequest(input) {
  const errors = {};
  const name = (input.name || "").trim();
  const email = (input.email || "").trim();
  const phone = (input.phone || "").trim();
  const notes = (input.notes || "").trim();

  if (input.company) errors.form = "This request could not be sent.";
  if (!input.sessionTypeId) errors.sessionType = "Choose a session type.";
  if (!input.date || !input.time) errors.slot = "Choose a date and a time.";
  if (name.length < 2) errors.name = "Please enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email address.";
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) errors.phone = "Enter a phone number, including the area code.";
  if (notes.length > 500) errors.notes = "Please keep notes under 500 characters.";

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    value: { name, email, phone, notes },
  };
}

function createId() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  let out = "KM-";
  for (const byte of bytes) out += alphabet[byte % alphabet.length];
  return out;
}

export async function submitBookingRequest(payload, options) {
  const id = createId();
  const request = {
    id,
    createdAt: new Date().toISOString(),
    sessionTypeId: payload.sessionTypeId,
    sessionTypeName: payload.sessionTypeName,
    date: payload.date,
    time: payload.time,
    timezone: payload.timezone || "",
    name: payload.name,
    email: payload.email,
    phone: payload.phone,
    notes: payload.notes || "",
  };

  if (options.delivery === "endpoint" && options.endpoint) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(options.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(request),
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error("The practice could not receive the request. Please try again, or use the email on this page.");
      }
      let body = null;
      try {
        body = await response.json();
      } catch {
        body = null;
      }
      if (body?.id) request.id = String(body.id);
      return { request, delivered: true };
    } finally {
      clearTimeout(timer);
    }
  }

  try {
    const existing = loadRequests();
    existing.push(request);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
  } catch {
    /* Confirmation still shows. The copy explains that nothing was delivered. */
  }
  return { request, delivered: false };
}
