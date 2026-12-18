"""Seed data: 30 quiz questions, 3 per category across 10 categories.

seed_quiz_questions() is idempotent: questions are matched by their text,
so running it again never creates duplicates.
"""
from ..extensions import db
from ..models import QuizOption, QuizQuestion

# (question, category, explanation, [options], index_of_correct_option)
QUESTIONS = [
    # --- Phishing ---
    ("An email says your bank account will be closed in 24 hours unless you click a link and log in. What should you do?",
     "Phishing", "Urgency plus a login link is a classic phishing pattern. Contact the bank via its official app/website instead.",
     ["Click quickly before the account closes", "Reply asking if it is real",
      "Ignore the link and contact the bank through official channels", "Forward it to friends to warn them"], 2),
    ("Which part of an email is hardest for attackers to fake convincingly?",
     "Phishing", "The display name is easy to fake; the actual sender domain (and its authentication) is what to check.",
     ["The display name", "The actual sender email domain", "The subject line", "The logo in the email"], 1),
    ("A link shows 'paypal.com' as text but hovering reveals 'paypal-secure-login.xyz'. This is an example of:",
     "Phishing", "Link text can say anything; the real destination domain is what matters.",
     ["A shortened URL", "A spoofed/lookalike link", "HTTPS encryption", "Two-factor authentication"], 1),
    # --- Malware ---
    ("What is ransomware?",
     "Malware", "Ransomware encrypts your files and demands payment for the decryption key.",
     ["Software that speeds up your PC", "Malware that encrypts files and demands payment",
      "A type of firewall", "An antivirus update"], 1),
    ("Which habit most reduces malware risk from downloads?",
     "Malware", "Official sources and verified publishers greatly reduce the chance of bundled malware.",
     ["Downloading from any free site", "Disabling antivirus first",
      "Downloading only from official/trusted sources", "Opening files to check if they are safe"], 2),
    ("A program secretly records everything you type, including passwords. It is called a:",
     "Malware", "Keyloggers capture keystrokes to steal credentials.",
     ["Keylogger", "Firewall", "VPN", "Password manager"], 0),
    # --- Password Security ---
    ("Which password is strongest?",
     "Password Security", "Length plus mixed character types makes brute-force attacks far harder.",
     ["password123", "Ahmed2024", "Tr7!qZ9#mK2$vL8", "qwertyuiop"], 2),
    ("Why should every account have a different password?",
     "Password Security", "If one site leaks your password, attackers try it everywhere (credential stuffing).",
     ["Websites require it by law", "So one leaked password cannot unlock other accounts",
      "It makes passwords shorter", "It improves internet speed"], 1),
    ("What does a password manager do?",
     "Password Security", "It generates and stores unique strong passwords in an encrypted vault.",
     ["Shares passwords with friends", "Stores unique passwords in an encrypted vault",
      "Makes all passwords the same", "Removes the need for passwords everywhere"], 1),
    # --- Social Engineering ---
    ("An attacker phones pretending to be IT support and asks for your password to 'fix' your account. This is:",
     "Social Engineering", "Pretexting: inventing a believable story to trick someone into giving access.",
     ["Phishing by email", "Pretexting", "A brute-force attack", "Encryption"], 1),
    ("Leaving infected USB drives in a parking lot hoping someone plugs one in is called:",
     "Social Engineering", "Baiting uses curiosity/greed to get the victim to infect their own device.",
     ["Baiting", "Shoulder surfing", "Tailgating", "Dumpster diving"], 0),
    ("Following an employee through a secure door without showing ID is called:",
     "Social Engineering", "Tailgating/piggybacking bypasses physical access control.",
     ["Pharming", "Tailgating", "Spoofing", "Sniffing"], 1),
    # --- Network Security ---
    ("What does a VPN mainly do on public Wi-Fi?",
     "Network Security", "A VPN encrypts traffic between your device and the VPN server, hiding it from the local network.",
     ["Makes Wi-Fi faster", "Encrypts your traffic so the local network cannot read it",
      "Removes viruses", "Changes your passwords"], 1),
    ("Why is public Wi-Fi risky for banking?",
     "Network Security", "Others on the same open network may intercept traffic or set up fake hotspots.",
     ["It uses more battery", "Attackers on the same network may intercept data or run fake hotspots",
      "Banks block all Wi-Fi", "It deletes cookies"], 1),
    ("What is a man-in-the-middle attack?",
     "Network Security", "The attacker secretly sits between two parties, reading or altering their communication.",
     ["A very tall attacker", "An attacker secretly intercepting communication between two parties",
      "A firewall rule", "A type of password"], 1),
    # --- Encryption ---
    ("What does HTTPS protect?",
     "Encryption", "HTTPS (TLS) encrypts data between your browser and the website.",
     ["Your whole computer", "Data travelling between your browser and the website",
      "Files stored on your disk", "Your email inbox only"], 1),
    ("In AES-256, what does 256 refer to?",
     "Encryption", "It is the key length in bits; longer keys are harder to brute force.",
     ["The file size", "The key length in bits", "The number of rounds of passwords", "The version number"], 1),
    ("What is the difference between hashing and encryption?",
     "Encryption", "Hashing is one-way (for verification); encryption is reversible with the key.",
     ["They are the same", "Hashing is one-way; encryption can be reversed with the key",
      "Encryption is one-way; hashing is reversible", "Hashing only works on images"], 1),
    # --- Authentication ---
    ("Two-factor authentication (2FA) means:",
     "Authentication", "Two different proofs, e.g. something you know (password) plus something you have (phone code).",
     ["Using two passwords", "Proving identity with two different types of evidence",
      "Logging in twice", "Having two accounts"], 1),
    ("Which is the strongest second factor?",
     "Authentication", "Authenticator apps/hardware keys resist SIM-swap and phishing better than SMS.",
     ["SMS code", "Email code", "Authenticator app or hardware security key", "Security question"], 2),
    ("Biometric login (fingerprint/face) is an example of:",
     "Authentication", "Authentication factors: know, have, and are (biometrics).",
     ["Something you know", "Something you have", "Something you are", "Something you share"], 2),
    # --- Data Privacy ---
    ("What should you check before installing a phone app?",
     "Data Privacy", "Excessive permissions (e.g. a torch app wanting contacts) are a privacy red flag.",
     ["Only its icon colour", "The permissions it requests and whether they make sense",
      "How many ads it has", "Its file size only"], 1),
    ("Sharing your CNIC/ID photo publicly on social media is risky because:",
     "Data Privacy", "Identity documents enable identity theft and account fraud.",
     ["It uses mobile data", "It can be used for identity theft and fraud",
      "It slows your phone", "It is always illegal to own an ID"], 1),
    ("What is the safest way to dispose of an old phone?",
     "Data Privacy", "Back up, sign out of accounts, then factory-reset/wipe so personal data cannot be recovered.",
     ["Just remove the SIM", "Sell it as-is", "Back up, sign out, and factory-reset/wipe it", "Delete only photos"], 2),
    # --- Firewalls ---
    ("What does a firewall do?",
     "Firewalls", "A firewall filters network traffic according to rules, blocking unauthorised connections.",
     ["Cools the computer", "Filters network traffic and blocks unauthorised connections",
      "Encrypts passwords", "Backs up files"], 1),
    ("A firewall alone cannot stop:",
     "Firewalls", "Firewalls do not stop a user from willingly entering a password on a phishing site.",
     ["Port scans", "Unauthorised inbound connections",
      "A user entering their password on a phishing website", "Some network worms"], 2),
    ("Where can a firewall run?",
     "Firewalls", "Firewalls exist as dedicated hardware, router features, and software on the device.",
     ["Only in large companies", "In hardware, routers, and as software on devices",
      "Only inside browsers", "Only on phones"], 1),
    # --- Safe Internet ---
    ("Before entering card details on a shopping site, you should check:",
     "Safe Internet", "Exact domain spelling, https, and the seller's reputation all matter.",
     ["Only that prices are low", "The exact domain, https, and seller reputation",
      "That it has many pop-ups", "That it asks for payment by gift card"], 1),
    ("A stranger online offers a job paying a lot for 'just receiving and forwarding money'. This is likely:",
     "Safe Internet", "Money-mule schemes are illegal and leave the 'employee' responsible.",
     ["A great opportunity", "A money-mule scam", "A bank promotion", "A scholarship"], 1),
    ("Keeping software and your operating system updated mainly helps because updates:",
     "Safe Internet", "Updates patch known security vulnerabilities that attackers exploit.",
     ["Add new wallpapers", "Patch security vulnerabilities", "Increase screen brightness", "Remove your files"], 1),
]


def seed_quiz_questions():
    """Insert any missing seed questions. Safe to call on every startup."""
    existing = {q.question for q in QuizQuestion.query.all()}
    added = 0
    for question, category, explanation, options, correct_index in QUESTIONS:
        if question in existing:
            continue
        record = QuizQuestion(question=question, category=category,
                              explanation=explanation, is_active=True)
        record.options = [
            QuizOption(text=text, is_correct=(i == correct_index))
            for i, text in enumerate(options)
        ]
        db.session.add(record)
        added += 1
    if added:
        db.session.commit()
    return added
