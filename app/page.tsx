export default function HomePage() {
  return (
    <div className="space-y-16">
      <section className="space-y-6">
        <span className="badge bg-campus-light text-campus">
          @connect.polyu.hk only
        </span>
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
          The PolyU marketplace that is actually on campus.
        </h1>
        <p className="max-w-2xl text-lg text-neutral-600">
          Textbooks, lab coats, hall furniture and laptops — searchable in one
          place, with a meeting zone and a pickup window fixed before you leave
          your room.
        </p>
        <form action="/listings" className="flex max-w-xl gap-2">
          <label className="sr-only" htmlFor="q">
            Search listings
          </label>
          <input
            id="q"
            name="q"
            className="input"
            placeholder="Search for a lab coat, a desk lamp, COMP3421 notes…"
          />
          <button className="btn-primary" type="submit">
            Search
          </button>
        </form>
      </section>

      <section aria-labelledby="how" className="space-y-4">
        <h2 id="how" className="text-xl font-semibold">
          One deal, five states
        </h2>
        <div className="card overflow-x-auto p-6">
          <ol className="flex min-w-max items-center gap-3 text-sm font-medium">
            <State tone="amber" label="Pending" />
            <Arrow />
            <State tone="green" label="Accepted" />
            <Arrow />
            <State tone="blue" label="Completed" />
            <Arrow />
            <span className="text-neutral-500">Rating unlocked</span>
          </ol>
          <p className="mt-4 text-sm text-neutral-600">
            A seller can decline a pending offer or cancel an accepted one, so a
            deal can also end in <b>declined</b> or <b>cancelled</b>. Either way
            both sides keep the same record of what was agreed.
          </p>
        </div>
      </section>

      <section aria-labelledby="rules" className="grid gap-4 sm:grid-cols-3">
        <h2 id="rules" className="sr-only">
          How Campus Swap works
        </h2>
        <Feature title="Campus verified">
          Sign-up checks that your address ends in{" "}
          <code className="rounded bg-neutral-100 px-1">@connect.polyu.hk</code>.
        </Feature>
        <Feature title="One live deal">
          A listing carries at most one live deal, so two buyers never show up
          for the same desk lamp.
        </Feature>
        <Feature title="Ratings after the fact">
          Only a completed deal can be rated, so a score reflects real trades.
        </Feature>
      </section>
    </div>
  );
}

function State({
  tone,
  label,
}: {
  tone: "amber" | "green" | "blue";
  label: string;
}) {
  const tones = {
    amber: "bg-amber-100 text-amber-800",
    green: "bg-emerald-100 text-emerald-800",
    blue: "bg-sky-100 text-sky-800",
  } as const;
  return <li className={`badge ${tones[tone]}`}>{label}</li>;
}

function Arrow() {
  return (
    <li aria-hidden className="text-neutral-300">
      →
    </li>
  );
}

function Feature({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="card p-5">
      <h3 className="mb-2 font-semibold">{title}</h3>
      <p className="text-sm text-neutral-600">{children}</p>
    </div>
  );
}
