const STORAGE_KEY = "cafe-field-notes";
const RATING_MAX = 10;
const DEFAULT_RATING = 9;
const ASSET_PLACEHOLDER = "./assets/cute-cafe-placeholder.svg";
const CUP_ASSETS = {
  matcha: "./assets/matcha-cup.svg",
  coffee: "./assets/coffee-cup.svg",
};

const sampleCafes = [
  {
    id: crypto.randomUUID(),
    name: "Marigold Matcha",
    location: "Silver Lake, LA",
    address: "Silver Lake, Los Angeles, CA",
    order: "Iced strawberry matcha and a sesame cookie",
    note: "Window seat energy. A little bright, a little calm, very friend-shareable.",
    tags: ["matcha", "sunny", "friend date"],
    drink: "matcha",
    rating: 10,
    photos: [],
    reactions: { love: 2, yum: 4, want: 1 },
    comments: ["Need to try the strawberry matcha."],
  },
  {
    id: crypto.randomUUID(),
    name: "Paper Cup Coffee",
    location: "Arts District, LA",
    address: "Arts District, Los Angeles, CA",
    order: "Iced latte, extra creamy, plus banana bread",
    note: "Good notebook cafe. The table was tiny but the morning felt productive.",
    tags: ["study spot", "coffee", "pastries"],
    drink: "coffee",
    rating: 8,
    photos: [],
    reactions: { love: 1, yum: 2, want: 3 },
    comments: [],
  },
  {
    id: crypto.randomUUID(),
    name: "Soft Pour",
    location: "West Village, NYC",
    address: "West Village, New York, NY",
    order: "Ceremonial matcha over ice",
    note: "",
    tags: ["busy", "matcha", "revisit"],
    drink: "matcha",
    rating: 7,
    photos: [],
    reactions: { love: 0, yum: 1, want: 2 },
    comments: [],
  },
];

const form = document.querySelector("#cafe-form");
const board = document.querySelector("#cafe-board");
const template = document.querySelector("#cafe-card-template");
const ratingInput = document.querySelector("#rating-input");
const ratingOutput = document.querySelector("#rating-output");
const cafeNameInput = document.querySelector("#cafe-name-input");
const locationInput = document.querySelector("#location-input");
const addressInput = document.querySelector("#address-input");
const findPlaceButton = document.querySelector("#find-place-button");
const lookupStatus = document.querySelector("#lookup-status");
const placeResults = document.querySelector("#place-results");
const searchInput = document.querySelector("#search-input");
const resetButton = document.querySelector("#reset-button");
const workspace = document.querySelector("#scrapbook-workspace");
const tabButtons = document.querySelectorAll(".tab-button");

let cafes = loadCafes();
let lookupTimer;
let lookupController;

const openingDiary = document.querySelector(".opening-diary");
if (openingDiary) {
  hydrateOpeningDiary();
  updateIntroFade();
  window.addEventListener("scroll", updateIntroFade, { passive: true });
  window.addEventListener("resize", updateIntroFade);
}

function updateIntroFade() {
  if (!openingDiary) return;
  const fadeDistance = Math.max(1, openingDiary.offsetHeight);
  const progress = Math.min(1, Math.max(0, window.scrollY / fadeDistance));
  const opacity = Math.max(0, 1 - progress);
  openingDiary.style.setProperty("--intro-progress", progress.toFixed(3));
  openingDiary.style.setProperty("--intro-opacity", opacity.toFixed(3));
}

function loadCafes() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return sampleCafes;

  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : sampleCafes;
  } catch {
    return sampleCafes;
  }
}

function saveCafes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cafes));
}

function updateRatingOutput() {
  ratingOutput.value = `${formatRating(ratingInput.value)}/${RATING_MAX}`;
}

function formatRating(value) {
  const rating = Number(value);
  return Number.isInteger(rating) ? String(rating) : rating.toFixed(1);
}

function getReactions(cafe) {
  return {
    love: Number(cafe.reactions?.love || 0),
    yum: Number(cafe.reactions?.yum || 0),
    want: Number(cafe.reactions?.want || 0),
  };
}

function getComments(cafe) {
  return Array.isArray(cafe.comments) ? cafe.comments.filter(Boolean) : [];
}

function hydrateOpeningDiary() {
  const recentCafes = cafes.slice(0, 2);
  const introTickets = document.querySelectorAll(".intro-ticket");
  const introDrinks = document.querySelectorAll(".intro-drink-cup");

  introTickets.forEach((ticket, index) => {
    const cafe = recentCafes[index] || sampleCafes[index];
    const drink = getDrink(cafe);
    ticket.classList.toggle("coffee-mini", drink === "coffee");
    ticket.classList.toggle("matcha-mini", drink === "matcha");
    ticket.querySelector(".intro-drink").textContent = drink;
    ticket.querySelector(".intro-name").textContent = cafe.name;
    ticket.querySelector(".intro-rating").textContent = `${formatRating(cafe.rating)}/${RATING_MAX}`;
  });

  introDrinks.forEach((image, index) => {
    const cafe = recentCafes[index] || sampleCafes[index];
    const drink = getDrink(cafe);
    image.classList.toggle("drink-matcha", drink === "matcha");
    image.classList.toggle("drink-coffee", drink === "coffee");
    image.querySelector(".intro-cup-shell").src = CUP_ASSETS[drink];
  });
}

function setActiveTab(tab) {
  const isUpload = tab === "upload";
  workspace.classList.toggle("upload-mode", isUpload);
  workspace.classList.toggle("reviews-mode", !isUpload);
  tabButtons.forEach((button) => {
    const active = button.dataset.tab === tab;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-selected", String(active));
  });
}

function normalizeTags(value) {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function readPhoto(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

async function readPhotos(files) {
  const realFiles = [...files].filter((file) => file.size > 0);
  const photos = await Promise.all(realFiles.map(readPhoto));
  return photos.filter(Boolean);
}

function getPhotos(cafe) {
  if (Array.isArray(cafe.photos)) return cafe.photos.filter(Boolean);
  return cafe.photo && cafe.photo !== ASSET_PLACEHOLDER ? [cafe.photo] : [];
}

function getDrink(cafe) {
  if (cafe.drink === "coffee" || cafe.drink === "matcha") return cafe.drink;
  const text = [cafe.order, cafe.name, ...(cafe.tags || [])].join(" ").toLowerCase();
  return text.includes("coffee") || text.includes("latte") || text.includes("americano") ? "coffee" : "matcha";
}

function getMapQuery(cafe) {
  return (cafe.address || `${cafe.name} ${cafe.location}`).trim();
}

function getGoogleMapsUrl(query) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
}

function getAppleMapsUrl(query) {
  return `https://maps.apple.com/?daddr=${encodeURIComponent(query)}`;
}

function getLocationSummary(place) {
  const address = place.address || {};
  const city = address.city || address.town || address.village || address.hamlet || address.suburb || "";
  const state = address.state || address.region || "";
  return [city, state].filter(Boolean).join(", ") || place.name || place.display_name.split(",").slice(0, 2).join(",");
}

async function lookupPlaces(query) {
  const trimmed = query.trim();
  if (trimmed.length < 3) {
    placeResults.hidden = true;
    placeResults.replaceChildren();
    lookupStatus.textContent = "";
    return;
  }

  if (lookupController) lookupController.abort();
  lookupController = new AbortController();
  lookupStatus.textContent = "Looking for places...";
  placeResults.hidden = true;
  placeResults.replaceChildren();

  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("limit", "5");
    url.searchParams.set("q", trimmed);
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: lookupController.signal,
    });
    if (!response.ok) throw new Error("Place lookup failed");
    const places = await response.json();
    renderPlaceResults(places);
  } catch (error) {
    if (error.name === "AbortError") return;
    lookupStatus.textContent = "Could not find places right now.";
  }
}

function renderPlaceResults(places) {
  placeResults.replaceChildren();

  if (!places.length) {
    lookupStatus.textContent = "No matches yet.";
    placeResults.hidden = true;
    return;
  }

  lookupStatus.textContent = "Choose a matching place.";
  placeResults.hidden = false;
  places.forEach((place) => {
    const button = document.createElement("button");
    const title = document.createElement("strong");
    const detail = document.createElement("span");
    button.className = "place-result";
    button.type = "button";
    title.textContent = place.name || place.display_name.split(",")[0];
    detail.textContent = place.display_name;
    button.append(title, detail);
    button.addEventListener("click", () => {
      if (!cafeNameInput.value.trim()) cafeNameInput.value = title.textContent;
      locationInput.value = getLocationSummary(place);
      addressInput.value = place.display_name;
      lookupStatus.textContent = "Location added.";
      placeResults.hidden = true;
      placeResults.replaceChildren();
    });
    placeResults.append(button);
  });
}

function matchesSearch(cafe, query) {
  if (!query) return true;
  const haystack = [cafe.name, cafe.location, cafe.address, cafe.order, cafe.note, getDrink(cafe), ...(cafe.tags || [])]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query.toLowerCase());
}

function render() {
  const query = searchInput.value.trim();
  const visibleCafes = cafes.filter((cafe) => matchesSearch(cafe, query));
  board.replaceChildren();

  if (!visibleCafes.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No cafe notes found on this page yet.";
    board.append(empty);
    return;
  }

  visibleCafes.forEach((cafe) => {
    const card = template.content.firstElementChild.cloneNode(true);
    const photoStack = card.querySelector(".photo-stack");
    const photoGrid = card.querySelector(".photo-grid");
    const title = card.querySelector(".cafe-name-button");
    const directionsChoice = card.querySelector(".directions-choice");
    const pin = card.querySelector(".pin");
    const order = card.querySelector(".order");
    const googleMap = card.querySelector(".google-map");
    const appleMap = card.querySelector(".apple-map");
    const note = card.querySelector(".note");
    const tags = card.querySelector(".tags");
    const ticketLabel = card.querySelector(".ticket-label");
    const commentForm = card.querySelector(".comment-form");
    const commentInput = card.querySelector(".comment-form input");
    const commentList = card.querySelector(".comment-list");
    const reactionButtons = card.querySelectorAll(".reaction-button");
    const rating = card.querySelector(".drink-rating");
    const ratingText = card.querySelector(".drink-rating p");
    const fill = card.querySelector(".cup-liquid");
    const cupShell = card.querySelector(".cup-shell");
    const deleteButton = card.querySelector(".delete-button");
    const percent = Math.max(0, Math.min(100, (Number(cafe.rating) / RATING_MAX) * 100));
    const drink = getDrink(cafe);
    const photos = getPhotos(cafe);
    const noteText = (cafe.note || "").trim();
    const mapQuery = getMapQuery(cafe);
    const reactions = getReactions(cafe);
    const comments = getComments(cafe);

    card.classList.add(`drink-${drink}`);
    cupShell.src = CUP_ASSETS[drink];
    cupShell.alt = "";
    if (photos.length) {
      photoGrid.classList.add(`photo-count-${Math.min(photos.length, 4)}`);
      photos.slice(0, 4).forEach((photo, index) => {
        const image = document.createElement("img");
        image.src = photo;
        image.alt = `${cafe.name} cafe memory ${index + 1}`;
        photoGrid.append(image);
      });
    } else {
      photoStack.remove();
      card.classList.add("ticket-only");
    }

    if (!noteText) {
      note.remove();
      card.classList.add("no-note");
      if (!photos.length) card.classList.add("compact-ticket");
    }

    ticketLabel.textContent = `${drink} series`;
    title.textContent = cafe.name;
    title.setAttribute("aria-expanded", "false");
    pin.textContent = cafe.address ? `${cafe.location} | ${cafe.address}` : cafe.location;
    order.textContent = cafe.order || "Order still waiting for a note.";
    googleMap.href = getGoogleMapsUrl(mapQuery);
    appleMap.href = getAppleMapsUrl(mapQuery);
    title.addEventListener("click", () => {
      const isOpen = !directionsChoice.hidden;
      directionsChoice.hidden = isOpen;
      title.setAttribute("aria-expanded", String(!isOpen));
    });
    if (noteText) note.textContent = noteText;
    fill.style.setProperty("--fill", `${percent}%`);
    ratingText.textContent = `${formatRating(cafe.rating)}/${RATING_MAX}`;
    rating.setAttribute("aria-label", `${cafe.rating} out of ${RATING_MAX} ${drink} cup rating`);

    reactionButtons.forEach((button) => {
      const reaction = button.dataset.reaction;
      button.querySelector("span").textContent = reactions[reaction];
      button.addEventListener("click", () => {
        cafe.reactions = getReactions(cafe);
        cafe.reactions[reaction] += 1;
        saveCafes();
        render();
      });
    });

    comments.forEach((comment) => {
      const item = document.createElement("p");
      item.className = "comment";
      item.textContent = comment;
      commentList.append(item);
    });

    commentForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const comment = commentInput.value.trim();
      if (!comment) return;
      cafe.comments = getComments(cafe);
      cafe.comments.push(comment);
      saveCafes();
      render();
    });

    (cafe.tags || []).forEach((tag) => {
      const chip = document.createElement("span");
      chip.className = "tag";
      chip.textContent = tag;
      tags.append(chip);
    });

    deleteButton.addEventListener("click", () => {
      cafes = cafes.filter((item) => item.id !== cafe.id);
      saveCafes();
      render();
    });

    board.append(card);
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const photos = await readPhotos(data.getAll("photos"));

  cafes = [
    {
      id: crypto.randomUUID(),
      name: data.get("name").trim(),
      location: data.get("location").trim(),
      address: data.get("address").trim(),
      order: data.get("order").trim(),
      note: data.get("note").trim(),
      tags: normalizeTags(data.get("tags")),
      drink: data.get("drink"),
      rating: Number(data.get("rating")),
      photos,
      reactions: { love: 0, yum: 0, want: 0 },
      comments: [],
    },
    ...cafes,
  ];

  saveCafes();
  form.reset();
  ratingInput.value = DEFAULT_RATING;
  updateRatingOutput();
  render();
  setActiveTab("reviews");
});

ratingInput.addEventListener("input", updateRatingOutput);
cafeNameInput.addEventListener("input", () => {
  clearTimeout(lookupTimer);
  lookupTimer = setTimeout(() => lookupPlaces(cafeNameInput.value), 700);
});
findPlaceButton.addEventListener("click", () => lookupPlaces(cafeNameInput.value));
searchInput.addEventListener("input", render);
tabButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setActiveTab(button.dataset.tab);
    document.querySelector(".review-tabs").scrollIntoView({ block: "start", behavior: "smooth" });
  });
});
resetButton.addEventListener("click", () => {
  cafes = sampleCafes;
  saveCafes();
  searchInput.value = "";
  render();
});

setActiveTab("reviews");
updateRatingOutput();
render();
