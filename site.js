const dialog = document.querySelector("#viewer");
const video = dialog.querySelector("video");
const back = document.querySelector(".back");
const transcript = document.querySelector("#how details");

if (typeof dialog.showModal === "function") {
  for (const link of document.querySelectorAll('[data-open="watch"]')) {
    link.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      dialog.showModal();
      // Some phones require a second tap on the native play control.
      video.play().catch(() => {});
    });
  }
}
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
