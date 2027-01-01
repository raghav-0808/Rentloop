import { body } from "express-validator";

export const deleteUploadedImagesRules = [
  body("publicIds").isArray({ max: 8 }),
  body("publicIds.*").isString().trim().isLength({ min: 1, max: 255 }),
];
