import bcrypt from "bcryptjs";
import { db } from "./_firebaseAdmin.js";

export async function handler(event) {
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "Method not allowed" };

  try {
    const { nome, cognome, pin } = JSON.parse(event.body || "{}");
    if (!nome || !cognome || !pin) {
      return { statusCode: 400, body: JSON.stringify({ error: "Parametri mancanti" }) };
    }

    const userId = `${String(cognome).toLowerCase()}_${String(nome).toLowerCase()}`.replace(/\s+/g, "_");
    const snap = await db.collection("users").doc(userId).get();
    if (!snap.exists) return { statusCode: 401, body: JSON.stringify({ error: "Credenziali non valide" }) };

    const u = snap.data();
    const ok = await bcrypt.compare(pin, u.pinHash);
    if (!ok) return { statusCode: 401, body: JSON.stringify({ error: "Credenziali non valide" }) };

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, nome: u.nome, cognome: u.cognome, role: u.role || "user" }),
    };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: e?.message || "Server error" }) };
  }
}
