"""Heuristic phishing-email analysis. Content is analysed in memory only
and is never stored."""
import re

from .url_service import analyze_url

URGENCY = ("urgent", "immediately", "act now", "within 24 hours", "account suspended",
           "account will be closed", "final warning", "limited time", "expires today")
CREDENTIAL_BAIT = ("verify your account", "confirm your password", "enter your password",
                   "update your payment", "confirm your identity", "login to verify",
                   "your account has been locked", "unusual activity")
MONEY_BAIT = ("you have won", "prize", "lottery", "free gift", "wire transfer",
              "gift card", "bitcoin", "inheritance", "claim your reward", "cashback")
GENERIC_GREETINGS = ("dear customer", "dear user", "dear valued", "dear account holder")
FREE_MAIL = ("gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "protonmail.com")


def analyze_email(content, sender=None):
    text = content or ""
    lowered = text.lower()
    indicators = []
    score = 0

    def flag(points, message):
        nonlocal score
        score += points
        indicators.append(message)

    found = [p for p in URGENCY if p in lowered]
    if found:
        flag(min(10 + 5 * len(found), 25),
             "Creates urgency/pressure: " + ", ".join(found) + ".")
    found = [p for p in CREDENTIAL_BAIT if p in lowered]
    if found:
        flag(min(15 + 5 * len(found), 30),
             "Asks for credentials or account verification: " + ", ".join(found) + ".")
    found = [p for p in MONEY_BAIT if p in lowered]
    if found:
        flag(min(10 + 5 * len(found), 25),
             "Money/prize bait: " + ", ".join(found) + ".")
    if any(g in lowered for g in GENERIC_GREETINGS):
        flag(10, "Generic greeting instead of your real name.")
    if text.count("!") >= 3:
        flag(5, "Excessive exclamation marks.")
    letters = [c for c in text if c.isalpha()]
    if letters and sum(c.isupper() for c in letters) / len(letters) > 0.5 and len(letters) > 40:
        flag(10, "Large amounts of ALL-CAPS text.")
    if re.search(r"\b(attachment|attached file|open the file|download and open)\b", lowered):
        flag(10, "Pushes you to open an attachment, which may contain malware.")

    urls = re.findall(r"https?://[^\s<>\")']+", text)
    risky_urls = 0
    for url in urls[:10]:
        try:
            if analyze_url(url)["risk_score"] >= 30:
                risky_urls += 1
        except ValueError:
            risky_urls += 1
    if risky_urls:
        flag(min(15 + 10 * risky_urls, 35),
             f"Contains {risky_urls} suspicious-looking link(s).")
    elif urls:
        indicators.append(f"Contains {len(urls)} link(s); check each domain carefully before clicking.")

    if sender:
        sender_lower = sender.strip().lower()
        domain = sender_lower.rsplit("@", 1)[-1] if "@" in sender_lower else ""
        if domain in FREE_MAIL and re.search(r"\b(bank|support team|security team|admin|official)\b", lowered):
            flag(20, "Claims to be an official/bank sender but uses a free email domain.")
        if domain and any(ch.isdigit() for ch in domain.split(".")[0]):
            flag(5, "Sender domain contains digits, sometimes used to imitate real domains.")

    score = max(0, min(100, score))
    risk_level = "High" if score >= 60 else "Medium" if score >= 30 else "Low"
    if not indicators:
        indicators.append("No common phishing indicators were found.")

    if risk_level == "High":
        recommendations = [
            "Do not click links, open attachments, or reply with personal information.",
            "Contact the organisation through its official website/phone number instead.",
            "Report the email as phishing and delete it.",
        ]
    elif risk_level == "Medium":
        recommendations = [
            "Verify the sender through a separate, trusted channel before acting.",
            "Hover over links to check the real destination domain.",
            "Never enter passwords after following a link from an email.",
        ]
    else:
        recommendations = [
            "No strong warning signs, but stay alert for unexpected requests.",
            "Keep two-factor authentication enabled on important accounts.",
        ]

    return {
        "risk_score": score,
        "risk_level": risk_level,
        "indicators": indicators,
        "recommendations": recommendations,
    }
