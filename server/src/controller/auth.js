import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const signToken = (user) =>
  jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: "1d" });

const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email });
const dummyPasswordHash = bcrypt.hashSync("devtrail-login-placeholder", 10);

export async function register(req, res) {
  const { name, email, password } = req.body;
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? dummyPasswordHash);
  if (!user || !passwordMatches) {
    return res.status(401).json({ error: { code: "BAD_LOGIN", message: "Wrong email or password." } });
  }
  res.json({ token: signToken(user), user: publicUser(user) });
}

export async function me(req, res) {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Please log in." } });
  res.json({ user: publicUser(user) });
}