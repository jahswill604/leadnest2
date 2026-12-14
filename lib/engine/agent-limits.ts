// Feature 082. Numbers shared by the agent code and the Deep search screen. No imports, so the screen can load it safely.
export const ROUND_CAP = 800; // most credits one agent round may use
export const PRESS_CAP = 1500; // most credits one button press may use, all rounds together
export const MAX_ROUNDS = 3;
export const ALL_CAP = 100; // credits for one all-niches round (one city, every niche). 200 in 082c, 400 in 082e, 800 in 082h, 100 in 082s (owner: cut credit use)
export const ALL_ROUNDS = 3; // 082f: rounds in one all-niches press. Round 1 covers every niche, later rounds look again at the thin ones
export const MIN_CAP = 50; // below this a round is not worth starting
