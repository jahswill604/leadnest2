"use client";

import { useState } from "react";
import Icon from "./Icon";

// Feature 100: some X accounts do not accept DMs. A public reply always works, so for X leads with no phone number this opens
// X with the reply box ready on that post and a short message filled in (the person can edit it), and offers a Copy message button.
// We never look up a phone number or any contact that is not in the post.
const MESSAGE = "Hi, I saw your post and I can help with this. Please send me a message or your WhatsApp number.";

export default function ReplyOnX({ postUrl }: { postUrl: string }) {
  const [copied, setCopied] = useState(false);
  const id = /status\/(\d+)/.exec(postUrl)?.[1];
  if (!id) return null;
  const href = `https://x.com/intent/post?in_reply_to=${id}&text=${encodeURIComponent(MESSAGE)}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(MESSAGE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  };

  return (
    <div className="lc-x">
      <a className="lc-btn ghost" href={href} target="_blank" rel="noopener noreferrer nofollow">
        <Icon name="external" size={18} />
        Reply on X
        <span className="lc-sr"> (opens in a new tab)</span>
      </a>
      <button type="button" className="lc-btn ghost" onClick={copy}>
        {copied ? "Copied" : "Copy message"}
      </button>
      <p className="lc-x-note">Some X accounts block DMs. A public reply always works.</p>
    </div>
  );
}
