import { useState } from "react";

const emptyMovie = {
  title: "",
  synopsis: "",
  genres: "",
  runtimeMinutes: "120",
  language: "",
  releaseDate: "",
  ageRating: "",
  rating: "",
  status: "upcoming",
  backdropUrl: "",
  director: "",
  castMembers: "",
  trailerUrl: "",
};

function AdminMoviesPanel({ movies, onCreate, onDelete, onUpdate }) {
  const [editingMovie, setEditingMovie] = useState(null);
  const formKey = editingMovie?.id || "new-movie";

  async function saveMovie(formData) {
    const saved = editingMovie
      ? await onUpdate(editingMovie.id, formData)
      : await onCreate(formData);
    if (saved) setEditingMovie(null);
    return saved;
  }

  async function deleteMovie(movie) {
    if (!window.confirm(`Delete "${movie.title}"? This cannot be undone.`)) {
      return;
    }
    await onDelete(movie.id);
  }

  return (
    <section className="grid items-start gap-6 xl:grid-cols-[0.85fr_1.15fr]">
      <MovieEditor
        key={formKey}
        movie={editingMovie}
        onCancel={() => setEditingMovie(null)}
        onSave={saveMovie}
      />

      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Movie catalogue</h2>
            <p className="mt-1 text-sm text-zinc-500">
              {movies.length} movie{movies.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
        {movies.length === 0 ? (
          <p className="mt-6 text-sm text-zinc-500">No movies have been added.</p>
        ) : (
          <ul className="mt-5 divide-y divide-white/[0.07]">
            {movies.map((movie) => (
              <li className="flex gap-4 py-4 first:pt-0 last:pb-0" key={movie.id}>
                <img
                  alt=""
                  className="h-24 w-16 shrink-0 rounded-lg bg-zinc-800 object-cover"
                  src={movie.poster}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-white">
                        {movie.title}
                      </h3>
                      <p className="mt-1 text-xs text-zinc-500">
                        {movie.genres.join(" · ")} · {movie.runtimeMinutes} min
                      </p>
                      <span className="mt-2 inline-flex rounded-full border border-white/10 px-2.5 py-1 text-[11px] capitalize text-zinc-400">
                        {movie.status.replace("-", " ")}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        className="rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-zinc-200 transition hover:border-rose-300/40"
                        onClick={() => setEditingMovie(movie)}
                        type="button"
                      >
                        Edit
                      </button>
                      <button
                        className="rounded-lg border border-rose-300/15 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:border-rose-300/40"
                        onClick={() => deleteMovie(movie)}
                        type="button"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function MovieEditor({ movie, onCancel, onSave }) {
  const [form, setForm] = useState(movie ? toForm(movie) : emptyMovie);
  const [poster, setPoster] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const data = new FormData();
    for (const [key, value] of Object.entries(form)) data.append(key, value);
    if (poster) data.append("poster", poster);

    try {
      const saved = await onSave(data);
      if (!saved) setError("Please review the error message above and try again.");
      else if (!movie) {
        setForm(emptyMovie);
        setPoster(null);
        event.target.reset();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6"
      onSubmit={submit}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">
            {movie ? "Edit movie" : "Add a movie"}
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Use a poster image and complete the catalogue details.
          </p>
        </div>
        {movie && (
          <button
            className="text-sm text-zinc-400 hover:text-white"
            onClick={onCancel}
            type="button"
          >
            Cancel
          </button>
        )}
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Movie title" name="title" onChange={updateField} required value={form.title} />
        <Field label="Genres (comma-separated)" name="genres" onChange={updateField} required value={form.genres} />
        <Field label="Runtime in minutes" max="600" min="1" name="runtimeMinutes" onChange={updateField} required type="number" value={form.runtimeMinutes} />
        <Field label="Language" name="language" onChange={updateField} required value={form.language} />
        <Field label="Release date" name="releaseDate" onChange={updateField} required type="date" value={form.releaseDate} />
        <Field label="Age rating" name="ageRating" onChange={updateField} required value={form.ageRating} />
        <Field label="Rating out of 10 (optional)" max="10" min="0" name="rating" onChange={updateField} step="0.1" type="number" value={form.rating} />
        <label className="block">
          <span className="text-xs font-medium text-zinc-300">Listing status</span>
          <select
            className={inputClass}
            name="status"
            onChange={updateField}
            value={form.status}
          >
            <option value="upcoming">Upcoming</option>
            <option value="now-showing">Now showing</option>
          </select>
        </label>
        <Field label="Director" name="director" onChange={updateField} required value={form.director} />
        <Field label="Backdrop image URL" name="backdropUrl" onChange={updateField} required type="url" value={form.backdropUrl} />
        <Field label="Trailer URL (optional)" name="trailerUrl" onChange={updateField} type="url" value={form.trailerUrl} />
        <label className="block">
          <span className="text-xs font-medium text-zinc-300">
            Poster image {movie ? "(optional replacement)" : "(required)"}
          </span>
          <span className="mt-1 block text-[11px] text-zinc-500">
            JPEG, PNG, or WebP; maximum 5 MB.
          </span>
          <input
            accept="image/jpeg,image/png,image/webp"
            className={`${inputClass} file:mr-3 file:rounded-md file:border-0 file:bg-white/10 file:px-2 file:py-1 file:text-xs`}
            onChange={(event) => setPoster(event.target.files?.[0] ?? null)}
            required={!movie}
            type="file"
          />
          {movie && (
            <span className="mt-1 block text-[11px] text-zinc-500">
              Existing poster stays in place if no replacement is chosen.
            </span>
          )}
        </label>
        <TextArea
          className="sm:col-span-2"
          label="Storyline"
          name="synopsis"
          onChange={updateField}
          required
          rows={4}
          value={form.synopsis}
        />
        <TextArea
          className="sm:col-span-2"
          label="Cast members (one per line)"
          name="castMembers"
          onChange={updateField}
          rows={3}
          value={form.castMembers}
        />
      </div>
      {error && (
        <p className="mt-4 text-sm text-rose-200" role="alert">
          {error}
        </p>
      )}
      <button
        className="mt-5 rounded-xl bg-rose-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-400 disabled:opacity-50"
        disabled={saving}
        type="submit"
      >
        {saving ? "Saving movie…" : movie ? "Save changes" : "Add movie"}
      </button>
    </form>
  );
}

function Field({ label, className = "", ...props }) {
  return (
    <label className={`block ${className}`}>
      <span className="text-xs font-medium text-zinc-300">{label}</span>
      <input className={inputClass} {...props} />
    </label>
  );
}

function TextArea({ label, className = "", ...props }) {
  return (
    <label className={`block ${className}`}>
      <span className="text-xs font-medium text-zinc-300">{label}</span>
      <textarea className={`${inputClass} resize-y`} {...props} />
    </label>
  );
}

function toForm(movie) {
  return {
    title: movie.title,
    synopsis: movie.synopsis,
    genres: movie.genres.join(", "),
    runtimeMinutes: String(movie.runtimeMinutes),
    language: movie.language,
    releaseDate: movie.releaseDate,
    ageRating: movie.ageRating,
    rating: movie.rating === "" ? "" : String(movie.rating),
    status: movie.status,
    backdropUrl: movie.backdropUrl,
    director: movie.director,
    castMembers: movie.castMembers.join("\n"),
    trailerUrl: movie.trailerUrl,
  };
}

const inputClass =
  "mt-1.5 w-full rounded-xl border border-white/10 bg-[#0b0b0e] px-3 py-2.5 text-sm text-white outline-none transition focus:border-rose-400/50";

export default AdminMoviesPanel;
