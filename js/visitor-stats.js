(function () {
  var status = document.getElementById("visitor-counter-status");
  if (!status) return;

  var siteId = "b3783051-207f-4f9c-a1af-09a717662ba3";
  var api = "https://feed-pulse.com/api/";
  var isPublishedSite = window.location.hostname === "zeld0n.github.io" &&
    /^\/shuo_homepage(?:\/|$)/.test(window.location.pathname);
  var countries = document.getElementById("visitor-countries");
  var number = new Intl.NumberFormat("en");
  var countryNames = typeof Intl.DisplayNames === "function" ?
    new Intl.DisplayNames(["en"], { type: "region" }) : null;

  function count(value) {
    return number.format(Math.max(0, Number(value) || 0));
  }

  async function loadStats() {
    try {
      var response = await fetch(api + "widget/flags/" + siteId + "?include_bots=0", {
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) throw new Error("Statistics unavailable");
      var data = await response.json();
      document.getElementById("visitor-today").textContent = count(data.today);
      document.getElementById("visitor-total").textContent = count(data.all_time);
      countries.replaceChildren();
      (data.countries || []).slice(0, 6).forEach(function (country) {
        var code = String(country.country_code || "");
        var name = countryNames && /^[A-Z]{2}$/.test(code) ? countryNames.of(code) : code;
        var item = document.createElement("li");
        item.title = name;
        item.setAttribute("aria-label", name + ": " + count(country.count) + " visits");
        var flag = document.createElement("span");
        flag.className = "visitor-flag";
        flag.setAttribute("aria-hidden", "true");
        flag.textContent = country.country_flag || "🌐";
        var label = document.createElement("span");
        label.textContent = code;
        var total = document.createElement("span");
        total.className = "visitor-country-count";
        total.textContent = count(country.count);
        item.append(flag, label, total);
        countries.appendChild(item);
      });
      countries.hidden = countries.children.length === 0;
      status.hidden = !countries.hidden;
      status.textContent = "No visits yet";
    } catch (error) {
      if (!countries.children.length) {
        status.textContent = "Visitor statistics temporarily unavailable";
      }
    }
  }

  async function recordVisit() {
    // Local previews must not add visits to the published site's totals.
    if (!isPublishedSite) return;
    try {
      var sessionId;
      try {
        sessionId = sessionStorage.getItem("_ltf_sid");
        if (!sessionId) {
          sessionId = crypto.randomUUID();
          sessionStorage.setItem("_ltf_sid", sessionId);
        }
      } catch (error) {
        sessionId = crypto.randomUUID();
      }
      var response = await fetch(api + "track/" + siteId, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referrer: document.referrer || "direct",
          landing_page: window.location.pathname,
          title: document.title.slice(0, 160),
          host: window.location.host,
          session_id: sessionId
        }),
        keepalive: true,
        signal: AbortSignal.timeout(10000)
      });
      if (response.ok) await loadStats();
    } catch (error) {
      // Analytics outages should not interrupt the homepage.
    }
  }

  loadStats();
  recordVisit();
})();
