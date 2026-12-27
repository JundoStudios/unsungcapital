const SVG = "http://www.w3.org/2000/svg";
const PHI = (1 + Math.sqrt(5)) / 2;
const OUTLINE_POINTS = 144;
const TURN = 2 * Math.PI;
const MORPH_DELAY = 1.25;
const MORPH_DURATION = 2.8;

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

function rectangleOutline(rectangle) {
  const halfWidth = Number(rectangle.getAttribute("width")) / 2;
  const halfHeight = Number(rectangle.getAttribute("height")) / 2;
  const angle = rectangle.transform.baseVal.getItem(0).angle * Math.PI / 180;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const corners = [
    [-halfWidth, -halfHeight], [halfWidth, -halfHeight],
    [halfWidth, halfHeight], [-halfWidth, halfHeight],
  ];
  const pointsPerEdge = OUTLINE_POINTS / corners.length;

  return corners.flatMap(([x, y], edge) => {
    const [nextX, nextY] = corners[(edge + 1) % corners.length];
    return Array.from({ length: pointsPerEdge }, (_, index) => {
      const fraction = index / pointsPerEdge;
      const pointX = x + (nextX - x) * fraction;
      const pointY = y + (nextY - y) * fraction;
      return [pointX * cosine - pointY * sine, pointX * sine + pointY * cosine];
    });
  });
}

// Half-widths from the snout through the neck and body to the tail.
const profile = [
  [0, 6], [.015, 14], [.032, 18], [.065, 10], [.12, 15],
  [.25, 22], [.48, 24], [.68, 17], [.85, 8], [1, 0],
];

function serpentWidth(position) {
  for (let index = 1; index < profile.length; index += 1) {
    const [end, endWidth] = profile[index];
    if (position <= end) {
      const [start, startWidth] = profile[index - 1];
      const t = (position - start) / (end - start);
      return startWidth + (endWidth - startWidth) * t * t * (3 - 2 * t);
    }
  }
  return 0;
}

function serpentOutline(weight, scale, tailGap = 0, ripplePhase) {
  const sides = OUTLINE_POINTS / 2;
  return Array.from({ length: OUTLINE_POINTS }, (_, index) => {
    const outer = index < sides;
    const step = outer ? index : OUTLINE_POINTS - 1 - index;
    const position = step / (sides - 1);
    const angle = -Math.PI / 2 + (TURN - .018) * position - tailGap * position ** 8;
    const offset = serpentWidth(position) * weight * (outer ? 1 : -1);
    const ripple = ripplePhase === undefined ? 0
      : 4 * Math.sin(TURN * position * 2 - ripplePhase) * Math.sin(Math.PI * position) ** 2;
    const radius = 138 + offset + ripple;
    return [Math.cos(angle) * radius / scale, Math.sin(angle) * radius / scale];
  });
}

function pathData(points) {
  return "M" + points.map(([x, y]) => x.toFixed(2) + "," + y.toFixed(2)).join("L") + "Z";
}

function morphAttribute(element, attributeName, to, animations) {
  const animation = shape("animate", {
    attributeName, to, begin: "indefinite", dur: MORPH_DURATION + "s", fill: "freeze",
    calcMode: "spline", keyTimes: "0;1", keySplines: ".45 0 .25 1",
  });
  element.append(animation);
  animations.push(animation);
}

function ouroboros(group, layerCount, scale) {
  const animations = [];
  const contours = rectangles(layerCount).map((rectangle, index) => {
    const path = shape("path", {
      d: pathData(rectangleOutline(rectangle)),
      opacity: rectangle.getAttribute("opacity"),
      "stroke-linejoin": "round",
    });
    const weight = .08 + .92 * index / (layerCount - 1);
    const opacity = index === layerCount - 1 ? .9 : index % 5 === 0 ? .46 : .035;
    morphAttribute(path, "d", pathData(serpentOutline(weight, scale)), animations);
    morphAttribute(path, "opacity", opacity, animations);
    return path;
  });

  const { eye, mouth } = serpentDetails(scale, 0);
  morphAttribute(eye, "opacity", 1, animations);
  morphAttribute(mouth, "opacity", .8, animations);
  const serpent = shape("g", {});
  const rotation = shape("animateTransform", {
    attributeName: "transform",
    type: "rotate",
    from: 0,
    to: 24,
    begin: "indefinite",
    dur: "3.6s",
    fill: "freeze",
    calcMode: "spline",
    keyTimes: "0;1",
    keySplines: ".42 0 .58 1",
  });
  serpent.append(...contours, mouth, eye, rotation);
  group.replaceChildren(serpent, shape("circle", { class: "center", r: 2.55 / scale }));

  for (const animation of animations) animation.beginElementAt(MORPH_DELAY);
  rotation.beginElementAt(MORPH_DELAY + MORPH_DURATION);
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

function serpentDetails(scale, opacity) {
  const eye = shape("circle", {
    cx: 15 / scale, cy: -143 / scale, r: 2.6 / scale,
    class: "center", opacity,
  });
  const mouth = shape("path", {
    d: "M0," + (-138 / scale) + "L" + (11 / scale) + "," + (-138 / scale),
    opacity: opacity * .8,
  });
  return { eye, mouth };
}

function contactOuroboros(group, animate) {
  const animations = [];
  const outlineCount = 10;
  const serpent = shape("g", { transform: "scale(.76)" });
  // Open, draw in the tail, bite, then release. The last frame repeats the first.
  const frames = [
    { gap: .22, phase: 0, jaw: -132 },
    { gap: .29, phase: 1.1, jaw: -130 },
    { gap: -.07, phase: 2.7, jaw: -131 },
    { gap: -.09, phase: 4.1, jaw: -138 },
    { gap: -.035, phase: 5, jaw: -138 },
  ];
  frames.push(frames[0]);

  function loopPath(path, values) {
    const animation = shape("animate", {
      attributeName: "d", values: values.join(";"), begin: "indefinite",
      dur: "4.6s", repeatCount: "indefinite",
      calcMode: "spline", keyTimes: "0;.18;.42;.55;.72;1",
      keySplines: Array(5).fill(".33 .15 .67 .85").join(";"),
    });
    path.append(animation);
    animations.push(animation);
  }

  const contours = Array.from({ length: outlineCount }, (_, index) => {
    const weight = .08 + .92 * index / (outlineCount - 1);
    const path = shape("path", {
      d: pathData(serpentOutline(weight, 1, -.055)),
      opacity: index === outlineCount - 1 ? .9 : .46,
      "stroke-linejoin": "round",
    });
    if (animate) {
      const outlines = frames.map(({ gap, phase }) => pathData(serpentOutline(weight, 1, gap, phase)));
      path.setAttribute("d", outlines[0]);
      loopPath(path, outlines);
    }
    return path;
  });
  const { eye, mouth } = serpentDetails(1, 1);
  if (animate) {
    const jaws = frames.map(({ jaw }) => `M0,${jaw}L11,-138`);
    mouth.setAttribute("d", jaws[0]);
    loopPath(mouth, jaws);
  }
  serpent.append(...contours, mouth, eye);
  if (animate) {
    const rotation = shape("animateTransform", {
      attributeName: "transform",
      type: "rotate",
      from: 0,
      to: 360,
      additive: "sum",
      begin: "indefinite",
      dur: "16s",
      repeatCount: "indefinite",
    });
    serpent.append(rotation);
    animations.push(rotation);
  }
  group.replaceChildren(serpent, shape("circle", { class: "center", r: 2 }));
  for (const animation of animations) animation.beginElementAt(0);
}

const plots = { home: rectangles, philosophy: ellipses, mandate: squares, holdings: orbits };

export function renderArtwork(group, section, layerCount, animate = false) {
  // Keep the original geometry and fit the growing plate in the same viewport.
  const scale = section === "home" && layerCount > 45
    ? 381 / (46 + 335 * (layerCount - 1) / 44)
    : 1;
  group.setAttribute("transform", `translate(240 204) scale(${scale})`);
  const canAnimate = animate && typeof shape("animate", {}).beginElementAt === "function";
  if (section === "get-in-touch") {
    contactOuroboros(group, canAnimate);
    return;
  }
  if (section === "home" && canAnimate) {
    ouroboros(group, layerCount, scale);
    return;
  }
  group.replaceChildren(
    ...plots[section](layerCount),
    shape("circle", { class: "center", r: 2.55 / scale }),
  );
}
