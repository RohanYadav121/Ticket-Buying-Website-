const backendOrigin =
  process.env.NODE_ENV === "production"
    ? (
        process.env.PUBLIC_BACKEND_URL ||
        process.env.RENDER_EXTERNAL_URL ||
        ""
      ).replace(/\/$/, "")
    : "";

export function toPublicAssetUrl(value) {
  return value.startsWith("/uploads/") && backendOrigin
    ? `${backendOrigin}${value}`
    : value;
}
