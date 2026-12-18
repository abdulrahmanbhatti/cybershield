"""Heuristic URL risk analysis.

IMPORTANT: this only inspects the text of the URL. It never fetches,
opens or resolves the URL, so analysing a malicious link is safe.
"""
import ipaddress
import re
from urllib.parse import unquote, urlparse

SUSPICIOUS_TLDS = {"zip", "mov", "xyz", "top", "click", "link", "gq", "tk", "ml", "cf", "work", "rest"}
SHORTENERS = {"bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "rb.gy", "cutt.ly"}
# Words attackers put in fake login/verification pages.
BAIT_WORDS = ("login", "signin", "verify", "verification", "secure", "account",
              "update", "confirm", "bank", "wallet", "password", "free",
              "prize", "winner", "bonus", "urgent", "suspended", "unlock")
BRAND_WORDS = ("paypal", "google", "microsoft", "apple", "amazon", "facebook",
               "instagram", "whatsapp", "netflix", "bank", "easypaisa", "jazzcash")


def _is_ip(host):
    try:
        ipaddress.ip_address(host)
        return True
    except ValueError:
        return False


def analyze_url(raw_url):
    """Return {url, risk_level, risk_score, reasons, recommendations}.

    Raises ValueError for input that is not a plausible URL.
    """
    if not isinstance(raw_url, str) or not raw_url.strip():
        raise ValueError("A URL is required.")
    url = raw_url.strip()
    if len(url) > 2048:
        raise ValueError("URL is too long.")
    if any(ch.isspace() for ch in url):
        raise ValueError("URL must not contain spaces.")

    # Allow users to paste "example.com/path" without a scheme.
    candidate = url if re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*://", url) else "https://" + url
    parsed = urlparse(candidate)
    host = (parsed.hostname or "").lower()

    if not host or ("." not in host and host != "localhost" and not _is_ip(host)):
        raise ValueError("That does not look like a valid URL.")
    if parsed.scheme not in {"http", "https"}:
        raise ValueError("Only http and https URLs can be analysed.")

    reasons = []
    score = 0

    def flag(points, reason):
        nonlocal score
        score += points
        reasons.append(reason)

    if parsed.scheme == "http":
        flag(20, "Uses http instead of https, so data is not encrypted in transit.")
    if _is_ip(host):
        flag(25, "Host is a raw IP address instead of a domain name.")
    if "@" in parsed.netloc:
        flag(25, "URL contains '@', which can hide the real destination.")
    if "xn--" in host:
        flag(20, "Domain uses punycode (xn--), which can imitate a real brand name.")
    if host in SHORTENERS:
        flag(20, "URL shortener hides the final destination.")
    tld = host.rsplit(".", 1)[-1] if "." in host else ""
    if tld in SUSPICIOUS_TLDS:
        flag(15, f"Top-level domain '.{tld}' is frequently abused for phishing.")
    subdomains = host.split(".")[:-2] if host.count(".") >= 2 else []
    if len(subdomains) >= 3:
        flag(15, "Many subdomains, a common trick to look like a trusted site.")
    if host.count("-") >= 3:
        flag(10, "Domain contains many hyphens, common in impersonation sites.")
    if len(url) > 100:
        flag(10, "URL is unusually long, which can hide the real destination.")
    if parsed.port and parsed.port not in {80, 443}:
        flag(10, f"Uses non-standard port {parsed.port}.")
    if "%" in unquote(url) or re.search(r"%[0-9a-fA-F]{2}", url):
        flag(5, "URL contains encoded characters that may hide its meaning.")

    text = (host + parsed.path).lower()
    bait = [w for w in BAIT_WORDS if w in text]
    if bait:
        flag(min(10 + 5 * len(bait), 25),
             "Contains bait words often used in phishing: " + ", ".join(sorted(set(bait))) + ".")
    # Brand name appearing somewhere that is not the brand's own domain.
    for brand in BRAND_WORDS:
        registrable = ".".join(host.split(".")[-2:]) if "." in host else host
        if brand in text and not registrable.startswith(brand + "."):
            flag(20, f"Mentions '{brand}' but is not that organisation's official domain.")
            break

    score = max(0, min(100, score))
    if score >= 60:
        risk_level = "High"
    elif score >= 30:
        risk_level = "Medium"
    else:
        risk_level = "Low"
    if not reasons:
        reasons.append("No common phishing indicators were found in the URL text.")

    if risk_level == "High":
        recommendations = [
            "Do not open this link or enter any personal information.",
            "Go to the official website by typing its address yourself.",
            "Report the message/link to the organisation being impersonated.",
        ]
    elif risk_level == "Medium":
        recommendations = [
            "Be cautious: verify the sender and the exact domain before clicking.",
            "Never enter passwords or payment details after following an unexpected link.",
            "Check the site uses https and that the domain spelling is exact.",
        ]
    else:
        recommendations = [
            "No strong warning signs, but still check the domain spelling carefully.",
            "Keep your browser updated and use two-factor authentication.",
        ]

    return {
        "url": url,
        "risk_level": risk_level,
        "risk_score": score,
        "reasons": reasons,
        "recommendations": recommendations,
    }
