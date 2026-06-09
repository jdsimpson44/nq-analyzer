/**
 * Minimal, dependency-free test for the RCB donation-type event mapper.
 * Stubs a tiny `document` so the matching logic can be exercised in plain Node.
 *
 *   node adobe-analytics/rcb-donation-event-mapper.test.js
 */

// --- tiny DOM stub ------------------------------------------------------------
function makeDocument({ subtitleText = null, dataType = null } = {}) {
  const makeNode = (text) => ({ textContent: text, getAttribute: () => null });
  return {
    querySelector(sel) {
      if (sel.includes("data-donation-type") && dataType) {
        return { getAttribute: (a) => (a === "data-donation-type" ? dataType : null) };
      }
      return null;
    },
    querySelectorAll(sel) {
      if (sel === ".pbar-drive-subtitle" && subtitleText != null) {
        return [makeNode(subtitleText)];
      }
      return [];
    },
  };
}

global.document = makeDocument();
const RCBAnalytics = require("./rcb-donation-event-mapper");

// --- assertions ---------------------------------------------------------------
let passed = 0;
let failed = 0;

function run(name, { subtitle, dataType }, expectedEvents) {
  global.document = makeDocument({ subtitleText: subtitle, dataType });
  const out = RCBAnalytics.getPersonalizationMapper();
  const got = Object.keys(out.event1to100).sort();
  const want = expectedEvents.slice().sort();
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) {
    passed++;
    console.log(`  PASS  ${name}  ->  ${got.join(", ")}`);
  } else {
    failed++;
    console.error(`  FAIL  ${name}\n        expected: ${want.join(", ")}\n        got:      ${got.join(", ")}`);
  }
}

console.log("RCB donation-type event mapper\n");

// event77 always fires; the matched type event is added.
run("Power Red",        { subtitle: "Power Red" },                 ["event77", "event68"]);
run("Double Red Cell",  { subtitle: "Double Red Cell donation" },  ["event77", "event68"]);
run("Platelets",        { subtitle: "Platelets" },                 ["event77", "event69"]);
run("Platelet (sing.)", { subtitle: "Platelet appointment" },      ["event77", "event69"]);
run("Plasma",           { subtitle: "Plasma" },                    ["event77", "event66"]);
run("AB Elite Plasma",  { subtitle: "AB Elite Plasma" },           ["event77", "event66"]);
run("Whole Blood",      { subtitle: "Whole Blood" },               ["event77", "event67"]);
run("Generic Blood",    { subtitle: "Blood donation" },            ["event77", "event67"]);
run("data-attribute",   { dataType: "Power Red" },                 ["event77", "event68"]);

// Priority: "Power Red" must win over the generic "blood" branch.
run("Power Red beats Blood", { subtitle: "Power Red (a blood donation)" }, ["event77", "event68"]);

// No type found -> only event77, never empty (the old bug produced 0 of 0).
run("Unknown / empty subtitle", { subtitle: "" }, ["event77"]);
run("No subtitle element",      {},               ["event77"]);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
