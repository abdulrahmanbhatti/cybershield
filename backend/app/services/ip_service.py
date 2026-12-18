"""IP address validation/classification using Python's ipaddress module."""
import ipaddress


def check_ip(raw_ip):
    value = (raw_ip or "").strip() if isinstance(raw_ip, str) else ""
    try:
        ip = ipaddress.ip_address(value)
    except ValueError:
        return {
            "ip": value,
            "version": None,
            "is_valid": False,
            "is_private": False,
            "is_public": False,
            "is_loopback": False,
            "is_reserved": False,
            "explanation": "This is not a valid IPv4 or IPv6 address.",
        }

    is_private = ip.is_private
    # is_global is the reliable "publicly routable" test (is_private also
    # covers some special ranges, so is_public is derived from is_global).
    is_public = ip.is_global
    if ip.is_loopback:
        explanation = "Loopback address: it points back to your own device (localhost)."
    elif is_private:
        explanation = ("Private address: used inside local networks (home/office Wi-Fi) "
                       "and not directly reachable from the internet.")
    elif ip.is_reserved or ip.is_multicast or ip.is_unspecified:
        explanation = "Reserved/special-purpose address, not assigned to a normal host."
    elif is_public:
        explanation = "Public address: globally routable on the internet."
    else:
        explanation = "Special-purpose address that is not a normal public host address."

    return {
        "ip": str(ip),
        "version": ip.version,
        "is_valid": True,
        "is_private": bool(is_private),
        "is_public": bool(is_public),
        "is_loopback": bool(ip.is_loopback),
        "is_reserved": bool(ip.is_reserved),
        "explanation": explanation,
    }
