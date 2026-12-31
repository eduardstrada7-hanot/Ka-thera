import { availability } from "../config/availability.js";
import { isPlaceholder, site } from "../config/site.js";
import {
  addISODays,
  buildMonth,
  formatLongDate,
  formatMonthLabel,
  formatTimeLabel,
  getSlotsForDay,
  initialMonth,
  isValidTimeZone,
  todayISO,
} from "./slots.js";
import { loadRequests, submitBookingRequest, takenKeysFrom, validateRequest } from "./submit.js";

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function zoneOf(config) {
  return isValidTimeZone(config.timezone) ? config.timezone : "";
}

export function initBooking(root) {
  if (!root) return;
  const mode = site.scheduler?.mode || "builtin";
  const externalUrl = (site.scheduler?.externalUrl || "").trim();
  if (mode !== "builtin" && externalUrl) {
    renderExternal(root, mode, externalUrl);
    return;
  }

  const now = () => new Date();
  const opening = initialMonth(now(), availability);
  const state = {
    year: opening.year,
    monthIndex: opening.monthIndex,
    sessionTypeId: "",
    date: "",
    time: "",
    name: "",
    email: "",
    phone: "",
    notes: "",
    errors: {},
    submitting: false,
    confirmation: null,
  };

  const taken = () => takenKeysFrom(loadRequests());

  function commit() {
    const form = root.querySelector("#booking-form");
    if (!form) return;
    state.name = form.elements.name?.value ?? state.name;
    state.email = form.elements.email?.value ?? state.email;
    state.phone = form.elements.phone?.value ?? state.phone;
    state.notes = form.elements.notes?.value ?? state.notes;
  }

  function render(focusSelector) {
    if (state.confirmation) {
      root.innerHTML = confirmationHtml(state.confirmation);
      root.querySelector("#book-another")?.addEventListener("click", () => {
        state.confirmation = null;
        state.date = "";
        state.time = "";
        state.errors = {};
        render("#booking-form");
      });
      root.querySelector("#confirm-title")?.focus();
      return;
    }

    const zone = zoneOf(availability);
    const today = todayISO(now(), zone);
    const cells = buildMonth(state.year, state.monthIndex, availability.weekStartsOn ?? 0);
    const monthKey = `${state.year}-${String(state.monthIndex + 1).padStart(2, "0")}`;
    const atStart = monthKey <= today.slice(0, 7);
    const nextMonthStart = addISODays(toMonthStart(state.year, state.monthIndex + 1), 0);
    const windowEnd = addISODays(today, availability.bookingWindowDays ?? 56);
    const atEnd = nextMonthStart > windowEnd;

    root.innerHTML = editorHtml({ state, cells, today, zone, atStart, atEnd, taken: taken() });
    bind(focusSelector);
  }

  function bind(focusSelector) {
    root.querySelector("#cal-prev")?.addEventListener("click", () => {
      commit();
      shiftMonth(-1);
      render("#cal-prev");
    });
    root.querySelector("#cal-next")?.addEventListener("click", () => {
      commit();
      shiftMonth(1);
      render("#cal-next");
    });

    root.querySelectorAll("[data-session]").forEach((input) => {
      input.addEventListener("change", () => {
        commit();
        state.sessionTypeId = input.value;
        state.errors = { ...state.errors, sessionType: "" };
        render(`#session-${input.value}`);
      });
    });

    root.querySelectorAll("[data-day]").forEach((button) => {
      button.addEventListener("click", () => {
        if (button.dataset.available !== "true") return;
        commit();
        state.date = button.dataset.day;
        state.time = "";
        state.errors = { ...state.errors, slot: "" };
        render(`[data-day="${state.date}"]`);
      });
    });

    root.querySelectorAll("[data-time]").forEach((button) => {
      button.addEventListener("click", () => {
        commit();
        state.time = button.dataset.time;
        state.errors = { ...state.errors, slot: "" };
        render(`[data-time="${state.time}"]`);
      });
    });

    root.querySelector("#booking-form")?.addEventListener("submit", onSubmit);

    const focus = focusSelector ? root.querySelector(focusSelector) : null;
    if (focus && document.activeElement !== focus) focus.focus();
  }

  function shiftMonth(delta) {
    const date = new Date(Date.UTC(state.year, state.monthIndex + delta, 1));
    state.year = date.getUTCFullYear();
    state.monthIndex = date.getUTCMonth();
  }

  async function onSubmit(event) {
    event.preventDefault();
    commit();
    const form = event.currentTarget;
    const result = validateRequest({
      company: form.elements.company?.value,
      sessionTypeId: state.sessionTypeId,
      date: state.date,
      time: state.time,
      name: state.name,
      email: state.email,
      phone: state.phone,
      notes: state.notes,
    });
    state.errors = result.errors;
    if (!result.ok) {
      render(firstInvalidFocus(result.errors));
      return;
    }

    const session = availability.sessionTypes.find((item) => item.id === state.sessionTypeId);
    state.submitting = true;
    render();
    try {
      const outcome = await submitBookingRequest(
        {
          ...result.value,
          sessionTypeId: state.sessionTypeId,
          sessionTypeName: session?.name || state.sessionTypeId,
          date: state.date,
          time: state.time,
          timezone: zoneOf(availability),
        },
        site.booking || { delivery: "local" },
      );
      state.confirmation = outcome;
      state.notes = "";
    } catch (error) {
      state.errors = {
        form: error?.name === "AbortError"
          ? "The request timed out. Please try again, or use the email on this page."
          : error?.message || "The request could not be sent.",
      };
    } finally {
      state.submitting = false;
      render();
    }
  }

  render();
}

function toMonthStart(year, monthIndex) {
  const date = new Date(Date.UTC(year, monthIndex, 1));
  return date.toISOString().slice(0, 10);
}

function firstInvalidFocus(errors) {
  if (errors.sessionType) return "[data-session]";
  if (errors.slot) return "[data-day][data-available='true'], #cal-next";
  if (errors.name) return "#book-name";
  if (errors.email) return "#book-email";
  if (errors.phone) return "#book-phone";
  if (errors.notes) return "#book-notes";
  return "#booking-form";
}

function timezoneNote(zone) {
  if (zone && availability.timezoneLabel && !isPlaceholder(availability.timezoneLabel)) {
    return `Times shown in ${availability.timezoneLabel}.`;
  }
  if (zone) return `Times shown in ${zone}.`;
  return "Times follow the clock on your device. A practice time zone has not been set yet.";
}

function editorHtml({ state, cells, today, zone, atStart, atEnd, taken }) {
  const weekdays = weekdayLabels(availability.weekStartsOn ?? 0);
  const selectedSlots = state.date ? getSlotsForDay(state.date, availability, new Date(), taken) : [];
  const dayHeading = state.date ? formatLongDate(state.date, zone) : "Select a date";

  const sessions = availability.sessionTypes
    .map((session) => {
      const checked = session.id === state.sessionTypeId ? "checked" : "";
      return `<label class="choice">
        <input id="session-${escapeHtml(session.id)}" data-session type="radio" name="session" value="${escapeHtml(session.id)}" ${checked}>
        <span class="choice-name">${escapeHtml(session.name)}</span>
        <span class="choice-meta">${escapeHtml(session.duration)} · ${escapeHtml(session.detail)}</span>
      </label>`;
    })
    .join("");

  const days = cells
    .map((cell) => {
      if (!cell.inMonth) return `<span class="day day-out"></span>`;
      const slots = getSlotsForDay(cell.iso, availability, new Date(), taken);
      const open = slots.length > 0;
      const pressed = cell.iso === state.date ? "true" : "false";
      const isToday = cell.iso === today ? " day-today" : "";
      const labelDate = formatLongDate(cell.iso, zone);
      const label = open
        ? `${labelDate}, ${slots.length} ${slots.length === 1 ? "time" : "times"} open`
        : `${labelDate}, unavailable`;
      return `<button type="button" class="day${isToday}${cell.iso === state.date ? " is-selected" : ""}" data-day="${cell.iso}" data-available="${open ? "true" : "false"}" aria-pressed="${pressed}" ${open ? "" : "disabled"} aria-label="${escapeHtml(label)}">${cell.day}</button>`;
    })
    .join("");

  const times = !state.date
    ? `<p class="day-empty">Choose a highlighted date to see open times.</p>`
    : selectedSlots.length === 0
      ? `<p class="day-empty">No open times on this date.</p>`
      : `<div class="times" role="group" aria-label="Open times">${selectedSlots
          .map((time) => {
            const selected = time === state.time ? "true" : "false";
            return `<button type="button" class="time${time === state.time ? " is-selected" : ""}" data-time="${time}" aria-pressed="${selected}">${escapeHtml(formatTimeLabel(time))}</button>`;
          })
          .join("")}</div>`;

  const err = (key) =>
    state.errors[key] ? `<p class="field-error" id="err-${key}">${escapeHtml(state.errors[key])}</p>` : "";

  return `<form id="booking-form" class="book" novalidate>
    <p class="book-steps" aria-hidden="true"><span class="${state.sessionTypeId ? "is-done" : "is-now"}">Session</span><span class="${state.time ? "is-done" : state.sessionTypeId ? "is-now" : ""}">Date</span><span class="${state.time ? "is-now" : ""}">Details</span></p>
    ${state.errors.form ? `<p class="form-alert" role="alert">${escapeHtml(state.errors.form)}</p>` : ""}
    ${state.errors.sessionType ? `<p class="form-alert" role="alert">${escapeHtml(state.errors.sessionType)}</p>` : ""}
    <fieldset class="choices">
      <legend>Session type</legend>
      <div class="choice-grid">${sessions}</div>
    </fieldset>
    ${state.errors.slot ? `<p class="form-alert" role="alert">${escapeHtml(state.errors.slot)}</p>` : ""}
    <div class="book-grid">
      <div class="cal">
        <div class="cal-toolbar">
          <button type="button" id="cal-prev" class="cal-nav" aria-label="Previous month" ${atStart ? "disabled" : ""}>←</button>
          <p class="cal-month">${escapeHtml(formatMonthLabel(state.year, state.monthIndex, zone))}</p>
          <button type="button" id="cal-next" class="cal-nav" aria-label="Next month" ${atEnd ? "disabled" : ""}>→</button>
        </div>
        <div class="cal-weekdays" aria-hidden="true">${weekdays.map((day) => `<span>${day}</span>`).join("")}</div>
        <div class="cal-grid">${days}</div>
        <p class="tz-note">${escapeHtml(timezoneNote(zone))}</p>
      </div>
      <div class="day-panel">
        <h3>${escapeHtml(dayHeading)}</h3>
        ${times}
      </div>
    </div>
    <div class="book-fields">
      <div class="field${state.errors.name ? " is-invalid" : ""}">
        <label for="book-name">Name</label>
        <input id="book-name" name="name" type="text" autocomplete="name" required value="${escapeHtml(state.name)}" aria-invalid="${state.errors.name ? "true" : "false"}" ${state.errors.name ? 'aria-describedby="err-name"' : ""}>
        ${err("name")}
      </div>
      <div class="field${state.errors.email ? " is-invalid" : ""}">
        <label for="book-email">Email</label>
        <input id="book-email" name="email" type="email" autocomplete="email" inputmode="email" required value="${escapeHtml(state.email)}" aria-invalid="${state.errors.email ? "true" : "false"}" ${state.errors.email ? 'aria-describedby="err-email"' : ""}>
        ${err("email")}
      </div>
      <div class="field${state.errors.phone ? " is-invalid" : ""}">
        <label for="book-phone">Phone</label>
        <input id="book-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" required value="${escapeHtml(state.phone)}" aria-invalid="${state.errors.phone ? "true" : "false"}" ${state.errors.phone ? 'aria-describedby="err-phone"' : ""}>
        ${err("phone")}
      </div>
      <div class="field field-notes${state.errors.notes ? " is-invalid" : ""}">
        <label for="book-notes">Notes <span class="optional">(optional)</span></label>
        <textarea id="book-notes" name="notes" maxlength="500" rows="4" aria-describedby="notes-privacy">${escapeHtml(state.notes)}</textarea>
        ${err("notes")}
      </div>
    </div>
    <p id="notes-privacy" class="privacy">Please do not include symptoms, history, or other health details. This form is for scheduling only. That conversation belongs in session, where confidentiality is discussed with you directly.</p>
    <p class="delivery-hint">${deliveryHint()}</p>
    <div class="hp" aria-hidden="true">
      <label for="company">Company</label>
      <input id="company" name="company" type="text" tabindex="-1" autocomplete="off">
    </div>
    <button class="btn" type="submit" ${state.submitting ? "disabled" : ""}>${state.submitting ? "Sending request…" : "Request this time"}</button>
  </form>`;
}

function deliveryHint() {
  if (site.booking?.delivery === "endpoint" && site.booking.endpoint) {
    return "Submitting sends a scheduling request. It is not a confirmed appointment until the practice replies.";
  }
  if (isPlaceholder(site.email) || isPlaceholder(site.phoneDisplay)) return "Preview only. This browser saves the request locally. Nothing is sent to the practice. Please use sample details.";
  const email = escapeHtml(site.email);
  const phone = escapeHtml(site.phoneDisplay);
  return `Until the practice connects its scheduler, a request stays on this device and is not delivered. To reach a person, email ${email} or call ${phone}.`;
}

function confirmationHtml(outcome) {
  const { request, delivered } = outcome;
  const when = `${formatLongDate(request.date, request.timezone)} · ${formatTimeLabel(request.time)}`;
  const follow = delivered
    ? "Your request has been sent. It is not a confirmed appointment until the practice replies, using the contact details you provided."
    : isPlaceholder(site.email) || isPlaceholder(site.phoneDisplay) ? "This preview stays on this device. No request was sent or appointment reserved." : `This request is saved in this browser only. It has not been sent, because delivery is not connected yet. Email ${escapeHtml(site.email)} or call ${escapeHtml(site.phoneDisplay)} and mention ${escapeHtml(request.id)}, the time, and the session type. Please still leave health details out of that message.`;

  return `<div class="confirm" role="status">
    <p class="eyebrow">${delivered ? "Request received" : "Local preview"}</p>
    <h3 id="confirm-title" tabindex="-1">${escapeHtml(request.id)}</h3>
    <dl class="confirm-list">
      <div><dt>When</dt><dd>${escapeHtml(when)}</dd></div>
      <div><dt>Session</dt><dd>${escapeHtml(request.sessionTypeName)}</dd></div>
      <div><dt>Name</dt><dd>${escapeHtml(request.name)}</dd></div>
      <div><dt>Email</dt><dd>${escapeHtml(request.email)}</dd></div>
    </dl>
    <p>${follow}</p>
    <button type="button" class="btn btn-ghost" id="book-another">Request a different time</button>
  </div>`;
}

function weekdayLabels(weekStartsOn) {
  const base = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return [...base.slice(weekStartsOn), ...base.slice(0, weekStartsOn)];
}

function renderExternal(root, mode, url) {
  const names = { calendly: "Calendly", calcom: "Cal.com", link: "the practice scheduler" };
  const label = names[mode] || "the practice scheduler";
  const embed = Boolean(site.scheduler.embed) && (mode === "calendly" || mode === "calcom");
  const height = Number(site.scheduler.embedHeight) || 760;
  root.innerHTML = `<div class="external-schedule">
    <p>Choose a time through ${escapeHtml(label)}. Please keep health details out of any comment box there. A time you select is still a request until the practice confirms it.</p>
    <p><a class="btn" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Open the scheduler</a></p>
    ${embed ? `<iframe title="Schedule an appointment" src="${escapeHtml(url)}" style="width:100%;min-height:${height}px;border:0"></iframe>` : ""}
  </div>`;
}
