export function errorHandler(err, req, res, next) {
  if (err.code === 11000) {
    return res.status(409).json({ error: { code: "DUPLICATE", message: "That already exists." } });
  }
  const status = err.status || 500;
  if (status === 500) console.error(err);
  const message = status === 500 ? "Something went wrong." : err.message;
  res.status(status).json({ error: { code: "ERROR", message } });
}