const site = "https://michianapooldr.com";
const contact = site + "/contact-us";
const booking = "https://book.squareup.com/appointments/vnc11vrzrg8e9r/location/K6R9FQ2RYGHDH/services";

const services = {
  opening: {
    name: "2027 Pool Opening",
    url: booking,
    details: "Use online booking to check dates for a standalone pool opening."
  },
  closing: {
    name: "2027 Pool Closing",
    url: booking,
    details: "Use online booking to check dates for a standalone pool closing."
  },
  seasonal: {
    name: "2027 Opening and Closing Package",
    url: booking,
    details: "Includes a pool opening with opening chemicals and a season-end closing. Weekly visits and season-long chemicals are outside the package scope. SuperVac service and chemicals are separate. Choose an opening date when booking and coordinate the closing with our office."
  },
  complete: {
    name: "2027 Complete Pool Package",
    url: site + "/2027-pool-service-packages",
    details: "Includes opening with opening chemicals, 15 weekly summer visits, and closing. It covers inground pools up to 25 × 45 ft with any cover type. Seasonal chemicals are included except chlorine tablets when applicable (this exception does not apply to salt pools) and SuperVac chemicals. SuperVac service is separate. An in-floor cleaning system adds a $200 surcharge. Select the opening date when booking. Our office schedules weekly visits and closing after you order."
  },
  weekly: {
    name: "Weekly Pool Maintenance",
    url: site + "/weekly-service",
    details: "Weekly care includes routine vacuuming, digital water testing, brushing, and basket cleaning. Technicians backwash sand filters and adjust salt-generator settings as needed. Chlorine tablets for chlorinators are customer-provided, and salt-generator cleaning is a separate service. Please maintain the water level and handle the solar cover before service."
  },
  refinishing: {
    name: "ecoFinish Refinishing Consultation",
    url: site + "/ecofinish-estimator",
    details: "Use the estimator for a preliminary resurfacing estimate. Final pricing depends on the surface condition, preparation, repairs, access, and coating selection."
  },
  supervac: {
    name: "SuperVac Pool Recovery",
    url: site + "/supervac",
    price: "$350 per service",
    details: "Industrial vacuuming is suited to substantial settled debris. The listed service covers up to 75 minutes for pools up to 25 × 45 ft. Green pools with limited visibility may need additional service. Check with our office about cleanup scope."
  },
  pump: { name: "Equipment Diagnostic", url: contact },
  heater: { name: "Heater Diagnostic", url: contact },
  salt: { name: "Salt System Inspection", url: contact },
  leak: { name: "Leak Detection", url: contact },
  automation: { name: "Automation Service", url: contact },
  filter: { name: "Filter Cleaning / Equipment Diagnostic", url: contact }
};

const opening = /\b(?:open(?:ing)? (?:my |the |our |a )?(?:pool|and)|pool open(?:ing)?|opening (?:and|only|package)|(?:book|schedule) (?:my |a |an |the )?(?:2027 )?opening)\b/;
const closing = /\b(?:clos(?:e|ing) (?:my |the |our |a )?(?:pool|and)|pool clos(?:e|ing)|(?:and |book |schedule |need )(?:(?:my|a|the|2027) )?closing|closing (?:only|package)|winteriz(?:e|ing) (?:my |the |our |a )?(?:pool|it))\b/;
const weekly = /\b(?:weekly(?: pool| summer)? (?:maintenance|service|care|visits|cleaning)|weekly help|clean(?:ing)? (?:my |the )?pool (?:weekly|every week)|(?:service|maintenance|cleaning) every week)\b/;
const heavyDebris = /\b(?:(?:heavy|thick|piles of|lots of|a lot of|tons of|full of|covered (?:in|with)|packed with)\s+(?:dead )?(?:leaves|leaf debris|debris|dirt|sludge|silt|sediment|dead algae)|(?:leaves|debris|sludge|silt|sediment) (?:piled up|cover(?:s|ing) (?:the |my )?(?:pool )?(?:floor|bottom)))\b/;

export function selectRecommendation(question) {
  const text = String(question || "").toLowerCase().replace(/[’]/g, "'")
    .replace(/\b(?:open|opening)\s*(?:&|\+|\/)\s*(?:close|closing)\b/g, "opening and closing");
  const weeklyExcluded = /\b(?:without|skip|no|don't (?:want|need)|do not (?:want|need))\s+(?:any\s+)?weekly\b|\b(?:just|only) (?:the )?(?:pool )?(?:open(?:ing)? and clos(?:e|ing)|clos(?:e|ing) and open(?:ing)?)\b/.test(text);
  const wantsWeekly = !weeklyExcluded && weekly.test(text);
  const wantsOpening = opening.test(text) || (wantsWeekly && /\bopening,/.test(text));
  const wantsClosing = closing.test(text) || /\bclos(?:e|ing) and open(?:ing)?\b/.test(text);
  const pair = (wantsOpening && wantsClosing) || /\b(?:opening and closing|closing and opening|open and close)\b/.test(text);
  const complete = /\b(?:complete (?:2027 )?(?:pool )?package|all[- ]season (?:pool )?care|full[- ]season (?:pool )?(?:package|care))\b/.test(text);
  const compare = /\b(?:difference|compare|versus|vs\.?|which package)\b/.test(text);
  const excludesVacuum = /\b(?:no|without|don't have|do not have|free of)\s+(?:any\s+)?(?:heavy\s+)?(?:leaves|debris|dirt|sludge|silt|sediment)\b|\b(?:don't|do not)\s+(?:want|need)\s+(?:a\s+)?super\s*vac\b/.test(text);
  const needsVacuum = !excludesVacuum && heavyDebris.test(text)
    && !/\b(?:do i need|what if|in case|if (?:my|the) pool)\b/.test(text);
  const needsClarityCheck = /\b(?:green (?:pool|water)|(?:pool|water) (?:is |looks |turned )?(?:dark )?green|algae|can't see the bottom)\b/.test(text)
    && !/\b(?:no algae|no green water|(?:isn't|is not|not) green)\b/.test(text);
  const explicitVacuum = !excludesVacuum && /\bsuper\s*vac\b/.test(text)
    && !/\b(?:do i need|should i|included|include|does .* (?:cover|come with)|without|don't|do not|no super)\b/.test(text);

  let id;
  if (compare && (complete || pair || /\b2027 (?:pool )?packages?\b/.test(text))) id = "compare";
  else if ((complete && !weeklyExcluded) || (pair && wantsWeekly)) id = "complete";
  else if (pair || (complete && weeklyExcluded)) id = "seasonal";
  else if (/\b2027 (?:pool )?packages?\b/.test(text) && !wantsOpening && !wantsClosing && !wantsWeekly) id = "compare";
  else if (/\b(?:eco\s*finish|resurfac\w*|refinish\w*|replaster\w*|flaking plaster|rough (?:plaster|finish|surface)|(?:plaster|finish|surface) (?:is )?(?:flaking|peeling|rough))\b/.test(text)) id = "refinishing";
  else if (/\bheater\b.*\b(?:error|ignition|not (?:firing|working|heating)|won't (?:fire|heat|start)|code)\b/.test(text)) id = "heater";
  else if (/\b(?:salt cell|chlorinator|low salt)\b.*\b(?:error|light|failed|not working|not producing|check)\b|\blow salt (?:light|warning)\b/.test(text)) id = "salt";
  else if (/\b(?:losing water|water loss|water level (?:keeps )?dropping|pool leak(?:ing)?)\b/.test(text)) id = "leak";
  else if (/\b(?:high (?:filter )?pressure|dirty filter|low return flow)\b/.test(text)) id = "filter";
  else if (/\bpump\b.*\b(?:hum(?:s|ming)|not running|won't start|leak(?:ing|s)?|low flow)\b/.test(text)) id = "pump";
  else if (/\b(?:automation|app|controller)\b.*\b(?:error|offline|won't connect|not working|issue)\b/.test(text)) id = "automation";
  else if (wantsWeekly) id = "weekly";
  else if (wantsOpening) id = "opening";
  else if (wantsClosing) id = "closing";
  else if (needsVacuum || explicitVacuum) id = "supervac";

  return { id, needsVacuum, needsClarityCheck, excludesVacuum };
}

export function buildServiceResponse(selection, diagnostic = "", heavySettledDebrisVisible = false) {
  const photoNeedsVacuum = heavySettledDebrisVisible && !selection.excludesVacuum;
  const { needsClarityCheck } = selection;
  const needsVacuum = selection.needsVacuum || photoNeedsVacuum;
  const id = selection.id || (photoNeedsVacuum ? "supervac" : undefined);
  const service = services[id];
  const comparison = id === "compare";
  const body = comparison
    ? [services.seasonal, services.complete].map(option => option.name + "\n" + option.details + "\n" + option.url).join("\n\n")
    : service
      ? [service.name, service.details, service.price || "Check current pricing with Michiana Pool Dr or on the linked page.", service.url].filter(Boolean).join("\n")
      : "Tell us what help you need, or contact Michiana Pool Dr to confirm the right service.\n" + contact;
  const cleanup = id === "supervac" ? "" : needsVacuum
    ? "\n\nAsk about separate SuperVac cleanup for the heavy debris. " + services.supervac.url
    : needsClarityCheck
      ? "\n\nIf the water is green or visibility is poor, tell us whether there are substantial settled leaves or debris so we can assess the cleanup."
      : "";

  return {
    answer: ["🩺 AI Pool Doctor Report", diagnostic, "Recommended Michiana Pool Dr Service:\n" + body + cleanup,
      "Michiana Pool Dr\n574-208-4688\ncontact@michianapooldr.com"].filter(Boolean).join("\n\n"),
    recommendedService: comparison ? "2027 Pool Package Options" : service?.name || "Contact Michiana Pool Dr",
    recommendedPrice: service?.price || "",
    bookingUrl: comparison ? booking : service?.url || contact
  };
}

export const directServiceAnswers = new Set(["opening", "closing", "seasonal", "complete", "weekly", "refinishing", "supervac", "compare"]);
