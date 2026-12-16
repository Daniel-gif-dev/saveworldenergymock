(function () {
  "use strict";

  var WHATSAPP_NUMBER = "2348169570145";

  function waLink(message) {
    return "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message);
  }

  function naira(value) {
    return "\u20A6" + Math.round(value).toLocaleString("en-NG");
  }

  /* ---------- Mobile navigation ---------- */

  var nav = document.getElementById("siteNav");
  var toggle = document.getElementById("navToggle");

  function setNav(open) {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  if (nav && toggle) {
    toggle.addEventListener("click", function () {
      setNav(toggle.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setNav(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setNav(false);
    });
  }

  /* ---------- Footer year ---------- */

  var year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- Estimator ---------- */

  /*
    Price data. Property ranges sit inside the listed solar and inverter
    range of 200,000 to 10,000,000 naira. Update these numbers with the
    client if their real packages differ.
  */
  var PROPERTIES = {
    home:       { label: "1-bedroom or home office", min: 200000,  max: 900000 },
    duplex:     { label: "3-bedroom duplex",          min: 1500000, max: 4500000 },
    commercial: { label: "Commercial office",         min: 4000000, max: 10000000 }
  };

  var LEVELS = {
    essentials: { label: "Essentials", from: 0,    to: 0.35 },
    comfort:    { label: "Comfort",    from: 0.30, to: 0.70 },
    full:       { label: "Full load",  from: 0.65, to: 1 }
  };

  var AC_SERVICE = { min: 5000,  max: 15000 };  // per unit, servicing
  var LIGHT_UNIT = { min: 30000, max: 45000 };  // per unit, listed price

  var SCALE_MIN = 200000;
  var SCALE_MAX = 10000000;

  var form = document.getElementById("estimatorForm");
  var totalEl = document.getElementById("resultTotal");
  var linesEl = document.getElementById("resultLines");
  var fillEl = document.getElementById("scaleFill");
  var estimateLink = document.getElementById("estimateWhatsApp");

  function roundStep(value) {
    var step = value < 1000000 ? 10000 : 50000;
    return Math.round(value / step) * step;
  }

  function clampInt(value, min, max) {
    var n = parseInt(value, 10);
    if (isNaN(n)) n = 0;
    return Math.max(min, Math.min(max, n));
  }

  function scalePosition(value) {
    var lo = Math.log(SCALE_MIN);
    var hi = Math.log(SCALE_MAX);
    var pos = (Math.log(Math.max(value, SCALE_MIN)) - lo) / (hi - lo);
    return Math.max(0, Math.min(1, pos)) * 100;
  }

  function lineItem(term, detail) {
    var row = document.createElement("div");
    var dt = document.createElement("dt");
    var dd = document.createElement("dd");
    dt.textContent = term;
    dd.textContent = detail;
    row.appendChild(dt);
    row.appendChild(dd);
    return row;
  }

  function updateEstimate() {
    var propKey = form.elements.property.value;
    var levelKey = form.elements.level.value;
    var prop = PROPERTIES[propKey];
    var level = LEVELS[levelKey];
    var acCount = clampInt(form.elements.ac.value, 0, 20);
    var lightCount = clampInt(form.elements.lights.value, 0, 50);

    var span = prop.max - prop.min;
    var sysLow = roundStep(prop.min + span * level.from);
    var sysHigh = roundStep(prop.min + span * level.to);
    var acLow = acCount * AC_SERVICE.min;
    var acHigh = acCount * AC_SERVICE.max;
    var lightLow = lightCount * LIGHT_UNIT.min;
    var lightHigh = lightCount * LIGHT_UNIT.max;

    var low = sysLow + acLow + lightLow;
    var high = sysHigh + acHigh + lightHigh;

    totalEl.textContent = naira(low) + " to " + naira(high);

    var startPos = scalePosition(low);
    var endPos = Math.max(scalePosition(high), startPos + 3);
    fillEl.style.left = startPos + "%";
    fillEl.style.width = Math.min(endPos, 100) - startPos + "%";

    linesEl.textContent = "";
    linesEl.appendChild(lineItem("Solar and inverter system", naira(sysLow) + " to " + naira(sysHigh)));
    if (acCount > 0) {
      linesEl.appendChild(lineItem("AC servicing, " + acCount + (acCount === 1 ? " unit" : " units"), naira(acLow) + " to " + naira(acHigh)));
    }
    if (lightCount > 0) {
      linesEl.appendChild(lineItem("Solar security lights, " + lightCount, naira(lightLow) + " to " + naira(lightHigh)));
    }

    var message =
      "Hello SaveWorld Energy, I would like a quote.\n\n" +
      "Property: " + prop.label + "\n" +
      "What should keep running: " + level.label + "\n" +
      "Air conditioners to service: " + acCount + "\n" +
      "Solar security lights: " + lightCount + "\n" +
      "Indicative range from your estimator: " + naira(low) + " to " + naira(high) + "\n\n" +
      "Please advise on a site visit.";

    estimateLink.href = waLink(message);
  }

  if (form) {
    form.addEventListener("change", updateEstimate);
    form.addEventListener("input", updateEstimate);
    form.addEventListener("submit", function (e) { e.preventDefault(); });

    form.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-step]");
      if (!btn) return;
      var input = document.getElementById(btn.getAttribute("data-target"));
      var min = parseInt(input.min, 10);
      var max = parseInt(input.max, 10);
      input.value = clampInt((parseInt(input.value, 10) || 0) + parseInt(btn.getAttribute("data-step"), 10), min, max);
      updateEstimate();
    });

    updateEstimate();
  }

  /* ---------- Contact form to WhatsApp ---------- */

  var contactForm = document.getElementById("contactForm");

  if (contactForm) {
    var nameInput = document.getElementById("cName");
    var nameError = document.getElementById("cNameError");

    nameInput.addEventListener("input", function () {
      if (nameInput.value.trim()) {
        nameError.hidden = true;
        nameInput.removeAttribute("aria-invalid");
        nameInput.removeAttribute("aria-describedby");
      }
    });

    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();

      var name = nameInput.value.trim();
      if (!name) {
        nameError.hidden = false;
        nameInput.setAttribute("aria-invalid", "true");
        nameInput.setAttribute("aria-describedby", "cNameError");
        nameInput.focus();
        return;
      }

      var area = document.getElementById("cArea").value.trim();
      var service = document.getElementById("cService").value;
      var details = document.getElementById("cMessage").value.trim();

      var message =
        "Hello SaveWorld Energy, my name is " + name + ".\n" +
        (area ? "Area: " + area + "\n" : "") +
        "I need: " + service + "\n" +
        (details ? "\n" + details : "");

      window.open(waLink(message), "_blank", "noopener");
    });
  }

  /* ---------- Open now status (Lagos time) ---------- */

  var statusEl = document.getElementById("openStatus");

  function lagosNow() {
    var parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Africa/Lagos",
      weekday: "short",
      hour: "numeric",
      minute: "numeric",
      hour12: false
    }).formatToParts(new Date());

    var out = {};
    parts.forEach(function (p) { out[p.type] = p.value; });

    var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return {
      day: days[out.weekday],
      minutes: (parseInt(out.hour, 10) % 24) * 60 + parseInt(out.minute, 10)
    };
  }

  function updateStatus() {
    if (!statusEl) return;
    var now;
    try { now = lagosNow(); } catch (err) { return; }

    var OPEN = 10 * 60;
    var CLOSE = 17 * 60;
    var isOpenDay = now.day >= 1 && now.day <= 6;

    if (isOpenDay && now.minutes >= OPEN && now.minutes < CLOSE) {
      statusEl.textContent = "Open now, until 5:00 PM";
      statusEl.setAttribute("data-open", "true");
      return;
    }

    var opensLabel;
    if (isOpenDay && now.minutes < OPEN) {
      opensLabel = "today at 10:00 AM";
    } else if (now.day === 6 || now.day === 0) {
      opensLabel = "Monday at 10:00 AM";
    } else {
      opensLabel = "tomorrow at 10:00 AM";
    }

    statusEl.textContent = "Closed now, opens " + opensLabel;
    statusEl.setAttribute("data-open", "false");
  }

  updateStatus();
  setInterval(updateStatus, 60000);
})();
