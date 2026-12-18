"""AES-256-GCM text encryption with a password-derived key.

Key derivation: PBKDF2-HMAC-SHA256, 600,000 iterations, random 16-byte salt.
Encryption: AES-256-GCM with a random 12-byte nonce (GCM also authenticates,
so tampering or a wrong password is detected on decrypt).

Output format (base64): salt(16) + nonce(12) + ciphertext-and-tag.
The password itself is the key material: anyone with the password can
decrypt, and if the password is lost the text cannot be recovered.
"""
import base64
import os

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

ITERATIONS = 600_000
SALT_BYTES = 16
NONCE_BYTES = 12


def _derive_key(password, salt):
    kdf = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt,
                     iterations=ITERATIONS)
    return kdf.derive(password.encode("utf-8"))


def encrypt_text(text, password):
    salt = os.urandom(SALT_BYTES)
    nonce = os.urandom(NONCE_BYTES)
    key = _derive_key(password, salt)
    ciphertext = AESGCM(key).encrypt(nonce, text.encode("utf-8"), None)
    return base64.b64encode(salt + nonce + ciphertext).decode("ascii")


def decrypt_text(ciphertext_b64, password):
    """Raises ValueError for malformed input, wrong password or tampering."""
    try:
        raw = base64.b64decode(ciphertext_b64, validate=True)
    except Exception:
        raise ValueError("Ciphertext is not valid base64.")
    if len(raw) <= SALT_BYTES + NONCE_BYTES:
        raise ValueError("Ciphertext is too short or corrupted.")
    salt = raw[:SALT_BYTES]
    nonce = raw[SALT_BYTES:SALT_BYTES + NONCE_BYTES]
    ciphertext = raw[SALT_BYTES + NONCE_BYTES:]
    key = _derive_key(password, salt)
    try:
        plaintext = AESGCM(key).decrypt(nonce, ciphertext, None)
    except InvalidTag:
        raise ValueError("Decryption failed: wrong password or corrupted ciphertext.")
    return plaintext.decode("utf-8")
