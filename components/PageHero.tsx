export default function PageHero({
  title,
  text,
}: {
  title: string;
  text?: string;
}) {
  return (
    <section className="container page-hero">
      <h1>{title}</h1>
      {text ? <p>{text}</p> : null}
    </section>
  );
}
