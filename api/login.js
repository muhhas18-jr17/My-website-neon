import { neon } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email dan password wajib diisi"
      });
    }

    const sql = neon(process.env.DATABASE_URL);

    const rows = await sql`
      SELECT id, full_name, email, phone, password_hash
      FROM users
      WHERE LOWER(email) = LOWER(${email})
      LIMIT 1
    `;

    if (!rows.length || !(await bcrypt.compare(password, rows[0].password_hash))) {
      return res.status(401).json({
        message: "Email atau password salah"
      });
    }

    const user = rows[0];

    const token = jwt.sign(
      { id: String(user.id) },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.setHeader("Set-Cookie",
      `mysite_token=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800`
    );

    return res.status(200).json({
      message: "Login berhasil",
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        phone: user.phone
      }
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Terjadi kesalahan server"
    });
  }
}
