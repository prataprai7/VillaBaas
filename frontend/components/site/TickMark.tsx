/** A tick that draws itself. */
export default function TickMark({ size }: { size: number }) {
  return (
    <svg className="vk-tick-mark" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path pathLength="1" d="M5 12.8l4.6 4.6L19 7.4" />
    </svg>
  );
}
