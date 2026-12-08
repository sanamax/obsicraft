import assert from "node:assert/strict";
import { assignTone, toneOf, randomTone, links } from "../src/graph-model.js";
assert.notEqual(randomTone(() => 0).hue, randomTone(() => 0.5).hue);
const p = { id: "a", title: "Purple", body: "", color: "purple" };
const child = { id: "b", title: "Child", body: "[[Purple]]" };
const tone = assignTone(child, [p]);
assert.equal(tone.hue, toneOf(p).hue);
assert.equal(Math.abs(tone.lightness - toneOf(p).lightness), 6);
const p2 = { id: "c", title: "Purple 2", body: "", graphTone: tone };
const green = { id: "d", title: "Green", body: "", color: "green" };
const multi = {
  id: "e",
  title: "Multi",
  body: "[[Purple]] [[Purple 2]] [[Green]] [[Purple]]",
};
assert.equal(assignTone(multi, [green, p2, p]).hue, tone.hue);
assert.deepEqual(
  assignTone(multi, [green, p2, p]),
  assignTone(multi, [p, p2, green]),
);
assert.equal(
  assignTone({ id: "new", title: "Backlink", body: "" }, [
    { ...p, body: "[[Backlink]]" },
  ]).hue,
  266,
);
assert.deepEqual(links("[[Purple#A|alias]]"), ["purple"]);
assert.deepEqual(assignTone({ ...child, body: "", graphTone: tone }, []), tone);
console.log(
  "PASS: random independent tones, inherited hue, one-tone step, dominant family, order independence, backlinks, persisted tone",
);
