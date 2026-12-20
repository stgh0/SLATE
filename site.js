const dialog = document.querySelector("#viewer");
const video = dialog.querySelector("video");
const frame = dialog.querySelector("iframe");
const swap = dialog.querySelector("#switch-view");
const back = document.querySelector(".back");
const transcript = document.querySelector("#how details");

function show(mode) {
  const live = mode === "try";
  if (!dialog.open) dialog.showModal();
  dialog.classList.toggle("live", live);
  dialog.querySelector("h2").textContent = live ? "Slate · Try the board" : "Slate · Classroom demo";
  swap.textContent = live ? "Watch Demo" : "Try Demo";
  document.querySelector("#recording").hidden = live;
  frame.hidden = !live;
  if (live) {
    video.pause();
    if (!frame.hasAttribute("src")) frame.src = "demo/";
  } else {
    // Some phones require a second tap on the native play control.
    video.play().catch(() => {});
  }
}

if (typeof dialog.showModal === "function") {
  for (const link of document.querySelectorAll("[data-open]")) {
    link.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show(link.dataset.open);
    });
  }
}
swap.addEventListener("click", () => show(frame.hidden ? "try" : "watch"));
document.querySelector("#close-view").addEventListener("click", () => dialog.close());
dialog.addEventListener("close", () => video.pause());
dialog.addEventListener("click", event => {
  if (event.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
});
for (const link of document.querySelectorAll('a[href="#how"]')) {
  link.addEventListener("click", () => {
    if (dialog.open) dialog.close();
    transcript.open = true;
  });
}
if (location.hash === "#how") transcript.open = true;
window.addEventListener("message", event => {
  if (event.origin === location.origin && event.source === frame.contentWindow &&
      event.data === "close-board" && dialog.open) dialog.close();
});

const motion = matchMedia("(prefers-reduced-motion: reduce)");
let scheduled = false;
function onScroll() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => {
    const height = document.querySelector(".page").offsetHeight;
    back.hidden = scrollY < height * .7;
    if (!motion.matches && scrollY <= height) document.documentElement.style.setProperty("--gy", scrollY);
    scheduled = false;
  });
}
addEventListener("scroll", onScroll, {passive:true});
addEventListener("resize", onScroll);
onScroll();
