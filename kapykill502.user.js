// ==UserScript==
// @name         Kapybara 502 Killer
// @namespace    https://github.com/hanenashi/kapykill502
// @version      1.0.2
// @description  Clears stale Kapybara authentication and uses the favicon endpoint to recover from Cloudflare 502 errors.
// @author       hanenashi
// @match        https://kapybara.okoun.cz/*
// @run-at       document-start
// @grant        GM_registerMenuCommand
// @downloadURL  https://raw.githubusercontent.com/hanenashi/kapykill502/main/kapykill502.user.js
// @updateURL    https://raw.githubusercontent.com/hanenashi/kapykill502/main/kapykill502.user.js
// @homepageURL  https://github.com/hanenashi/kapykill502
// @supportURL   https://github.com/hanenashi/kapykill502/issues
// @icon         https://raw.githubusercontent.com/hanenashi/kapykill502/main/kapykill502.ico
// ==/UserScript==

(function () {
  "use strict";

  const HOME_URL = "https://kapybara.okoun.cz/";
  const COOKIE_NAMES = ["auth_refresh_token", "auth_token", "auth_user_data"];
  const BUTTON_ID = "kapykill502-button";
  const CLOUDFLARE_ERROR_SELECTOR =
    "#cf-error-details, #cf-wrapper, .cf-error-details, .cf-error-overview";

  let recoveryRunning = false;

  function expireCookie(name) {
    const base = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; path=/`;
    const domains = ["", "; domain=kapybara.okoun.cz", "; domain=.kapybara.okoun.cz"];

    for (const domain of domains) {
      document.cookie = `${base}${domain}`;
      document.cookie = `${base}${domain}; secure; SameSite=Lax`;
    }
  }

  async function clearClientAuth() {
    for (const name of COOKIE_NAMES) {
      expireCookie(name);

      if (typeof cookieStore !== "undefined") {
        try {
          await cookieStore.delete({ name, path: "/" });
        } catch {
          // document.cookie variants above remain the compatibility path.
        }
      }
    }

    try {
      for (const name of COOKIE_NAMES) {
        localStorage.removeItem(name);
        sessionStorage.removeItem(name);
      }
    } catch {
      // Storage can be unavailable on browser-generated error pages.
    }
  }

  async function runFaviconFallback() {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    try {
      await fetch(`/favicon.ico?kapykill502=${Date.now()}`, {
        cache: "no-store",
        credentials: "include",
        redirect: "follow",
        signal: controller.signal,
      });
    } catch {
      // A failed response may still have applied the endpoint's Set-Cookie headers.
    } finally {
      clearTimeout(timeout);
    }
  }

  function updateButton(label) {
    const button = document.getElementById(BUTTON_ID);
    if (button) button.textContent = label;
  }

  async function recover({ faviconOnly = false } = {}) {
    if (recoveryRunning) return;
    recoveryRunning = true;
    updateButton("Fixing Kapybara...");

    if (!faviconOnly) await clearClientAuth();
    await runFaviconFallback();

    updateButton("Reloading...");
    location.replace(`${HOME_URL}?kapykill502=${Date.now()}`);
  }

  function pageLooksLike502() {
    const title = document.title.toLowerCase();
    const text = (document.documentElement?.textContent || "").toLowerCase();
    const titleSays502 = /\b502\b/.test(title);
    const pageSays502 = text.includes("error code 502") || text.includes("502 bad gateway");
    const hasCloudflareErrorUi = Boolean(document.querySelector(CLOUDFLARE_ERROR_SELECTOR));

    return titleSays502 || (pageSays502 && hasCloudflareErrorUi);
  }

  function addRecoveryButton() {
    if (!document.body || document.getElementById(BUTTON_ID)) return;

    const button = document.createElement("button");
    button.id = BUTTON_ID;
    button.type = "button";
    button.textContent = "Fix Kapybara 502";
    button.setAttribute("aria-label", "Clear stale Kapybara login and reload");
    Object.assign(button.style, {
      position: "fixed",
      zIndex: "2147483647",
      right: "max(14px, env(safe-area-inset-right))",
      bottom: "max(14px, env(safe-area-inset-bottom))",
      minHeight: "48px",
      padding: "12px 16px",
      border: "0",
      borderRadius: "12px",
      background: "#b00020",
      boxShadow: "0 4px 16px rgba(0, 0, 0, .4)",
      color: "#fff",
      cursor: "pointer",
      font: "700 16px/1.2 system-ui, sans-serif",
      touchAction: "manipulation",
    });
    button.addEventListener("click", () => recover());
    document.body.appendChild(button);
  }

  function inspectPage() {
    if (!pageLooksLike502()) return false;
    addRecoveryButton();
    return true;
  }

  if (typeof GM_registerMenuCommand === "function") {
    GM_registerMenuCommand("Fix Kapybara 502", () => recover());
    GM_registerMenuCommand("Favicon fallback only", () => recover({ faviconOnly: true }));
  }

  const observer = new MutationObserver(() => {
    if (inspectPage()) observer.disconnect();
  });

  function startWatching() {
    if (!document.documentElement) {
      setTimeout(startWatching, 0);
      return;
    }

    if (!inspectPage()) {
      observer.observe(document.documentElement, { childList: true, subtree: true });
    }
  }

  startWatching();
  document.addEventListener("DOMContentLoaded", inspectPage, { once: true });
})();
