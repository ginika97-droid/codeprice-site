const finalPrice = document.getElementById("finalPrice");
const savings = document.getElementById("savings");
const priceBreakdown = document.getElementById("priceBreakdown");
const currentPrice = document.getElementById("currentPrice");
const couponDetail = document.getElementById("couponDetail");
const discountLine = document.getElementById("discountLine");
const shippingLine = document.getElementById("shippingLine");
const shippingNote = document.getElementById("shippingNote");
const shippingDetail = document.getElementById("shippingDetail");
const message = document.getElementById("message");
const status = document.getElementById("status");
const announcement = document.getElementById("announcement");

const currencySymbols = {
  GBP: "£", EUR: "€", USD: "$", CAD: "$", AUD: "$", NZD: "$", SGD: "$", HKD: "$", MXN: "$",
  CHF: "Fr", SEK: "kr", NOK: "kr", DKK: "kr", ISK: "kr", PLN: "zł", JPY: "¥", CNY: "¥", INR: "₹",
  ARS: "$", CLP: "$", COP: "$", PEN: "S/", BRL: "R$", MYR: "RM", TWD: "NT$", KRW: "₩", THB: "฿",
  TRY: "₺", ZAR: "R", AED: "د.إ", SAR: "ر.س", ILS: "₪", BHD: "د.ب", KWD: "د.ك", QAR: "ر.ق",
  OMR: "ر.ع.", EGP: "E£", IDR: "Rp", VND: "₫", PHP: "₱", CZK: "Kč", HUF: "Ft", RON: "lei",
  BGN: "лв", UAH: "₴", NGN: "₦", PKR: "₨", BDT: "৳", KES: "KSh"
};
const checkPage = document.getElementById("checkPage");
const manualOffer = document.getElementById("manualOffer");
const manualDiscount = document.getElementById("manualDiscount");
const applyManualOffer = document.getElementById("applyManualOffer");
const copyCodeControl = document.getElementById("copyCodeControl");
const copyCodeButton = document.getElementById("copyCode");
const copyCodeFeedback = document.getElementById("copyCodeFeedback");
let currentScan = null;

function formatMoney(amount, currencyCode, fallbackSymbol = null) {
  if (currencyCode) {
    try {
      const parts = new Intl.NumberFormat(navigator.language, {
        style: "currency",
        currency: currencyCode,
        currencyDisplay: "symbol"
      }).formatToParts(amount);
      const symbol = currencySymbols[currencyCode] || fallbackSymbol;
      return parts.map(part => part.type === "currency" && symbol ? symbol : part.value).join("");
    } catch (_) { /* Fall back to the detected symbol for unknown currency codes. */ }
  }
  const number = new Intl.NumberFormat(navigator.language, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
  return fallbackSymbol ? `${fallbackSymbol}${number}` : number;
}

function rollCurrency(element, amount, prefix, animate, currencyCode = null, fallbackSymbol = null, emphasize = false) {
  const render = value => `${prefix}${formatMoney(value, currencyCode, fallbackSymbol)}`;
  if (!animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    element.textContent = render(amount);
    return;
  }

  element.classList.add("rolling");
  const startedAt = performance.now();
  const duration = 900;
  const startValue = amount + Math.max(amount, 10);
  function frame(now) {
    const progress = Math.min((now - startedAt) / duration, 1);
    const easedProgress = 1 - Math.pow(1 - progress, 4);
    const currentValue = startValue + (amount - startValue) * easedProgress;
    element.textContent = render(progress === 1 ? amount : currentValue);
    if (progress < 1) requestAnimationFrame(frame);
    else {
      element.classList.remove("rolling");
      if (emphasize) {
        element.classList.add("price-settled");
        setTimeout(() => element.classList.remove("price-settled"), 800);
      }
    }
  }
  requestAnimationFrame(frame);
}

async function analysePage(animateNumbers = false) {
  status.textContent = "SCANNING";
  status.dataset.state = "scanning";
  message.textContent = "Checking this page for the product price and advertised offer…";
  message.classList.remove("is-eligibility-alert", "is-price-note");
  announcement.textContent = "Checking this page for a product price and advertised offer.";
  finalPrice.textContent = "—";
  savings.classList.remove("is-saving", "is-no-saving");
  savings.textContent = "Scanning…";
  priceBreakdown.hidden = true;
  shippingLine.hidden = true;
  manualOffer.hidden = true;
  copyCodeControl.hidden = true;
  copyCodeButton.textContent = "COPY DISCOUNT CODE";
  copyCodeFeedback.textContent = "";
  checkPage.disabled = true;
  checkPage.textContent = "SCANNING PAGE…";

  try {
    const [tab] = await demoChrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error("No active tab is available.");
    const results = await demoChrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: scanProductPage
    });
    const data = results?.[0]?.result;
    currentScan = data || null;
    const foundPromoCode = typeof data?.copyCode === "string" ? data.copyCode.trim()
      : typeof data?.promoCode === "string" ? data.promoCode.trim() : "";
    copyCodeButton.dataset.code = foundPromoCode;
    copyCodeButton.textContent = foundPromoCode ? `COPY ${foundPromoCode}` : "COPY DISCOUNT CODE";
    copyCodeControl.hidden = !foundPromoCode;
    if (!data || data.finalPrice === null) {
      currentScan = null;
      copyCodeControl.hidden = true;
      manualOffer.hidden = true;
      finalPrice.textContent = "—";
      savings.classList.remove("is-saving", "is-no-saving");
      savings.textContent = "No product price found";
      message.textContent = "No product price found. Try a product page with a listed price.";
      announcement.textContent = "No product price found. Try a product page with a listed price.";
      status.textContent = "NO PRICE";
      status.dataset.state = "error";
      priceBreakdown.hidden = true;
      checkPage.textContent = "RE-SCAN PAGE ↻";
      return;
    }

    rollCurrency(finalPrice, data.finalPrice, "", animateNumbers, data.currencyCode, data.currency, true);
    manualDiscount.value = "";
    manualOffer.hidden = !((data.promoCode || data.copyCode) && !data.discountPercent && !data.discountAmount && !data.hasUnpricedOffer && !data.alreadyReduced);
    const hasDiscountInfo = Boolean(data.promoCode || data.copyCode || data.discountPercent || data.discountAmount || data.offerLabel);
    discountLine.hidden = !hasDiscountInfo;
    if (data.shippingOffer) {
      shippingLine.hidden = false;
      shippingNote.textContent = data.shippingOffer.eligibilityMessage || data.shippingOffer.label || "Confirm delivery eligibility at checkout.";
      shippingDetail.textContent = data.shippingOffer.saving !== null
        ? `Save ${formatMoney(data.shippingOffer.saving, data.shippingOffer.savingCurrencyCode || data.currencyCode, data.currency)} on shipping`
        : "FREE SHIPPING";
    } else {
      shippingLine.hidden = true;
      shippingNote.textContent = "Eligibility depends on the retailer’s terms";
      shippingDetail.textContent = "—";
    }
    if (hasDiscountInfo) {
      currentPrice.textContent = data.basePrice !== null
        ? formatMoney(data.basePrice, data.currencyCode, data.currency)
        : "Not detected";
      couponDetail.textContent = data.discountPercent
        ? `${data.discountPercent}% off · ${data.promoCode || (data.offerLabel ? "qualifying offer" : "offer")}`
        : data.discountAmount
          ? `${formatMoney(data.discountAmount, data.currencyCode, data.currency)} off${data.promoCode ? ` · ${data.promoCode}` : ""}`
          : data.offerLabel || `Code ${data.promoCode}`;
    } else {
      currentPrice.textContent = formatMoney(data.basePrice, data.currencyCode, data.currency);
    }
    priceBreakdown.hidden = !hasDiscountInfo && !data.shippingOffer;

    if (data.alreadyReduced) {
      savings.classList.remove("is-saving");
      savings.classList.add("is-no-saving");
      savings.textContent = `Already reduced ${formatMoney(data.alreadyReduced.saved, data.currencyCode, data.currency)}`;
    } else if (data.eligibilityMessage && !data.discountPercent && !data.discountAmount) {
      savings.classList.remove("is-saving");
      savings.classList.add("is-no-saving");
      savings.textContent = "No discount applied";
    } else if (data.basePrice !== null && data.finalPrice < data.basePrice) {
      const amountSaved = Math.round((data.basePrice - data.finalPrice) * 100) / 100;
      savings.classList.remove("is-no-saving");
      savings.classList.add("is-saving");
      rollCurrency(savings, amountSaved, data.eligibilityMessage ? "Potential saving " : "You save ", animateNumbers, data.currencyCode, data.currency);
    } else if (data.originalPrice !== null && data.finalPrice < data.originalPrice) {
      const amountSaved = Math.round((data.originalPrice - data.finalPrice) * 100) / 100;
      savings.classList.remove("is-no-saving");
      savings.classList.add("is-saving");
      rollCurrency(savings, amountSaved, "You save ", animateNumbers, data.currencyCode, data.currency);
    } else {
      savings.classList.remove("is-saving", "is-no-saving");
      savings.textContent = "Current product price";
    }

    if (data.alreadyReduced) {
      const previous = formatMoney(data.alreadyReduced.previousPrice, data.currencyCode, data.currency);
      const current = formatMoney(data.alreadyReduced.currentPrice, data.currencyCode, data.currency);
      message.textContent = `Whoops! This product page already shows a markdown: it was ${previous} and is now ${current}. CodePrice has not added another discount.`;
      message.classList.add("is-price-note");
      status.textContent = "ALREADY REDUCED";
      status.dataset.state = "confirmed";
    } else if (data.eligibilityMessage) {
      message.textContent = data.eligibilityMessage;
      message.classList.add("is-eligibility-alert");
      status.textContent = "CHECK OFFER";
      status.dataset.state = "estimate";
    } else if (data.hasUnpricedOffer) {
      if (data.offerLabel === "offer details need checking") {
        message.textContent = "The offer details aren't clear on this product page. Check the retailer's terms and final total at checkout.";
      } else {
        const readableOffer = data.offerLabel ? `“${data.offerLabel}”` : "This promotion";
        message.textContent = `${readableOffer} depends on basket contents or eligibility. Check the retailer's terms and final total at checkout.`;
      }
      status.textContent = "CHECK OFFER";
      status.dataset.state = "estimate";
    } else if (data.promoCode || data.discountPercent || data.discountAmount) {
      if (!data.discountPercent && !data.discountAmount && data.promoCode) {
        message.textContent = `Code ${data.promoCode} found, but its discount is not shown. Add the percentage above or confirm it at checkout.`;
        status.textContent = "CODE FOUND";
      } else {
        message.textContent = data.hasTermsToCheck
          ? "Estimate based on the advertised offer. Check its terms and confirm the total at checkout."
          : "Estimate based on the advertised offer. Confirm the total at checkout.";
        status.textContent = "ESTIMATE";
      }
      status.dataset.state = "estimate";
    } else if (data.shippingOffer && !data.discountPercent && !data.discountAmount && !data.promoCode) {
      message.textContent = "Free shipping is advertised. Any shipping saving depends on the retailer’s delivery terms and your basket.";
      status.textContent = "SHIPPING OFFER";
      status.dataset.state = "estimate";
    } else {
      message.textContent = !data.currencyCode
        ? "Price detected, but its currency is unclear. Confirm the total at checkout."
        : data.originalPrice !== null
          ? `Reduced from ${formatMoney(data.originalPrice, data.currencyCode, data.currency)}.`
          : "No discount detected. Showing the product page price.";
      status.textContent = "PRICE FOUND ✓";
      status.dataset.state = "confirmed";
    }
    checkPage.textContent = "RE-SCAN PAGE ↻";
    announcement.textContent = data.alreadyReduced
      ? `The product page already shows a reduced price. It was ${formatMoney(data.alreadyReduced.previousPrice, data.currencyCode, data.currency)} and is now ${formatMoney(data.alreadyReduced.currentPrice, data.currencyCode, data.currency)}. No additional discount was calculated.`
      : data.discountPercent || data.discountAmount
      ? `Estimated price ${formatMoney(data.finalPrice, data.currencyCode, data.currency)}. ${data.eligibilityMessage ? "Potential saving" : "You save"} ${formatMoney(data.basePrice - data.finalPrice, data.currencyCode, data.currency)}.`
      : `Product price ${formatMoney(data.finalPrice, data.currencyCode, data.currency)}.`;
  } catch (error) {
    finalPrice.textContent = "—";
    savings.classList.remove("is-saving", "is-no-saving");
    message.classList.remove("is-eligibility-alert", "is-price-note");
    savings.textContent = "";
    message.textContent = "Could not read prices on this page. Try a standard product page and scan again.";
    announcement.textContent = "Could not read prices on this page. Try a standard product page and scan again.";
    status.textContent = "ERROR";
    status.dataset.state = "error";
    priceBreakdown.hidden = true;
    copyCodeControl.hidden = true;
    manualOffer.hidden = true;
    checkPage.textContent = "TRY AGAIN ↻";
    console.error("codeprice scan failed:", error);
  } finally {
    checkPage.disabled = false;
  }
}

checkPage.addEventListener("click", () => analysePage(false));
// Only reveal the complete physical receipt once the live result, texture and typefaces are ready.
async function prepareReceipt(){
  const paper=new Image();paper.src="../../assets/receipt-paper-texture.png";
  await Promise.allSettled([analysePage(false),paper.decode(),document.fonts?.ready]);
  const token=new URLSearchParams(location.search).get("token");
  if(token&&parent!==window)parent.postMessage({type:"codeprice-receipt-ready",token},location.origin);
}
prepareReceipt();

applyManualOffer.addEventListener("click", () => {
  if (!(currentScan?.promoCode || currentScan?.copyCode)) return;
  const percent = Number(manualDiscount.value);
  if (!Number.isFinite(percent) || percent <= 0 || percent >= 100) {
    manualDiscount.focus();
    return;
  }
  const fractionDigits = currentScan.currencyCode
    ? new Intl.NumberFormat(navigator.language, { style: "currency", currency: currentScan.currencyCode }).resolvedOptions().maximumFractionDigits
    : 2;
  const factor = 10 ** fractionDigits;
  const amount = Math.round(currentScan.basePrice * (1 - percent / 100) * factor) / factor;
  const saved = Math.round((currentScan.basePrice - amount) * factor) / factor;
  currentScan.finalPrice = amount;
  currentScan.discountPercent = percent;
  rollCurrency(finalPrice, amount, "", false, currentScan.currencyCode, currentScan.currency, true);
  currentPrice.textContent = formatMoney(currentScan.basePrice, currentScan.currencyCode, currentScan.currency);
  couponDetail.textContent = `${percent}% off · ${currentScan.promoCode || currentScan.copyCode}`;
  priceBreakdown.hidden = false;
  manualOffer.hidden = true;
  savings.classList.add("is-saving");
  rollCurrency(savings, saved, "You save ", false, currentScan.currencyCode, currentScan.currency);
  message.textContent = "Estimate based on the percentage you entered. Confirm the code and final total at checkout.";
  announcement.textContent = `Estimated price ${formatMoney(amount, currentScan.currencyCode, currentScan.currency)}. You save ${formatMoney(saved, currentScan.currencyCode, currentScan.currency)}.`;
  status.textContent = "ESTIMATE";
  status.dataset.state = "estimate";
});

copyCodeButton.addEventListener("click", async () => {
  const code = copyCodeButton.dataset.code;
  if (!code) return;

  let copied = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(code);
      copied = true;
    }
  } catch (_) {
    // Fall back to the user-initiated copy command below.
  }

  if (!copied) {
    const field = document.createElement("textarea");
    field.value = code;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.left = "-9999px";
    document.body.appendChild(field);
    field.select();
    try {
      copied = document.execCommand("copy");
    } catch (_) {
      copied = false;
    }
    field.remove();
  }

  if (!copied) {
    copyCodeFeedback.textContent = "Copy failed. Please select the code.";
    announcement.textContent = "Could not copy the discount code.";
    return;
  }

  copyCodeButton.textContent = "COPIED";
  copyCodeFeedback.textContent = code + " copied";
  announcement.textContent = "Discount code " + code + " copied to clipboard.";
  window.setTimeout(() => {
    if (copyCodeButton.dataset.code === code) copyCodeButton.textContent = `COPY ${code}`;
  }, 1800);
});
