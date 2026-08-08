def generate_device_name(user_agent: str | None) -> str:
    """Generate a friendly device name from User-Agent string."""
    if not user_agent:
        return "Unknown Device"
    
    ua = user_agent.lower()
    if "iphone" in ua:
        return "iPhone"
    elif "ipad" in ua:
        return "iPad"
    elif "android" in ua:
        return "Android Device"
    elif "macintosh" in ua or "mac os" in ua:
        return "Mac Desktop"
    elif "windows" in ua:
        return "Windows PC"
    elif "linux" in ua:
        return "Linux PC"
    return "Web Client"
