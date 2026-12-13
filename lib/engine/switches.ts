// Feature 076. Owner decision (2026-12-13): only the winning searches stay, and a few new ones are added once a day
// in the winners' shape (one phrase plus one place). The old automatic generators that wrote searches during a
// round (AI top-up from the winners, copying X winners to the other platforms) are switched OFF here.
// To bring them back, set this to true. Nothing else needs to change.
export const AUTO_TOPUP = false;

// Feature 076 part 2: the daily batch of 5 new searches (one phrase plus one place, across all states).
// Set to false to stop the daily batch. New rows wait as 'proposed' until engine_control.new_searches_auto is true.
export const DAILY_ENABLED = true;
