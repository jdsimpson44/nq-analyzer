# Red Cross Blood (RCB) — Adobe Analytics donation-type events

Fixes the issue where only **event77** ("RCB One-Click Appointments") fired and the
four donation-type events stayed at `0 out of 0` in the Adobe report.

## Event map

| Event   | Report panel                      | Fires when the donation type is… |
| ------- | --------------------------------- | -------------------------------- |
| event77 | RCB One-Click Appointments        | any 1-click booking (always)     |
| event68 | RCB Power Red Type Appts 1-Click  | Power Red / Double Red           |
| event69 | RCB Platelets Type Appts 1-Click  | Platelet(s)                      |
| event66 | RCB Plasma Type Appts 1-Click     | Plasma / AB Elite                |
| event67 | RCB Blood Type Appts 1-Click      | Whole Blood / Blood              |

## Root cause

In the previous code, `event77` was set unconditionally so it always fired, while
`event66`–`event69` were each set only if the text of one element,
`document.querySelector('.pbar-drive-subtitle')`, contained a keyword. When that element
was missing, empty, or worded differently at run time, no keyword matched and the
donation-type events never fired — exactly the `0 out of 0` pattern in the report.

## What changed

- Donation type is resolved from a **list** of candidate selectors plus a
  `data-donation-type` attribute and an `h1`/title fallback — see `SUBTITLE_SELECTORS`.
- Keyword rules cover real Red Cross wording variants — see `TYPE_RULES`.
- The mapper **always returns** the event object, with `event77` always present.
- A guarded `DEBUG` mode logs the detected text and matched event.

## Verify on the live page

```js
// In the browser console on the appointment page:
window.__RCB_DEBUG = true;
```

Complete a 1-click booking for each donation type and watch for:

```
[RCB] donation text: "power red" | matched: event68 (Power Red)
```

If it logs `matched: NONE`, copy the printed donation text and add the new wording to
`TYPE_RULES` in `rcb-donation-event-mapper.js`. Confirm the `eventNN` beacon field with
the Adobe Experience Platform Debugger.

## Run the logic test

```bash
node adobe-analytics/rcb-donation-event-mapper.test.js
```
