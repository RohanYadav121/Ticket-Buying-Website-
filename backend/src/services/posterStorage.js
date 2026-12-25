import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";
import cloudinarySdk from "cloudinary";

export const uploadsDirectory = fileURLToPath(
  new URL("../../uploads/", import.meta.url),
);
const cloudinary = cloudinarySdk.v2;
const cloudinaryKeys = [
  process.env.CLOUDINARY_CLOUD_NAME,
  process.env.CLOUDINARY_API_KEY,
  process.env.CLOUDINARY_API_SECRET,
];
const hasCloudinarySettings = cloudinaryKeys.some(Boolean);
const cloudinaryConfigured = cloudinaryKeys.every(Boolean);

if (hasCloudinarySettings && !cloudinaryConfigured) {
  throw new Error(
    "Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET together.",
  );
}

if (cloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

const imageTypes = {
  "image/jpeg": {
    extension: "jpg",
    matches: (buffer) =>
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff,
  },
  "image/png": {
    extension: "png",
    matches: (buffer) =>
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      ),
  },
  "image/webp": {
    extension: "webp",
    matches: (buffer) =>
      buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP",
  },
};

export async function savePoster(file) {
  const imageType = getValidatedImageType(file);
  if (cloudinaryConfigured) {
    const uploaded = await new Promise((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream(
        {
          folder: "reeltime/posters",
          public_id: randomUUID(),
          resource_type: "image",
          overwrite: false,
        },
        (error, result) => {
          if (error) {
            reject(error);
            return;
          }
          resolve(result);
        },
      );
      Readable.from([file.buffer]).pipe(upload);
    });
    return uploaded.secure_url;
  }

  if (process.env.NODE_ENV === "production") {
    const error = new Error(
      "Cloudinary credentials are required for production poster uploads.",
    );
    error.code = "CLOUDINARY_CONFIG_MISSING";
    throw error;
  }

  await mkdir(uploadsDirectory, { recursive: true });
  const filename = `${randomUUID()}.${imageType.extension}`;
  await writeFile(path.join(uploadsDirectory, filename), file.buffer, {
    flag: "wx",
  });
  return `/uploads/${filename}`;
}

function getValidatedImageType(file) {
  const imageType = imageTypes[file.mimetype];
  if (!imageType?.matches(file.buffer)) {
    const error = new Error("Poster must be a valid JPEG, PNG, or WebP image.");
    error.code = "UPLOAD_UNSUPPORTED";
    throw error;
  }
  return imageType;
}

export async function removePoster(posterUrl) {
  if (typeof posterUrl !== "string") {
    return;
  }

  if (posterUrl.startsWith("/uploads/")) {
    await removeLocalPoster(posterUrl);
    return;
  }

  const publicId = cloudinaryPublicId(posterUrl);
  if (!publicId) return;
  const result = await cloudinary.uploader.destroy(publicId, {
    invalidate: true,
    resource_type: "image",
  });
  if (!["ok", "not found"].includes(result.result)) {
    throw new Error(`Cloudinary did not remove the old poster (${result.result}).`);
  }
}

async function removeLocalPoster(posterUrl) {
  const filename = path.basename(posterUrl);
  if (!filename || filename !== posterUrl.slice("/uploads/".length)) {
    throw new Error("Poster path is invalid.");
  }

  try {
    await unlink(path.join(uploadsDirectory, filename));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

function cloudinaryPublicId(value) {
  if (!cloudinaryConfigured) return null;

  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (
    url.hostname !== "res.cloudinary.com" ||
    !url.pathname.startsWith(`/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload/`)
  ) {
    return null;
  }

  const assetPath = url.pathname.split("/image/upload/")[1];
  const pathParts = assetPath.split("/").filter(Boolean);
  if (pathParts[0]?.startsWith("v") && /^v\d+$/.test(pathParts[0])) {
    pathParts.shift();
  }
  const finalPart = pathParts.pop();
  if (!finalPart || !/\.(jpg|jpeg|png|webp)$/i.test(finalPart)) return null;
  pathParts.push(finalPart.replace(/\.(jpg|jpeg|png|webp)$/i, ""));
  return pathParts.join("/");
}
