const SVG = "http://www.w3.org/2000/svg";
const PHI = (1 + Math.sqrt(5)) / 2;

export function inceptionLayers(foundingDate, now = new Date()) {
  const founding = new Date(foundingDate + "T00:00:00Z");
  const year = now.getUTCFullYear();
  const anniversary = new Date(founding);
  anniversary.setUTCFullYear(year);

  // A February 29 founding observes its anniversary on March 1 in other years.
  const elapsed = year - founding.getUTCFullYear() - (now < anniversary ? 1 : 0);
  return 45 + Math.max(0, elapsed);
}

function shape(name, attributes) {
  const element = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, value);
  }
  return element;
}

function rectangles(count) {
  return Array.from({ length: count }, (_, index) => {
    const progress = index / 44;
    const width = 46 + 335 * progress;
    const height = width / PHI;
    return shape("rect", {
      x: -width / 2, y: -height / 2, width, height,
      transform: `rotate(${progress * 86})`,
      opacity: Math.max(.24, .59 - progress * .24),
    });
  });
}

function ellipses() {
  return Array.from({ length: 22 }, (_, index) => shape("ellipse", {
    rx: 162, ry: 65, transform: `rotate(${index * 180 / 22})`, opacity: .49,
  }));
}

function squares() {
  return Array.from({ length: 27 }, (_, index) => {
    const side = 30 + index * 8.1;
    return shape("rect", {
      x: -side / 2, y: -side / 2, width: side, height: side,
      transform: `rotate(${45 - index * 1.68})`, opacity: .61 - index * .009,
    });
  });
}

function orbits() {
  return Array.from({ length: 18 }, (_, index) => {
    const angle = index * Math.PI / 9;
    return shape("circle", {
      cx: 82 * Math.cos(angle), cy: 82 * Math.sin(angle), r: 81, opacity: .46,
    });
  });
}

function waves() {
  return Array.from({ length: 25 }, (_, index) => {
    const offset = (index - 12) * 6;
    return shape("path", {
      d: `M -186 ${offset} C -87 ${offset - 97}, 87 ${97 - offset}, 186 ${-offset}`,
      opacity: .52,
    });
  });
}

const plots = { home: rectangles, philosophy: ellipses, mandate: squares, holdings: orbits, "get-in-touch": waves };

export function renderArtwork(group, section, layerCount) {
  // Keep the original geometry and fit the growing plate in the same viewport.
  const scale = section === "home" && layerCount > 45
    ? 381 / (46 + 335 * (layerCount - 1) / 44)
    : 1;
  group.setAttribute("transform", `translate(240 204) scale(${scale})`);
  group.replaceChildren(
    ...plots[section](layerCount),
    shape("circle", { class: "center", r: 2.55 / scale }),
  );
}
