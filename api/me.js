import { neon } from "@neondatabase/serverless";
import jwt from "jsonwebtoken";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const cookie = req.headers.cookie || "";
    const token = cookie
      .split("; ")
      .find(item => item.startsWith("mysite_token="))
      ?.split("=")[1];

    if (!token) {
      return res.status(401).json({ message: "Belum login" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const sql = neon(process.env.DATABASE_URL);

    const rows = await sql`
      SELECT id, full_name, email, phone
      FROM users
      WHERE id = ${decoded.id}
      LIMIT 1
    `;

    if (!rows.length) {
      return res.status(401).json({ message: "Pengguna tidak ditemukan" });
    }

    const user = rows[0];

    return res.status(200).json({
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        phone: user.phone
      }
    });

  } catch (error) {
    return res.status(401).json({ message: "Sesi tidak valid" });
  }
}
