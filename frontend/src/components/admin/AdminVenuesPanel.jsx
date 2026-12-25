import { useState } from "react";

function AdminVenuesPanel({
  theatres,
  onCreateTheatre,
  onUpdateTheatre,
  onDeleteTheatre,
  onCreateScreen,
  onUpdateScreen,
  onDeleteScreen,
}) {
  const [editingTheatre, setEditingTheatre] = useState(null);
  const formKey = editingTheatre?.id || "new-theatre";

  async function saveTheatre(theatre) {
    const saved = editingTheatre
      ? await onUpdateTheatre(editingTheatre.id, theatre)
      : await onCreateTheatre(theatre);
    if (saved) setEditingTheatre(null);
    return saved;
  }

  async function deleteTheatre(theatre) {
    if (!window.confirm(`Delete ${theatre.name}? Linked screens or shows may prevent deletion.`)) {
      return;
    }
    await onDeleteTheatre(theatre.id);
  }

  return (
    <section className="grid items-start gap-6 xl:grid-cols-[0.8fr_1.2fr]">
      <div className="space-y-6">
        <TheatreEditor
          key={formKey}
          theatre={editingTheatre}
          onCancel={() => setEditingTheatre(null)}
          onSave={saveTheatre}
        />
        <ScreenEditor theatres={theatres} onSave={onCreateScreen} />
      </div>

      <div className="space-y-4">
        {theatres.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-zinc-500">
            Add a theatre first, then create its screen layout.
          </div>
        ) : (
          theatres.map((theatre) => (
            <article
              className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6"
              key={theatre.id}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-white">{theatre.name}</h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    {theatre.address} · {theatre.city}
                  </p>
                  {theatre.phone && (
                    <p className="mt-1 text-xs text-zinc-500">{theatre.phone}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    className="rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-zinc-200 hover:border-rose-300/40"
                    onClick={() => setEditingTheatre(theatre)}
                    type="button"
                  >
                    Edit theatre
                  </button>
                  <button
                    className="rounded-lg border border-rose-300/15 px-3 py-2 text-xs font-semibold text-rose-200 hover:border-rose-300/40"
                    onClick={() => deleteTheatre(theatre)}
                    type="button"
                  >
                    Delete
                  </button>
                </div>
              </div>

              <div className="mt-5 border-t border-white/[0.07] pt-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-zinc-200">
                    Screens ({theatre.screens.length})
                  </h3>
                  <span className="text-xs text-zinc-500">
                    {theatre.screens.reduce((total, screen) => total + Number(screen.seatCount), 0)} seats
                  </span>
                </div>
                {theatre.screens.length === 0 ? (
                  <p className="mt-3 text-xs text-zinc-500">No screens configured.</p>
                ) : (
                  <ul className="mt-3 divide-y divide-white/[0.06]">
                    {theatre.screens.map((screen) => (
                      <ScreenRow
                        key={screen.id}
                        onDelete={onDeleteScreen}
                        onUpdate={onUpdateScreen}
                        screen={screen}
                      />
                    ))}
                  </ul>
                )}
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}

function TheatreEditor({ theatre, onCancel, onSave }) {
  const [form, setForm] = useState(toTheatreForm(theatre));
  const [saving, setSaving] = useState(false);

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const saved = await onSave(form);
      if (saved && !theatre) {
        setForm(toTheatreForm(null));
        event.target.reset();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5" onSubmit={submit}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{theatre ? "Edit theatre" : "Add a theatre"}</h2>
          <p className="mt-1 text-xs text-zinc-500">Theatre names must be unique within a city.</p>
        </div>
        {theatre && (
          <button className="text-xs text-zinc-400 hover:text-white" onClick={onCancel} type="button">
            Cancel
          </button>
        )}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Theatre name" name="name" onChange={update} required value={form.name} />
        <Field label="City" name="city" onChange={update} required value={form.city} />
        <Field className="sm:col-span-2" label="Address" name="address" onChange={update} required value={form.address} />
        <Field label="Phone (optional)" name="phone" onChange={update} value={form.phone} />
      </div>
      <button className="mt-4 rounded-lg bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50" disabled={saving} type="submit">
        {saving ? "Saving…" : theatre ? "Save theatre" : "Add theatre"}
      </button>
    </form>
  );
}

function ScreenEditor({ theatres, onSave }) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    theatreId: theatres[0]?.id || "",
    name: "",
    seatsPerRow: "8",
    regularRows: "6",
    premiumRows: "2",
    reclinerRows: "0",
  });

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const saved = await onSave({
        ...form,
        seatsPerRow: Number(form.seatsPerRow),
        regularRows: Number(form.regularRows),
        premiumRows: Number(form.premiumRows),
        reclinerRows: Number(form.reclinerRows),
      });
      if (saved) {
        setForm((current) => ({ ...current, name: "" }));
        event.target.reset();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5" onSubmit={submit}>
      <h2 className="text-lg font-semibold">Add a cinema screen</h2>
      <p className="mt-1 text-xs leading-5 text-zinc-500">
        Rows are created in this order: regular, premium, then recliner.
      </p>
      {theatres.length === 0 ? (
        <p className="mt-4 text-sm text-amber-100">Create a theatre before adding a screen.</p>
      ) : (
        <>
          <label className="mt-4 block">
            <span className="text-xs font-medium text-zinc-300">Theatre</span>
            <select className={inputClass} name="theatreId" onChange={update} required value={form.theatreId}>
              {theatres.map((theatre) => (
                <option key={theatre.id} value={theatre.id}>
                  {theatre.name} · {theatre.city}
                </option>
              ))}
            </select>
          </label>
          <Field label="Screen name" name="name" onChange={update} required value={form.name} />
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Field label="Seats per row" max="30" min="1" name="seatsPerRow" onChange={update} required type="number" value={form.seatsPerRow} />
            <Field label="Regular rows" max="26" min="0" name="regularRows" onChange={update} type="number" value={form.regularRows} />
            <Field label="Premium rows" max="26" min="0" name="premiumRows" onChange={update} type="number" value={form.premiumRows} />
            <Field label="Recliner rows" max="26" min="0" name="reclinerRows" onChange={update} type="number" value={form.reclinerRows} />
          </div>
          <button className="mt-4 rounded-lg bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50" disabled={saving} type="submit">
            {saving ? "Creating…" : "Create screen and seats"}
          </button>
        </>
      )}
    </form>
  );
}

function ScreenRow({ screen, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(screen.name);
  const [saving, setSaving] = useState(false);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    try {
      if (await onUpdate(screen.id, { name })) setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Delete screen ${screen.name}? Shows using it will block deletion.`)) {
      return;
    }
    await onDelete(screen.id);
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3 last:pb-0">
      {editing ? (
        <form className="flex flex-1 items-center gap-2" onSubmit={save}>
          <input
            aria-label="Screen name"
            className={inputClass}
            maxLength={100}
            minLength={1}
            onChange={(event) => setName(event.target.value)}
            required
            value={name}
          />
          <button className="rounded-lg bg-rose-500 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50" disabled={saving} type="submit">
            Save
          </button>
          <button className="text-xs text-zinc-400" onClick={() => setEditing(false)} type="button">
            Cancel
          </button>
        </form>
      ) : (
        <>
          <div>
            <p className="text-sm font-medium text-zinc-200">{screen.name}</p>
            <p className="mt-0.5 text-xs text-zinc-500">{screen.seatCount} seats</p>
          </div>
          <div className="flex gap-2">
            <button className="text-xs text-rose-200 hover:text-white" onClick={() => setEditing(true)} type="button">
              Rename
            </button>
            <button className="text-xs text-zinc-400 hover:text-rose-200" onClick={remove} type="button">
              Delete
            </button>
          </div>
        </>
      )}
    </li>
  );
}

function Field({ label, className = "", ...props }) {
  return (
    <label className={`mt-3 block ${className}`}>
      <span className="text-xs font-medium text-zinc-300">{label}</span>
      <input className={inputClass} {...props} />
    </label>
  );
}

function toTheatreForm(theatre) {
  return {
    name: theatre?.name || "",
    address: theatre?.address || "",
    city: theatre?.city || "",
    phone: theatre?.phone || "",
  };
}

const inputClass =
  "mt-1.5 w-full rounded-xl border border-white/10 bg-[#0b0b0e] px-3 py-2.5 text-sm text-white outline-none transition focus:border-rose-400/50";

export default AdminVenuesPanel;
