export const INDIA_DIAL_CODE = "+91";

export function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

export function localMobileDigits(value: string) {
  const digits = digitsOnly(value);
  if (digits.startsWith("91") && digits.length >= 12) {
    return digits.slice(-10);
  }
  if (digits.startsWith("0") && digits.length === 11) {
    return digits.slice(1);
  }
  return digits.slice(0, 10);
}

export function normalizeIndianMobile(value: string): string | null {
  const local = localMobileDigits(value);
  if (!/^[6-9]\d{9}$/.test(local)) {
    return null;
  }
  return `${INDIA_DIAL_CODE}${local}`;
}

export function formatIndianMobile(value: string) {
  const normalized = normalizeIndianMobile(value);
  if (!normalized) {
    return value;
  }
  return `${INDIA_DIAL_CODE} ${normalized.slice(3, 8)} ${normalized.slice(8)}`;
}
