import MovieBrowser from "../components/MovieBrowser.jsx";
import SectionHeading from "../components/SectionHeading.jsx";

function MoviesPage() {
  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-5 pb-24 pt-36 sm:px-8 lg:px-12">
      <SectionHeading
        description="Browse the full programme, find a new favourite, and open a film for its details."
        eyebrow="The full programme"
        id="movies-page-title"
        title="Find your next film."
      />
      <div className="mt-9">
        <MovieBrowser />
      </div>
    </main>
  );
}

export default MoviesPage;
