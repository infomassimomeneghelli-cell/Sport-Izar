import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { db } from "./_firebaseAdmin.js";

function normalizeId(nome, cognome){
  return `${String(cognome).toLowerCase()}_${String(nome).toLowerCase()}`.replace(/\s+/g,"_");
}

export async function handler(event){
  try{
    const key = (event.queryStringParameters || {}).key;
    if(!process.env.SEED_KEY || key !== process.env.SEED_KEY){
      return { statusCode: 401, body: JSON.stringify({ error: "Non autorizzato" }) };
    }

    const csvPath = path.join(process.cwd(), "data", "users.csv");
    const raw = fs.readFileSync(csvPath, "utf-8").trim();
    const lines = raw.split(/\r?\n/);
    const header = lines[0].split(",");
    const idxNome = header.indexOf("nome");
    const idxCognome = header.indexOf("cognome");
    const idxPin = header.indexOf("pin");
    const idxAdmin = header.indexOf("admin");

    const pinCache = new Map();
    let count=0;
    const batch = db.batch();

    for(let i=1;i<lines.length;i++){
      const cols = lines[i].split(",");
      const nome = cols[idxNome]?.trim();
      const cognome = cols[idxCognome]?.trim();
      const pin = cols[idxPin]?.trim();
      const adminFlag = (cols[idxAdmin]||"").trim().toLowerCase() === "yes";

      if(!nome || !cognome || !pin) continue;

      let pinHash = pinCache.get(pin);
      if(!pinHash){
        pinHash = await bcrypt.hash(pin, 10);
        pinCache.set(pin, pinHash);
      }

      const userId = normalizeId(nome, cognome);
      batch.set(db.collection("users").doc(userId), {
        nome, cognome,
        pinHash,
        role: adminFlag ? "admin" : "user"
      }, { merge: true });
      count++;
    }

    await batch.commit();

    return { statusCode: 200, headers: {"Content-Type":"application/json"}, body: JSON.stringify({ ok:true, createdOrUpdated: count }) };
  }catch(e){
    return { statusCode: 500, body: JSON.stringify({ error: e?.message || "Server error" }) };
  }
}
