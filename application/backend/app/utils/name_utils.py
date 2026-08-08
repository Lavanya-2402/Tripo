def split_full_name(full_name: str | None) -> dict:
    """Split a full name string into first_name, middle_name, and last_name."""
    if not full_name:
        return {"first_name": "User", "middle_name": None, "last_name": None}
    
    parts = full_name.strip().split()
    if len(parts) == 1:
        return {"first_name": parts[0], "middle_name": None, "last_name": None}
    elif len(parts) == 2:
        return {"first_name": parts[0], "middle_name": None, "last_name": parts[1]}
    else:
        return {
            "first_name": parts[0],
            "middle_name": " ".join(parts[1:-1]),
            "last_name": parts[-1]
        }
