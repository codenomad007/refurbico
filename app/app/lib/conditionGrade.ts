/** Maps `listings.condition_grade` enum to buyer-facing labels and copy. */

export function conditionGradeTitle(grade: string): string {
  const m: Record<string, string> = {
    like_new: "Like new",
    open_box: "Open box",
    refurbished: "Refurbished",
    good: "Good",
    fair: "Fair",
    parts: "For parts / repair"
  };
  return m[grade] ?? grade.replaceAll("_", " ");
}

/** Short quality tier for badges (best → solid → value → parts). */
export function conditionGradeTier(grade: string): "best" | "solid" | "value" | "parts" {
  if (grade === "like_new" || grade === "open_box") return "best";
  if (grade === "refurbished" || grade === "good") return "solid";
  if (grade === "fair") return "value";
  return "parts";
}

export function conditionGradeTierLabel(tier: ReturnType<typeof conditionGradeTier>): string {
  switch (tier) {
    case "best":
      return "Top condition";
    case "solid":
      return "Great value";
    case "value":
      return "Budget pick";
    default:
      return "As-is / parts";
  }
}

export function conditionGradeDescription(grade: string): string {
  const d: Record<string, string> = {
    like_new:
      "Minimal signs of use. Cosmetic and function are effectively as you would expect from a new item in daily handling.",
    open_box:
      "Packaging may be opened for checks or display. Item verified; typically very light or no real-world use.",
    refurbished:
      "Professionally inspected, cleaned, and restored to reliable working order. Wear is disclosed honestly.",
    good:
      "Normal used wear (scratches, minor scuffs) possible. Fully functional with clear seller disclosure.",
    fair:
      "Visible cosmetic wear or minor issues that do not block core use—ideal when you want the lowest price.",
    parts: "Sold as-is for spare parts, repair, or hobby projects—not sold as a fully working daily driver unless stated."
  };
  return d[grade] ?? "Condition follows the seller’s description and photos. Ask in chat if anything is unclear.";
}
