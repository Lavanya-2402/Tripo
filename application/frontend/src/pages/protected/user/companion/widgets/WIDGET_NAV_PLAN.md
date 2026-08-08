# Smart Contextual Navigation: Chat → Workspace

## Goal
`/companion/chat` is the default. When an agent responds with `tableData` (widgets), 
auto-navigate to `/companion/workspace/:chatId` (split-pane). Once in workspace, 
stay there for that session. Back to chat needs an explicit "Collapse" button.

PDF, links, plain text always stay in `/companion/chat`.

---

## Trigger Logic

**In `handleSendMessage` in `CompanionPage.tsx`:**
After `sendMessage()` resolves, inspect the last assistant message content:

```ts
const needsWorkspace = (content: string): boolean => {
    try {
        const parsed = JSON.parse(content.trim());
        return Boolean(parsed.tableData?.rows?.length);
    } catch {
        return false;
    }
};
```

If `true` → `navigate(`/companion/workspace/${sessionId}`, { replace: true })`

---

## Proposed Changes

### 1. `chatStore.ts` — expose `lastWidgetResponse` flag
Add a boolean field `hasWidgetResponse` that is set to `true` when the 
latest assistant message has `tableData`. This avoids string-parsing in 
multiple places and gives workspace page a clean signal too.

### 2. `CompanionPage.tsx` — auto-navigate after send
```ts
const targetSessionId = await sendMessage(query);
const latestMsg = useChatStore.getState().messages.at(-1);
if (latestMsg && needsWorkspace(latestMsg.content)) {
    navigate(`/companion/workspace/${targetSessionId}`, { replace: true });
} else if (targetSessionId && !chatId) {
    navigate(`/companion/chat/${targetSessionId}`);
}
```

### 3. `CompanionWorkspacePage.tsx` — clean up + "Collapse" button
- Remove stale `copiedId`, `onCopyText`, `time`, `model`, `isSimple` props from AgentMessage
- The right panel shows the **latest message with tableData** (walk messages in reverse)
- "Collapse" button → `navigate(`/companion/chat/${chatId}`, { replace: true })`
- On subsequent text messages from workspace, stay at workspace path (no navigation)

### 4. Right Panel in Workspace — `WidgetPanel.tsx` (new)
Instead of `ItineraryPanel`, the right side renders the latest widget using `SmartWidget`.
As new widget responses arrive, the right panel updates to show the freshest one.

### 5. Routes — no changes needed
Current routes already support both paths cleanly.

---

## Data Flow (no data loss)

```
User types → sendMessage() → chatStore.messages updated
    ↓
CompanionPage checks last assistant msg for tableData
    ↓ has tableData                    ↓ no tableData
navigate to /workspace/:id         stay at /chat/:id
(replace=true, no back loop)       (normal)
    ↓
CompanionWorkspacePage mounts
→ calls loadSession(chatId) → gets all messages from store (already there)
→ right panel picks last msg with tableData
→ chat panel shows full history
```

---

## Open Questions
- Should the workspace right panel pin to the **latest** widget, or show **all widgets** in a scrollable list?
- What should happen if workspace is accessed directly via URL (e.g. bookmark)? Load session and show last widget.
