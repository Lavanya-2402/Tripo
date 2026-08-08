import logging
from mcp.server.fastmcp import FastMCP
from app.services.llm import travel_tools

logger = logging.getLogger(__name__)

mcp = FastMCP("tripo-travel")

for _tool_fn in travel_tools.ALL_TOOLS:
    mcp.add_tool(_tool_fn)

logger.info(f"MCP server 'tripo-travel' registered {len(travel_tools.ALL_TOOLS)} tools")
