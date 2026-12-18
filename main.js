// Sticky nav shadow
const nav = document.getElementById("nav");
addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 10), { passive: true });

// Reveal on scroll
const io = new IntersectionObserver(
  (es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add("in"), io.unobserve(e.target))),
  { threshold: 0.12 }
);
document.querySelectorAll(".sec-head, .svc, .about-panel, .about-stats > div, .member, .book-info, .book-card, .faq-list details").forEach((el, i) => {
  el.classList.add("reveal");
  el.style.transitionDelay = `${(i % 3) * 90}ms`;
  io.observe(el);
});

// Reviews carousel
const track = document.getElementById("reviewTrack");
const step = () => track.querySelector(".review").offsetWidth + 19;
document.getElementById("nextReview").onclick = () => {
  const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 5;
  track.scrollTo({ left: atEnd ? 0 : track.scrollLeft + step(), behavior: "smooth" });
};
document.getElementById("prevReview").onclick = () => track.scrollBy({ left: -step(), behavior: "smooth" });

// --- Booking widget -------------------------------------------------------
const TIMES = ["8:00", "9:30", "10:15", "11:00", "13:30", "14:15", "16:00", "17:30"];
const form = document.getElementById("bookForm");
const panes = [...form.querySelectorAll(".step-pane")];
const indicators = [...form.querySelectorAll(".steps-ind li")];
const nextBtn = document.getElementById("nextBtn");
const backBtn = document.getElementById("backBtn");
const err = document.getElementById("bookErr");
const state = { step: 0, date: null, time: null };

// Next 5 open days (closed Sundays)
const dates = [];
for (let d = new Date(), i = 0; dates.length < 5 && i < 14; i++) {
  d.setDate(d.getDate() + 1);
  if (d.getDay() !== 0) dates.push(new Date(d));
}
const dateRow = document.getElementById("dateRow");
const timeGrid = document.getElementById("timeGrid");
dateRow.innerHTML = dates
  .map((d, i) => `<button type="button" class="date-btn" data-i="${i}"><small>${d.toLocaleDateString("en-US", { weekday: "short" })}</small><strong>${d.getDate()}</strong></button>`)
  .join("");

const fmt12 = (t) => { const [h, m] = t.split(":"); const H = +h; return `${H > 12 ? H - 12 : H}:${m}${H < 12 ? "am" : "pm"}`; };

// Deterministically mark some slots as taken
function takenFor(d, t) {
  return (d.getDate() * 7 + t.length * 13 + parseInt(t)) % 5 === 0;
}
function renderTimes() {
  const d = dates[state.date];
  const sat = d.getDay() === 6;
  timeGrid.innerHTML = TIMES.filter((t) => !sat || parseInt(t) < 14)
    .map((t) => {
      const taken = takenFor(d, t);
      const label = fmt12(t);
      return `<button type="button" class="time-btn${state.time === label ? " sel" : ""}" data-t="${label}" ${taken ? "disabled" : ""}>${label}</button>`;
    })
    .join("");
}
dateRow.addEventListener("click", (e) => {
  const b = e.target.closest(".date-btn");
  if (!b) return;
  dateRow.querySelectorAll(".date-btn").forEach((x) => x.classList.remove("sel"));
  b.classList.add("sel");
  state.date = +b.dataset.i;
  state.time = null;
  renderTimes();
});
timeGrid.addEventListener("click", (e) => {
  const b = e.target.closest(".time-btn");
  if (!b || b.disabled) return;
  state.time = b.dataset.t;
  timeGrid.querySelectorAll(".time-btn").forEach((x) => x.classList.toggle("sel", x === b));
});
dateRow.querySelector(".date-btn").click();

// Next available hint in hero
const firstFree = TIMES.find((t) => !takenFor(dates[0], t));
const day0 = dates[0].toLocaleDateString("en-US", { weekday: "long" });
document.getElementById("nextSlot").textContent = `${day0}, ${fmt12(firstFree)}`;

const longDate = () => dates[state.date].toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
function show(step) {
  state.step = step;
  panes.forEach((p, i) => p.classList.toggle("active", i === step));
  indicators.forEach((li, i) => li.classList.toggle("on", i <= step));
  backBtn.hidden = step === 0;
  nextBtn.textContent = step === 2 ? "Confirm booking" : "Continue";
  err.textContent = "";
  if (step === 2) {
    const svc = form.service.value;
    document.getElementById("summary").innerHTML = `<strong>${svc}</strong> on <strong>${longDate()}</strong> at <strong>${state.time}</strong>`;
  }
}
backBtn.onclick = () => show(state.step - 1);
nextBtn.onclick = () => {
  if (state.step === 1 && !state.time) {
    err.textContent = "Please choose an available time.";
    return;
  }
  if (state.step === 2) {
    let ok = true;
    panes[2].querySelectorAll("input[required]").forEach((i) => {
      const v = i.value.trim() && i.checkValidity();
      i.classList.toggle("invalid", !v);
      if (!v) ok = false;
    });
    if (!ok) {
      err.textContent = "Please fill in your details so we can confirm.";
      return;
    }
    panes.forEach((p) => p.classList.remove("active"));
    form.querySelector(".steps-ind").hidden = true;
    document.getElementById("bookActions").hidden = true;
    document.getElementById("done").hidden = false;
    document.getElementById("doneText").textContent = `See you ${longDate()} at ${state.time}, ${form.first.value.trim()}. A confirmation is on its way to ${form.email.value.trim()}.`;
    err.textContent = "";
    return;
  }
  show(state.step + 1);
};

document.getElementById("year").textContent = new Date().getFullYear();
