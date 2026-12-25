function SectionHeading({ eyebrow, title, description, id, action }) {
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-300">
          {eyebrow}
        </p>
        <h2
          className="mt-3 text-3xl font-semibold tracking-[-0.045em] sm:text-4xl"
          id={id}
        >
          {title}
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-500 sm:text-base">
          {description}
        </p>
      </div>
      {action}
    </div>
  );
}

export default SectionHeading;
