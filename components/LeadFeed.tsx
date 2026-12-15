"use client";

import { useState, Fragment, type ReactNode } from "react";
import Icon from "./Icon";
import "./search-098.css";

export type FeedItem = { id: string; text: string; node: ReactNode };

// The pinned bar (tabs, Filters button, sheet) plus a live search box, then the lead cards.
// Typing filters the cards at once, in the browser, with no page reload. "Show more" adds the next cards under the ones
// already on screen (no reload, no jump to the top). pageSize 0 shows everything (Saved page).
// `bar` is rendered by the server and passed in; it must stay the first child of the pinned block so its checkbox, bar, scrim
// and sheet remain siblings (the Filters sheet opens with CSS only).
export default function LeadFeed({
  items,
  bar,
  placeholder,
  label,
  pageSize,
  resetKey,
  empty,
}: {
  items: FeedItem[];
  bar?: ReactNode;
  placeholder: string;
  label: string;
  pageSize: number;
  resetKey: string;
  empty: ReactNode;
}) {
  const [q, setQ] = useState("");
  const [count, setCount] = useState(pageSize);
  const [prevKey, setPrevKey] = useState(resetKey);
  // A different tab or filter starts again at the first page (search text is kept).
  if (prevKey !== resetKey) {
    setPrevKey(resetKey);
    setCount(pageSize);
  }

  const needle = q.trim().toLowerCase();
  const found = needle ? items.filter((i) => i.text.includes(needle)) : items;
  const visible = pageSize > 0 ? found.slice(0, count) : found;
  const left = found.length - visible.length;

  return (
    <>
      <div className="fv-sticky">
        {bar}
        <div className="fv-find" role="search">
          <Icon name="search" size={20} />
          <input
            type="search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setCount(pageSize);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            placeholder={placeholder}
            aria-label={label}
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
          />
          {q && (
            <button type="button" className="fv-find-x" aria-label="Clear search" onClick={() => { setQ(""); setCount(pageSize); }}>
              &times;
            </button>
          )}
        </div>
      </div>
      <p className="lc-sr" aria-live="polite">{needle ? `${found.length} ${found.length === 1 ? "lead" : "leads"} found` : ""}</p>

      {items.length === 0 ? (
        empty
      ) : found.length === 0 ? (
        <div className="empty">
          <span className="how-ico"><Icon name="search" size={26} /></span>
          <h2 style={{ fontSize: "1.4rem" }}>No leads match your search</h2>
          <p>Try a different word, or clear the search.</p>
          <button type="button" className="btn btn-outline btn-lg" onClick={() => setQ("")}>Clear search</button>
        </div>
      ) : (
        <>
          <div className="lf-list">
            {visible.map((i) => (
              <Fragment key={i.id}>{i.node}</Fragment>
            ))}
          </div>
          {left > 0 && (
            <div className="fv-more">
              <button type="button" onClick={() => setCount((c) => c + pageSize)}>
                Show {Math.min(pageSize, left)} more
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
