// ===== ฟังก์ชันกลาง: Blynk API, Session, แอนิเมชัน =====
(function () {
  "use strict";
  const C = window.CONFIG;
  const COOKIE = "cyber_sid";
  const KEY = "cyber_session";

  class AppError extends Error {
    constructor(code, detail = "") { super(code); this.code = code; this.detail = detail; }
  }

  // ---------- Blynk ----------
  async function request(path) {
    if (!C) throw new AppError("NO_CONFIG");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const url = `${C.BLYNK_SERVER}/${path.replace("?", `?token=${encodeURIComponent(C.BLYNK_TOKEN)}&`)}`;
      const res = await fetch(url, { cache: "no-store", signal: ctrl.signal });
      const text = await res.text();
      if (!res.ok) {
        // เก็บข้อความจริงจาก Blynk และ pin ที่เรียก (ไม่รวม token)
        let msg = text;
        try { msg = JSON.parse(text).error.message; } catch (_) {}
        const detail = `${path} → HTTP ${res.status}: ${String(msg).slice(0, 200)}`;
        throw new AppError(/token/i.test(msg) ? "BAD_TOKEN" : "API_ERROR", detail);
      }
      return text;
    } catch (e) {
      if (e instanceof AppError) throw e;
      throw new AppError(e.name === "AbortError" ? "TIMEOUT" : "NETWORK");
    } finally {
      clearTimeout(timer);
    }
  }

  // อ่านค่า 1 pin (คืนเป็นข้อความ)
  async function getPin(pin) {
    let v = (await request(`get?${pin}`)).trim();
    try {
      const j = JSON.parse(v);
      if (typeof j === "string") v = j;
      else if (Array.isArray(j)) v = String(j[0] ?? "");
    } catch (_) { /* เป็นข้อความธรรมดา */ }
    return v;
  }

  // อ่านหลาย pin ในครั้งเดียว
  async function getPins(pins) {
    const text = await request(`get?${pins.join("&")}`);
    let data;
    try { data = JSON.parse(text); } catch (_) { throw new AppError("API_ERROR"); }
    const out = {};
    for (const [k, v] of Object.entries(data)) out[k.toUpperCase()] = v;
    return out;
  }

  const setPin = (pin, value) => request(`update?${pin}=${encodeURIComponent(value)}`);
  const isOnline = async () => (await request("isHardwareConnected?")).trim() === "true";

  // ---------- Session + Cookie ----------
  const readCookie = () =>
    document.cookie.split("; ").find(c => c.startsWith(COOKIE + "="))?.split("=")[1];

  function createSession(user) {
    const id = Array.from(crypto.getRandomValues(new Uint8Array(16)),
      b => b.toString(16).padStart(2, "0")).join("");
    const maxAge = C.SESSION_MINUTES * 60;
    document.cookie = `${COOKIE}=${id}; Max-Age=${maxAge}; Path=/; SameSite=Strict`;
    if (readCookie() !== id) throw new AppError("COOKIE_BLOCKED");
    sessionStorage.setItem(KEY, JSON.stringify({ id, user, exp: Date.now() + maxAge * 1000 }));
  }

  // คืน { session } เมื่อใช้ได้ หรือ { error } เมื่อใช้ไม่ได้
  function checkSession() {
    let s = null;
    try { s = JSON.parse(sessionStorage.getItem(KEY)); } catch (_) {}
    if (!s) return { error: "NO_SESSION" };
    if (Date.now() >= s.exp) return { error: "SESSION_EXPIRED" };
    const c = readCookie();
    if (!c) return { error: "COOKIE_EXPIRED" };
    if (c !== s.id) return { error: "SESSION_INVALID" };
    return { session: s };
  }

  function destroySession() {
    sessionStorage.removeItem(KEY);
    document.cookie = `${COOKIE}=; Max-Age=0; Path=/; SameSite=Strict`;
  }

  // ---------- การเปลี่ยนหน้า ----------
  function go(url, effect = "slide-out") {
    document.body.classList.add(effect);
    setTimeout(() => location.replace(url), 600);
  }

  function kick(code, detail = "") {
    destroySession();
    go(`error.html?code=${encodeURIComponent(code)}&detail=${encodeURIComponent(detail)}`, "glitch-out");
  }

  // กลับมาหน้าเดิมจาก cache ของเบราว์เซอร์ ให้ล้างเอฟเฟกต์ค้าง
  window.addEventListener("pageshow", e => { if (e.persisted) location.reload(); });

  // ---------- ripple ทุกการกด ----------
  document.addEventListener("pointerdown", e => {
    const r = document.createElement("span");
    r.className = "ripple";
    r.style.left = e.clientX + "px";
    r.style.top = e.clientY + "px";
    document.body.appendChild(r);
    setTimeout(() => r.remove(), 650);
  });

  window.App = { AppError, getPin, getPins, setPin, isOnline,
    createSession, checkSession, destroySession, go, kick };
})();
