# app/utils/pdf_generator.py

def generate_minimal_pdf(title: str, text_content: str, table_data: dict = None) -> bytes:
    """
    Generates a valid minimal PDF 1.4 byte stream containing the text content
    and formatted table data.
    """
    content_lines = []
    
    # Wrap text content to fit the PDF boundaries (~75 characters per line)
    clean_text = text_content.replace("\n", " ")
    words = clean_text.split()
    current_line = ""
    for w in words:
        if len(current_line) + len(w) + 1 > 75:
            content_lines.append(current_line)
            current_line = w
        else:
            current_line = f"{current_line} {w}".strip()
    if current_line:
        content_lines.append(current_line)
        
    content_lines.append("")  # Spacer line
    
    # Format table data into clean textual rows if available
    if table_data and isinstance(table_data, dict):
        headers = table_data.get("headers", [])
        rows = table_data.get("rows", [])
        if headers:
            header_str = " | ".join(headers)
            content_lines.append(header_str)
            content_lines.append("-" * min(80, len(header_str) + 4))
            
            for row in rows:
                if isinstance(row, list):
                    content_lines.append(" | ".join(row))
                    
    # Assemble PDF layout streams
    body_lines = [
        "BT",                  # Begin Text
        "/Helv 16 Tf",         # Set font Helvetica size 16
        "50 720 Td",           # Positioning coordinate margins
        f"({title}) Tj",       # Print Title
        "0 -40 Td",            # Line break spacing
        "/Helv 10 Tf",         # Set font Helvetica size 10
        "14 TL"                # Set text leading/spacing
    ]
    
    for line in content_lines:
        # Escape parenthesis characters to prevent stream syntax issues
        escaped = line.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        body_lines.append(f"({escaped}) Tj T*")
        
    body_lines.append("ET")    # End Text
    
    stream_content = "\n".join(body_lines)
    stream_bytes = stream_content.encode("utf-8")
    
    # Standard PDF structure
    pdf_content = (
        b"%PDF-1.4\n"
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n"
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n"
        b"3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /Font << /Helv 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >>\nendobj\n"
        b"4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n"
    )
    
    stream_obj = f"5 0 obj\n<< /Length {len(stream_bytes)} >>\nstream\n".encode("utf-8") + stream_bytes + b"\nendstream\nendobj\n"
    pdf_content += stream_obj
    
    # Basic xref offsets/trailer mapping
    pdf_content += b"xref\n0 6\n0000000000 65535 f \n"
    pdf_content += b"trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n320\n%%EOF\n"
    return pdf_content
