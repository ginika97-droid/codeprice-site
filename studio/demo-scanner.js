/* Runs in the active product tab through chrome.scripting.executeScript. */
function scanProductPage() {
  const text = document.body?.innerText || "";
  const currencyDefinitions = {
    GBP: { symbol: "£", aliases: ["£", "GBP"] }, EUR: { symbol: "€", aliases: ["€", "EUR"] },
    USD: { symbol: "$", aliases: ["US$", "USD", "$"] }, CAD: { symbol: "CA$", aliases: ["CA$", "C$", "CAD"] },
    AUD: { symbol: "A$", aliases: ["AU$", "A$", "AUD"] }, NZD: { symbol: "NZ$", aliases: ["NZ$", "NZD"] },
    CHF: { symbol: "CHF", aliases: ["CHF"] }, SEK: { symbol: "kr", aliases: ["SEK", "kr"] },
    NOK: { symbol: "kr", aliases: ["NOK"] }, DKK: { symbol: "kr", aliases: ["DKK"] }, ISK: { symbol: "kr", aliases: ["ISK"] },
    PLN: { symbol: "zł", aliases: ["PLN", "zł"] }, JPY: { symbol: "¥", aliases: ["JPY", "¥"] },
    CNY: { symbol: "CN¥", aliases: ["CNY", "RMB", "CN¥"] }, INR: { symbol: "₹", aliases: ["INR", "₹"] },
    ARS: { symbol: "AR$", aliases: ["ARS", "AR$"] }, CLP: { symbol: "CLP$", aliases: ["CLP", "CLP$"] },
    COP: { symbol: "COL$", aliases: ["COP", "COL$"] }, PEN: { symbol: "S/", aliases: ["PEN", "S/"] },
    BRL: { symbol: "R$", aliases: ["BRL", "R$"] }, MXN: { symbol: "MX$", aliases: ["MXN", "MX$"] },
    SGD: { symbol: "S$", aliases: ["SGD", "S$"] }, HKD: { symbol: "HK$", aliases: ["HKD", "HK$"] },
    MYR: { symbol: "RM", aliases: ["MYR", "RM"] },
    TWD: { symbol: "NT$", aliases: ["TWD", "NT$"] }, KRW: { symbol: "₩", aliases: ["KRW", "₩"] },
    THB: { symbol: "฿", aliases: ["THB", "฿"] }, TRY: { symbol: "₺", aliases: ["TRY", "₺"] },
    ZAR: { symbol: "R", aliases: ["ZAR", "R"] }, AED: { symbol: "AED", aliases: ["AED", "د.إ"] },
    SAR: { symbol: "SAR", aliases: ["SAR", "ر.س"] }, ILS: { symbol: "₪", aliases: ["ILS", "₪"] },
    BHD: { symbol: "BHD", aliases: ["BHD"] }, KWD: { symbol: "KWD", aliases: ["KWD"] },
    QAR: { symbol: "QAR", aliases: ["QAR"] }, OMR: { symbol: "OMR", aliases: ["OMR"] }, EGP: { symbol: "E£", aliases: ["EGP", "E£"] },
    IDR: { symbol: "Rp", aliases: ["IDR", "Rp"] }, VND: { symbol: "₫", aliases: ["VND", "₫"] },
    PHP: { symbol: "₱", aliases: ["PHP", "₱"] }, CZK: { symbol: "Kč", aliases: ["CZK", "Kč"] },
    HUF: { symbol: "Ft", aliases: ["HUF", "Ft"] }, RON: { symbol: "lei", aliases: ["RON", "lei"] },
    BGN: { symbol: "лв", aliases: ["BGN", "лв"] }, UAH: { symbol: "₴", aliases: ["UAH", "₴"] },
    NGN: { symbol: "₦", aliases: ["NGN", "₦"] }, PKR: { symbol: "PKR", aliases: ["PKR"] },
    BDT: { symbol: "৳", aliases: ["BDT", "৳"] }, KES: { symbol: "KSh", aliases: ["KES", "KSh"] }
  };
  const codeForCode = code => {
    const normalized = String(code || "").trim().toUpperCase();
    return currencyDefinitions[normalized] ? normalized : null;
  };
  const currencyMeta = document.querySelector(
    'meta[property="product:price:currency"], meta[property="og:price:currency"], meta[itemprop="priceCurrency"]'
  );
  const pageCurrency = currencyMeta?.getAttribute("content") || currencyMeta?.textContent || "";
  const localeCurrency = (() => {
    const host = location.hostname.toLowerCase();
    const path = location.pathname.toLowerCase();
    if (host.endsWith(".co.za") || host.endsWith(".za")) return "ZAR";
    if (host.endsWith(".co.uk") || /\/(?:en[-_]gb|gb)(?:\/|$)/.test(path)) return "GBP";
    if (host.endsWith(".ca") || /\/(?:en[-_]ca|fr[-_]ca)(?:\/|$)/.test(path)) return "CAD";
    if (host.endsWith(".com.au")) return "AUD";
    if (host.endsWith(".co.nz") || host.endsWith(".nz")) return "NZD";
    if (host.endsWith(".ie")) return "EUR";
    return null;
  })();
  const pageCurrencyCode = codeForCode(pageCurrency) || localeCurrency;
  const codes = Object.keys(currencyDefinitions);
  const aliases = [...new Set(Object.values(currencyDefinitions).flatMap(definition => definition.aliases))]
    .filter(alias => alias.toLowerCase() !== "r" || pageCurrencyCode === "ZAR")
    .sort((a, b) => b.length - a.length);
  const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const tokenPattern = aliases.map(alias => /^[a-z]+$/i.test(alias)
    ? `(?<![A-Za-z])${escapeRegex(alias)}(?![A-Za-z])`
    : escapeRegex(alias)).join("|");
  const currencyPattern = new RegExp(`((?:${tokenPattern}))\\s*(\\d[\\d.,]*)|(\\d[\\d.,]*)\\s*((?:${tokenPattern}))(?![A-Za-z])`, "gi");
  const currencyForCode = code => {
    const normalized = codeForCode(code);
    return normalized ? currencyDefinitions[normalized].symbol : null;
  };
  const codeForToken = (token, preferredCode = null) => {
    const value = String(token || "").trim();
    const upper = value.toUpperCase();
    if (currencyDefinitions[upper]?.aliases.includes(value) || currencyDefinitions[upper]) return upper;
    const preferred = codeForCode(preferredCode);
    if (value === "$" && ["USD", "CAD", "AUD", "NZD", "SGD", "HKD", "MXN"].includes(preferred)) return preferred;
    if (value === "¥" && ["JPY", "CNY"].includes(preferred)) return preferred;
    if (value.toLowerCase() === "kr" && ["SEK", "NOK", "DKK", "ISK"].includes(preferred)) return preferred;
    if (value.toLowerCase() === "r") return preferred === "ZAR" ? "ZAR" : null;
    if (value.toLowerCase() === "rs" && ["INR", "PKR"].includes(preferred)) return preferred;
    const matches = codes.filter(code => currencyDefinitions[code].aliases.some(alias => alias.toLowerCase() === value.toLowerCase()));
    if (matches.length === 1) return matches[0];
    if (value === "$") return "USD";
    if (value === "¥") return "JPY";
    if (value.toLowerCase() === "kr") return "SEK";
    return null;
  };
  const currencyForToken = (token, preferredCode = null) => currencyForCode(codeForToken(token, preferredCode));
  const parsePrice = value => {
    let cleaned = String(value ?? "").replace(/[^\d.,]/g, "");
    if (!cleaned) return null;
    const lastComma = cleaned.lastIndexOf(",");
    const lastDot = cleaned.lastIndexOf(".");
    if (lastComma >= 0 && lastDot >= 0) {
      const decimalIsComma = lastComma > lastDot;
      cleaned = decimalIsComma
        ? cleaned.replace(/\./g, "").replace(",", ".")
        : cleaned.replace(/,/g, "");
    } else if (lastComma >= 0) {
      const decimals = cleaned.length - lastComma - 1;
      cleaned = decimals === 3 ? cleaned.replace(/,/g, "") : cleaned.replace(",", ".");
    } else if (lastDot >= 0 && cleaned.length - lastDot - 1 === 3) {
      cleaned = cleaned.replace(/\./g, "");
    }
  const number = Number(cleaned);
    return Number.isFinite(number) && number > 0 ? number : null;
  };

  const roundMoney = (amount, currencyCode) => {
    let fractionDigits = 2;
    if (currencyCode) {
      try {
        fractionDigits = new Intl.NumberFormat("en", { style: "currency", currency: currencyCode })
          .resolvedOptions().maximumFractionDigits;
      } catch (_) { /* Keep the standard two-decimal fallback. */ }
    }
    const factor = 10 ** fractionDigits;
    return Math.round((amount + Number.EPSILON) * factor) / factor;
  };

  const formatCurrencyForMessage = (amount, currencyCode) => {
    if (currencyCode) {
      try { return new Intl.NumberFormat(undefined, { style: "currency", currency: currencyCode }).format(amount); }
      catch (_) { /* Use a plain number if the page's currency is not supported. */ }
    }
    return `${amount.toFixed(2)}${currencyForCode(currencyCode) ? ` ${currencyForCode(currencyCode)}` : ""}`;
  };

  const metaPrices = [];
  for (const element of document.querySelectorAll(
    'meta[property="product:price:amount"], meta[property="og:price:amount"], meta[itemprop="price"], [itemprop="price"]'
  )) {
    const raw = element.getAttribute("content") || element.getAttribute("value") || element.textContent;
    const price = parsePrice(raw);
    if (price !== null) {
      const currency = element.getAttribute("data-currency") || pageCurrency || pageCurrencyCode;
      const currencyCode = codeForCode(currency);
      metaPrices.push({ price, currencyCode, currency: currencyForCode(currencyCode), score: 1100 });
    }
  }

  const structuredPrices = [];
  const visitJson = node => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      node.forEach(visitJson);
      return;
    }

    const types = Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]];
    if (types.some(type => String(type).toLowerCase() === "product")) {
      const offers = Array.isArray(node.offers) ? node.offers : [node.offers];
      for (const offer of offers) {
        if (!offer) continue;
        const value = offer.price ?? offer.lowPrice ?? offer.priceSpecification?.price;
        const price = parsePrice(value);
        if (price !== null) {
          const currencyCode = codeForCode(offer.priceCurrency || pageCurrency || pageCurrencyCode);
          structuredPrices.push({ price, currencyCode, currency: currencyForCode(currencyCode), score: 1000 });
        }
      }
    }
    Object.values(node).forEach(visitJson);
  };

  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    try { visitJson(JSON.parse(script.textContent)); } catch (_) { /* Ignore malformed product metadata. */ }
  }

  const domPrices = [];
  const struckPrices = [];
  const headingElement = document.querySelector("h1");
  const headingText = headingElement?.textContent?.trim() || "";
  const headingRect = headingElement?.getBoundingClientRect();
  const distanceFromHeading = rect => headingRect
    ? Math.hypot((rect.left + rect.width / 2) - (headingRect.left + headingRect.width / 2), (rect.top + rect.height / 2) - (headingRect.top + headingRect.height / 2))
    : Number.MAX_SAFE_INTEGER;
  const priceElements = document.querySelectorAll(
    '[itemprop="price"], [data-testid*="price" i], [data-qa*="price" i], [class*="price" i], s, del'
  );
  for (const element of [...priceElements].slice(0, 1500)) {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    if (!rect.width || !rect.height || style.display === "none" || style.visibility === "hidden") continue;

    const content = (element.getAttribute("content") || element.textContent || "").trim();
    if (!content || content.length > 100) continue;
    const matches = [...content.matchAll(currencyPattern)];
    const itemPrice = parsePrice(element.getAttribute("content") || "");
    if (itemPrice !== null && !matches.length) matches.push([String(itemPrice), "", String(itemPrice)]);
    if (!matches.length || matches.length > 1) continue;

    const classText = `${element.className || ""} ${element.getAttribute("data-testid") || ""} ${element.getAttribute("data-qa") || ""}`.toLowerCase();
    const nearbyText = [element.parentElement?.innerText, element.parentElement?.parentElement?.innerText]
      .filter(Boolean).join(" ").slice(0, 500).toLowerCase();
    if (element.closest('header, nav, footer, [role="banner"], [role="dialog"], [class*="recommend" i], [class*="related" i], [class*="similar" i], [class*="recently-viewed" i]')) continue;
    const paymentElement = element.closest('[class*="installment" i], [class*="instalment" i], [class*="monthly-payment" i], [class*="payment-plan" i], [data-testid*="payment" i]');
    const unitPriceElement = /unit[- ]?price|price[- ]?per|per[- ]?unit/.test(classText);
    const multiBuyElement = element.closest('[class*="clubcard" i], [class*="multibuy" i], [class*="multi-buy" i]');
    if (paymentElement || unitPriceElement || multiBuyElement
      || /(?:installments?|instalments?|monthly payment|\bper\s+(?:kg|100\s*g|lit(?:re|er)|1\s*l)\b)/i.test(`${classText} ${content}`)) continue;
    const isStruck = element.matches("s, del")
      || style.textDecorationLine?.includes("line-through")
      || /old|was|original|strike|rrp/.test(classText);
    const score = element.hasAttribute("itemprop") ? 900
      : /data-testid|data-qa/.test(classText) ? 700
      : /price/.test(classText) ? 500 : 300;

    for (const match of matches) {
      const price = parsePrice(match[2] || match[3]);
      if (price === null) continue;
      const detectedToken = match[1] || match[4];
      const candidate = {
        price,
        currencyCode: codeForToken(detectedToken, pageCurrencyCode) || pageCurrencyCode,
        currency: currencyForToken(detectedToken, pageCurrencyCode) || currencyForCode(pageCurrencyCode),
        score,
        headingDistance: distanceFromHeading(rect),
        context: nearbyText
      };
      (isStruck ? struckPrices : domPrices).push(candidate);
    }
  }

  const headingIndex = headingText ? text.indexOf(headingText) : -1;
  const priceContext = headingIndex >= 0
    ? text.slice(headingIndex, headingIndex + headingText.length + 1400)
    : "";
  const productContext = headingIndex >= 0
    ? text.slice(headingIndex, headingIndex + headingText.length + 2200)
    : "";
  const nearbyPromoContext = headingIndex >= 0
    ? text.slice(Math.max(0, headingIndex - 1500), Math.min(text.length, headingIndex + headingText.length + 250))
    : "";
  // Pick an actual visible product-price element, prioritising retailer price
  // selectors and proximity to the product heading. Do not use arbitrary
  // currency amounts from page text (installments, shipping and promotions).
  const visiblePrices = domPrices.sort((a, b) => b.score - a.score || a.headingDistance - b.headingDistance);
  const base = visiblePrices[0] || structuredPrices[0] || metaPrices[0] || null;
  if (!base) {
    return {
      basePrice: null, finalPrice: null, originalPrice: null, currency: currencyForCode(pageCurrencyCode), currencyCode: pageCurrencyCode,
      promoCode: null, discountPercent: null, hasTermsToCheck: false
    };
  }

  const oldPricePattern = new RegExp(`\\b(was|reduced\\s+from|previously|original(?:ly)?(?:\\s+price)?|previous\\s+price|regular\\s+price|list\\s+price|rrp)\\s*:?\\s*(?:(${tokenPattern})\\s*)?(\\d[\\d.,]*)`, "gi");
  const explicitOldPrices = [...priceContext.matchAll(oldPricePattern)].map(match => ({
    price: parsePrice(match[3]),
    currencyCode: codeForToken(match[2], pageCurrencyCode) || base.currencyCode,
    priority: /^(?:was|reduced)/i.test(match[1]) ? 0 : 1
  })).filter(item => item.price > base.price && (!item.currencyCode || !base.currencyCode || item.currencyCode === base.currencyCode));
  const nearbyStruckPrices = struckPrices.filter(item => item.price > base.price
    && (!item.currencyCode || !base.currencyCode || item.currencyCode === base.currencyCode)
    && (!headingElement || item.headingDistance < 1000));
  explicitOldPrices.sort((a, b) => a.priority - b.priority);
  const originalPrice = explicitOldPrices[0]?.price
    ?? (nearbyStruckPrices.length ? Math.min(...nearbyStruckPrices.map(item => item.price)) : null);
  const alreadyReduced = originalPrice !== null && originalPrice > base.price
    ? { previousPrice: originalPrice, currentPrice: base.price, saved: roundMoney(originalPrice - base.price, base.currencyCode) }
    : null;

  // Only read offers near this product. A banner elsewhere on the page may be
  // for another product, category, or basket and must not change this price.
  // Remove only standalone delivery clauses and explicit unrestricted-spend wording.
  const offerText = productContext.replace(/\bno\s+exclusions?\s+apply\b/gi, " ").replace(/\bno\s+minimum\s+spend(?:\s+or\s+exclusions)?\b/gi, " ")
    .replace(/\b(?:free|complimentary)\s+(?:UK\s+)?(?:standard\s+)?(?:shipping|delivery|postage)\s+(?:(?:on|for)\s+)?orders?\s+(?:over|above)\s+(?:£|€|\$)\s*\d+(?:[.,]\d{2})?\b/gi, " ");
  // Only treat an explicit price phrase as the post-code price. A bare amount
  // beside “with code” can be an instalment, shipping fee, or unrelated page
  // value and must not replace the product price.
  const promoPriceMatch = offerText.match(new RegExp(`\\b(?:(?:new|sale|discounted|offer)\\s+)?price\\s*(?:is|of|:)?\\s*(${tokenPattern})\\s*(\\d+(?:[.,]\\d{1,2})?)\\s+(?:with|using)\\s+(?:code\\s+)?([A-Z0-9_-]+)`, "i"));
  const percentFirstMatch = offerText.match(/(?:extra\s*)?(\d+(?:[.,]\d+)?)\s*%\s*(?:off|discount)\b[^\n.!?;|]{0,100}?(?:\b(?:with|using|use|enter)\s+(?:the\s+)?(?:(?:promo|discount)\s+)?(?:code\s*[:#]?\s*)?|\b(?:promo\s+)?code\s*[:#]?\s*)([A-Z0-9][A-Z0-9_-]{2,})\b/i);
  const savingsVerbMatch = offerText.match(/\b(?:save|take|get|enjoy)\s+(\d+(?:[.,]\d+)?)\s*%\s*(?:on\s+(?:this\s+(?:item|product)|your\s+order|everything)\s*)?(?:with|using)\s+(?:promo\s+|discount\s+)?code\s*[:#]?\s*([A-Z0-9][A-Z0-9_-]{2,})\b/i);
  const codeFirstMatch = offerText.match(/\b(?:with|using|use|enter)\s+(?:the\s+)?(?:code|promo code)\s*:?\s*([A-Z0-9_-]+)[^.\n]{0,120}?(\d+(?:[.,]\d+)?)\s*%\s*(?:off|discount)/i);
  const generalPercentMatch = offerText.match(/\b(?:(?:save|take|extra|enjoy)\s*(\d+(?:[.,]\d+)?)\s*%|(\d+(?:[.,]\d+)?)\s*%\s*(?:off|discount|savings?|today|on\s+your\s+order|at\s+checkout)\b)/i);
  const fixedAmountBeforeMatch = offerText.match(new RegExp(`(${tokenPattern})\\s*(\\d[\\d.,]*)\\s*(?:off|discount)(?:[^.\\n]{0,100}?\\b(?:with|using|use|enter)\\s+(?:the\\s+)?(?:code|promo code)\\s*:?\\s*([A-Z0-9_-]+))?`, "i"));
  const fixedAmountCodeFirstMatch = offerText.match(new RegExp(`\\b(?:with|using|use|enter)\\s+(?:the\\s+)?(?:code|promo code)\\s*:?\\s*([A-Z0-9_-]+)[^.\\n]{0,100}?(${tokenPattern})\\s*(\\d[\\d.,]*)\\s*(?:off|discount)`, "i"));
  const upToMatch = offerText.match(/\bup\s+to\s+(\d+(?:[.,]\d+)?)\s*%\s*(?:off|discount)/i);
  const basketStartMatch = offerText.match(/\b(?:\d+\s+for\s+(?:£|€|\$|[A-Z]{3}\s*)?\s*\d[\d.,]*|buy\s+(?:\d+|one|two)\b|bogo\b|(?:second|2nd)\s+(?:item|piece)\s+(?:free|half\s+price)|spend\s+(?:£|€|\$)?\s*\d[\d.,]*\s+(?:get|save)\s+)/i);
  const basketOfferMatch = basketStartMatch
    ? [offerText.slice(basketStartMatch.index, offerText.indexOf("\n", basketStartMatch.index) < 0 ? undefined : offerText.indexOf("\n", basketStartMatch.index)).trim().replace(/\s+/g, " ").slice(0, 150)]
    : null;
  const thresholdOfferPattern = new RegExp(`(\\d{1,2}(?:[.,]\\d+)?)\\s*%\\s*(?:off|discount)\\b[^|;\\n]{0,55}?(?:(${tokenPattern})\\s*)?(\\d[\\d.,]*)\\s*\\+`, "gi");
  const readThresholdOffers = (context, isProductContext) => [...context.matchAll(thresholdOfferPattern)].map(match => ({
    percent: Number(match[1].replace(",", ".")),
    threshold: parsePrice(match[3]),
    currencyCode: codeForToken(match[2], pageCurrencyCode) || pageCurrencyCode,
    label: match[0].trim().replace(/\s+/g, " "),
    isProductContext
  })).filter(offer => offer.percent > 0 && offer.percent < 100 && offer.threshold !== null);
  const thresholdOffers = [...readThresholdOffers(productContext, true), ...readThresholdOffers(nearbyPromoContext, false)];
  const freeShippingMatch = text.match(/\b(?:free|complimentary)\s+(?:UK\s+)?(?:shipping|delivery|postage)\b[^.\n]{0,100}/i);
  const shippingThresholdMatch = freeShippingMatch?.[0].match(new RegExp(`(?:orders?|basket|spend|purchases?)?[^.\\n]{0,60}?(?:over|above|of|at least|from|minimum|\\+)\\s*(?:(${tokenPattern})\\s*)?(\\d[\\d.,]*)`, "i"))
    || text.match(new RegExp(`\\b(?:free\\s+(?:shipping|delivery|postage))[^.\\n]{0,80}?(?:over|above|orders?\\s+of|spend\\s+of)\\s*(?:(${tokenPattern})\\s*)?(\\d[\\d.,]*)`, "i"));
  const explicitShippingAmountMatch = text.match(new RegExp(`\\b(?:standard\\s+|express\\s+)?(?:shipping|delivery|postage)(?:\\s+(?:cost|fee|charge))?\\s*(?:is|of|:)?\\s*(${tokenPattern})\\s*(\\d[\\d.,]*)`, "i"))
    || text.match(new RegExp(`(${tokenPattern})\\s*(\\d[\\d.,]*)\\s*(?:standard\\s+|express\\s+)?(?:shipping|delivery|postage)\\b`, "i"));
  const shippingAmount = explicitShippingAmountMatch ? parsePrice(explicitShippingAmountMatch[2]) : null;
  const shippingAmountCurrency = explicitShippingAmountMatch ? codeForToken(explicitShippingAmountMatch[1], pageCurrencyCode) || pageCurrencyCode : null;
  const shippingThreshold = shippingThresholdMatch ? parsePrice(shippingThresholdMatch[2]) : null;
  const shippingThresholdCurrency = shippingThresholdMatch ? codeForToken(shippingThresholdMatch[1], pageCurrencyCode) || pageCurrencyCode : null;
  let shippingOffer = freeShippingMatch ? {
    label: freeShippingMatch[0].trim().replace(/\s+/g, " "),
    threshold: shippingThreshold,
    thresholdCurrencyCode: shippingThresholdCurrency,
    saving: shippingAmount,
    savingCurrencyCode: shippingAmountCurrency
  } : null;
  const eligibilityTermsMatch = offerText.match(new RegExp(`\\b(?:minimum\\s+spend|spend\\s+(?:${tokenPattern})?\\s*\\d[\\d.,]*|orders?\\s+(?:over|above)\\s+(?:${tokenPattern})?\\s*\\d[\\d.,]*|selected\\s+(?:items?|styles?|products?|lines?|brands?)|eligible\\s+(?:items?|products?|styles?)|new\\s+(?:customers?|here)|first\\s+(?:orders?|purchases?)|members?\\s+only|loyalty\\s+members?|app[- ]only|online[- ]only|sign\\s+in\\s+required|account\\s+holders?|email\\s+subscribers?|while\\s+stocks?\\s+last|excluding|excludes|exclusions?\\s+apply|not\\s+valid\\s+on|cannot\\s+be\\s+(?:combined|used\\s+with)|terms\\s+and\\s+conditions\\s+apply)[^\\n.]*`, "i"));
  const unclearOfferMatch = offerText.match(/\b(?:special|exclusive|personalized|personalised|member)\s+(?:offer|discount|savings?)\b|\b(?:offer|discount|coupon|promotion)\s+(?:(?:is|will\s+be)\s+)?(?:automatically\s+)?(?:applies?|applied|available|unlocked|revealed|calculated|confirmed|visible)\s+(?:at|during|on)\s+checkout\b|\b(?:discount|offer)\s+(?:details|amount)\s+(?:at|on)\s+checkout\b|\b(?:enter|apply|use)\s+(?:a\s+|the\s+|your\s+)?(?:discount|promo|promotion|coupon)(?:\s+code)?\b/i);
  const checkoutDeterminesDiscount = /\b(?:discount|offer|coupon|promotion)\s+(?:(?:is|will\s+be)\s+)?(?:automatically\s+)?(?:unlocked|revealed|calculated|confirmed)\s+(?:at|during|on)\s+checkout\b|\b(?:discount|offer)\s+(?:details|amount)\s+(?:at|on)\s+checkout\b/i.test(offerText);
  // Keep copyable codes local to this product. A code elsewhere on the page
  // may belong to a category banner or another item.
  const explicitCodeMatches = [...offerText.matchAll(/\b(?:promo\s+)?code\s*[:#-]?\s*([A-Z0-9][A-Z0-9_-]{2,})\b/gi)];
  const explicitPromoCodeMatch = explicitCodeMatches.find(match => {
    const codeIndex = match.index + match[0].lastIndexOf(match[1]);
    const nearby = offerText.slice(Math.max(0, codeIndex - 110), Math.min(offerText.length, codeIndex + match[1].length + 110));
    return /\b(?:\d+(?:[.,]\d+)?\s*%\s*(?:off|discount)|off|discount|offer|promotion|promo|coupon|deal|sale)\b/i.test(nearby);
  }) || null;
  const sitewideDiscountMatch = offerText.match(/\b(\d{1,2}(?:[.,]\d+)?)\s*%\s*(?:off|discount)\s*(?:sitewide|storewide|on\s+(?:everything|all\s+(?:products|items|orders))|across\s+(?:the\s+)?site)\b/i);

  let finalPrice = base.price;
  let promoCode = null;
  let discountPercent = null;
  let discountAmount = null;
  let offerLabel = null;
  if (percentFirstMatch) {
    discountPercent = Number(percentFirstMatch[1].replace(",", "."));
    promoCode = percentFirstMatch[2].toUpperCase();
  } else if (savingsVerbMatch) {
    discountPercent = Number(savingsVerbMatch[1].replace(",", "."));
    promoCode = savingsVerbMatch[2].toUpperCase();
  } else if (codeFirstMatch) {
    promoCode = codeFirstMatch[1].toUpperCase();
    discountPercent = Number(codeFirstMatch[2].replace(",", "."));
  }

  if ((!promoCode || !discountPercent) && fixedAmountCodeFirstMatch) {
    promoCode = fixedAmountCodeFirstMatch[1].toUpperCase();
    discountAmount = parsePrice(fixedAmountCodeFirstMatch[3]);
    if (!base.currencyCode) base.currencyCode = codeForToken(fixedAmountCodeFirstMatch[2], pageCurrencyCode);
    base.currency = currencyForCode(base.currencyCode);
  } else if (!discountPercent && fixedAmountBeforeMatch?.[3]) {
    discountAmount = parsePrice(fixedAmountBeforeMatch[2]);
    promoCode = fixedAmountBeforeMatch[3]?.toUpperCase() || null;
    if (!base.currencyCode) base.currencyCode = codeForToken(fixedAmountBeforeMatch[1], pageCurrencyCode);
    base.currency = currencyForCode(base.currencyCode);
  }

  if (!promoCode && explicitPromoCodeMatch) {
    // Report a code without inventing a discount amount.
    promoCode = explicitPromoCodeMatch[1].toUpperCase();
  }
  if (!discountPercent && !discountAmount && sitewideDiscountMatch) {
    offerLabel = `${sitewideDiscountMatch[1]}% off sitewide`;
  } else if (!discountPercent && !discountAmount && generalPercentMatch && !upToMatch && !offerLabel) {
    offerLabel = `${generalPercentMatch[1] || generalPercentMatch[2]}% off offer`;
  }
  if (!discountPercent && !discountAmount && !promoCode && unclearOfferMatch && !offerLabel) {
    offerLabel = "offer details need checking";
  }
  if (checkoutDeterminesDiscount && (discountPercent || discountAmount)) {
    discountPercent = null;
    discountAmount = null;
    offerLabel = "offer details need checking";
  }

  // Tiered order thresholds should use the strongest tier the item can meet.
  // If the item is below every tier, keep the offer visible but do not apply
  // any percentage to the item price.
  let eligibilityMessage = null;
  if (thresholdOffers.length) {
    const matchingCurrency = thresholdOffers.filter(offer => offer.currencyCode && base.currencyCode && offer.currencyCode === base.currencyCode);
    if (!base.currencyCode) {
      discountPercent = null;
      discountAmount = null;
      offerLabel = thresholdOffers[0].label;
      eligibilityMessage = "The product or offer currency is unclear. CodePrice did not compare the threshold or calculate a discount.";
    } else if (!matchingCurrency.length) {
      discountPercent = null;
      discountAmount = null;
      offerLabel = thresholdOffers[0].label;
      eligibilityMessage = "The offer threshold is shown in a different currency from this product. CodePrice did not compare the amounts or calculate a discount.";
    } else {
      const tiers = matchingCurrency.length ? matchingCurrency : thresholdOffers;
      const qualifyingTier = tiers.filter(offer => base.price >= offer.threshold).sort((a, b) => b.threshold - a.threshold)[0];
      if (qualifyingTier) {
        discountPercent = null;
        discountAmount = null;
        offerLabel = qualifyingTier.label;
        eligibilityMessage = `This item meets the listed ${qualifyingTier.percent}% off spend threshold, but the page does not confirm that the item is eligible. No discount was applied; check the offer terms at checkout.`;
      } else {
        const lowestTier = tiers.sort((a, b) => a.threshold - b.threshold)[0];
        const remainingSpend = roundMoney(lowestTier.threshold - base.price, base.currencyCode);
        discountPercent = null;
        discountAmount = null;
        offerLabel = lowestTier.label;
        eligibilityMessage = `The lowest listed discount starts at ${formatCurrencyForMessage(lowestTier.threshold, lowestTier.currencyCode || base.currencyCode)}. This item is ${formatCurrencyForMessage(base.price, base.currencyCode)}, so it does not qualify by itself. Your basket needs another ${formatCurrencyForMessage(remainingSpend, base.currencyCode)} to reach the minimum.`;
      }
    }
  }

  if (shippingOffer?.threshold !== null && shippingOffer?.threshold !== undefined && base.currencyCode && shippingOffer.thresholdCurrencyCode === base.currencyCode && base.price < shippingOffer.threshold) {
    const remainingSpend = roundMoney(shippingOffer.threshold - base.price, base.currencyCode);
    shippingOffer.eligibilityMessage = `Free shipping starts at ${formatCurrencyForMessage(shippingOffer.threshold, shippingOffer.thresholdCurrencyCode)}. This item is ${formatCurrencyForMessage(base.price, base.currencyCode)}; the basket needs another ${formatCurrencyForMessage(remainingSpend, base.currencyCode)} to reach the threshold.`;
    // A quoted delivery fee is not a current saving until the basket meets its
    // free-shipping threshold.
    shippingOffer.saving = null;
  }

  // Basket-dependent mechanics cannot be converted into a per-item estimate safely.
  if (basketOfferMatch) {
    discountPercent = null;
    discountAmount = null;
    offerLabel = basketOfferMatch[0].trim();
    eligibilityMessage = "This multi-buy offer applies only when you add the required quantity. CodePrice has not treated it as a single-item saving.";
  } else if (eligibilityTermsMatch && (discountPercent || discountAmount)
    && (!thresholdOffers.length || /selected|eligible|new (?:customers?|here)|first orders?|members? only|loyalty members?|app[- ]only|online[- ]only|sign in|required|account holders?|email subscribers?|excluding|excludes|not valid|cannot be/i.test(eligibilityTermsMatch[0]))) {
    const newCustomerOffer = /new\s+(?:customers?|here)/i.test(eligibilityTermsMatch[0]);
    if (newCustomerOffer) {
      // Account eligibility cannot be verified from the page, but the stated
      // percentage is still useful as a clearly conditional estimate.
      const conditionalPrice = discountPercent
        ? roundMoney(base.price * (1 - discountPercent / 100), base.currencyCode)
        : Math.max(0, roundMoney(base.price - discountAmount, base.currencyCode));
      const offerDescription = discountPercent ? `${discountPercent}% off` : `${formatCurrencyForMessage(discountAmount, base.currencyCode)} off`;
      eligibilityMessage = `${offerDescription}${promoCode ? ` with code ${promoCode}` : ""} is advertised for new customers. Estimated price: ${formatCurrencyForMessage(conditionalPrice, base.currencyCode)} if your account qualifies; CodePrice cannot verify account eligibility.`;
    } else {
      // A product-page scan cannot verify eligible products, memberships, or
      // other retailer-specific restrictions, so do not apply those offers.
      discountPercent = null;
      discountAmount = null;
      offerLabel = "offer terms need checking";
      eligibilityMessage = /selected|eligible|excluding|excludes|not valid/i.test(eligibilityTermsMatch[0])
        ? "The retailer limits this offer to eligible items. This page does not confirm whether this product is included, so no discount was applied."
        : "The offer has eligibility terms, but this page does not confirm whether this product qualifies. Check the retailer's terms before relying on the estimate.";
    }
  }

  if (alreadyReduced) {
    // Show the retailer's visible markdown as-is; don't stack another estimate
    // on top of a price that is already reduced on the page.
    discountPercent = null;
    discountAmount = null;
    finalPrice = base.price;
    offerLabel = promoCode ? `Code ${promoCode} found · not stacked` : "Already reduced on product page";
    eligibilityMessage = null;
  } else if (discountPercent > 0 && discountPercent < 100 && !upToMatch) {
    finalPrice = roundMoney(base.price * (1 - discountPercent / 100), base.currencyCode);
  } else if (discountAmount > 0) {
    finalPrice = Math.max(0, roundMoney(base.price - discountAmount, base.currencyCode));
  } else {
    discountPercent = null;
    if (promoPriceMatch && !eligibilityMessage && !eligibilityTermsMatch && !basketOfferMatch) {
      const explicitPrice = parsePrice(promoPriceMatch[2]);
      if (explicitPrice !== null) {
        finalPrice = roundMoney(explicitPrice, base.currencyCode);
        promoCode = promoCode || promoPriceMatch[3].toUpperCase();
      }
    }
    if (upToMatch) offerLabel = `up to ${upToMatch[1]}% off`;
    else if (basketOfferMatch) offerLabel = basketOfferMatch[0].trim();
  }

  const codeIndex = promoCode ? offerText.indexOf(promoCode) : -1;
  const offerIndex = sitewideDiscountMatch ? sitewideDiscountMatch.index : codeIndex;
  const offerContext = offerIndex >= 0
    ? offerText.slice(Math.max(0, offerIndex - 180), offerIndex + 220)
    : offerText;
  const hasTermsToCheck = /minimum spend|orders? over|selected items|selected styles|selected lines|eligible items|new customers?|new here|first orders?|members only|app-only|online-only|excluding|excludes|up to|cannot be combined|cannot be used with|not valid with|terms and conditions apply/i.test(offerContext);

  return {
    basePrice: base.price,
    finalPrice,
    originalPrice,
    alreadyReduced,
    currency: base.currency || currencyForCode(base.currencyCode),
    currencyCode: base.currencyCode || null,
    promoCode,
    copyCode: (promoCode || explicitPromoCodeMatch?.[1] || null)?.toUpperCase() || null,
    discountPercent,
    discountAmount,
    offerLabel,
    eligibilityMessage,
    hasUnpricedOffer: Boolean(offerLabel && !discountPercent && !discountAmount),
    hasTermsToCheck: hasTermsToCheck || thresholdOffers.length > 0 || Boolean(eligibilityTermsMatch),
    shippingOffer
  };
}
