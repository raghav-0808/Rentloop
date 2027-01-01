import { query } from "express-validator";

export const reverseLocationRules = [
  query("latitude").isFloat({ min: -90, max: 90 }),
  query("longitude").isFloat({ min: -180, max: 180 }),
];
