// Feature 082. Takes "need a plumber" from the test page box and returns the thing wanted: "plumber".
export function thingFromAsk(ask: string): string {
  const typed = ask.replace(/"/g, '').trim().slice(0, 40);
  return typed.replace(/^(please\s+)?(i\s+)?(need|want|looking for|recommend|who knows|where can i (get|find))\s+((a|an|the)\s+)?/i, '') || typed;
}
