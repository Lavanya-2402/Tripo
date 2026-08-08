"""Run the Tripo travel-tools MCP server over stdio (e.g. for a Claude Desktop MCP config).
Run from application/backend so the `app` package resolves: python scripts/run_mcp_stdio.py
"""
from app.mcp.server import mcp

if __name__ == "__main__":
    mcp.run()
