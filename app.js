(() => {
  /* =====================================================================
   * 1. SCROLL-BASED CANVAS ANIMATION (all 61 intact bus frames)
   * ===================================================================== */
  const FRAME_COUNT = 61;
  const FRAME_PATH = (index) =>
    `frames/frame_${String(index + 1).padStart(6, "0")}.jpg`;
  const MAX_DPR = 2;
  const CONCURRENCY = 12;
  const SMOOTHING = 14;

  const canvas = document.getElementById("frame-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });

  const frames = new Array(FRAME_COUNT).fill(null);
  let targetProgress = 0;
  let currentProgress = 0;
  let lastDrawnIndex = -1;
  let rafId = null;
  let lastTimestamp = 0;

  function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
  }

  function getScrollProgress() {
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    return clamp(window.scrollY / maxScroll, 0, 1);
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    canvas.width = Math.max(1, Math.round(window.innerWidth * dpr));
    canvas.height = Math.max(1, Math.round(window.innerHeight * dpr));
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    lastDrawnIndex = -1;
    renderFrame(Math.round(currentProgress * (FRAME_COUNT - 1)));
  }

  function findNearestLoadedIndex(desiredIndex) {
    if (frames[desiredIndex]) return desiredIndex;
    for (let offset = 1; offset < FRAME_COUNT; offset++) {
      const prev = desiredIndex - offset;
      if (prev >= 0 && frames[prev]) return prev;
      const next = desiredIndex + offset;
      if (next < FRAME_COUNT && frames[next]) return next;
    }
    return -1;
  }

  function renderFrame(desiredIndex) {
    const index = findNearestLoadedIndex(desiredIndex);
    if (index === -1 || index === lastDrawnIndex) return;

    const frame = frames[index];
    const cw = canvas.width;
    const ch = canvas.height;
    const fw = frame.width || frame.naturalWidth;
    const fh = frame.height || frame.naturalHeight;
    if (!fw || !fh) return;

    const scale = Math.max(cw / fw, ch / fh);
    const dw = fw * scale;
    const dh = fh * scale;
    const dx = (cw - dw) * 0.5;
    const dy = (ch - dh) * 0.5;

    ctx.drawImage(frame, dx, dy, dw, dh);
    lastDrawnIndex = index;
  }

  function tick(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;

    const diff = targetProgress - currentProgress;
    if (Math.abs(diff) < 0.0002) {
      currentProgress = targetProgress;
      renderFrame(Math.round(currentProgress * (FRAME_COUNT - 1)));
      rafId = null;
      lastTimestamp = 0;
      return;
    }

    currentProgress += diff * (1 - Math.exp(-SMOOTHING * dt));
    renderFrame(Math.round(currentProgress * (FRAME_COUNT - 1)));
    rafId = window.requestAnimationFrame(tick);
  }

  function scheduleRender() {
    if (rafId === null) {
      lastTimestamp = 0;
      rafId = window.requestAnimationFrame(tick);
    }
  }

  async function loadFrame(index, priority) {
    try {
      if ("createImageBitmap" in window) {
        const response = await fetch(FRAME_PATH(index), {
          priority: priority || "auto",
        });
        if (!response.ok) return;
        const blob = await response.blob();
        frames[index] = await createImageBitmap(blob);
      } else {
        const img = new Image();
        img.decoding = "async";
        if (priority) img.fetchPriority = priority;
        img.src = FRAME_PATH(index);
        await img.decode();
        frames[index] = img;
      }

      const desired = Math.round(currentProgress * (FRAME_COUNT - 1));
      if (lastDrawnIndex === -1 || index === desired) {
        lastDrawnIndex = -1;
        renderFrame(desired);
      }
    } catch (_) {
      // Skip frame if decoding fails.
    }
  }

  async function preloadFrames() {
    await loadFrame(0, "high");

    let nextIndex = 1;
    async function worker() {
      while (nextIndex < FRAME_COUNT) {
        const index = nextIndex++;
        await loadFrame(index, "low");
      }
    }

    const workers = [];
    for (let i = 0; i < CONCURRENCY; i++) {
      workers.push(worker());
    }
    await Promise.all(workers);
  }

  window.addEventListener(
    "scroll",
    () => {
      targetProgress = getScrollProgress();
      scheduleRender();
    },
    { passive: true }
  );

  window.addEventListener("resize", resizeCanvas, { passive: true });

  targetProgress = getScrollProgress();
  currentProgress = targetProgress;
  resizeCanvas();
  preloadFrames();

  /* =====================================================================
   * 2. AYUSH TOURS & TRAVELS DATA (exact match to src/App.tsx)
   * ===================================================================== */
  const ROUTES = [
    {
      id: "1",
      from: "Nagpur",
      to: "Khapa",
      price: "₹499",
      image: "assets/images/route_san_francisco_1798391254570.jpg",
      duration: "1h 15m",
      description:
        "Comfortable express bus service from Nagpur to Khapa with daily frequent departures and AC comfort.",
    },
    {
      id: "2",
      from: "Saoner",
      to: "Ramtek",
      price: "₹399",
      image: "assets/images/route_santa_barbara_1798391255903.jpg",
      duration: "1h 00m",
      description:
        "Scenic and reliable connection between Saoner and the historic temple town of Ramtek.",
    },
    {
      id: "3",
      from: "Nagpur",
      to: "Kamptee",
      price: "₹299",
      image: "assets/images/route_lake_tahoe_1798391254798.jpg",
      duration: "45m",
      description:
        "Quick daily transit connecting Nagpur central hub directly to Kamptee with modern seating.",
    },
    {
      id: "4",
      from: "Nagpur",
      to: "Wardha",
      price: "₹699",
      image: "assets/images/route_san_francisco_1798391254570.jpg",
      duration: "2h 15m",
      description:
        "Express highway service linking Nagpur to Wardha with uncompromised safety and comfort.",
    },
  ];

  const NEWS_LIST = [
    {
      id: "1",
      date: "22 OCTOBER, 2026",
      title: "Ayush Introduces New Eco-Friendly Fleet Across Nagpur Region",
      excerpt:
        "We are thrilled to announce a groundbreaking leap in our commitment to sustainable public transport. Ayush has proudly introduced its brand-new eco-friendly fleet connecting Nagpur, Khapa, and Saoner.",
      image: "assets/images/news_eco_fleet_1798391256893.jpg",
      content:
        "We are thrilled to announce a groundbreaking leap in our commitment to sustainable public transport. Ayush has proudly introduced its brand-new eco-friendly fleet connecting Nagpur, Khapa, Saoner, and surrounding towns. Our state-of-the-art vehicles are designed to significantly reduce carbon emissions while providing superior comfort for daily commuters.",
    },
    {
      id: "2",
      date: "16 OCTOBER, 2026",
      title: "Navigating Maharashtra: Tips for a Smooth Journey with Ayush",
      excerpt:
        "Planning a trip across Nagpur, Ramtek, and Wardha? To help you make the most of your Ayush travel experience, we’ve compiled a comprehensive guide filled with insider tips.",
      image: "assets/images/route_san_francisco_1798391254570.jpg",
      content:
        "Planning a trip across Nagpur, Ramtek, and Wardha? To help you make the most of your Ayush travel experience, we’ve compiled a comprehensive guide filled with tips and insights. From scheduling your boarding to station amenities, this article is your go-to resource.",
    },
  ];

  const STATIONS = [
    {
      city: "Nagpur",
      station: "Nagpur Central Bus Terminal, Bay 1",
      address: "Ganeshpeth, Nagpur, Maharashtra",
    },
    {
      city: "Khapa",
      station: "Khapa Main Chowk Stop",
      address: "Main Bazar Road, Khapa, MS",
    },
    {
      city: "Saoner",
      station: "Saoner Highway Bus Stand",
      address: "NH 47, Saoner, Maharashtra",
    },
    {
      city: "Ramtek",
      station: "Ramtek Temple Road Stand",
      address: "Near Bus Depot, Ramtek, MS",
    },
    {
      city: "Kamptee",
      station: "Kamptee Cantonment Stand",
      address: "Main Road, Kamptee, Maharashtra",
    },
    {
      city: "Wardha",
      station: "Wardha Station Road Hub",
      address: "Station Road, Wardha, Maharashtra",
    },
  ];

  const QUICK_TICKET_ROUTE = {
    id: "quick-ticket",
    from: "Nagpur",
    to: "Khapa",
    price: "₹499",
    image: "assets/images/hero_shiftox_bus_1798391254541.jpg",
    duration: "1h 15m",
    description: "Express Regional Route",
  };

  /* =====================================================================
   * 3. RENDER CARDS & STATIONS
   * ===================================================================== */
  const routesGrid = document.getElementById("routes-grid");
  routesGrid.innerHTML = ROUTES.map(
    (route) => `
      <article class="route-card">
        <div>
          <div class="route-media">
            <img src="${route.image}" alt="${route.from} to ${route.to}" referrerpolicy="no-referrer" />
            <div class="route-duration-pill">${route.duration}</div>
          </div>
          <div class="route-body">
            <div class="route-endpoints">
              <span>${route.from}</span>
              <span>—</span>
              <span>${route.to}</span>
            </div>
            <h3 class="route-title">${route.from} to ${route.to}</h3>
            <p class="route-desc">${route.description}</p>
          </div>
        </div>
        <div class="route-footer">
          <div>
            <span class="price-label">From</span>
            <span class="price-value">${route.price}</span>
          </div>
          <button type="button" class="btn-book-now" data-book-route="${route.id}">Book Now</button>
        </div>
      </article>
    `
  ).join("");

  const newsGrid = document.getElementById("news-grid");
  newsGrid.innerHTML = NEWS_LIST.map(
    (news) => `
      <article class="news-card">
        <div class="news-media">
          <img src="${news.image}" alt="${news.title}" referrerpolicy="no-referrer" />
        </div>
        <div class="news-body">
          <div>
            <span class="news-date">${news.date}</span>
            <h3 class="news-title">${news.title}</h3>
            <p class="news-excerpt">${news.excerpt}</p>
          </div>
          <div>
            <button type="button" class="btn-read-more" data-open-news="${news.id}">
              Read More
              <svg class="icon icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
            </button>
          </div>
        </div>
      </article>
    `
  ).join("");

  const stationsList = document.getElementById("stations-list");
  stationsList.innerHTML = STATIONS.map(
    (st) => `
      <div class="station-item">
        <div>
          <h4 class="station-city">${st.city}</h4>
          <p class="station-name">${st.station}</p>
          <p class="station-address">${st.address}</p>
        </div>
        <span class="station-badge">Active Hub</span>
      </div>
    `
  ).join("");

  /* =====================================================================
   * 4. INTERACTIVE STATE & CONTROLS
   * ===================================================================== */
  const brandLogo = document.getElementById("brand-logo");
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const mobileMenu = document.getElementById("mobile-menu");
  const menuIconOpen = document.getElementById("menu-icon-open");
  const menuIconClose = document.getElementById("menu-icon-close");

  const fromSelect = document.getElementById("from-city");
  const toSelect = document.getElementById("to-city");
  const departInput = document.getElementById("depart-date");
  const passengersSelect = document.getElementById("passengers-select");
  const swapBtn = document.getElementById("swap-cities-btn");
  const searchForm = document.getElementById("search-form");
  const tripButtons = document.querySelectorAll("[data-trip-type]");

  const bookingModal = document.getElementById("booking-modal");
  const bookingFormView = document.getElementById("booking-form-view");
  const bookingSuccessView = document.getElementById("booking-success-view");
  const bookingForm = document.getElementById("booking-form");
  const summaryPrice = document.getElementById("summary-price");
  const summaryRoute = document.getElementById("summary-route");
  const summaryDesc = document.getElementById("summary-desc");
  const summaryDate = document.getElementById("summary-date");
  const summaryPassengers = document.getElementById("summary-passengers");
  const confirmPayBtn = document.getElementById("confirm-pay-btn");
  const successText = document.getElementById("success-text");

  const stationsModal = document.getElementById("stations-modal");

  const newsModal = document.getElementById("news-modal");
  const newsModalDate = document.getElementById("news-modal-date");
  const newsModalTitle = document.getElementById("news-modal-title");
  const newsModalImage = document.getElementById("news-modal-image");
  const newsModalContent = document.getElementById("news-modal-content");

  let selectedRoute = null;
  let mobileMenuOpen = false;

  function setMobileMenu(open) {
    mobileMenuOpen = open;
    mobileMenu.hidden = !open;
    menuIconOpen.style.display = open ? "none" : "inline-block";
    menuIconClose.style.display = open ? "inline-block" : "none";
  }

  function updateBodyScrollLock() {
    const anyOpen =
      !bookingModal.hidden || !stationsModal.hidden || !newsModal.hidden;
    document.body.style.overflow = anyOpen ? "hidden" : "";
  }

  function openBookingModal(route) {
    selectedRoute = route;
    summaryPrice.textContent = route.price;
    summaryRoute.textContent = `${route.from} → ${route.to}`;
    summaryDesc.textContent = route.description;
    summaryDate.textContent = departInput.value || "Sunday, 22 Oct";
    summaryPassengers.textContent = passengersSelect.value || "1 Adult";
    confirmPayBtn.textContent = `Confirm & Pay ${route.price}`;
    successText.textContent = `Your ticket from ${route.from} to ${route.to} has been booked successfully with Ayush Travels. SMS confirmation sent.`;
    bookingFormView.hidden = false;
    bookingSuccessView.hidden = true;
    bookingForm.reset();
    bookingModal.hidden = false;
    updateBodyScrollLock();
  }

  function closeBookingModal() {
    bookingModal.hidden = true;
    updateBodyScrollLock();
  }

  function openStationsModal() {
    setMobileMenu(false);
    stationsModal.hidden = false;
    updateBodyScrollLock();
  }

  function closeStationsModal() {
    stationsModal.hidden = true;
    updateBodyScrollLock();
  }

  function openNewsModal(newsId) {
    const news = NEWS_LIST.find((n) => n.id === newsId);
    if (!news) return;
    newsModalDate.textContent = news.date;
    newsModalTitle.textContent = news.title;
    newsModalImage.src = news.image;
    newsModalImage.alt = news.title;
    newsModalContent.textContent = news.content;
    newsModal.hidden = false;
    updateBodyScrollLock();
  }

  function closeNewsModal() {
    newsModal.hidden = true;
    updateBodyScrollLock();
  }

  // Brand scroll-to-top
  brandLogo.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Mobile menu toggle
  mobileMenuBtn.addEventListener("click", () => {
    setMobileMenu(!mobileMenuOpen);
  });

  mobileMenu.querySelectorAll("a[href^='#']").forEach((link) => {
    link.addEventListener("click", () => setMobileMenu(false));
  });

  // Trip type toggle
  tripButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      tripButtons.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
    });
  });

  // Swap cities
  swapBtn.addEventListener("click", () => {
    const temp = fromSelect.value;
    fromSelect.value = toSelect.value;
    toSelect.value = temp;
  });

  // Search form submit
  searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const fromCity = fromSelect.value;
    const toCity = toSelect.value;
    const departDate = departInput.value;
    const passengers = passengersSelect.value;
    openBookingModal({
      id: "search-result",
      from: fromCity,
      to: toCity,
      price: "₹450",
      image: "assets/images/hero_shiftox_bus_1798391254541.jpg",
      duration: "1h 30m",
      description: `Scheduled express service from ${fromCity} to ${toCity} on ${departDate} for ${passengers}.`,
    });
  });

  // Booking form submit
  bookingForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!selectedRoute) return;
    bookingFormView.hidden = true;
    bookingSuccessView.hidden = false;
  });

  // Quick Book triggers
  document.querySelectorAll("[data-quick-book]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setMobileMenu(false);
      openBookingModal(QUICK_TICKET_ROUTE);
    });
  });

  // Route card Book Now triggers
  routesGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-book-route]");
    if (!btn) return;
    const route = ROUTES.find((r) => r.id === btn.dataset.bookRoute);
    if (route) openBookingModal(route);
  });

  // News Read More triggers
  newsGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-open-news]");
    if (!btn) return;
    openNewsModal(btn.dataset.openNews);
  });

  // Stations modal triggers
  document.querySelectorAll("[data-open-stations]").forEach((btn) => {
    btn.addEventListener("click", openStationsModal);
  });

  // Close triggers
  document.querySelectorAll("[data-close-modal='booking']").forEach((btn) => {
    btn.addEventListener("click", closeBookingModal);
  });
  document.querySelectorAll("[data-close-modal='stations']").forEach((btn) => {
    btn.addEventListener("click", closeStationsModal);
  });
  document.querySelectorAll("[data-close-modal='news']").forEach((btn) => {
    btn.addEventListener("click", closeNewsModal);
  });

  // Backdrop click close
  [
    [bookingModal, closeBookingModal],
    [stationsModal, closeStationsModal],
    [newsModal, closeNewsModal],
  ].forEach(([modal, closeFn]) => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeFn();
    });
  });

  // Escape key close
  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!bookingModal.hidden) closeBookingModal();
    if (!stationsModal.hidden) closeStationsModal();
    if (!newsModal.hidden) closeNewsModal();
  });
})();
