import { db } from "./_firebaseAdmin.js";

const slots = (() => {
  const out = [];
  const add = (id, facility, title, weekday, startTime, endTime, capacity, active=true) => {
    out.push({ id, facility, title, weekday, startTime, endTime, capacity, active });
  };

  // PALESTRA lun-ven
  for(let wd=1; wd<=5; wd++){
    add(`palestra_${wd}_1600`, "PALESTRA", "1° Turno palestra", wd, "16:00", "17:15", 30, true);
    add(`palestra_${wd}_1715`, "PALESTRA", "2° Turno palestra", wd, "17:15", "18:15", 30, true);
    add(`palestra_${wd}_2000`, "PALESTRA", "3° Turno palestra", wd, "20:00", "21:15", 30, true);
  }
  // CAMPI lun-ven (999 = illimitato)
  for(let wd=1; wd<=5; wd++){
    add(`campi_${wd}_1600`, "CAMPI", "Turno campi", wd, "16:00", "18:15", 999, true);
  }
  // PISCINA
  add(`piscina_2_1710`, "PISCINA", "Piscina", 2, "17:10", "18:00", 21, true);
  add(`piscina_3_1620`, "PISCINA", "Piscina 1° turno", 3, "16:20", "17:10", 14, true);
  add(`piscina_3_1710`, "PISCINA", "Piscina 2° turno", 3, "17:10", "18:00", 14, true);
  add(`piscina_4_1710`, "PISCINA", "Piscina", 4, "17:10", "18:00", 21, true);

  return out;
})();

export async function handler(event){
  try{
    const key = (event.queryStringParameters || {}).key;
    if(!process.env.SEED_KEY || key !== process.env.SEED_KEY){
      return { statusCode: 401, body: JSON.stringify({ error: "Non autorizzato" }) };
    }

    const batch = db.batch();
    for(const s of slots){
      const { id, ...data } = s;
      batch.set(db.collection("slots").doc(id), data, { merge: true });
    }
    await batch.commit();

    return { statusCode: 200, headers: {"Content-Type":"application/json"}, body: JSON.stringify({ ok:true, createdOrUpdated: slots.length }) };
  }catch(e){
    return { statusCode: 500, body: JSON.stringify({ error: e?.message || "Server error" }) };
  }
}
