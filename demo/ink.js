// Original pen templates for a deliberately small, single-line demo.
// Coordinates use a nominal 50 × 72 writing box. Strokes can be drawn in
// either direction and in any order. No classroom data or model is loaded.
const glyphs = {
  "0": ["27,1 12,4 3,19 1,43 6,62 17,71 33,70 44,58 49,36 46,16 37,4 26,1"],
  "1": ["5,19 20,2 21,71|3,72 41,72", "2,16 17,0 17,72", "2,0 0,72"],
  "2": ["1,15 10,4 25,1 39,6 42,17 36,32 1,70 48,68", "1,13 12,2 27,2 41,10 41,24 10,62 3,70 6,61 15,57 48,70"],
  "3": ["2,6 26,0 43,6 44,18 39,26 21,34 39,37 47,48 42,62 26,71 10,70 0,62",
        "2,2 44,1 20,30 38,32 48,46 44,62 30,71 9,70 0,60"],
  "4": ["31,0 1,46 49,46|34,11 34,72", "1,0 1,43 47,43|34,0 34,72", "39,71 39,0 1,46 49,46"],
  "5": ["47,0 6,1 3,31 22,26 36,29 45,40 45,54 36,66 18,72 2,66",
        "46,1 1,1 13,36 29,28 42,33 50,46 43,61 23,72 11,68"],
  "6": ["42,2 33,1 18,9 5,28 1,52 9,66 26,72 41,65 47,51 42,38 26,32 12,36 2,49"],
  "7": ["0,1 50,0 26,38 13,71", "1,1 50,0 21,72|16,35 43,35"],
  "8": ["23,0 10,4 3,15 8,25 38,42 46,56 42,66 26,72 9,69 2,58 6,44 36,26 43,14 37,4 23,0"],
  "9": ["44,24 42,10 29,1 13,3 2,16 2,31 14,40 28,42 41,33 45,11 41,50 34,71",
        "44,29 44,11 30,1 13,4 1,18 3,31 16,39 33,37 44,24 38,48 16,72"],
  "x": ["1,14 18,31 45,69|44,13 22,39 1,70", "0,0 50,50|50,0 0,50",
        "1,12 13,8 21,23 33,53 44,60 52,56|2,62 11,60 37,11 45,7 51,8"],
  "y": ["0,12 20,44 43,15|45,11 25,61 9,88", "1,2 22,35 44,2|22,35 21,74",
        "1,1 2,22 10,34 24,30 43,3 30,56 16,77 5,79"],
  "+": ["0,37 46,36|24,13 22,59"],
  "−": ["1,37 45,35"],
  "=": ["0,29 46,29|1,47 47,47"],
  "(": ["21,0 6,18 1,36 5,55 20,72"],
  ")": ["0,0 16,19 21,36 18,54 0,72"],
};

function parse(path) {
  return path.split("|").map(s => s.split(" ").map(point => point.split(",").map(Number)));
}

function box(strokes) {
  const b = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
  for (const s of strokes) for (const [x, y] of s) {
    b.left = Math.min(b.left, x);
    b.right = Math.max(b.right, x);
    b.top = Math.min(b.top, y);
    b.bottom = Math.max(b.bottom, y);
  }
  b.w = b.right - b.left;
  b.h = b.bottom - b.top;
  return b;
}

// Sample by distance along each stroke, so writing speed does not change a match.
function sample(strokes, b) {
  const size = Math.max(b.w, b.h, 1);
  const points = [];
  for (const stroke of strokes) {
    let next = 0;
    for (let i = 1; i < stroke.length; i++) {
      const [x, y] = stroke[i - 1];
      const dx = stroke[i][0] - x, dy = stroke[i][1] - y;
      const len = Math.hypot(dx, dy);
      for (; next < len; next += size / 22) {
        points.push([(x + dx * next / len - b.left - b.w / 2) / size,
                     (y + dy * next / len - b.top - b.h / 2) / size]);
      }
      next -= len;
    }
  }
  return points;
}

function distance(a, b) {
  let sum = 0;
  for (const [x, y] of a) {
    let nearest = Infinity;
    for (const [u, v] of b) nearest = Math.min(nearest, (x - u) ** 2 + (y - v) ** 2);
    sum += nearest;
  }
  return sum / a.length;
}

const references = Object.entries(glyphs).flatMap(([char, variants]) => variants.map(v => {
  const paths = parse(v);
  return { char, points: sample(paths, box(paths)) };
}));

function classify(strokes, b) {
  if (b.w < b.h * .18) return "1";
  if (strokes.length === 2 && strokes.every(s => box([s]).h < b.w * .28)) return "=";
  if (b.h < b.w * .23) return "−";
  const points = sample(strokes, b);
  let result = "?", best = .041;
  for (const ref of references) {
    const score = distance(points, ref.points) + distance(ref.points, points);
    if (score < best) {
      best = score;
      result = ref.char;
    }
  }
  return result;
}

export function readInk(strokes) {
  const parts = strokes.map(s => ({ stroke:s, ...box([s]) }))
    .filter(b => Math.max(b.w, b.h) > 1).sort((a,b) => a.left - b.left);
  const groups = [];
  for (const part of parts) {
    const prev = groups.at(-1);
    if (prev && part.left <= prev.right) {
      prev.strokes.push(part.stroke);
      prev.right = Math.max(prev.right, part.right);
    } else groups.push({ strokes: [part.stroke], right: part.right });
  }
  if (!groups.length || groups.length > 36) return "";
  let text = "", previous;
  for (const group of groups) {
    const b = box(group.strokes);
    let char = classify(group.strokes, b);
    if (char === "2" && text.endsWith("x") && b.bottom < previous.top + previous.h * .6) char = "²";
    text += char;
    previous = b;
  }
  return text;
}

export const examples = ["x²−4=0", "x+5=1", "y=x²−4", "2x+3=9"];

export function sampleInk(text) {
  const strokes = [];
  let offset = 0;
  for (const char of text) {
    const raised = char === "²";
    const scale = raised ? .56 : 1;
    const paths = parse(glyphs[raised ? "2" : char][0]);
    const b = box(paths);
    for (const path of paths) {
      strokes.push(path.map(([x,y]) => [offset + (x - b.left) * scale, y * scale - (raised ? 13 : 0)]));
    }
    offset += b.w * scale + 23;
  }
  return strokes;
}
