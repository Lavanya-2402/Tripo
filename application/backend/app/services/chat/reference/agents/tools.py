import logging
from dataclasses import dataclass, field
from typing import Any, Awaitable, Callable, Dict, FrozenSet, List, Optional

logger = logging.getLogger(__name__)

Tool = Callable[..., Awaitable[Any]]


@dataclass(frozen=True)
class ToolContext:
    user_id: str
    confirmed_actions: FrozenSet[str] = field(default_factory=frozenset)


@dataclass(frozen=True)
class RegisteredTool:
    handler: Tool
    mutation: bool = False
    needs_context: bool = False


class ToolPermissionDenied(RuntimeError):
    """Raised when a mutation=True tool is invoked without prior explicit confirmation."""


class PluginRegistry:
    """Instantiated fresh per chat request (not a module-level singleton) — its
    handlers are bound methods closing over that request's db session and user_id.
    A global registry would leak one user's request-scoped session into a
    concurrent request from another user."""

    def __init__(self):
        self._tools: Dict[str, RegisteredTool] = {}

    def register(self, name: str, handler: Tool, *, mutation: bool = False, needs_context: bool = False):
        self._tools[name] = RegisteredTool(handler=handler, mutation=mutation, needs_context=needs_context)

    def get(self, name: str) -> Optional[RegisteredTool]:
        return self._tools.get(name)

    def names(self) -> List[str]:
        return list(self._tools.keys())


async def invoke_tool(registry: PluginRegistry, name: str, arguments: dict, *, context: Optional[ToolContext] = None) -> Any:
    """Enforces the confirmation gate: a mutation=True tool (e.g. confirm_booking)
    refuses to run unless its name is already present in context.confirmed_actions —
    this is what implements "seek user permission before transaction"."""
    tool = registry.get(name)
    if tool is None:
        raise ValueError(f"Unknown tool: {name}")

    if tool.mutation and (context is None or name not in context.confirmed_actions):
        raise ToolPermissionDenied(f"Tool '{name}' requires explicit user confirmation before it can run")

    if tool.needs_context:
        return await tool.handler(**arguments, context=context)
    return await tool.handler(**arguments)
