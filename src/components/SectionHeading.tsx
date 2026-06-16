export default function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="section-heading">
      <span className="section-heading__bar" aria-hidden />
      <span>{children}</span>
      <span className="section-heading__line" aria-hidden />
    </h2>
  );
}
