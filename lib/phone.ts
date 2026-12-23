/** Mirrors the server rule: Algerian mobiles (05, 06, 07) and landlines (02, 03, 04). */
export function isAlgerianPhone(raw: string): boolean {
  const digits = raw.replace(/[\s().-]/g, "").replace(/^(\+213|00213)0?/, "0")
  return /^(0[567]\d{8}|0[234]\d{7})$/.test(digits)
}

export const TRACK_PHONE_KEY = "ziri_track_phone"
