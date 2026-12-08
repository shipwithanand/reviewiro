/** One block per check, colored by grade: red first, then amber, then green. */
export function GradeBar({ counts }: { counts: { fix: number; worth: number; good: number } }) {
  const blocks = [
    ...Array.from({ length: counts.fix }, () => "fix"),
    ...Array.from({ length: counts.worth }, () => "worth"),
    ...Array.from({ length: counts.good }, () => "good"),
  ];
  return (
    <div className="cu-bar" aria-hidden="true">
      {blocks.map((kind, i) => (
        <span key={i} className={`cu-bar-${kind}`} />
      ))}
    </div>
  );
}
