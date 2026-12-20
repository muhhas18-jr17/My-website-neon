import { neon } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      message: "Method not allowed"
    });
  }

  try {
    const { fullName, email, phone, password } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({
        message: "Data wajib belum lengkap"
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password minimal 8 karakter"
      });
    }

    const sql = neon(process.env.DATABASE_URL);

    const existing = await sql`
      SELECT id FROM users
      WHERE LOWER(email) = LOWER(${email})
    `;

    if (existing.length > 0) {
      return res.status(409).json({
        message: "Email sudah terdaftar"
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const result = await sql`
      INSERT INTO users
      (full_name, email, phone, password_hash)
      VALUES (
        ${fullName},
        ${email},
        ${phone || null},
        ${passwordHash}
      )
      RETURNING id, full_name, email, phone
    `;

    const user = result[0];

    const token = jwt.sign(
      { id: user.id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.setHeader("Set-Cookie",
      `mysite_token=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800`
    );

    return res.status(201).json({
      message: "Pendaftaran berhasil",
      user
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Terjadi kesalahan server"
    });
  }
}
