async def get_location_from_ip(ip_address: str | None) -> dict:
    """Mock/stub geolocation utility for resolving IP address location."""
    if not ip_address or ip_address in ("127.0.0.1", "localhost", "::1"):
        return {"country": "Localhost", "city": "Development"}
    return {"country": "Unknown", "city": "Unknown"}
