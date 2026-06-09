/**
 * Red Cross Blood (RCB) — Donation-type event mapper for Adobe Analytics (Web SDK / XDM)
 * =====================================================================================
 *
 * WHY THE OLD VERSION ONLY FIRED event77
 * --------------------------------------
 * The previous code set event77 ("RCB One-Click Appointments") UNCONDITIONALLY, so it
 * always fired. The four donation-type events were each set only when the text of a
 * SINGLE element — `.pbar-drive-subtitle` — happened to contain a keyword:
 *
 *     const baseEv = { event1to100: { event77: { value: 1 } } };  // always set  -> always fires
 *     if (subtitleText.includes('power red')) { ...event68... }   // conditional -> 0 instances
 *
 * In production that one element was missing, empty, or worded differently at the moment
 * the rule ran, so the keyword match never succeeded and e66–e69 reported "0 out of 0".
 * (The original also had no visible `return baseEv;`, which on its own would have dropped
 * every event — included here to be safe.)
 *
 * EVENT MAP (matches the Adobe report panels)
 * -------------------------------------------
 *   event77  RCB One-Click Appointments   -> always set on a booking
 *   event68  RCB Power Red    1-Click      -> "Power Red" / "Double Red"
 *   event69  RCB Platelets    1-Click      -> "Platelet(s)"
 *   event66  RCB Plasma       1-Click      -> "Plasma" / "AB Elite"
 *   event67  RCB Blood (Whole Blood)       -> "Whole Blood" / "Blood"
 *
 * WHAT CHANGED
 * ------------
 *   1. Donation type is resolved from a LIST of candidate selectors plus a data-attribute
 *      and heading/breadcrumb fallback — a change to one component no longer silently
 *      breaks tracking.
 *   2. Keyword matching covers the real Red Cross wording variants.
 *   3. The function ALWAYS returns the event object, with event77 always included.
 *   4. A guarded DEBUG mode logs exactly which text was read and which event matched,
 *      so the next misfire is diagnosable from the browser console instead of a report.
 *
 * HOW THE RESULT IS USED
 * ----------------------
 * The returned object is the `event1to100` block. Merge it into the Web SDK XDM payload
 * under `xdm._experience.analytics` (see usage example at the bottom of this file).
 */

class RCBAnalytics {
  /**
   * Temporarily flip to `true` (or set window.__RCB_DEBUG = true in the console) to print
   * the detected donation text + matched event. Leave false in production.
   */
  static get DEBUG() {
    return (typeof window !== "undefined" && window.__RCB_DEBUG === true) || RCBAnalytics._DEBUG;
  }
  static _DEBUG = false;

  /**
   * Candidate selectors, tried in order. The first one yielding non-empty text wins.
   * Add/adjust selectors here if the Red Cross template changes — no other code changes
   * are needed. Keep the most specific selectors first.
   */
  static SUBTITLE_SELECTORS = [
    ".pbar-drive-subtitle",          // original selector (kept for backwards-compatibility)
    "[class*='drive-subtitle']",     // any variant of the progress-bar subtitle class
    "[class*='appointment'] [class*='type']",
    "[class*='donation'] [class*='type']",
    ".cmp-title__text",              // AEM core title component
    "h1",
  ];

  /**
   * Rules are evaluated TOP-DOWN; the first match wins, so order matters.
   * "Power Red" must be checked before "Blood"; "Whole Blood" before the generic "blood".
   */
  static TYPE_RULES = [
    { event: 68, label: "Power Red",   match: ["power red", "double red", "double red cell", "automated red"] },
    { event: 69, label: "Platelets",   match: ["platelet"] },
    { event: 66, label: "Plasma",      match: ["plasma", "ab elite"] },
    { event: 67, label: "Whole Blood", match: ["whole blood", "blood"] },
  ];

  /**
   * Resolve the donation-type text for the current page/appointment.
   * @param {Element} [el] optional element the rule fired on; used to find its document.
   * @returns {string} lower-cased text, or "" if nothing was found.
   */
  static readDonationText(el) {
    const root = el && el.ownerDocument ? el.ownerDocument : (typeof document !== "undefined" ? document : null);
    if (!root) return "";

    // 1. A data attribute is the most reliable signal when the template provides one.
    const dataEl = root.querySelector("[data-donation-type], [data-procedure-type]");
    if (dataEl) {
      const dt = (dataEl.getAttribute("data-donation-type") || dataEl.getAttribute("data-procedure-type") || "").trim();
      if (dt) return dt.toLowerCase();
    }

    // 2. Try each candidate selector; first non-empty text wins.
    for (const sel of RCBAnalytics.SUBTITLE_SELECTORS) {
      let nodes;
      try {
        nodes = root.querySelectorAll(sel);
      } catch (e) {
        continue; // skip an invalid selector rather than throwing
      }
      for (const node of nodes) {
        const txt = (node.textContent || "").replace(/\s+/g, " ").trim();
        if (txt) return txt.toLowerCase();
      }
    }

    return "";
  }

  /**
   * Build the Adobe `event1to100` block for a Red Cross blood appointment booking.
   * Drop-in replacement for the old `getPersonalizationMapper`.
   *
   * @param {Element} [el]            element the rule fired on (optional)
   * @param {string}  [selectorString] retained for signature compatibility (unused)
   * @param {object}  [trackedObj]     retained for signature compatibility (unused)
   * @returns {{event1to100: object}}  always includes event77; includes the matched type event.
   */
  static getPersonalizationMapper(el, selectorString, trackedObj) {
    const subtitleText = RCBAnalytics.readDonationText(el);

    // event77 = generic RCB One-Click Appointment. Always set on a booking.
    const baseEv = { event1to100: { event77: { value: 1 } } };

    let matched = null;
    for (const rule of RCBAnalytics.TYPE_RULES) {
      if (rule.match.some((kw) => subtitleText.includes(kw))) {
        baseEv.event1to100["event" + rule.event] = { value: 1 };
        matched = rule;
        break;
      }
    }

    if (RCBAnalytics.DEBUG) {
      // eslint-disable-next-line no-console
      console.log(
        "[RCB] donation text:", JSON.stringify(subtitleText),
        "| matched:", matched ? `event${matched.event} (${matched.label})` : "NONE — only event77 fired"
      );
    }

    return baseEv;
  }
}

/* ---------------------------------------------------------------------------
 * USAGE — Adobe Web SDK (Alloy) XDM
 * ---------------------------------------------------------------------------
 * In your Tags "Update variable" / custom-code action, merge the returned block
 * into the XDM payload under _experience.analytics:
 *
 *   const ev = RCBAnalytics.getPersonalizationMapper(event.element);
 *   content.xdm = content.xdm || {};
 *   content.xdm._experience = content.xdm._experience || {};
 *   content.xdm._experience.analytics = Object.assign(
 *     {},
 *     content.xdm._experience.analytics,
 *     ev // { event1to100: { event77:{value:1}, event68:{value:1}, ... } }
 *   );
 *
 * Resulting beacon fields (compare with your image-2 beacon):
 *   xdm._experience.analytics.event1to100.event77.value = 1
 *   xdm._experience.analytics.event1to100.event68.value = 1   // for a Power Red booking
 *
 * TO VERIFY:
 *   1. On the appointment page, open the console and run:  window.__RCB_DEBUG = true
 *   2. Complete a 1-click booking for each donation type.
 *   3. Watch the "[RCB] donation text: ... | matched: eventNN" log. If it says
 *      "matched: NONE", copy the printed donation text — that tells us exactly what
 *      wording the page uses so a keyword can be added to TYPE_RULES.
 *   4. Confirm the eventNN field in the network beacon using the Adobe Experience
 *      Platform Debugger.
 * ------------------------------------------------------------------------- */

// Export for both module bundlers and plain-script / Adobe Tags environments.
if (typeof module !== "undefined" && module.exports) {
  module.exports = RCBAnalytics;
}
if (typeof window !== "undefined") {
  window.RCBAnalytics = RCBAnalytics;
}
