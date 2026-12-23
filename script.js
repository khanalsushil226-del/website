const nepaliDigits = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];
const toNepaliDigits = (value) => String(value).replace(/\d/g, (digit) => nepaliDigits[digit]);

const bsPatterns = {
    a: [31, 31, 32, 32, 31, 30, 30, 29, 30, 29, 30, 30],
    b: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 31],
    c: [30, 32, 31, 32, 31, 31, 29, 30, 30, 29, 29, 31],
    d: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
    e: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 29, 31],
    f: [31, 31, 31, 32, 31, 31, 29, 30, 30, 29, 30, 30],
    g: [31, 32, 31, 32, 31, 30, 30, 29, 30, 29, 30, 30],
    h: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
    i: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
    j: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
    k: [31, 31, 32, 31, 32, 30, 30, 29, 30, 29, 30, 30],
    l: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
    m: [30, 32, 31, 32, 31, 31, 29, 30, 29, 30, 29, 31]
};

const bsYearKeys = "abcdabedabfdgbhdjihdjidkbldabldabedabfdabfdgihdjihdbldkbldabcdabfdabfdgbhdjihdjiddbldabldabedabfda";
const bsYearStarts = [0];
for (let i = 0; i < bsYearKeys.length; i++) {
    const days = bsPatterns[bsYearKeys[i]].reduce((sum, month) => sum + month, 0);
    bsYearStarts.push(bsYearStarts[i] + days);
}

const bsMonths = ["वैशाख", "ज्येष्ठ", "आषाढ", "श्रावण", "भाद्र", "आश्विन", "कार्तिक", "मङ्सिर", "पुष", "माघ", "फागुन", "चैत्र"];
const nepaliDays = {
    Sunday: "आइतबार",
    Monday: "सोमबार",
    Tuesday: "मंगलबार",
    Wednesday: "बुधबार",
    Thursday: "बिहिबार",
    Friday: "शुक्रबार",
    Saturday: "शनिबार"
};
const bsEpoch = Date.UTC(1918, 3, 13);
const dayMs = 86400000;

function toBikramSambat(year, month, day) {
    const daysSinceEpoch = Math.floor((Date.UTC(year, month - 1, day) - bsEpoch) / dayMs);
    if (daysSinceEpoch < 0 || daysSinceEpoch >= bsYearStarts[bsYearStarts.length - 1]) return null;

    let yearIndex = 0;
    while (yearIndex < bsYearKeys.length - 1 && daysSinceEpoch >= bsYearStarts[yearIndex + 1]) yearIndex++;

    let remaining = daysSinceEpoch - bsYearStarts[yearIndex];
    const pattern = bsPatterns[bsYearKeys[yearIndex]];
    let monthIndex = 0;
    while (remaining >= pattern[monthIndex]) remaining -= pattern[monthIndex++];

    return { year: 1975 + yearIndex, month: monthIndex + 1, day: remaining + 1 };
}

function updateNepalClock() {
    const now = new Date();
    const dateParts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kathmandu",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(now);
    const part = (type) => Number(dateParts.find((item) => item.type === type).value);

    const bs = toBikramSambat(part("year"), part("month"), part("day"));
    if (bs) {
        document.getElementById("live-date").textContent = `${toNepaliDigits(bs.year)} ${bsMonths[bs.month - 1]} ${toNepaliDigits(bs.day)} गते`;
        document.getElementById("academic-session").textContent = `शैक्षिक सत्र: ${toNepaliDigits(bs.year)}`;
    }

    const time = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kathmandu",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
    }).format(now);
    const weekday = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Kathmandu",
        weekday: "long"
    }).format(now);

    document.getElementById("live-time").textContent = `${toNepaliDigits(time)} बजे`;
    document.getElementById("live-day").textContent = nepaliDays[weekday];
}

updateNepalClock();
setInterval(updateNepalClock, 1000);
document.getElementById("copyright-year").textContent = new Date().getFullYear();

const carousel = document.querySelector(".staff-carousel");
const track = document.querySelector(".staff-track");
const baseCards = Array.from(track.querySelectorAll(".staff-card"));
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let loopWidth = 0;
let position = 0;
let paused = false;
let dragging = false;
let startX = 0;
let startPosition = 0;
let lastFrame = 0;

function normalizePosition(value) {
    if (loopWidth <= 0) return 0;
    let next = value % loopWidth;
    if (next > 0) next -= loopWidth;
    return next;
}

function buildCarousel() {
    track.querySelectorAll(".staff-card").forEach((card) => card.remove());
    baseCards.forEach((card) => track.appendChild(card));

    const cardWidth = baseCards[0].getBoundingClientRect().width;
    const gap = parseFloat(getComputedStyle(track).gap) || 0;
    loopWidth = baseCards.length * (cardWidth + gap);

    const sets = Math.max(2, Math.ceil((carousel.clientWidth + loopWidth) / loopWidth));
    for (let set = 1; set < sets; set++) {
        baseCards.forEach((card) => {
            const clone = card.cloneNode(true);
            clone.setAttribute("aria-hidden", "true");
            track.appendChild(clone);
        });
    }

    position = 0;
    track.style.transform = "translateX(0px)";
}

function animateCarousel(timestamp) {
    const delta = lastFrame ? Math.min((timestamp - lastFrame) / 16.667, 3) : 1;
    lastFrame = timestamp;

    if (!paused && !dragging && !reducedMotion.matches && loopWidth > 0) {
        position = normalizePosition(position - 0.45 * delta);
        track.style.transform = `translateX(${position}px)`;
    }

    requestAnimationFrame(animateCarousel);
}

buildCarousel();
requestAnimationFrame(animateCarousel);

let resizeTimer;
window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(buildCarousel, 200);
});

carousel.addEventListener("mouseenter", () => { paused = true; });
carousel.addEventListener("mouseleave", () => { paused = false; });

carousel.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dragging = true;
    paused = true;
    startX = event.clientX;
    startPosition = position;
    carousel.classList.add("dragging");
    carousel.setPointerCapture(event.pointerId);
});

carousel.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    position = normalizePosition(startPosition + event.clientX - startX);
    track.style.transform = `translateX(${position}px)`;
});

function endDrag() {
    if (!dragging) return;
    dragging = false;
    carousel.classList.remove("dragging");
    paused = carousel.matches(":hover");
}

carousel.addEventListener("pointerup", endDrag);
carousel.addEventListener("pointercancel", endDrag);

const navToggle = document.querySelector(".nav-toggle");
const navMenu = document.querySelector(".nav-menu");
const navLinks = Array.from(navMenu.querySelectorAll("a"));

function closeMenu() {
    navMenu.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "मेनु खोल्नुहोस्");
}

navToggle.addEventListener("click", () => {
    const open = navMenu.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "मेनु बन्द गर्नुहोस्" : "मेनु खोल्नुहोस्");
});

navLinks.forEach((link) => link.addEventListener("click", closeMenu));

const navSections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (entry.isIntersecting) {
            navLinks.forEach((link) => {
                link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
            });
        }
    });
}, { rootMargin: "-30% 0px -60% 0px" });

navSections.forEach((section) => sectionObserver.observe(section));

const lightbox = document.getElementById("lightbox");
const lightboxImage = document.getElementById("lightbox-image");
const lightboxCaption = document.getElementById("lightbox-caption");
const galleryItems = Array.from(document.querySelectorAll(".gallery-item"));
let currentIndex = 0;

function showLightbox(index) {
    currentIndex = (index + galleryItems.length) % galleryItems.length;
    const image = galleryItems[currentIndex].querySelector("img");
    lightboxImage.src = image.getAttribute("src");
    lightboxImage.alt = image.alt;
    lightboxCaption.textContent = `${toNepaliDigits(currentIndex + 1)} / ${toNepaliDigits(galleryItems.length)} — ${image.alt}`;
    if (!lightbox.open) lightbox.showModal();
}

galleryItems.forEach((item, index) => {
    item.addEventListener("click", () => showLightbox(index));
});

document.querySelector(".lightbox-close").addEventListener("click", () => lightbox.close());
document.querySelector(".lightbox-prev").addEventListener("click", () => showLightbox(currentIndex - 1));
document.querySelector(".lightbox-next").addEventListener("click", () => showLightbox(currentIndex + 1));
lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
});

document.addEventListener("keydown", (event) => {
    if (!lightbox.open) return;
    if (event.key === "ArrowLeft") showLightbox(currentIndex - 1);
    if (event.key === "ArrowRight") showLightbox(currentIndex + 1);
});

const schoolEmail = "subhangnilgiri3@gmail.com";
const contactForm = document.getElementById("contact-form");
const formStatus = document.getElementById("form-status");

function buildMailtoLink(name, replyEmail, subject, message) {
    const body = `नाम: ${name}\nइमेल: ${replyEmail}\n\n${message}`;
    return `mailto:${schoolEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function showFormStatus(message, state) {
    formStatus.textContent = message;
    formStatus.className = `form-status ${state}`;
    formStatus.hidden = false;
}

contactForm.addEventListener("input", () => {
    if (formStatus.classList.contains("error")) formStatus.hidden = true;
});

contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = document.getElementById("contact-name").value.trim();
    const replyEmail = document.getElementById("contact-reply").value.trim();
    const subject = document.getElementById("contact-subject").value.trim();
    const message = document.getElementById("contact-body").value.trim();

    if (!name || !replyEmail || !subject || !message) {
        showFormStatus("कृपया सबै फाँटहरू भर्नुहोस्। / Please fill in all fields.", "error");
        return;
    }

    showFormStatus("तपाईंको इमेल एपमा सन्देश तयार भएको छ। पठाउन 'Send' थिच्नुहोस्। / Your message is ready in your email app — press Send to deliver it.", "success");
    window.location.href = buildMailtoLink(name, replyEmail, subject, message);
});
