import test from "node:test";
import assert from "node:assert/strict";
import {analyse} from "../demo/math.js";
import {examples, readInk, sampleInk} from "../demo/ink.js";

test("practice ink is legible after scaling, translating and reversing stroke order", () => {
  for (const equation of examples) {
    const strokes = sampleInk(equation).reverse().map(stroke =>
      stroke.reverse().map(([x,y]) => [x * 1.5 + 25, y * 1.5 + 75]));
    assert.equal(readInk(strokes), equation);
  }
});

test("independent pen input with a crossed x, plus, equals and straight ones", () => {
  const strokes = [
    [[10,14],[33,39],[51,64]], [[51,13],[9,67]],
    [[80,41],[116,40]], [[99,20],[100,60]], [[141,7],[140,70]],
    [[167,30],[210,32]], [[168,50],[208,48]], [[239,8],[238,69]],
  ];
  assert.equal(readInk(strokes), "x+1=1");
  assert.equal(readInk([]), "");
});

test("linear and quadratic roots agree with the plotted coefficients", () => {
  for (const [text, roots] of [
    ["x + 5 = 1", [-4]], ["2x + 3 = 9", [3]], ["x / 2 = 4", [8]],
    ["x² − 4 = 0", [-2,2]], ["y=x^2-4", [-2,2]], ["(x-2)^2", [2]],
    ["(x+1)(x-3)", [-1,3]], ["x² + 1 = 0", []], ["(x - 0.1)^2 = 0", [.1]],
  ]) {
    const math = analyse(text);
    assert.deepEqual(math.roots, roots, text);
    const [c,b,a] = math.p;
    for (const x of math.roots) assert.ok(Math.abs((a*x+b)*x+c) < 1e-10);
    assert.deepEqual(analyse(math.pretty).p, math.p);
  }
});

test("arithmetic, identities and contradictions", () => {
  assert.equal(analyse("2×(3+4)").answer, "= 14");
  assert.equal(analyse("x=x").answer, "Every real x");
  assert.equal(analyse("x=x+1").answer, "No real roots");
});

test("invalid or unsupported expressions give a correction prompt", () => {
  for (const text of ["", "x+", "x=", "x=2=3", "0/0", "1/x", "x^3", "x²*x",
                      "sin(x)", "2x + ?", "y = y", "x**2", "x".repeat(81)]) {
    assert.throws(() => analyse(text), text);
  }
});
