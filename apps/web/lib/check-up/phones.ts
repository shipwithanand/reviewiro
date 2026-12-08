/** True when the page shows the phone number, in any common format or as a tel: link. */
export function phoneOnPage(html: string, phone: string): boolean {
  const want = digits(phone).slice(-10);
  if (want.length < 10) return false;
  // Every run of digits and phone punctuation, plus tel: links.
  const candidates = html.match(/(?:tel:)?\+?[\d(][\d\s().\- ]{8,20}\d/g) ?? [];
  return candidates.some((c) => digits(c).slice(-10) === want);
}

function digits(value: string): string {
  return value.replace(/\D/g, "");
}
