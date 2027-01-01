import cloudinary from "../config/cloudinary.js";
import { ApiError } from "../utils/ApiError.js";

export function hasCloudinaryConfiguration() {
  return [
    process.env.CLOUDINARY_CLOUD_NAME,
    process.env.CLOUDINARY_API_KEY,
    process.env.CLOUDINARY_API_SECRET,
  ].every((value) => typeof value === "string" && value.trim().length > 0);
}

export function assertOwnedCloudinaryPublicIds(publicIds, userId) {
  if (!Array.isArray(publicIds)) throw new ApiError(400, "Image public IDs must be an array.");
  const ownerPrefix = `rentloop/${userId}/`;
  const seenPublicIds = new Set();
  return publicIds.map((value) => {
    const publicId = typeof value === "string" ? value.trim() : "";
    const pathSegments = publicId.split("/");
    if (
      !publicId.startsWith(ownerPrefix)
      || publicId.length > 255
      || pathSegments.some((segment) => !segment || segment === "." || segment === "..")
      || seenPublicIds.has(publicId)
    ) {
      throw new ApiError(400, "An image public ID is invalid or does not belong to this account.");
    }
    seenPublicIds.add(publicId);
    return publicId;
  });
}

function getPublicIdFromCloudinaryUrl(urlPath) {
  const segments = urlPath.split("/").filter(Boolean);
  const uploadIndex = segments.indexOf("upload");
  if (uploadIndex < 0) return "";
  const assetSegments = segments.slice(uploadIndex + 1)
    .filter((segment, index) => !(index === 0 && segment.includes(",")) && !/^v\d+$/.test(segment));
  if (!assetSegments.length) return "";
  assetSegments[assetSegments.length - 1] = assetSegments[assetSegments.length - 1].replace(/\.[a-z0-9]+$/i, "");
  try {
    return assetSegments.map((segment) => decodeURIComponent(segment)).join("/");
  } catch {
    return "";
  }
}

export function assertOwnedCloudinaryAssets(assets, userId, imageUrls) {
  if (!Array.isArray(assets)) throw new ApiError(400, "Image assets must be an array.");
  const allowedUrls = new Set(imageUrls);
  const publicIds = assertOwnedCloudinaryPublicIds(assets.map((asset) => asset?.publicId), userId);
  const seenUrls = new Set();

  return assets.map((asset, index) => {
    const publicId = publicIds[index];
    const url = typeof asset?.url === "string" ? asset.url.trim() : "";
    let parsedUrl;
    try {
      parsedUrl = new URL(url);
    } catch {
      throw new ApiError(400, "A Cloudinary image asset has an invalid URL.");
    }
    if (
      !allowedUrls.has(url)
      || parsedUrl.protocol !== "https:"
      || parsedUrl.hostname !== "res.cloudinary.com"
      || getPublicIdFromCloudinaryUrl(parsedUrl.pathname) !== publicId
      || seenUrls.has(url)
    ) {
      throw new ApiError(400, "A Cloudinary image asset is invalid or does not belong to this account.");
    }
    seenUrls.add(url);
    return { url, publicId };
  });
}

function uploadImage(file, userId) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `rentloop/${userId}`,
        resource_type: "image",
        transformation: [{ width: 1600, height: 1200, crop: "limit", quality: "auto", fetch_format: "auto" }],
      },
      (error, result) => {
        if (error) return reject(error);
        if (!result?.secure_url || !result?.public_id) {
          return reject(new Error("Image provider returned incomplete image metadata."));
        }
        return resolve({ url: result.secure_url, publicId: result.public_id });
      },
    );
    stream.end(file.buffer);
  });
}

export async function deleteCloudinaryAssets(publicIds) {
  if (!publicIds.length) return { deletedPublicIds: [], failedPublicIds: [] };
  if (!hasCloudinaryConfiguration()) {
    return { deletedPublicIds: [], failedPublicIds: [...publicIds] };
  }

  const results = await Promise.allSettled(publicIds.map((publicId) =>
    cloudinary.uploader.destroy(publicId, { resource_type: "image", invalidate: true })));
  const deletedPublicIds = [];
  const failedPublicIds = [];
  results.forEach((result, index) => {
    if (result.status === "fulfilled" && ["ok", "not found"].includes(result.value?.result)) {
      deletedPublicIds.push(publicIds[index]);
    } else {
      failedPublicIds.push(publicIds[index]);
    }
  });
  return { deletedPublicIds, failedPublicIds };
}

export async function uploadCloudinaryImages(files, userId) {
  const results = await Promise.allSettled(files.map((file) => uploadImage(file, userId)));
  const uploaded = results
    .filter((result) => result.status === "fulfilled")
    .map((result) => result.value);
  const failedCount = results.length - uploaded.length;

  if (failedCount) {
    const cleanup = await deleteCloudinaryAssets(uploaded.map((image) => image.publicId));
    if (cleanup.failedPublicIds.length) {
      console.error(`Cloudinary cleanup failed for ${cleanup.failedPublicIds.length} partial upload(s).`);
    }
    throw new ApiError(
      502,
      cleanup.failedPublicIds.length
        ? "Some images could not be uploaded or cleaned up. Contact support before retrying."
        : "One or more images could not be uploaded. Please try again.",
    );
  }
  return uploaded;
}
