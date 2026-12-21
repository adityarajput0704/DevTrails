import "dotenv/config";
import { connectDB } from "./config/db.js";

const { default: app } = await import("./app.js");

try {
  await connectDB();
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`Server on port ${port}`));
} catch (error) {
  console.error("Startup failed:", error.message);
  process.exit(1);
}