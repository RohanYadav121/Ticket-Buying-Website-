const apiBaseUrl = import.meta.env.DEV
  ? "/api"
  : import.meta.env.VITE_API_BASE_URL || "/api";

async function request(path, { method = "GET", body, signal } = {}) {
  let response;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method,
      signal,
      credentials: "include",
      headers: body && !isFormData ? { "Content-Type": "application/json" } : undefined,
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw error;
    }

    throw new Error(
      "Cannot connect to the movie API. Check that the backend is running.",
      { cause: error },
    );
  }

  if (response.status === 204) {
    return null;
  }

  let data;
  try {
    data = await response.json();
  } catch (error) {
    throw new Error("The movie API returned an unreadable response.", {
      cause: error,
    });
  }

  if (!response.ok) {
    const error = new Error(data.error || "The request failed.");
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function getMovies({ search, genre, status, signal }) {
  const parameters = new URLSearchParams();
  if (search) parameters.set("q", search);
  if (genre) parameters.set("genre", genre);
  if (status) parameters.set("status", status);

  const query = parameters.toString();
  const result = await request(`/movies${query ? `?${query}` : ""}`, {
    signal,
  });
  if (!Array.isArray(result.movies)) {
    throw new Error("The movie API returned an invalid movie list.");
  }

  return result;
}

export async function getMovieBySlug(slug, signal) {
  const result = await request(`/movies/${encodeURIComponent(slug)}`, {
    signal,
  });
  if (!result.movie || typeof result.movie !== "object") {
    throw new Error("The movie API returned invalid movie details.");
  }

  return result;
}

export function getCurrentUser(signal) {
  return request("/auth/me", { signal });
}

export function registerAccount(account) {
  return request("/auth/register", { method: "POST", body: account });
}

export function loginAccount(credentials) {
  return request("/auth/login", { method: "POST", body: credentials });
}

export function logoutAccount() {
  return request("/auth/logout", { method: "POST" });
}

export function updateAccountProfile(profile) {
  return request("/auth/me", { method: "PATCH", body: profile });
}

export function getMyBookings(signal) {
  return request("/auth/me/bookings", { signal });
}

export async function getCities(signal) {
  const result = await request("/cities", { signal });
  if (!Array.isArray(result.cities)) {
    throw new Error("The movie API returned an invalid city list.");
  }

  return result;
}

export async function getMovieShows(slug, { city, date, signal }) {
  const parameters = new URLSearchParams({ city, date });
  const result = await request(
    `/movies/${encodeURIComponent(slug)}/shows?${parameters.toString()}`,
    { signal },
  );
  if (!Array.isArray(result.shows)) {
    throw new Error("The movie API returned an invalid showtime list.");
  }

  return result;
}

export async function getShowSeats(showId, signal) {
  const result = await request(`/shows/${encodeURIComponent(showId)}/seats`, {
    signal,
  });
  if (!result.show || !Array.isArray(result.seats)) {
    throw new Error("The movie API returned an invalid seat layout.");
  }

  return result;
}

export async function createBooking({ showId, seatIds }) {
  const result = await request("/bookings", {
    method: "POST",
    body: { showId, seatIds },
  });
  if (!result.booking || typeof result.booking !== "object") {
    throw new Error("The booking API returned an invalid reservation.");
  }

  return result;
}

export async function getBooking(bookingId, signal) {
  const result = await request(`/bookings/${encodeURIComponent(bookingId)}`, {
    signal,
  });
  if (!result.booking || typeof result.booking !== "object") {
    throw new Error("The booking API returned invalid booking details.");
  }

  return result;
}

export async function getPublicTicket(bookingCode, signal) {
  const result = await request(`/tickets/${encodeURIComponent(bookingCode)}`, {
    signal,
  });
  if (!result.ticket || typeof result.ticket !== "object") {
    throw new Error("The ticket service returned invalid ticket details.");
  }
  return result;
}

export async function simulateBookingPayment(bookingId, outcome) {
  return request(
    `/bookings/${encodeURIComponent(bookingId)}/test-payment`,
    {
      method: "POST",
      body: { outcome },
    },
  );
}

export function getAdminOverview(signal) {
  return request("/admin/overview", { signal });
}

export function getAdminMovies(signal) {
  return request("/admin/movies", { signal });
}

export function createAdminMovie(formData) {
  return request("/admin/movies", { method: "POST", body: formData });
}

export function updateAdminMovie(movieId, formData) {
  return request(`/admin/movies/${encodeURIComponent(movieId)}`, {
    method: "PUT",
    body: formData,
  });
}

export function deleteAdminMovie(movieId) {
  return request(`/admin/movies/${encodeURIComponent(movieId)}`, {
    method: "DELETE",
  });
}

export function getAdminTheatres(signal) {
  return request("/admin/theatres", { signal });
}

export function createAdminTheatre(theatre) {
  return request("/admin/theatres", { method: "POST", body: theatre });
}

export function updateAdminTheatre(theatreId, theatre) {
  return request(`/admin/theatres/${encodeURIComponent(theatreId)}`, {
    method: "PUT",
    body: theatre,
  });
}

export function deleteAdminTheatre(theatreId) {
  return request(`/admin/theatres/${encodeURIComponent(theatreId)}`, {
    method: "DELETE",
  });
}

export function createAdminScreen(screen) {
  return request("/admin/screens", { method: "POST", body: screen });
}

export function updateAdminScreen(screenId, screen) {
  return request(`/admin/screens/${encodeURIComponent(screenId)}`, {
    method: "PUT",
    body: screen,
  });
}

export function deleteAdminScreen(screenId) {
  return request(`/admin/screens/${encodeURIComponent(screenId)}`, {
    method: "DELETE",
  });
}

export function getAdminShows(signal) {
  return request("/admin/shows", { signal });
}

export function createAdminShow(show) {
  return request("/admin/shows", { method: "POST", body: show });
}

export function getAdminShowSeats(showId, signal) {
  return request(`/admin/shows/${encodeURIComponent(showId)}/seats`, {
    signal,
  });
}

export function getAdminBookings(signal) {
  return request("/admin/bookings", { signal });
}

export function getAdminUsers(signal) {
  return request("/admin/users", { signal });
}
