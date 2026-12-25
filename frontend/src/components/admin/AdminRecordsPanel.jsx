function AdminRecordsPanel({ mode, bookings = [], users = [] }) {
  if (mode === "bookings") {
    return (
      <section className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6">
        <div className="mb-5">
          <h2 className="text-xl font-semibold">All bookings</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Most recent {bookings.length} booking records, including test payment outcomes.
          </p>
        </div>
        {bookings.length === 0 ? (
          <p className="py-8 text-center text-sm text-zinc-500">No bookings yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="pb-3 pr-4 font-medium">Booking</th>
                  <th className="pb-3 pr-4 font-medium">Customer</th>
                  <th className="pb-3 pr-4 font-medium">Movie and cinema</th>
                  <th className="pb-3 pr-4 font-medium">Showtime / seats</th>
                  <th className="pb-3 pr-4 font-medium">Amount</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {bookings.map((booking) => (
                  <tr key={booking.id}>
                    <td className="py-4 pr-4 align-top">
                      <p className="font-mono text-xs text-zinc-200">{booking.booking_code}</p>
                      <p className="mt-1 text-[11px] text-zinc-500">
                        {formatDate(booking.created_at)}
                      </p>
                    </td>
                    <td className="py-4 pr-4 align-top">
                      <p className="text-zinc-200">{booking.customer_name}</p>
                      <p className="mt-1 text-xs text-zinc-500">{booking.customer_email}</p>
                    </td>
                    <td className="py-4 pr-4 align-top">
                      <p className="text-zinc-200">{booking.movie_title}</p>
                      <p className="mt-1 text-xs text-zinc-500">{booking.theatre_name}</p>
                    </td>
                    <td className="py-4 pr-4 align-top">
                      <p className="text-zinc-300">{formatDate(booking.starts_at)}</p>
                      <p className="mt-1 text-xs text-zinc-500">{booking.seats.join(", ")}</p>
                    </td>
                    <td className="py-4 pr-4 align-top whitespace-nowrap text-zinc-200">
                      {booking.currency} {booking.total_amount.toLocaleString("en-IN")}
                    </td>
                    <td className="py-4 align-top">
                      <span className={`rounded-full border px-2.5 py-1 text-xs capitalize ${statusStyle(booking.status)}`}>
                        {booking.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6">
      <div className="mb-5">
        <h2 className="text-xl font-semibold">Registered users</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Customer and administrator accounts. Passwords and password hashes are never shown here.
        </p>
      </div>
      {users.length === 0 ? (
        <p className="py-8 text-center text-sm text-zinc-500">No registered users yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="pb-3 pr-4 font-medium">Name</th>
                <th className="pb-3 pr-4 font-medium">Email</th>
                <th className="pb-3 pr-4 font-medium">Role</th>
                <th className="pb-3 pr-4 font-medium">Bookings</th>
                <th className="pb-3 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {users.map((user) => (
                <tr key={user.id}>
                  <td className="py-4 pr-4 font-medium text-zinc-200">{user.name}</td>
                  <td className="py-4 pr-4 text-zinc-400">{user.email}</td>
                  <td className="py-4 pr-4">
                    <span className={`rounded-full border px-2.5 py-1 text-xs capitalize ${user.role === "admin" ? "border-rose-300/20 bg-rose-300/[0.05] text-rose-100" : "border-white/10 text-zinc-400"}`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="py-4 pr-4 text-zinc-300">{user.booking_count}</td>
                  <td className="py-4 text-zinc-400">{formatDate(user.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function statusStyle(status) {
  if (status === "confirmed") {
    return "border-emerald-300/20 bg-emerald-300/[0.05] text-emerald-100";
  }
  if (status === "pending") {
    return "border-amber-300/20 bg-amber-300/[0.05] text-amber-100";
  }
  return "border-white/10 text-zinc-400";
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kathmandu",
  }).format(new Date(value));
}

export default AdminRecordsPanel;
