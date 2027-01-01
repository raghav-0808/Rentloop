import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  assertOwnedCloudinaryPublicIds,
  deleteCloudinaryAssets,
  hasCloudinaryConfiguration,
  uploadCloudinaryImages,
} from "../services/cloudinaryService.js";

export const uploadImages = asyncHandler(async (req, res) => {
  if (!req.files?.length) throw new ApiError(400, "At least one image file is required.");
  if (!hasCloudinaryConfiguration()) {
    throw new ApiError(503, "Image uploads are not configured.");
  }
  const images = await uploadCloudinaryImages(req.files, req.user.id);
  res.status(201).json({ success: true, data: { images } });
});

export const deleteUploadedImages = asyncHandler(async (req, res) => {
  if (!hasCloudinaryConfiguration()) throw new ApiError(503, "Image uploads are not configured.");
  const publicIds = assertOwnedCloudinaryPublicIds(req.body.publicIds, req.user.id);
  const cleanup = await deleteCloudinaryAssets(publicIds);
  if (cleanup.failedPublicIds.length) {
    throw new ApiError(502, `Could not remove ${cleanup.failedPublicIds.length} uploaded image(s) from Cloudinary.`);
  }
  res.json({ success: true, data: { deletedCount: cleanup.deletedPublicIds.length } });
});
