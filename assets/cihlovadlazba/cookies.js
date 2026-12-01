(function () {
  var STORAGE_KEY = "cihlovadlazba-consent";
  var MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000;
  var MAX_AGE_SEC = Math.floor(MAX_AGE_MS / 1000);

  var script = document.currentScript;
  if (!script) {
    var scripts = document.getElementsByTagName("script");
    for (var i = scripts.length - 1; i >= 0; i -= 1) {
      if (scripts[i].src && scripts[i].src.indexOf("cookies.js") !== -1) {
        script = scripts[i];
        break;
      }
    }
  }

  var rootUrl = new URL("../../", script.src);
  var detailsUrl = new URL("cookies/", rootUrl).href;
  var cookiePath = rootUrl.pathname;

  function parse(raw) {
    if (!raw) return null;
    try {
      var data = JSON.parse(raw);
      var updated = Date.parse(data && data.updated);
      if (!data || data.necessary !== true) return null;
      if (typeof data.marketing !== "boolean" || typeof data.analytics !== "boolean") return null;
      if (Number.isNaN(updated) || Date.now() - updated > MAX_AGE_MS) return null;
      return {
        necessary: true,
        marketing: data.marketing,
        analytics: data.analytics,
        updated: data.updated
      };
    } catch (error) {
      return null;
    }
  }

  function readCookie() {
    var parts = document.cookie ? document.cookie.split("; ") : [];
    for (var i = 0; i < parts.length; i += 1) {
      if (parts[i].indexOf(STORAGE_KEY + "=") === 0) {
        return decodeURIComponent(parts[i].slice(STORAGE_KEY.length + 1));
      }
    }
    return "";
  }

  function readConsent() {
    var stored = null;
    try {
      stored = parse(localStorage.getItem(STORAGE_KEY));
    } catch (error) {
      stored = null;
    }
    if (stored) return stored;
    return parse(readCookie());
  }

  function writeConsent(choice) {
    var data = {
      necessary: true,
      marketing: !!choice.marketing,
      analytics: !!choice.analytics,
      updated: new Date().toISOString()
    };
    var raw = JSON.stringify(data);
    try {
      localStorage.setItem(STORAGE_KEY, raw);
    } catch (error) {
      /* Private mode can block storage; the cookie still keeps the choice. */
    }
    var secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = STORAGE_KEY + "=" + encodeURIComponent(raw)
      + "; Max-Age=" + MAX_AGE_SEC
      + "; Path=" + cookiePath
      + "; SameSite=Lax" + secure;
    window.cihlovaCookies.necessary = true;
    window.cihlovaCookies.marketing = data.marketing;
    window.cihlovaCookies.analytics = data.analytics;
    document.dispatchEvent(new CustomEvent("cookie-consent", { detail: data }));
    return data;
  }

  function clearConsent() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      /* Ignore storage failures. */
    }
    document.cookie = STORAGE_KEY + "=; Max-Age=0; Path=" + cookiePath + "; SameSite=Lax";
  }

  var consent = readConsent();
  if (!consent) clearConsent();

  window.cihlovaCookies = {
    necessary: true,
    marketing: !!(consent && consent.marketing),
    analytics: !!(consent && consent.analytics),
    openSettings: openSettings
  };

  var bar = document.createElement("section");
  bar.className = "cookie-bar";
  bar.setAttribute("aria-label", "Souhlas s cookies");
  bar.innerHTML = ""
    + "<div class=\"wrap cookie-bar-inner\">"
    + "<div>"
    + "<h2>Tento web využívá cookies</h2>"
    + "<p>Pro chod webu jsou nezbytně aktivovány esenciální soubory cookies. Pro zobrazení videí, návodů, plnohodnotné poskytování služeb, personalizaci reklam a analýzu návštěvnosti je však nutné povolit i volitelné cookies. Pomozte nám zlepšovat naše webové stránky kliknutím na tlačítko „Souhlasím“, kterým tyto volitelné cookies povolíte. <a href=\"" + detailsUrl + "\">Zobrazit podrobnosti</a></p>"
    + "</div>"
    + "<div class=\"cookie-bar-actions\">"
    + "<button type=\"button\" class=\"cookie-btn\" data-cookie-reject>Odmítnout vše</button>"
    + "<button type=\"button\" class=\"cookie-btn\" data-cookie-settings>Nastavení</button>"
    + "<button type=\"button\" class=\"cookie-btn cookie-btn-primary\" data-cookie-accept>Souhlasím</button>"
    + "</div>"
    + "</div>";

  var dialog = document.createElement("dialog");
  dialog.className = "cookie-settings";
  dialog.setAttribute("aria-labelledby", "cookie-settings-title");
  dialog.innerHTML = ""
    + "<button type=\"button\" class=\"cookie-settings-close\" aria-label=\"Zavřít\">×</button>"
    + "<h2 id=\"cookie-settings-title\">Nastavení cookies</h2>"
    + "<p class=\"cookie-settings-lead\">Vaše soukromí je důležité. Můžete si vybrat z nastavení cookies níže. <a href=\"" + detailsUrl + "\">Zobrazit podrobnosti</a></p>"
    + "<label class=\"cookie-choice\">"
    + "<input type=\"checkbox\" checked disabled>"
    + "<span class=\"cookie-switch-ui\" aria-hidden=\"true\"></span>"
    + "<span><strong>Cookies nezbytné pro využívání webu</strong>Toto nastavení nelze deaktivovat. Bez nezbytných cookies souborů nelze služby webu smysluplně poskytovat.</span>"
    + "</label>"
    + "<label class=\"cookie-choice\">"
    + "<input type=\"checkbox\" id=\"cookie-marketing\">"
    + "<span class=\"cookie-switch-ui\" aria-hidden=\"true\"></span>"
    + "<span><strong>Marketing</strong>Tyto soubory cookies nám umožňují zlepšovat výkon webu, zobrazovat Vám relevantní reklamu na sociálních sítích a dalších reklamních plochách.</span>"
    + "</label>"
    + "<label class=\"cookie-choice\">"
    + "<input type=\"checkbox\" id=\"cookie-analytics\">"
    + "<span class=\"cookie-switch-ui\" aria-hidden=\"true\"></span>"
    + "<span><strong>Analytika</strong>Tyto cookies nám pomáhají pochopit, jak web používáte. S jejích pomocí ho můžeme zlepšovat.</span>"
    + "</label>"
    + "<div class=\"cookie-settings-actions\">"
    + "<button type=\"button\" class=\"cookie-btn cookie-btn-light\" data-cookie-all>Potvrdit vše</button>"
    + "<button type=\"button\" class=\"cookie-btn cookie-btn-primary\" data-cookie-save>Potvrdit moje volby</button>"
    + "</div>";

  if (consent) bar.hidden = true;
  document.body.appendChild(bar);
  document.body.appendChild(dialog);

  var marketingInput = dialog.querySelector("#cookie-marketing");
  var analyticsInput = dialog.querySelector("#cookie-analytics");

  function fitBar() {
    if (bar.hidden) {
      document.documentElement.style.removeProperty("--cookie-bar-space");
      return;
    }
    document.documentElement.style.setProperty("--cookie-bar-space", bar.offsetHeight + "px");
  }

  function hideBar() {
    bar.hidden = true;
    fitBar();
  }

  function showBar() {
    bar.hidden = false;
    fitBar();
  }

  function finish(choice) {
    writeConsent(choice);
    if (dialog.open) dialog.close();
    hideBar();
  }

  function openSettings() {
    var current = readConsent();
    marketingInput.checked = !!(current && current.marketing);
    analyticsInput.checked = !!(current && current.analytics);
    if (!dialog.open) dialog.showModal();
  }

  bar.querySelector("[data-cookie-reject]").addEventListener("click", function () {
    finish({ marketing: false, analytics: false });
  });
  bar.querySelector("[data-cookie-accept]").addEventListener("click", function () {
    finish({ marketing: true, analytics: true });
  });
  bar.querySelector("[data-cookie-settings]").addEventListener("click", openSettings);

  dialog.querySelector(".cookie-settings-close").addEventListener("click", function () {
    dialog.close();
  });
  dialog.querySelector("[data-cookie-all]").addEventListener("click", function () {
    finish({ marketing: true, analytics: true });
  });
  dialog.querySelector("[data-cookie-save]").addEventListener("click", function () {
    finish({
      marketing: marketingInput.checked,
      analytics: analyticsInput.checked
    });
  });
  dialog.addEventListener("click", function (event) {
    if (event.target === dialog) dialog.close();
  });

  document.addEventListener("click", function (event) {
    var trigger = event.target.closest && event.target.closest("[data-cookie-settings]");
    if (!trigger || bar.contains(trigger) || dialog.contains(trigger)) return;
    event.preventDefault();
    openSettings();
  });

  window.addEventListener("resize", fitBar);

  if (consent) hideBar();
  else showBar();
})();
