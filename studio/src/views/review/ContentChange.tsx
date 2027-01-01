// The text part of a content update (FEAT-096): where the text lives, the old and the new passage with the changed
// words marked, and the statements behind it with their dates.
import { useMemo } from "react";
import { Notice } from "../../ui/kit/index.tsx";
import type { ContentView } from "./fixture.ts";
import { pageIn } from "./panel.ts";
import { compareWords, type Span } from "./words.ts";

/** Shown in place of the current text when graphkitd cannot read it (AC-096.13). */
export const NO_CURRENT_TEXT = "The current text cannot be read.";

function Passage({ label, spans, mark: Mark }: { label: string; spans: Span[]; mark: "del" | "ins" }) {
  return (
    <div role="group" aria-label={label}>
      <p className="rq-outcome-head">{label}</p>
      <div className="rq-passage">{spans.map((s, i) => (s.changed ? <Mark key={i}>{s.text}</Mark> : <span key={i}>{s.text}</span>))}</div>
    </div>
  );
}

export function ContentChange({ content }: { content: ContentView | undefined }) {
  const current = content?.current ?? null;
  const proposed = content?.proposed ?? null;
  const words = useMemo(
    () => (current !== null && proposed !== null ? compareWords(current, proposed) : null),
    [current, proposed],
  );
  const home = content?.home;
  return (
    <div className="rq-content">
      {home ? (
        <p className="rq-small">
          <span className="rq-muted">Lives in the {home.kind === "note" ? "note" : pageIn(home.app)}: </span>
          {home.where && /^https?:\/\//.test(home.where) ? (
            <a href={home.where} target="_blank" rel="noreferrer">
              {home.title}
            </a>
          ) : (
            <span>{home.kind === "note" && home.where ? home.where : home.title}</span>
          )}
        </p>
      ) : null}
      {content?.reason || !content ? <Notice tone="warn" status={false}>{content?.reason ?? NO_CURRENT_TEXT}</Notice> : null}
      <div className="rq-passages">
        {words ? <Passage label="Text now" spans={words.before} mark="del" /> : null}
        {words ? (
          <Passage label="Proposed text" spans={words.after} mark="ins" />
        ) : proposed !== null ? (
          <Passage label="Proposed text" spans={[{ text: proposed, changed: false }]} mark="ins" />
        ) : null}
      </div>
      {content && content.memories.length > 0 ? (
        <div className="rq-evidence" role="group" aria-label="Statements behind it">
          <p className="rq-conf-head">Statements behind it</p>
          {content.memories.map((m) => (
            <div key={m.id} className="review-evidence">
              <div className="review-evidence-text">{m.statement}</div>
              {m.detail ? <div className="review-evidence-text rq-muted">{m.detail}</div> : null}
              {m.at ? <div className="rq-muted rq-small">Last heard {m.at.slice(0, 10)}</div> : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
