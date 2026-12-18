"""Password strength checking and secure generation.

Passwords passed here are analysed in memory only. They are never stored,
logged, or written to the activity table.
"""
import re
import secrets
import string

COMMON_PASSWORDS = {
    "password", "password1", "password123", "123456", "1234567", "12345678",
    "123456789", "1234567890", "qwerty", "qwerty123", "abc123", "111111",
    "123123", "admin", "letmein", "welcome", "monkey", "dragon", "football",
    "iloveyou", "sunshine", "princess", "superman", "trustno1", "starwars",
    "whatever", "freedom", "hello123", "world123", "pakistan", "pakistan123",
    "cybershield", "computer", "internet", "samsung", "naruto", "lol123",
}

_KEYBOARD_WALKS = ("qwerty", "asdf", "zxcv", "qazwsx", "1qaz", "1234", "abcd")


def _has_pattern(password):
    lowered = password.lower()
    if any(walk in lowered for walk in _KEYBOARD_WALKS):
        return True
    if re.search(r"(.)\1{2,}", password):  # same char 3+ times: aaa, 111
        return True
    # Ascending/descending runs of 4+, e.g. 5678 or dcba
    for i in range(len(lowered) - 3):
        chunk = lowered[i:i + 4]
        codes = [ord(c) for c in chunk]
        if all(codes[j + 1] - codes[j] == 1 for j in range(3)):
            return True
        if all(codes[j] - codes[j + 1] == 1 for j in range(3)):
            return True
    if re.search(r"(19|20)\d{2}", password):  # looks like a year
        return True
    return False


def check_password(password):
    checks = {
        "length": len(password) >= 12,
        "uppercase": bool(re.search(r"[A-Z]", password)),
        "lowercase": bool(re.search(r"[a-z]", password)),
        "numbers": bool(re.search(r"\d", password)),
        "special": bool(re.search(r"[^A-Za-z0-9]", password)),
        # True means "this password IS a common one" (a bad thing).
        "common": password.lower() in COMMON_PASSWORDS,
        # True means "a predictable pattern was found" (also bad).
        "pattern": _has_pattern(password),
    }

    score = 0
    score += 25 if len(password) >= 12 else 15 if len(password) >= 8 else 5 if password else 0
    score += 10 if len(password) >= 16 else 0
    score += 15 if checks["uppercase"] else 0
    score += 15 if checks["lowercase"] else 0
    score += 15 if checks["numbers"] else 0
    score += 20 if checks["special"] else 0
    if checks["common"]:
        score = min(score, 10)
    if checks["pattern"]:
        score -= 15
    score = max(0, min(100, score))

    if score >= 85:
        strength = "Very Strong"
    elif score >= 70:
        strength = "Strong"
    elif score >= 50:
        strength = "Good"
    elif score >= 30:
        strength = "Fair"
    else:
        strength = "Weak"

    suggestions = []
    if not checks["length"]:
        suggestions.append("Use at least 12 characters; longer is stronger.")
    if not checks["uppercase"]:
        suggestions.append("Add uppercase letters (A-Z).")
    if not checks["lowercase"]:
        suggestions.append("Add lowercase letters (a-z).")
    if not checks["numbers"]:
        suggestions.append("Add numbers (0-9).")
    if not checks["special"]:
        suggestions.append("Add special characters such as ! @ # $.")
    if checks["common"]:
        suggestions.append("This is a very common password. Choose something unique.")
    if checks["pattern"]:
        suggestions.append("Avoid predictable patterns, sequences and years.")
    if not suggestions:
        suggestions.append("Good password. Use a unique one for every account and enable two-factor authentication.")

    return {
        "strength": strength,
        "score": score,
        "checks": checks,
        "suggestions": suggestions,
        "disclaimer": (
            "This is an educational strength estimate only. Your password was "
            "analysed in memory and was not stored or logged."
        ),
    }


def generate_password(length=16, uppercase=True, lowercase=True, numbers=True, special=True):
    """Generate a password with the `secrets` module (cryptographically secure).

    At least one character from each selected category is guaranteed.
    """
    pools = []
    if lowercase:
        pools.append(string.ascii_lowercase)
    if uppercase:
        pools.append(string.ascii_uppercase)
    if numbers:
        pools.append(string.digits)
    if special:
        pools.append("!@#$%^&*()-_=+[]{}<>?")
    if not pools:
        raise ValueError("Select at least one character type.")

    length = max(8, min(int(length), 64))
    length = max(length, len(pools))
    alphabet = "".join(pools)
    chars = [secrets.choice(pool) for pool in pools]
    chars += [secrets.choice(alphabet) for _ in range(length - len(chars))]
    secrets.SystemRandom().shuffle(chars)
    return "".join(chars)
