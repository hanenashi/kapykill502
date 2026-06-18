const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");

const source = fs.readFileSync(
  path.join(__dirname, "..", "kapykill502.user.js"),
  "utf8",
);

function scriptAddsButton({ title, text, hasCloudflareErrorUi = false }) {
  let button = null;
  const document = {
    title,
    documentElement: { textContent: text },
    body: {
      appendChild(element) {
        button = element;
      },
    },
    querySelector() {
      return hasCloudflareErrorUi ? {} : null;
    },
    getElementById() {
      return button;
    },
    createElement() {
      return {
        style: {},
        setAttribute() {},
        addEventListener() {},
      };
    },
    addEventListener() {},
  };

  class MutationObserver {
    observe() {}
    disconnect() {}
  }

  vm.runInNewContext(source, {
    document,
    MutationObserver,
    GM_registerMenuCommand() {},
    setTimeout,
  });

  return button !== null;
}

test("does not flag a healthy board post discussing the 502", () => {
  const post = [
    "Ještě k té 502 na kapybaře",
    "Browser Working, Cloudflare Working, Host Error",
    "Error code 502 Bad gateway",
  ].join(" ");

  assert.equal(
    scriptAddsButton({ title: "malovanky a mopedy - Kapybara", text: post }),
    false,
  );
});

test("detects a 502 reported by the document title", () => {
  assert.equal(
    scriptAddsButton({
      title: "kapybara.okoun.cz | 502: Bad gateway",
      text: "Bad gateway",
    }),
    true,
  );
});

test("detects Cloudflare error markup with a 502 message", () => {
  assert.equal(
    scriptAddsButton({
      title: "kapybara.okoun.cz",
      text: "Error code 502",
      hasCloudflareErrorUi: true,
    }),
    true,
  );
});
