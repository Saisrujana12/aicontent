import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { OAuth2Client } from "google-auth-library";
import dotenv from "dotenv";

dotenv.config();

const router = express.Router();
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const USERS_FILE = path.resolve(currentDir, "../users.json");

const normalizeEmail = (email = "") => email.trim().toLowerCase();

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || "YOUR_CLIENT_ID.apps.googleusercontent.com";
const client = new OAuth2Client(GOOGLE_CLIENT_ID);
let memoryUsers = null;

if (!fs.existsSync(USERS_FILE)) {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify([]));
  } catch {
    memoryUsers = [];
  }
}

const getUsers = () => {
  if (memoryUsers) {
    return [...memoryUsers];
  }

  try {
    return JSON.parse(fs.readFileSync(USERS_FILE, "utf-8"));
  } catch {
    memoryUsers = [];
    return [];
  }
};

const saveUsers = (users) => {
  memoryUsers = [...users];

  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
  } catch (error) {
    console.warn("User storage persisted in memory only:", error.message);
  }
};

const JWT_SECRET = process.env.JWT_SECRET || "supersecretkey123";

router.post("/register", async (req, res) => {
  try {
    const { email, password, name } = req.body;
    const normalizedEmail = normalizeEmail(email);
    const normalizedName = name?.trim();
    if (!normalizedEmail || !password || !normalizedName) return res.status(400).json({ error: "Missing fields" });

    const users = getUsers();
    if (users.find((u) => normalizeEmail(u.email) === normalizedEmail)) {
      return res.status(400).json({ error: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      id: Date.now().toString(),
      email: normalizedEmail,
      password: hashedPassword,
      name: normalizedName,
    };
    users.push(newUser);
    saveUsers(users);

    const token = jwt.sign({ id: newUser.id, email: newUser.email, name: newUser.name }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: { id: newUser.id, email: newUser.email, name: newUser.name } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail || !password) return res.status(400).json({ error: "Missing fields" });

    const users = getUsers();
    const user = users.find((u) => normalizeEmail(u.email) === normalizedEmail);
    if (!user) return res.status(400).json({ error: "Invalid credentials" });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(400).json({ error: "Invalid credentials" });

    const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/google", async (req, res) => {
  try {
    const { token } = req.body;
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    const { email, name, sub: googleId } = payload;
    const normalizedEmail = normalizeEmail(email);

    const users = getUsers();
    let user = users.find((u) => normalizeEmail(u.email) === normalizedEmail);

    if (!user) {
      user = { id: googleId, email: normalizedEmail, name: name?.trim(), provider: "google" };
      users.push(user);
      saveUsers(users);
    }

    const jwtToken = jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token: jwtToken, user: { id: user.id, email: user.email, name: user.name } });
  } catch (error) {
    console.error("Google Auth Error:", error);
    res.status(401).json({ error: "Invalid Google Token" });
  }
});

export default router;
