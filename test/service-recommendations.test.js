import assert from "node:assert/strict";
import test from "node:test";
import { buildServiceResponse, selectRecommendation } from "../lib/service-recommendations.js";

function respond(question) {
  return buildServiceResponse(selectRecommendation(question));
}

const cases = [
  ["How do I book my 2027 pool opening?", "2027 Pool Opening"],
  ["Book my 2027 opening", "2027 Pool Opening"],
  ["How do I schedule my pool closing?", "2027 Pool Closing"],
  ["I want opening & closing, no weekly maintenance.", "2027 Opening and Closing Package"],
  ["Open and close my pool without weekly visits.", "2027 Opening and Closing Package"],
  ["Do you offer opening, weekly service and closing?", "2027 Complete Pool Package"],
  ["I want a pool opening, weekly cleaning, and pool closing.", "2027 Complete Pool Package"],
  ["What is the price of weekly pool maintenance?", "Weekly Pool Maintenance"],
  ["Can you clean my pool every week?", "Weekly Pool Maintenance"],
  ["My plaster is flaking. Can you resurface it?", "ecoFinish Refinishing Consultation"],
  ["My pool is green with piles of leaves on the bottom.", "SuperVac Pool Recovery"],
  ["Can I book SuperVac?", "SuperVac Pool Recovery"],
  ["The water is cloudy.", "Contact Michiana Pool Dr"],
  ["My pool is green and I can't see the bottom.", "Contact Michiana Pool Dr"],
  ["My pool has no heavy debris.", "Contact Michiana Pool Dr"],
  ["Do I need SuperVac if my pool is clear?", "Contact Michiana Pool Dr"],
  ["My pump is humming and the water is cloudy.", "Equipment Diagnostic"],
  ["The heater won't fire.", "Heater Diagnostic"],
  ["My salt cell shows an error light.", "Salt System Inspection"],
  ["My pool keeps losing water.", "Leak Detection"],
  ["My filter has high pressure.", "Filter Cleaning / Equipment Diagnostic"],
  ["My automation controller is offline.", "Automation Service"],
  ["What is the difference between your 2027 pool packages?", "2027 Pool Package Options"]
];

for (const [question, expected] of cases) {
  test(question, () => {
    const response = respond(question);
    assert.equal(response.recommendedService, expected);
    assert.equal(response.recommendedPrice, expected === "SuperVac Pool Recovery" ? "$350 per service" : "");
    assert.match(response.bookingUrl, /^https:\/\//);
    assert.equal(response.answer.includes("$350"), expected === "SuperVac Pool Recovery");
  });
}

test("opening-only booking uses the general booking page with no vacuum upsell", () => {
  const response = respond("How do I book my 2027 pool opening?");
  assert.doesNotMatch(response.answer, /SuperVac|Complete Pool Package/);
  assert.match(response.bookingUrl, /^https:\/\/book\.squareup\.com\//);
});

test("opening and closing package keeps weekly care and SuperVac outside its scope", () => {
  const response = respond("What is included in the 2027 opening and closing package?");
  assert.match(response.answer, /opening with opening chemicals and a season-end closing/i);
  assert.match(response.answer, /Weekly visits and season-long chemicals are outside the package scope/);
  assert.match(response.answer, /SuperVac service and chemicals are separate/);
  assert.doesNotMatch(response.answer, /\$|15 weekly/);
});

test("Complete Package explains eligibility, routing, and chemical exclusions", () => {
  const response = respond("Does the Complete Pool Package include SuperVac or chlorine tablets for a salt pool?");
  assert.match(response.answer, /15 weekly summer visits/);
  assert.match(response.answer, /25 × 45 ft with any cover type/);
  assert.match(response.answer, /chlorine tablets when applicable \(this exception does not apply to salt pools\)/);
  assert.match(response.answer, /SuperVac chemicals\. SuperVac service is separate/);
  assert.match(response.answer, /\$200 surcharge/);
  assert.match(response.answer, /office schedules weekly visits and closing/);
  assert.match(response.bookingUrl, /2027-pool-service-packages$/);
});

test("heavy debris adds a separate option to an opening request", () => {
  const response = respond("I need a pool opening. There are piles of leaves on the bottom.");
  assert.equal(response.recommendedService, "2027 Pool Opening");
  assert.match(response.answer, /separate SuperVac cleanup/);
  assert.equal(response.recommendedPrice, "");
});

test("green water prompts a debris check and no priced vacuum recommendation", () => {
  const response = respond("My pool is green. How do I book my 2027 pool opening?");
  assert.match(response.answer, /substantial settled leaves or debris/);
  assert.doesNotMatch(response.answer, /SuperVac|\$350/);
});

test("clear photo evidence can inform service selection without overriding a booking", () => {
  assert.equal(buildServiceResponse(selectRecommendation(""), "", true).recommendedService, "SuperVac Pool Recovery");
  assert.equal(buildServiceResponse(selectRecommendation(""), "", false).recommendedService, "Contact Michiana Pool Dr");
  const selected = selectRecommendation("Book a pool opening");
  assert.equal(buildServiceResponse(selected, "", true).recommendedService, "2027 Pool Opening");
});

test("equipment diagnostics and the service response can appear together", () => {
  const selected = selectRecommendation("My heater won't fire");
  const response = buildServiceResponse(selected, "Confidence: Medium");
  assert.match(response.answer, /Confidence: Medium/);
  assert.match(response.answer, /Recommended Michiana Pool Dr Service:\nHeater Diagnostic/);
});
