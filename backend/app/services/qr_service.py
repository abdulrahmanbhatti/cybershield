"""QR code decoding from an uploaded image.

Uses OpenCV (opencv-python-headless): it bundles its native libraries, so
`pip install` alone is enough. pyzbar was avoided because it also needs the
system libzbar library. Decoded URLs are only analysed as text -- never opened.
"""
import io
import re

from PIL import Image, UnidentifiedImageError

from .url_service import analyze_url

URL_RE = re.compile(r"https?://[^\s<>\")']+|www\.[^\s<>\")']+", re.IGNORECASE)


def decode_qr_image(image_bytes):
    """Return decoded text ('' if no QR found). Raises ValueError if the
    upload is not a valid image."""
    # Validate that it really is an image before handing it to OpenCV.
    try:
        with Image.open(io.BytesIO(image_bytes)) as image:
            image.verify()
    except (UnidentifiedImageError, OSError, ValueError):
        raise ValueError("Uploaded file is not a valid image.")

    try:
        import cv2
        import numpy as np
    except ImportError:
        raise ValueError("QR decoding library (OpenCV) is not installed on the server.")

    array = np.frombuffer(image_bytes, dtype=np.uint8)
    frame = cv2.imdecode(array, cv2.IMREAD_COLOR)
    if frame is None:
        raise ValueError("Uploaded file is not a valid image.")

    detector = cv2.QRCodeDetector()
    # Try the multi-code detector first, then the single-code one.
    try:
        ok, decoded, _points, _ = detector.detectAndDecodeMulti(frame)
        texts = [t for t in decoded if t] if ok else []
    except cv2.error:
        texts = []
    if not texts:
        text, _points, _ = detector.detectAndDecode(frame)
        texts = [text] if text else []
    return "\n".join(texts)


def analyze_qr_text(text):
    urls = []
    warnings = []
    for match in URL_RE.findall(text or ""):
        url = match if match.lower().startswith("http") else "https://" + match
        try:
            result = analyze_url(url)
        except ValueError:
            continue
        urls.append({
            "url": result["url"],
            "risk_level": result["risk_level"],
            "risk_score": result["risk_score"],
            "reasons": result["reasons"],
        })
        if result["risk_level"] == "High":
            warnings.append(f"High-risk URL in QR code: {result['url']} -- do not open it.")
        elif result["risk_level"] == "Medium":
            warnings.append(f"Be cautious with this URL from the QR code: {result['url']}")
    lowered = (text or "").lower()
    if lowered.startswith("wifi:"):
        warnings.append("This QR code joins a Wi-Fi network. Only connect if you trust the source.")
    if any(word in lowered for word in ("pay", "payment", "wallet", "bank")) and urls:
        warnings.append("This QR code mentions payment/banking. Verify the recipient before paying.")
    if not text:
        warnings.append("No QR code could be decoded from this image. Try a clearer, straight-on photo.")
    return urls, warnings
