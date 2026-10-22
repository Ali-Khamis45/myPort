const audio = document.getElementById("audioPlayer");
const loader = document.getElementById("preloader");
const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

window.addEventListener("load", function () {
  loader.style.display = "none";
  document.querySelector(".hey").classList.add("popup");
});

// settings: appearance + sound
function settingtoggle() {
  document
    .getElementById("setting-container")
    .classList.toggle("settingactivate");
  document
    .getElementById("visualmodetogglebuttoncontainer")
    .classList.toggle("visualmodeshow");
  document
    .getElementById("soundtogglebuttoncontainer")
    .classList.toggle("soundmodeshow");
}

function playpause() {
  if (document.getElementById("switchforsound").checked) {
    audio.play();
  } else {
    audio.pause();
  }
}

function applyVisualMode(isLight) {
  document.body.classList.toggle("light-mode", isLight);
  document.querySelectorAll(".needtobeinvert").forEach(function (e) {
    e.classList.toggle("invertapplied", isLight);
  });
}

function visualmode() {
  const isLight = document.getElementById("switchforvisualmode").checked;
  applyVisualMode(isLight);
  try {
    localStorage.setItem("theme", isLight ? "light" : "dark");
  } catch (e) {}
}

// restore saved appearance
(function () {
  let saved = null;
  try {
    saved = localStorage.getItem("theme");
  } catch (e) {}
  if (saved === "light") {
    document.getElementById("switchforvisualmode").checked = true;
    applyVisualMode(true);
  }
})();

// the toggles are visually-hidden checkboxes, so let their focusable labels
// respond to Enter / Space like a real control would
document.querySelectorAll("label[for][tabindex]").forEach(function (label) {
  label.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      document.getElementById(label.htmlFor).click();
    }
  });
});

// mobile menu
function hamburgerMenu() {
  document.body.classList.toggle("stopscrolling");
  document
    .getElementById("mobiletogglemenu")
    .classList.toggle("show-toggle-menu");
  document.getElementById("burger-bar1").classList.toggle("hamburger-animation1");
  document.getElementById("burger-bar2").classList.toggle("hamburger-animation2");
  document.getElementById("burger-bar3").classList.toggle("hamburger-animation3");
}

function hidemenubyli() {
  document.body.classList.remove("stopscrolling");
  document
    .getElementById("mobiletogglemenu")
    .classList.remove("show-toggle-menu");
  document.getElementById("burger-bar1").classList.remove("hamburger-animation1");
  document.getElementById("burger-bar2").classList.remove("hamburger-animation2");
  document.getElementById("burger-bar3").classList.remove("hamburger-animation3");
}

// active tab highlight + back to top button
const navSections = ["home", "about", "skills", "projects"]
  .map((id) => document.getElementById(id))
  .filter(Boolean);
const navLi = document.querySelectorAll(".navbar .navbar-tabs .navbar-tabs-ul li");
const mobilenavLi = document.querySelectorAll(
  ".mobiletogglemenu .mobile-navbar-tabs-ul li",
);
const mybutton = document.getElementById("backtotopbutton");
let scrollTicking = false;

function onScroll() {
  const scrollY = window.scrollY;
  let current = navSections[0].id;
  navSections.forEach((section) => {
    if (scrollY >= section.offsetTop - 200) current = section.id;
  });
  mobilenavLi.forEach((li) => {
    li.classList.toggle("activeThismobiletab", li.classList.contains(current));
  });
  navLi.forEach((li) => {
    li.classList.toggle("activeThistab", li.classList.contains(current));
  });
  mybutton.style.display = scrollY > 400 ? "block" : "none";
  scrollTicking = false;
}

window.addEventListener(
  "scroll",
  function () {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(onScroll);
    }
  },
  { passive: true },
);

function scrolltoTopfunction() {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
}

document.addEventListener(
  "contextmenu",
  function (e) {
    if (e.target.nodeName === "IMG") e.preventDefault();
  },
  false,
);

// custom cursor
const cursorInner = document.getElementById("cursor-inner");
const cursorOuter = document.getElementById("cursor-outer");

document.addEventListener("mousemove", function (e) {
  const posX = e.clientX;
  const posY = e.clientY;

  cursorInner.style.left = `${posX}px`;
  cursorInner.style.top = `${posY}px`;

  cursorOuter.animate(
    { left: `${posX}px`, top: `${posY}px` },
    { duration: prefersReducedMotion ? 0 : 500, fill: "forwards" },
  );
});

document.querySelectorAll("a,label,button").forEach((link) => {
  link.addEventListener("mouseenter", () => {
    cursorInner.classList.add("hover");
    cursorOuter.classList.add("hover");
  });
  link.addEventListener("mouseleave", () => {
    cursorInner.classList.remove("hover");
    cursorOuter.classList.remove("hover");
  });
});

// footer avatar eyes follow the mouse
const pupilsArr = Array.from(document.getElementsByClassName("footer-pupil"));
const pupilStartPoint = -10;
const pupilRangeX = 20;
const pupilRangeY = 15;

window.addEventListener("mousemove", (e) => {
  const x = pupilStartPoint + (e.clientX / window.innerWidth) * pupilRangeX;
  const y = pupilStartPoint + (e.clientY / window.innerHeight) * pupilRangeY;
  pupilsArr.forEach((pupil) => {
    pupil.style.transform = `translate(${x}px, ${y}px)`;
  });
});

console.log(
  "%c Designed and Developed by Ali Khamis ",
  "background-image: linear-gradient(90deg,#8000ff,#6bc5f8); color: white;font-weight:900;font-size:1rem; padding:20px;",
);
