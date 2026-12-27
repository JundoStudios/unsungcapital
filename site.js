import { config } from "./config.js";
import { inceptionLayers, renderArtwork } from "./artwork.js?v=7";

const sections = {
  home: {
    heading: ["Curious beginnings.", "Lasting impact."],
    opus: "Opus No. 1 / Inception",
    description: "Private investments",
    art: "Golden rectangles expand and turn around a common center.",
  },
  philosophy: {
    heading: ["Philosophy"],
    opus: "Opus No. 2 / Perspective",
    art: "Ellipses share a center and trace a circular envelope.",
    description: "We pay close attention, revise our assumptions as we learn, and let time test our judgment. We appreciate founders who shepherd technology to create better technology.",
  },
  mandate: {
    heading: ["Mandate"],
    opus: "Opus No. 3 / Measure",
    art: "Nested squares turn through forty-five degrees.",
    description: "We back founders at the earliest stages, typically pre-seed and seed, when capital can help turn an idea into a business. We invest for the long term and aim to participate in follow-on rounds as companies grow. We look for businesses that improve everyday habits and help people find a greater sense of purpose.",
  },
  holdings: {
    heading: ["Holdings"],
    opus: "Opus No. 4 / Constellation",
    art: "Overlapping circles form a ring around a common point.",
  },
  "get-in-touch": {
    heading: ["Get in touch"],
    opus: "Opus No. 5 / Exchange",
    art: "An ouroboros, a serpent curled into a ring with its tail at its mouth.",
    description: "re-invention of everything",
  },
};

const panel = document.querySelector(".panel");
const links = [...document.querySelectorAll(".header a")];
const heading = document.querySelector("#heading");
const description = document.querySelector("#description");
const followUp = document.querySelector("#follow-up");
const directInvestmentsHeading = document.querySelector("#direct-investments-heading");
const fundInvestments = document.querySelector("#fund-investments");
const details = document.querySelector("#details");
const contactForm = document.querySelector("#contact-form");
const contactStatus = document.querySelector("#contact-status");
const submitButton = contactForm.querySelector("button");
const art = document.querySelector("#art");
const artMotion = document.querySelector("#art-motion");
artMotion?.addEventListener("click", () => {
  if (art.animationsPaused()) {
    art.unpauseAnimations();
    artMotion.textContent = "Pause animation";
  } else {
    art.pauseAnimations();
    artMotion.textContent = "Resume animation";
  }
});
const entranceAngles = { philosophy: 5, mandate: -5, holdings: 6 };
let artworkEntrance;
const geometry = document.querySelector("#geometry");
const layers = document.querySelector("#layers");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const motto = document.querySelector("#motto");
let currentSection;
let transition;
let version = 0;
let layerCount = inceptionLayers(config.foundingDate);

function route() {
  const section = location.hash.slice(1);
  if (section === "correspondence") return "get-in-touch";
  return Object.hasOwn(sections, section) ? section : "home";
}

function draw(section) {
  if (art.animationsPaused?.()) art.unpauseAnimations();
  renderArtwork(geometry, section, layerCount, !motion.matches);
  if (artMotion) {
    artMotion.hidden = section !== "get-in-touch" || !geometry.querySelector("animateTransform");
    artMotion.textContent = "Pause animation";
  }
  if (section === "home") {
    const title = document.querySelector("#art-title");
    title.textContent = `${sections.home.opus}. ${sections.home.art}`;
    geometry.querySelector("animate")?.addEventListener("endEvent", () => {
      title.textContent = "Ouroboros. A serpent curled into a ring with its tail at its mouth.";
    }, { once: true });
  }
  layers.textContent = section === "home" ? `${layerCount} layers` : "";
}

function render(section) {
  const data = sections[section];
  currentSection = section;
  heading.textContent = data.heading[0];
  if (data.heading.length === 2) heading.append(document.createElement("br"), data.heading[1]);
  document.querySelector("#prior-investments").hidden = section !== "holdings";
  details.replaceChildren();
  details.hidden = true;
  description.hidden = section === "holdings";
  contactForm.hidden = section !== "get-in-touch";
  panel.classList.toggle("contact-panel", section === "get-in-touch");

  description.textContent = data.description ?? "";
  if (directInvestmentsHeading) directInvestmentsHeading.hidden = section !== "mandate";
  if (fundInvestments) fundInvestments.hidden = section !== "mandate";
  followUp.textContent = data.followUp ?? "";
  followUp.hidden = !data.followUp;
  motto.hidden = section !== "home";

  if (section === "holdings") {
    const { investmentCount, categories, investmentRangeUsd, investmentStage } = config.portfolioStats;
    const countFormat = new Intl.NumberFormat("en-US");
    const investmentCountText = typeof investmentCount === "number"
      ? countFormat.format(investmentCount)
      : investmentCount ?? "Pending";
    const usdFormat = new Intl.NumberFormat("en-US", {
      style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1,
    });
    const range = investmentRangeUsd?.map(amount => usdFormat.format(amount).replace(/K$/, "k")).join("–");
    const rangeWithStage = [range, investmentStage].filter(Boolean).join(" ");
    const metrics = [
      ["Number of investments", investmentCountText],
      ["Investment range", range ? rangeWithStage : "Pending"],
      ["Categories", categories.join(" · ") || "Pending"],
    ];
    const snapshot = document.createElement("dl");
    snapshot.className = "portfolio-stats";
    for (const [label, value] of metrics) {
      const metric = document.createElement("div");
      const term = document.createElement("dt");
      const definition = document.createElement("dd");
      term.textContent = label;
      definition.textContent = value;
      metric.append(term, definition);
      snapshot.append(metric);
    }
    details.append(snapshot);
    details.hidden = false;
  }

  if (section === "holdings" && config.holdings.length) {
    const list = document.createElement("ul");
    for (const holding of config.holdings) {
      const item = document.createElement("li");
      item.textContent = holding;
      list.append(item);
    }
    details.append(list);
  }

  document.querySelector("#opus").textContent = data.opus;
  document.querySelector("#art-title").textContent = `${data.opus}. ${data.art}`;
  document.title = section === "home" ? "UNSUNG CAPITAL" : `${data.heading[0]} · UNSUNG CAPITAL`;
  for (const link of links) {
    if (link.hash === "#" + section) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  draw(section);

  artworkEntrance?.cancel();
  if (section in entranceAngles && !motion.matches) {
    artworkEntrance = art.animate(
      [{ transform: `rotate(${entranceAngles[section]}deg) scale(.96)`, opacity: .6 },
       { transform: "none", opacity: 1 }],
      { duration: 3800, easing: "cubic-bezier(.18, .65, .28, 1)" },
    );
  }
}

async function fade(from, to) {
  transition = panel.animate([{ opacity: from }, { opacity: to }], {
    duration: 450,
    easing: "ease-in-out",
    fill: "both",
  });
  try {
    await transition.finished;
  } catch {
    // Navigation or a motion preference change superseded this animation.
  }
}

async function navigate(section, source) {
  const request = ++version;
  const opacity = Number(getComputedStyle(panel).opacity);
  transition?.cancel();
  if (section !== currentSection) {
    if (!motion.matches) await fade(opacity, 0);
    if (request !== version) return;
    transition?.cancel();
    render(section);
    if (source && document.activeElement === source) heading.focus({ preventScroll: true });
    if (!motion.matches) await fade(0, 1);
  } else if (!motion.matches && opacity < 1) {
    await fade(opacity, 1);
  }
  if (request === version) transition?.cancel();
}

render(route());
if (currentSection === "holdings" && !motion.matches) {
  // Complete the entrance even when Holdings is opened directly from a link.
  fade(0, 1);
  const entrance = transition;
  entrance.finished.then(() => entrance.cancel(), () => {});
}

for (const link of links) {
  link.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    navigate(route(), link);
  });
}

addEventListener("hashchange", () => navigate(route()));
motion.addEventListener("change", () => {
  if (motion.matches) artworkEntrance?.cancel();
  if (currentSection === "home" || currentSection === "get-in-touch") draw(currentSection);
  navigate(route());
});

function refreshAnniversary() {
  const updatedCount = inceptionLayers(config.foundingDate);
  if (updatedCount === layerCount) return;
  layerCount = updatedCount;
  if (currentSection === "home") draw("home");
}
setInterval(refreshAnniversary, 60_000);
document.addEventListener("visibilitychange", refreshAnniversary);

contactForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submitButton.disabled) return;

  const payload = Object.fromEntries(new FormData(contactForm));
  submitButton.disabled = true;
  contactStatus.textContent = "Sending…";
  try {
    const response = await fetch(contactForm.action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json();
    if (!response.ok || !result.received) {
      contactStatus.textContent = result.error || "Your message could not be sent. Please try again.";
      return;
    }
    for (const [name, value] of Object.entries(payload)) {
      const field = contactForm.elements.namedItem(name);
      if (field.value === value) field.value = "";
    }
    contactStatus.textContent = "Your message has been received.";
  } catch {
    contactStatus.textContent = "We could not confirm receipt. Please try again.";
  } finally {
    submitButton.disabled = false;
  }
});
