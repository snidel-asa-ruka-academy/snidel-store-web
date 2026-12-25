"use client";

const ALLOWED_SEPAY_HOSTNAMES = new Set(["pay.sepay.vn", "pay-sandbox.sepay.vn"]);

function assertValidSepayCheckoutUrl(checkoutUrl: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(checkoutUrl);
  } catch {
    return null;
  }

  const hostname = parsed.hostname.toLowerCase();
  const isAllowedHost =
    ALLOWED_SEPAY_HOSTNAMES.has(hostname) || hostname.endsWith(".sepay.vn");

  if (parsed.protocol !== "https:" || !isAllowedHost) {
    return null;
  }

  return parsed.toString();
}

export function submitSepayCheckoutForm(
  checkoutUrl: string,
  formFields: Record<string, string>,
): boolean {
  const safeCheckoutUrl = assertValidSepayCheckoutUrl(checkoutUrl);
  if (!safeCheckoutUrl || typeof document === "undefined") {
    return false;
  }

  const form = document.createElement("form");
  form.method = "POST";
  form.action = safeCheckoutUrl;
  form.target = "_blank";
  form.style.display = "none";

  for (const [key, value] of Object.entries(formFields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = key;
    input.value = value;
    form.appendChild(input);
  }

  document.body.appendChild(form);
  form.submit();
  form.remove();
  return true;
}
