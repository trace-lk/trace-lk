const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    const firstIssue = result.error.issues?.[0];
    const message = firstIssue?.message || "Invalid request payload.";
    return res.status(400).json({
      success: false,
      message,
      errors: (result.error.issues || []).slice(0, 10).map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
  }
  req.body = result.data;
  return next();
};

const schemas = require("../validation/requests");
function validate(name) {
  if (!Object.hasOwn(schemas, name)) throw new Error("Unknown validation schema");
  return validateBody(schemas[name]);
}

module.exports = { validateBody, validate };
