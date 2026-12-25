/**
 * Keeps the whole Setup app on the device, so that it opens without a connection.
 *
 * static_site.py fills in the version and the files. A new version is loaded next to the one
 * in use, completely or not at all, and only takes over when the page asks for it, or once
 * the app was closed. Saved setups are not here but in localStorage: this never touches them.
 */
const VERSION = "38bc9534";
const FILES = {
  "assets/barlow-semi-condensed-latin-400-normal-DlzeKIMS.woff2": "sha256-0Dp6X2t0U0yAaZKJ1PZJX9sJp1lndKTt55Ep0vi7Z7E=",
  "assets/barlow-semi-condensed-latin-500-normal-G0uxJNrM.woff2": "sha256-DXUTeV6vj9q380AUSEG9LZ+sfZMDwDqmtSWiyQjps3E=",
  "assets/barlow-semi-condensed-latin-600-normal-BkLiAYu4.woff2": "sha256-8VhBfpIHtTYvm3Gi/nec5buDatly84RFwxY6850smY0=",
  "assets/barlow-semi-condensed-latin-700-normal-BpqDG8I9.woff2": "sha256-+5WMjCCgVVKsioXZJdlgKNUlZXkmUOlBpf6Wtpl6pcs=",
  "assets/barlow-semi-condensed-latin-ext-400-normal-BDztQS4c.woff2": "sha256-oROYvHypw5ujj8wk2E3cIzoo11HX4l614n2g2ciuGi0=",
  "assets/barlow-semi-condensed-latin-ext-500-normal-BXdp1BvY.woff2": "sha256-XgfH1iG7V74TJQ0SyMe6cbhMb3GtIIC8LunT3VM7NXk=",
  "assets/barlow-semi-condensed-latin-ext-600-normal-BkQ9hN72.woff2": "sha256-WljGyYh8cwY5kXbpa96wwsOyk1pD+J4lrE40KwNjGEM=",
  "assets/barlow-semi-condensed-latin-ext-700-normal-BhgEo64M.woff2": "sha256-EJtzx3LMeYQipoefMslq1kbLZfXCEZM8sF9gxPwqtUA=",
  "assets/setup-Cbd-w1WQ.js": "sha256-1fvU5OxeWH1130NBpQNiiCuXZiB9FisFOF4ea8BEs90=",
  "assets/setup-D2ffChWk.css": "sha256-xH3vTMkR+DmcY4DZ+BDVApRSSkyZyGuC21UjNPvl1VI=",
  "config.json": "sha256-vFk0U5PNNhFb07DqJHZ6TMNkU9i2K7QHr8I6gQPBgBI=",
  "icons/apple-180.png": "sha256-E+PetJCTREEGNDhF3EfOB3vh5wRw2QCit5ro+Dtd+zo=",
  "icons/tenths-192.png": "sha256-bpRogApZYIlkI7kpQzva16sYx6JiuRIJ89/xrO7p9Rw=",
  "icons/tenths-512.png": "sha256-Om9zUpJGv2ISDY8yJjVwRwQWHm8OswCI+bYfhmdOlwk=",
  "icons/tenths-maskable-192.png": "sha256-kPSqEN0oue/Hp1l2qC0hza6N2aDxEBlxQY4OnGiwAps=",
  "icons/tenths-maskable-512.png": "sha256-fC73W3AW1UtrfgWd/aqNFelhtS+lRKKN14r99ADhrk8=",
  "./": "sha256-wl6y4w20VIE60w1LejnKmEOC7r6XZmlzTdem5AnOstA=",
  "licenses.txt": "sha256-fTEQ06tKCTuscW75VG6nytnzkYCDeKhJsLrKuktA29U=",
  "manifest.json": "sha256-ym321dhfjjVj4AcmY+hfCGqNVMAUVUJbv9ze9l0o1Jc=",
  "tenths.svg": "sha256-/Qg/CQrNU56VzlzjddinezGJ1kf6Ej67Ia9pK0w2i10="
}; // file -> what it must contain, as a hash

const { scope } = registration;
/** Other apps at the same address have caches too. */
const OURS = `tenths ${scope} `;
const CACHE = OURS + VERSION;

async function load() {
  const cache = await caches.open(CACHE);
  try {
    await Promise.all(Object.entries(FILES).map(async ([file, integrity]) => {
      const address = new URL(file, scope).href;
      // While a new version is being published, some files are still the old ones: that fails.
      const answer = await fetch(address, { cache: "reload", integrity });
      if (!answer.ok) throw new Error(`${file}: ${answer.status}`);
      await cache.put(address, answer);
    }));
  } catch (error) {
    await caches.delete(CACHE);
    throw error; // the browser tries again later
  }
}

async function takeOver() {
  const old = (await caches.keys()).filter((name) => name.startsWith(OURS) && name !== CACHE);
  await Promise.all(old.map((name) => caches.delete(name)));
  await clients.claim();
}

async function answer(request) {
  const { origin, pathname } = new URL(request.url);
  const address = `${origin}${pathname}`.replace(/\/index\.html$/, "/");
  return (await (await caches.open(CACHE)).match(address, { ignoreVary: true })) ?? fetch(request);
}

addEventListener("install", (event) => event.waitUntil(load()));
addEventListener("activate", (event) => event.waitUntil(takeOver()));
addEventListener("message", ({ data }) => data === "take over" && skipWaiting());
addEventListener("fetch", (event) => {
  // The weather is from another address, and always new.
  if (event.request.method === "GET" && event.request.url.startsWith(scope)) event.respondWith(answer(event.request));
});
