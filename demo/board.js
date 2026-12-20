import {examples, readInk, sampleInk} from "./ink.js";
import {analyse} from "./math.js";
import {fit, graph, inkPaths, resize} from "./render.js";

const $ = id => document.getElementById(id);
const ink = $("ink");
const input = $("expression");
const written = document.querySelector(".written");
const embedded = window.parent !== window;
document.querySelector(".standalone").hidden = embedded;

const history = [];
let strokes = [], example = false, tool = "pen";
let result = "", plot = null, zoom = 0, saving = false;
let pointer, path, transform;
let paper = {width:1, height:1};

function hint(message, error = false) {
  $("hint").textContent = message;
  $("hint").classList.toggle("error", error);
}

function draw() {
  const w = ink.clientWidth, h = ink.clientHeight;
  if (!w || !h) return;
  const ctx = resize(ink);
  if (example || plot || result) {
    const height = result ? h * .6 : h;
    const pos = fit(strokes, w * .82, height * .65, 1.65);
    transform = { x:pos.x + w * .09, y:pos.y + height * .175, scale:pos.scale };
  } else {
    // Maintain aspect ratio and pointer alignment on rotation.
    const scale = Math.min(w / paper.width, h / paper.height);
    transform = {x:(w - paper.width * scale)/2, y:(h - paper.height * scale)/2, scale};
  }
  const {x,y,scale} = transform;
  ctx.translate(x,y);
  ctx.scale(scale,scale);
  inkPaths(ctx,strokes,getComputedStyle(ink).color,(example ? Math.max(2,3.4*scale) : 3)/scale);
  if (plot) {
    const canvas = $("graph");
    if (canvas.clientHeight && canvas.clientWidth)
      graph(resize(canvas),canvas.clientWidth,canvas.clientHeight,plot,zoom);
  }
}

function render() {
  const text = input.value.trim();
  written.textContent = text;
  written.hidden = !!strokes.length || !text;
  document.querySelector(".blank").hidden = !!strokes.length || !!text;
  $("result").textContent = result;
  $("result").hidden = !result;
  $("plot").hidden = !plot;
  $("function").textContent = plot?.graphLabel || "";
  $("graph").setAttribute("aria-label", plot ? plot.graphLabel + ". " + plot.answer : "Graph");
  $("show-plot").setAttribute("aria-pressed", !!plot);
  $("zoom-in").disabled = zoom <= -4;
  $("zoom-out").disabled = zoom >= 8;
  $("undo").disabled = !history.length;
  $("read").disabled = !strokes.length;
  $("neaten").hidden = !strokes.length || !text || text.includes("?");
  $("export").disabled = saving || (!text && !strokes.length);
  draw();
}

function remember() {
  history.push({strokes,paper,example,result,plot,zoom,text:input.value});
  if (history.length > 30) history.shift();
}

function invalidate() {
  plot = null;
  zoom = 0;
  result = "";
}

function setTool(name) {
  tool = name;
  for (const button of ["pen","erase"]) $(button).setAttribute("aria-pressed", tool === button);
  $("stage").classList.toggle("erasing", tool === "erase");
}

function loadExample(text) {
  invalidate();
  setTool("pen");
  strokes = sampleInk(text);
  example = true;
  input.value = text;
  hint("Try Solve and Graph. Draw to replace the example, or edit it below.");
  render();
}

for (const text of examples) $("examples").add(new Option(text, text));
$("examples").onchange = e => {
  remember();
  loadExample(e.target.value);
  e.target.value = "";
};

$("pen").onclick = () => setTool("pen");
$("erase").onclick = () => {
  setTool("erase");
  hint("Touch a handwritten stroke to remove it. Use Clear to start over.");
};
$("clear").onclick = () => {
  if (strokes.length || input.value) remember();
  setTool("pen");
  invalidate();
  example = false;
  strokes = [];
  input.value = "";
  hint("Write one line, leaving gaps between symbols. Try x + 1 = 4.");
  render();
};
$("undo").onclick = () => {
  const prev = history.pop();
  if (!prev) return;
  ({strokes,paper,example,result,plot,zoom} = prev);
  input.value = prev.text;
  hint("Undid the last change.");
  render();
};

function touches(stroke,x,y,radius) {
  return stroke.some(([u,v],i) => {
    const [a,b] = stroke[i-1] || [u,v];
    const dx = u-a, dy = v-b;
    const t = Math.min(1,Math.max(0,((x-a)*dx + (y-b)*dy)/(dx*dx+dy*dy || 1)));
    return Math.hypot(x-a-dx*t, y-b-dy*t) <= radius;
  });
}

function point(e) {
  const rect = ink.getBoundingClientRect();
  return [e.clientX-rect.left, e.clientY-rect.top];
}

function move(e) {
  if (e.pointerId !== pointer) return;
  const [x,y] = point(e);
  if (tool === "pen") {
    const [u,v] = path.at(-1);
    if (Math.hypot(x-u,y-v) > .7) path.push([x,y]);
  } else {
    const kept = strokes.filter(s => !touches(s,x,y,12));
    if (kept.length === strokes.length) return;
    strokes = kept;
    render();
  }
  draw();
}

// Keep fast pen strokes out of the browser's tap and fling handling.
ink.addEventListener("touchstart", e => e.preventDefault(), {passive:false});
ink.onpointerdown = e => {
  if (pointer !== undefined || e.button !== 0) return;
  if (tool === "erase" && !strokes.length) return;
  pointer = e.pointerId;
  ink.setPointerCapture(pointer);
  remember();
  // Freeze the visible ink in screen coordinates before editing it.
  const {x,y,scale} = transform;
  if (example && tool === "pen") strokes = [];
  else if (example || plot || result || paper.width !== ink.clientWidth || paper.height !== ink.clientHeight)
    strokes = strokes.map(s => s.map(([u,v]) => [x + u*scale,y + v*scale]));
  paper = {width:ink.clientWidth,height:ink.clientHeight};
  invalidate();
  example = false;
  input.value = "";
  if (tool === "pen") {
    path = [point(e)];
    strokes = [...strokes, path];
    hint("Leave gaps between symbols, then choose Read ink.");
  }
  render();
  move(e);
};
ink.onpointermove = move;
ink.onpointerup = e => {
  if (e.pointerId !== pointer) return;
  move(e);
  if (path?.length === 1) path.push([path[0][0]+.01,path[0][1]]);
  pointer = path = undefined;
  render();
};
ink.onlostpointercapture = e => {
  if (e.pointerId === pointer) {
    pointer = path = undefined;
    $("undo").click();
  }
};

input.addEventListener("beforeinput", () => {
  if (strokes.length || result || plot) remember();
});
input.addEventListener("input", () => {
  invalidate();
  strokes = [];
  example = false;
  hint("Use x for the variable and x^2 for a square. Press Enter to solve.");
  render();
});
input.addEventListener("keydown", e => {
  if (e.key === "Enter") $("solve").click();
});

function read() {
  invalidate();
  input.value = readInk(strokes);
  const uncertain = !input.value || input.value.includes("?");
  hint(uncertain ? "I couldn’t read every symbol. Edit the line below, then solve." :
    "Check the reading, then edit or tap Neaten.", uncertain);
  render();
  return !uncertain;
}

function calculate(showGraph) {
  if (!input.value.trim() && strokes.length && !read()) return;
  try {
    const math = analyse(input.value);
    if (showGraph) {
      plot = math;
      zoom = 0;
      hint("Zoom with − and +. The dots mark real roots in view.");
    } else {
      result = math.answer;
      hint(math.explicit ? "Solved for x where y = 0." : "Edit the equation to try another example.");
    }
    input.value = math.pretty;
  } catch (e) {
    invalidate();
    hint(e.message,true);
    input.focus();
  }
  render();
}
$("read").onclick = read;
$("neaten").onclick = () => {
  try {
    const math = analyse(input.value);
    remember();
    input.value = math.pretty;
    strokes = [];
    example = false;
    setTool("pen");
    hint("Use Undo to bring back your handwriting.");
    render();
  } catch (e) {
    hint(e.message,true);
    input.focus();
  }
};
$("solve").onclick = () => calculate(false);
$("hide-plot").onclick = () => {
  plot = null;
  hint("Choose Graph to plot the equation again.");
  render();
};
$("show-plot").onclick = () => plot ? $("hide-plot").click() : calculate(true);
$("zoom-in").onclick = () => { zoom--; render(); };
$("zoom-out").onclick = () => { zoom++; render(); };

function palette(open) {
  $("colours").hidden = !open;
  $("board").setAttribute("aria-expanded", open);
}
$("board").onclick = () => palette($("colours").hidden);
document.addEventListener("pointerdown", e => {
  if (!e.target.closest("#board,#colours")) palette(false);
});
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  e.preventDefault();
  if (!$("colours").hidden) {
    palette(false);
    $("board").focus();
  } else if (embedded) parent.postMessage("close-board",location.origin);
  else if (plot) $("hide-plot").click();
});
const colours = document.querySelectorAll("[data-colour]");
for (const button of colours) button.onclick = () => {
  $("stage").dataset.theme = button.dataset.colour;
  for (const other of colours) other.setAttribute("aria-pressed",other === button);
  palette(false);
  draw();
};
$("grid").onchange = e => $("stage").classList.toggle("plain",!e.target.checked);

$("export").onclick = async () => {
  const page = {strokes,equation:input.value.trim(),result,plot,zoom};
  saving = true;
  render();
  hint("Preparing your PDF on this device…");
  try {
    const {exportLesson} = await import("./export.js");
    await exportLesson(page);
    hint("PDF ready. Check your browser’s downloads.");
  } catch {
    hint("The PDF could not be created. Check your connection and try again.",true);
  } finally {
    saving = false;
    render();
  }
};

loadExample(examples[0]);
document.querySelector("main").inert = false;
const observer = new ResizeObserver(draw);
observer.observe(ink);
observer.observe($("graph"));
