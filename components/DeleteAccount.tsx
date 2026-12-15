"use client";

import { useState } from "react";
import "./settings-101.css";
import { deleteAccount } from "@/app/dashboard/settings/account-actions";

// Feature 101: the last thing on the Settings page, plain red text. Tapping it opens a confirm panel; the person must type DELETE.
// The server checks the word again. On success the sign-in no longer exists, so we go to the home page.
export default function DeleteAccount({ disabled = false }: { disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const ready = word.trim().toUpperCase() === "DELETE";

  const run = async () => {
    if (busy || !ready) return;
    setBusy(true);
    setError("");
    try {
      const r = await deleteAccount(word);
      if (r.ok) {
        window.location.assign("/");
        return;
      }
      setError(r.error);
    } catch {
      setError("We could not reach the server. Check your connection and try again.");
    }
    setBusy(false);
  };

  return (
    <div className="delete-zone">
      {!open ? (
        <button type="button" className="delete-link" onClick={() => setOpen(true)} disabled={disabled}>
          Delete account
        </button>
      ) : (
        <div className="delete-panel" role="group" aria-labelledby="delete-title">
          <p id="delete-title"><strong>Delete your account?</strong></p>
          <p>This removes your preferences, saved leads and sign-in. It cannot be undone.</p>
          <label htmlFor="delete-word">Type DELETE to confirm</label>
          <input
            id="delete-word"
            value={word}
            onChange={(e) => setWord(e.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
          />
          {error ? <p className="delete-error" role="alert">{error}</p> : null}
          <div className="delete-actions">
            <button type="button" className="btn btn-lg btn-danger" onClick={run} disabled={!ready || busy}>
              {busy ? "Deleting..." : "Delete my account"}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-lg"
              onClick={() => {
                setOpen(false);
                setWord("");
                setError("");
              }}
              disabled={busy}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
