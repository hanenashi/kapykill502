<p align="center">
  <a href="https://raw.githubusercontent.com/hanenashi/kapykill502/main/kapykill502.user.js">
    <img src="kapykill502.png" alt="Kapybara 502 Killer" width="400">
  </a>
</p>

[**Install kapykill502.user.js**](https://raw.githubusercontent.com/hanenashi/kapykill502/main/kapykill502.user.js)

# Kapybara 502 Killer

A small userscript for recovering `kapybara.okoun.cz` when a stale authentication refresh token causes a Cloudflare 502 page in Firefox.

## Install

1. Install a userscript manager in Firefox, such as Violentmonkey or Tampermonkey.
2. Tap the install link at the top of this page.
3. Approve the script in your userscript manager.

## Use

When the Kapybara 502 page appears, tap **Fix Kapybara 502**. The script:

- expires the stale Kapybara authentication cookies that JavaScript can access;
- requests `/favicon.ico`, whose server response may clear the authentication cookies;
- reloads the Kapybara homepage without using the browser cache.

The same action is always available from the userscript manager menu. A **Favicon fallback only** menu command is included for testing the server-side workaround without first clearing client-visible cookies.

## Notes

- The script only runs on `https://kapybara.okoun.cz/*`.
- Browser security prevents JavaScript from directly deleting `HttpOnly` cookies. The favicon request is included because Kapybara has been observed clearing those cookies in its response.
- Running the fix signs you out when stale authentication data is present, so you may need to log in again.

## License

[MIT](LICENSE)
