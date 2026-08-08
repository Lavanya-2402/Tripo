import {useEffect, useMemo, useRef, useState} from 'react';
import {motion} from 'framer-motion';
import {CornerDownLeft, Search, Sparkles} from 'lucide-react';

export type Command = {
  id: string;
  label: string;
  hint?: string;
  icon: typeof Search;
  run: () => void;
};

/**
 * PRIORITY 3 — the topbar search affordance is a real command palette, not a
 * decorative search box. It only ever does two things, both wired to existing
 * behaviour: navigate to a view that actually exists, or hand the typed text to
 * the dashboard's real `ask()` copilot request. It never renders search
 * "results" from a data source that does not exist.
 */
export function CommandPalette({commands, onClose, onAsk}: {
  commands: Command[];
  onClose: () => void;
  onAsk: (query: string) => void;
}) {
  const [term, setTerm] = useState('');
  const [cursor, setCursor] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  const matches = useMemo(() => {
    const q = term.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(c => c.label.toLowerCase().includes(q) || (c.hint ?? '').toLowerCase().includes(q));
  }, [commands, term]);

  const askEntry = term.trim().length > 2;
  const total = matches.length + (askEntry ? 1 : 0);

  useEffect(() => {
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    return () => previouslyFocused.current?.focus();
  }, []);

  useEffect(() => {setCursor(0)}, [term]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {e.preventDefault(); onClose(); return}
    if (e.key === 'ArrowDown') {e.preventDefault(); setCursor(c => (total ? (c + 1) % total : 0)); return}
    if (e.key === 'ArrowUp') {e.preventDefault(); setCursor(c => (total ? (c - 1 + total) % total : 0)); return}
    if (e.key === 'Enter') {
      e.preventDefault();
      if (askEntry && cursor === matches.length) {onAsk(term.trim()); onClose(); return}
      matches[cursor]?.run();
      onClose();
    }
    // Tab is intentionally trapped: this is a modal dialog (WCAG 2.4.3 / 2.1.2).
    if (e.key === 'Tab') {
      const focusable = panelRef.current?.querySelectorAll<HTMLElement>('input,button');
      if (!focusable?.length) return;
      const list = Array.from(focusable);
      const index = list.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && index <= 0) {e.preventDefault(); list[list.length - 1].focus()}
      else if (!e.shiftKey && index === list.length - 1) {e.preventDefault(); list[0].focus()}
    }
  }

  return (
    <div className="tw-palette-backdrop" onMouseDown={e => {if (e.target === e.currentTarget) onClose()}}>
      <motion.div
        ref={panelRef}
        className="tw-palette"
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onKeyDown={onKeyDown}
        initial={{opacity: 0, y: -8, scale: 0.985}}
        animate={{opacity: 1, y: 0, scale: 1}}
        exit={{opacity: 0, y: -8, scale: 0.985}}
        transition={{type: 'spring', stiffness: 420, damping: 34}}
      >
        <label className="visually-hidden" htmlFor="tw-palette-input">Search views or ask the copilot</label>
        <input
          id="tw-palette-input"
          ref={inputRef}
          value={term}
          onChange={e => setTerm(e.target.value)}
          placeholder="Jump to a view, or type a question for the copilot…"
          autoComplete="off"
          aria-controls="tw-palette-list"
          aria-activedescendant={total ? `tw-palette-opt-${cursor}` : undefined}
        />
        <ul className="tw-palette-list" id="tw-palette-list" role="listbox" aria-label="Commands">
          {matches.map((c, i) => (
            <li key={c.id} role="presentation">
              <button
                type="button"
                id={`tw-palette-opt-${i}`}
                role="option"
                aria-selected={cursor === i}
                data-active={cursor === i}
                className="tw-palette-item"
                onMouseEnter={() => setCursor(i)}
                onClick={() => {c.run(); onClose()}}
              >
                <c.icon size={15} aria-hidden="true" />
                {c.label}
                {c.hint && <small>{c.hint}</small>}
              </button>
            </li>
          ))}
          {askEntry && (
            <li role="presentation">
              <button
                type="button"
                id={`tw-palette-opt-${matches.length}`}
                role="option"
                aria-selected={cursor === matches.length}
                data-active={cursor === matches.length}
                className="tw-palette-item"
                onMouseEnter={() => setCursor(matches.length)}
                onClick={() => {onAsk(term.trim()); onClose()}}
              >
                <Sparkles size={15} aria-hidden="true" />
                Ask copilot: “{term.trim()}”
                <small><CornerDownLeft size={12} aria-hidden="true" /></small>
              </button>
            </li>
          )}
          {!total && <li className="tw-palette-empty">No matching view. Type a few more words to ask the copilot instead.</li>}
        </ul>
      </motion.div>
    </div>
  );
}
