// ===== ตั้งค่า Blynk (แก้ที่ไฟล์นี้ไฟล์เดียว) =====
// ห้ามอัปโหลดไฟล์นี้ขึ้นที่สาธารณะ เช่น GitHub แบบ public
window.CONFIG = Object.freeze({
  BLYNK_SERVER: "https://sgp1.blynk.cloud/external/api",
  BLYNK_TOKEN: "-47yWtDexCyp5xS8LPXc8qCdGcXWGVoo",

  PINS: Object.freeze({
    HUMIDITY: "V0",
    TEMP: "V1",
    LED1: "V2",
    LED2: "V3",
    USER: "V4",
    PASSWORD: "V5",
  }),

  SESSION_MINUTES: 15,   // อายุ session / cookie
  REFRESH_MS: 2000,      // ดึงค่าเซนเซอร์ทุกกี่มิลลิวินาที
});
