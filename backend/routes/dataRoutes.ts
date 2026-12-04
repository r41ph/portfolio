import {
  body,
  matchedData,
  ValidationError,
  validationResult
} from "express-validator";
import type { AnyBulkWriteOperation, Document } from "mongodb";
import { getClient, getDb } from "../utils/database.js";
import express from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { asyncHandler, HttpError } from "../middleware/errorHandler.js";
import { withOptionalTransaction } from "../utils/transaction.js";

export const router = express.Router();

/** Positions are stored as 101, 102, ... in display order. */
const POSITION_OFFSET = 100;

const fieldErrors = validationResult.withDefaults({
  formatter: (error: ValidationError) => ({
    field: error.type === "field" ? error.path : error.type,
    error: String(error.msg)
  })
});

router.get(
  "/works",
  asyncHandler(async (_req, res) => {
    const works = await getDb()
      .collection("works")
      .find()
      .sort({ position: 1 })
      .toArray();
    res.status(200).json({ works });
  })
);

router.get(
  "/labs",
  asyncHandler(async (_req, res) => {
    const labs = await getDb()
      .collection("labs")
      .find()
      .sort({ position: 1 })
      .toArray();
    res.status(200).json({ labs });
  })
);

router.get(
  "/form/options",
  asyncHandler(async (_req, res) => {
    const options = await getDb().collection("formOptions").findOne({});
    res.status(200).json(options);
  })
);

// Every field is checked for type before it's used; sanitizers normalise case
// so "Work" and "work" are treated the same.
const validateProject = [
  body("projectType")
    .isString()
    .trim()
    .matches(/^(work|lab)$/i)
    .toLowerCase(),
  body("name").isString().trim().isLength({ min: 3, max: 100 }),
  body("image").isString().trim().notEmpty(),
  body("stack").isString().trim().notEmpty(),
  body("siteType")
    .optional({ checkFalsy: true })
    .isString()
    .trim()
    .matches(/^(e-commerce|application|website)$/i)
    .toLowerCase(),
  body("url").optional({ checkFalsy: true }).isString().isURL(),
  body("company")
    .optional({ checkFalsy: true })
    .isString()
    .trim()
    .isLength({ min: 3, max: 100 }),
  body("description")
    .optional({ checkFalsy: true })
    .isString()
    .trim()
    .isLength({ max: 90 }),
  body("position").isInt({ min: 1, max: 99 }).toInt()
];

type ProjectInput = {
  projectType: "work" | "lab";
  name: string;
  image: string;
  stack: string;
  siteType?: string;
  url?: string;
  company?: string;
  description?: string;
  position: number;
};

router.post(
  "/add/project",
  requireAuth,
  validateProject,
  asyncHandler(async (req, res) => {
    const errors = fieldErrors(req).array();
    if (errors.length) {
      res.status(400).json({ error: "Invalid project", errors });
      return;
    }

    // Only validated fields are stored: never spread req.body into a document.
    const { projectType, stack, position, ...fields } = matchedData(req, {
      includeOptionals: false
    }) as ProjectInput;
    const project: Document = {
      ...Object.fromEntries(Object.entries(fields).filter(([, v]) => v)),
      stack: stack
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    };
    const collection = getDb().collection(
      projectType === "work" ? "works" : "labs"
    );

    const insertedId = await withOptionalTransaction(
      getClient(),
      async (session) => {
        const existing = await collection
          .find({}, { session, projection: { _id: 1 } })
          .sort({ position: 1 })
          .toArray();

        // 0-based slot for the new project; past the end means append.
        const slot = Math.min(position, existing.length + 1) - 1;

        // Renumber everything in one round trip, leaving `slot` free.
        const renumber: AnyBulkWriteOperation[] = existing.map((doc, i) => ({
          updateOne: {
            filter: { _id: doc._id },
            update: {
              $set: { position: POSITION_OFFSET + 1 + i + (i >= slot ? 1 : 0) }
            }
          }
        }));
        if (renumber.length) {
          await collection.bulkWrite(renumber, { session, ordered: false });
        }

        const result = await collection.insertOne(
          { ...project, position: POSITION_OFFSET + 1 + slot },
          { session }
        );
        return result.insertedId;
      }
    );

    res.status(201).json({ id: insertedId });
  })
);

/** Fields of the single formOptions document that the dashboard may edit. */
export const FORM_OPTION_FIELDS = ["stack", "siteType", "projectType"] as const;
type FormOptionField = (typeof FORM_OPTION_FIELDS)[number];

// `option.type` becomes a field name in $push/$pull and `option.value` its
// operand, so both are strictly checked: allowlisted field, plain string value
// (an object like { "$each": [...] } would otherwise act as an update modifier).
const validateFormOption = [
  body("option").isObject(),
  body("option.type").isString().isIn(FORM_OPTION_FIELDS),
  body("option.value")
    .custom((value) => typeof value === "string")
    .trim()
    .notEmpty()
    .isLength({ max: 50 })
];

/** Throws a 400 HttpError unless validateFormOption passed. */
function readFormOption(req: express.Request): {
  type: FormOptionField;
  value: string;
} {
  if (!validationResult(req).isEmpty()) {
    throw new HttpError(400, "Invalid option");
  }
  const { option } = matchedData(req) as {
    option: { type: FormOptionField; value: string };
  };
  return option;
}

router.post(
  "/add/form/option",
  requireAuth,
  validateFormOption,
  asyncHandler(async (req, res) => {
    const option = readFormOption(req);
    const result = await getDb()
      .collection("formOptions")
      .updateOne(
        {}, // There's only one document in this collection so no ID is needed
        { $push: { [option.type]: option.value } }
      );
    res.status(200).json({ result });
  })
);

router.post(
  "/delete/form/option",
  requireAuth,
  validateFormOption,
  asyncHandler(async (req, res) => {
    const option = readFormOption(req);
    const formOptions = getDb().collection("formOptions");
    await formOptions.updateOne(
      {}, // There's only one document in this collection so no ID is needed
      { $pull: { [option.type]: option.value } }
    );
    res.status(200).json(await formOptions.findOne({}));
  })
);
