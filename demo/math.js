// Polynomials are [constant, x, x²]. Accept a small, explicit grammar only.
const constant = n => [n, 0, 0];
const plus = (a, b, sign = 1) => a.map((n, i) => n + sign * b[i]);
const scale = (a, by) => a.map(n => by * n);
const variable = [0, 1, 0];
function times([a, b, c], [d, e, f]) {
  if (c * f || c * e + b * f) throw Error("Use x or x² as the highest power.");
  return [a * d, a * e + b * d, a * f + b * e + c * d];
}

function parse(source) {
  const tokens = source.match(/\d*\.?\d+|./g) || [];
  const invalid = () => Error("Check the expression. Try 2x + 3 = 9 or y = x² − 4.");
  let i = 0;
  function take(t) {
    if (tokens[i] !== t) return false;
    i++;
    return true;
  }
  function factor() {
    if (take("-")) return scale(factor(), -1);
    if (take("+")) return factor();
    let p;
    if (take("(")) {
      p = sum();
      if (!take(")")) throw invalid();
    } else if (take("x")) {
      p = variable;
    } else {
      const n = Number(tokens[i++]);
      if (!Number.isFinite(n)) throw invalid();
      p = constant(n);
    }
    if (take("^")) {
      if (!take("2")) throw Error("This demo supports squares. Try x^2.");
      p = times(p, p);
    }
    return p;
  }
  function product() {
    let p = factor();
    while (i < tokens.length) {
      if (take("/")) {
        const [divisor, b, c] = factor();
        if (b || c || !divisor) throw Error("Divide only by a nonzero number.");
        p = scale(p, 1 / divisor);
      } else if (take("*") || tokens[i] === "(" || tokens[i] === "x") {
        p = times(p, factor());
      } else break;
    }
    return p;
  }
  function sum() {
    let p = product();
    while (tokens[i] === "+" || tokens[i] === "-") {
      const sign = tokens[i++] === "+" ? 1 : -1;
      p = plus(p, product(), sign);
    }
    return p;
  }
  const result = sum();
  if (i !== tokens.length) throw invalid();
  return result;
}

export function analyse(value) {
  if (!value.trim()) throw Error("Write an equation or type one below.");
  if (value.length > 80) throw Error("Use an equation up to 80 characters.");
  const text = value.toLowerCase().replace(/\s+/g, "").replaceAll("²", "^2")
    .replaceAll("−", "-").replaceAll("×", "*").replaceAll("÷", "/");
  if (!/^[xy0-9.+*/^()=-]+$/.test(text))
    throw Error("Use numbers, x, x² and basic arithmetic. Try y = x² − 4.");
  const parts = text.split("=");
  if (parts.length > 2 || parts.some(s => !s)) throw Error("Check both sides of the equals sign.");
  const explicit = parts.length === 2 && parts.includes("y");
  const p = explicit ? parse(parts[0] === "y" ? parts[1] : parts[0])
    : plus(parse(parts[0]), parse(parts[1] || "0"), -1);
  if (p.some(n => !Number.isFinite(n) || Math.abs(n) > 1e8 || (n && Math.abs(n) < 1e-8)))
    throw Error("Use smaller numbers or fewer decimal places.");
  const [c, b, a] = p;
  const roots = [];
  if (a) {
    const discriminant = b * b - 4 * a * c;
    const d = Math.abs(discriminant) <= Number.EPSILON * (b*b + Math.abs(4*a*c)) ? 0 : discriminant;
    if (d === 0) roots.push(-b / (2 * a));
    if (d > 0) {
      const q = -0.5 * (b + (b < 0 ? -1 : 1) * Math.sqrt(d));
      roots.push(q / a, c / q);
      roots.sort((x, y) => x - y);
    }
  } else if (b) roots.push(-c / b);
  const solutions = roots.map(n => {
    const short = Number(n.toPrecision(7));
    return "x " + (short === n ? "= " : "≈ ") + short;
  });
  const answer = parts.length === 1 && !text.includes("x") ? "= " + Number(c.toPrecision(12))
    : solutions.join("   or   ") || (!a && !b && c === 0 ? "Every real x" : "No real roots");
  const pretty = text.replaceAll("^2", "²").replaceAll("*", "×").replaceAll("-", "−")
    .replace(/([+=−])/g, " $1 ").trim();
  const [left, right] = pretty.split(/\s*=\s*/);
  const graphLabel = explicit ? pretty : !right || right === "0"
    ? "y = " + left : "y = (" + left + ") − (" + right + ")";
  return { p, roots, pretty, answer, graphLabel, explicit };
}
