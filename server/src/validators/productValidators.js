import { body, param, query } from "express-validator";

export const productIdRule = [param("id").isMongoId()];
export const productAvailabilityRules = [body("isAvailable").isBoolean()];

const locationRules = [
  body("state").optional({ nullable: true }).isString().trim().isLength({ max: 100 }),
  body("country").optional({ nullable: true }).isString().trim().isLength({ max: 100 }),
  body("latitude").optional({ nullable: true }).isFloat({ min: -90, max: 90 }),
  body("longitude").optional({ nullable: true }).isFloat({ min: -180, max: 180 }),
  body().custom((value) => {
    const hasLatitude = value.latitude !== undefined && value.latitude !== null && value.latitude !== "";
    const hasLongitude = value.longitude !== undefined && value.longitude !== null && value.longitude !== "";
    if (hasLatitude !== hasLongitude) throw new Error("Latitude and longitude must be provided together.");
    return true;
  }),
];

export const productRules = [
  body("title").trim().isLength({ min: 3, max: 120 }),
  body("description").trim().isLength({ min: 20, max: 5000 }),
  body("category").trim().isLength({ min: 2, max: 80 }),
  body("brand").optional({ nullable: true }).isString().trim().isLength({ max: 80 }),
  body("condition").isIn(["new", "like_new", "good", "fair"]),
  body("city").trim().isLength({ min: 2, max: 100 }),
  ...locationRules,
  body("address").optional({ nullable: true }).isString().trim().isLength({ max: 200 }),
  body("dailyPrice").isFloat({ min: 1, max: 1_000_000 }),
  body("weeklyPrice").optional({ nullable: true }).isFloat({ min: 1, max: 5_000_000 }),
  body("securityDeposit").optional().isFloat({ min: 0, max: 10_000_000 }),
  body("images").isArray({ min: 1, max: 4 }),
  body("images.*").optional().isURL({ protocols: ["https"], require_protocol: true }),
  body("imageAssets").optional().isArray({ max: 4 }),
  body("imageAssets.*.url").optional().isURL({ protocols: ["https"], require_protocol: true }),
  body("imageAssets.*.publicId").optional().isString().trim().isLength({ min: 1, max: 255 }),
  body("specifications").optional().isObject().custom((value) => {
    const entries = Object.entries(value);
    if (entries.length > 30) throw new Error("A maximum of 30 specifications are allowed.");
    for (const [key, item] of entries) {
      if (key.length > 60 || String(item).length > 200) {
        throw new Error("Specification keys and values exceed maximum length.");
      }
    }
    return true;
  }),
];

export const productUpdateRules = [
  body("title").optional().trim().isLength({ min: 3, max: 120 }),
  body("description").optional().trim().isLength({ min: 20, max: 5000 }),
  body("category").optional().trim().isLength({ min: 2, max: 80 }),
  body("brand").optional({ nullable: true }).isString().trim().isLength({ max: 80 }),
  body("condition").optional().isIn(["new", "like_new", "good", "fair"]),
  body("city").optional().trim().isLength({ min: 2, max: 100 }),
  ...locationRules,
  body("address").optional({ nullable: true }).isString().trim().isLength({ max: 200 }),
  body("dailyPrice").optional().isFloat({ min: 1, max: 1_000_000 }),
  body("weeklyPrice").optional({ nullable: true }).isFloat({ min: 1, max: 5_000_000 }),
  body("securityDeposit").optional().isFloat({ min: 0, max: 10_000_000 }),
  body("images").optional().isArray({ min: 1, max: 4 }),
  body("images.*").optional().isURL({ protocols: ["https"], require_protocol: true }),
  body("imageAssets").optional().isArray({ max: 4 }),
  body("imageAssets.*.url").optional().isURL({ protocols: ["https"], require_protocol: true }),
  body("imageAssets.*.publicId").optional().isString().trim().isLength({ min: 1, max: 255 }),
  body("specifications").optional().isObject().custom((value) => {
    const entries = Object.entries(value);
    if (entries.length > 30) throw new Error("A maximum of 30 specifications are allowed.");
    for (const [key, item] of entries) {
      if (key.length > 60 || String(item).length > 200) {
        throw new Error("Specification keys and values exceed maximum length.");
      }
    }
    return true;
  }),
  body().custom((value) => {
    if (!["title", "description", "category", "brand", "condition", "images", "imageAssets", "city", "state", "country", "latitude", "longitude", "address", "dailyPrice", "weeklyPrice", "securityDeposit", "specifications"]
      .some((field) => value[field] !== undefined)) {
      throw new Error("At least one listing field is required.");
    }
    return true;
  }),
];

export const productQueryRules = [
  query("minPrice").optional().isFloat({ min: 0 }),
  query("maxPrice").optional().isFloat({ min: 0 }).custom((value, { req }) => {
    if (req.query.minPrice !== undefined && Number(value) < Number(req.query.minPrice)) {
      throw new Error("maxPrice must be greater than or equal to minPrice.");
    }
    return true;
  }),
  query("city").optional().isString().trim().isLength({ max: 100 }),
  query("category").optional().isString().trim().isLength({ max: 80 }),
  query("search").optional().isString().trim().isLength({ max: 100 }),
  query("condition").optional().isIn(["new", "like_new", "good", "fair"]),
  query("sort").optional().isIn(["newest", "price_asc", "price_desc", "popular"]),
];
