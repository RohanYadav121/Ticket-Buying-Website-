import MovieBrowser from "../components/MovieBrowser.jsx";
import SectionHeading from "../components/SectionHeading.jsx";

function HomePage() {

  return (
      <main>
        <section
          aria-labelledby="hero-title"
          className="hero-art relative isolate flex min-h-[620px] items-center border-b border-white/[0.06] sm:min-h-[690px]"
        >
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#09090b] via-[#09090b]/85 to-[#09090b]/20" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#09090b] via-transparent to-[#09090b]/35" />
          <div className="mx-auto w-full max-w-7xl px-5 pb-20 pt-24 sm:px-8 lg:px-12">
            <div className="max-w-2xl animate-rise">
              <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-rose-300/20 bg-rose-400/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-rose-200">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-400 shadow-[0_0_12px_2px_rgba(251,113,133,0.65)]" />
                The big screen is calling
              </p>
              <h1
                id="hero-title"
                className="text-5xl font-semibold leading-[1.03] tracking-[-0.055em] sm:text-7xl lg:text-[88px]"
              >
                Make tonight
                <br />
                <span className="text-rose-400">a little more</span>
                <br />
                cinematic.
              </h1>
              <p className="mt-7 max-w-lg text-base leading-7 text-zinc-300/80 sm:text-lg">
                Find the stories worth leaving home for. Your next favourite
                film is only a few clicks away.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <a
                  className="inline-flex items-center gap-3 rounded-xl bg-rose-500 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_12px_40px_-12px_rgba(244,63,94,0.7)] transition hover:-translate-y-0.5 hover:bg-rose-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-300"
                  href="#movies"
                >
                  Explore movies
                  <ArrowRightIcon />
                </a>
                <a
                  className="rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-white/90 backdrop-blur transition hover:border-white/30 hover:bg-white/[0.08] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                  href="#coming-soon"
                >
                  Coming soon
                </a>
              </div>
              <div className="mt-14 flex flex-wrap gap-x-8 gap-y-4 border-t border-white/10 pt-6 text-sm text-zinc-400">
                <p>
                  <span className="mr-2 font-semibold text-white">Curated</span>
                  stories for every mood
                </p>
                <p>
                  <span className="mr-2 font-semibold text-white">Big</span>
                  screen energy
                </p>
              </div>
            </div>
          </div>
          <a
            href="#movies"
            className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-zinc-500 transition hover:text-white sm:flex"
          >
            Scroll to discover
            <span className="h-8 w-px bg-gradient-to-b from-rose-400 to-transparent" />
          </a>
        </section>

        <section
          id="movies"
          aria-labelledby="showing-title"
          className="scroll-mt-24 py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
            <SectionHeading
              eyebrow="Now on the big screen"
              title="Stories to get lost in."
              description="Hand-picked films, ready for your next cinema night."
              id="showing-title"
            />

            <div className="mt-9">
              <MovieBrowser
                initialStatus="Now showing"
                showStatusFilters={false}
              />
            </div>
          </div>
        </section>

        <section
          id="coming-soon"
          aria-labelledby="upcoming-title"
          className="scroll-mt-24 border-y border-white/[0.06] bg-[#0e0e11] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
            <SectionHeading
              eyebrow="Save the date"
              title="The next big thing."
              description="A first look at what's heading your way."
              id="upcoming-title"
              action={
                <span className="hidden items-center gap-2 text-xs font-semibold uppercase tracking-[0.15em] text-zinc-500 sm:inline-flex">
                  Coming soon
                  <span className="h-px w-8 bg-rose-400/70" />
                </span>
              }
            />
            <div className="mt-10">
              <MovieBrowser
                initialStatus="Coming soon"
                showGenreFilters={false}
                showSearch={false}
                showStatusFilters={false}
              />
            </div>
          </div>
        </section>

        <section
          id="theatres"
          aria-labelledby="experience-title"
          className="scroll-mt-24 py-20 sm:py-28"
        >
          <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:px-12">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-rose-300">
                More than a movie
              </p>
              <h2
                id="experience-title"
                className="mt-4 max-w-xl text-4xl font-semibold tracking-[-0.045em] sm:text-5xl"
              >
                A night out, made unforgettable.
              </h2>
              <p className="mt-5 max-w-lg leading-7 text-zinc-400">
                From the first trailer to the final credits, the best nights
                happen together. We’re bringing the magic of the cinema closer
                to you.
              </p>
              <a
                className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-white transition hover:text-rose-300"
                href="#about"
              >
                Get to know ReelTime <ArrowRightIcon />
              </a>
            </div>
            <div className="relative min-h-[300px] overflow-hidden rounded-3xl border border-white/10 bg-zinc-900 sm:min-h-[380px]">
              <img
                alt="Rows of cinema seats facing a movie screen"
                className="absolute inset-0 h-full w-full object-cover opacity-65"
                loading="lazy"
                src="https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1400&q=85"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-[#09090b]/85 via-transparent to-rose-950/20" />
              <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between sm:bottom-8 sm:left-8 sm:right-8">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-rose-200">
                    Your seat is waiting
                  </p>
                  <p className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                    Feel every frame.
                  </p>
                </div>
                <span className="hidden h-12 w-12 items-center justify-center rounded-full border border-white/30 bg-black/20 text-white backdrop-blur sm:flex">
                  <TicketIcon />
                </span>
              </div>
            </div>
          </div>
        </section>

        <section
          id="about"
          aria-labelledby="about-title"
          className="scroll-mt-24 border-y border-white/[0.06] bg-gradient-to-r from-rose-950/25 via-[#101014] to-[#101014] py-14"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-300">
                About us
              </p>
              <h2 id="about-title" className="mt-2 text-2xl font-semibold">
                We believe every story deserves a big screen.
              </h2>
            </div>
            <a
              className="inline-flex w-fit items-center gap-2 rounded-lg border border-white/15 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-rose-300/50 hover:text-white"
              href="mailto:hello@reeltime.example"
              id="contact"
            >
              Contact our team <ArrowRightIcon />
            </a>
          </div>
        </section>
      </main>
  );
}

function ArrowRightIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
      <path
        d="M5 12h14m-6-6 6 6-6 6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function TicketIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
      <path
        d="M4 8.5A2.5 2.5 0 0 0 4 13.5v3A1.5 1.5 0 0 0 5.5 18h13a1.5 1.5 0 0 0 1.5-1.5v-3a2.5 2.5 0 0 1 0-5v-3A1.5 1.5 0 0 0 18.5 4h-13A1.5 1.5 0 0 0 4 5.5v3Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
      <path
        d="M14 4v2m0 3v2m0 3v2m0 2v2"
        stroke="currentColor"
        strokeDasharray="1 2"
        strokeLinecap="round"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export default HomePage;
