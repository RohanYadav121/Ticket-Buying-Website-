function Footer() {
  return (
    <footer className="bg-[#070708]">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-9 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12">
        <a className="flex w-fit items-center gap-2 text-lg font-bold tracking-[-0.04em]" href="/#home">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500 text-sm text-white">
            R
          </span>
          reel<span className="-ml-2 text-rose-400">time</span>
        </a>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-3">
          <a className="text-sm text-zinc-500 transition hover:text-white" href="/movies">
            Movies
          </a>
          <a className="text-sm text-zinc-500 transition hover:text-white" href="/#theatres">
            Theatres
          </a>
          <a className="text-sm text-zinc-500 transition hover:text-white" href="/#about">
            About us
          </a>
          <a className="text-sm text-zinc-500 transition hover:text-white" href="/#contact">
            Contact
          </a>
        </nav>
        <p className="text-xs text-zinc-600">
          © {new Date().getFullYear()} ReelTime. Made for movie lovers.
        </p>
      </div>
    </footer>
  );
}

export default Footer;
