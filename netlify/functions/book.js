import { db } from "./_firebaseAdmin.js";

export async function handler(event){
  if(event.httpMethod !== "POST") return { statusCode: 405, body: "Method not allowed" };
  try{
    const { userId, date, slotId } = JSON.parse(event.body || "{}");
    if(!userId || !date || !slotId){
      return { statusCode: 400, body: JSON.stringify({ error: "Parametri mancanti: userId, date, slotId" }) };
    }

    const slotRef = db.collection("slots").doc(slotId);
    const dayRef = db.collection("userDayBookings").doc(`${userId}__${date}`);
    const counterRef = db.collection("slotDayCounters").doc(`${slotId}__${date}`);

    await db.runTransaction(async (tx) => {
      const [slotSnap, daySnap, counterSnap] = await Promise.all([
        tx.get(slotRef),
        tx.get(dayRef),
        tx.get(counterRef),
      ]);

      if(!slotSnap.exists) throw new Error("Slot non esiste");
      const slot = slotSnap.data();
      if(slot.active === false) throw new Error("Slot non attivo");

      if(daySnap.exists) throw new Error("Hai già una prenotazione per questa data");

      const capacity = Number(slot.capacity ?? 0);
      const unlimited = capacity >= 999;

      const currentCount = counterSnap.exists ? Number(counterSnap.data().count || 0) : 0;

      if(!unlimited && currentCount >= capacity) throw new Error("Slot pieno");

      const bookingRef = db.collection("bookings").doc();
      tx.set(bookingRef, { userId, slotId, date, createdAt: new Date() });
      tx.set(dayRef, { slotId, createdAt: new Date() });
      tx.set(counterRef, { count: currentCount + 1 }, { merge: true });
    });

    return { statusCode: 200, headers: {"Content-Type":"application/json"}, body: JSON.stringify({ ok:true }) };
  }catch(e){
    return { statusCode: 400, body: JSON.stringify({ error: e?.message || "Errore" }) };
  }
}
