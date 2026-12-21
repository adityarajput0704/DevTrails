export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const { path, message } = result.error.issues[0];
    return res.status(400).json({
      error: { code: "INVALID_INPUT", message: `${path.join(".")}: ${message}` },
    });
  }
  req.body = result.data;
  next();
};