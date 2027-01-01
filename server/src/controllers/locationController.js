import { asyncHandler } from "../utils/asyncHandler.js";
import reverseGeocode from "../services/reverseGeocodeService.js";

export const reverseLocation = asyncHandler(async (req, res) => {
  const location = await reverseGeocode(Number(req.query.latitude), Number(req.query.longitude));
  res.json({ success: true, data: { location } });
});
