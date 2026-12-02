/**
 * Estimated one-rep max using the Epley formula: 1RM = weight × (1 + reps / 30).
 * A single rep is taken at face value (the formula would otherwise inflate it by ~3%),
 * and 0 reps means no set was performed.
 */
export function epley1RM(weightKg: number, reps: number): number {
  if (reps <= 0 || weightKg <= 0) return 0;
  if (reps === 1) return weightKg;
  return weightKg * (1 + reps / 30);
}
