import { db } from "./_firebaseAdmin.js";

export async function handler(event){
  if(event.httpMethod !== "POST") return { statusCode: 405, body: "Method not allowed" };
  try{
    const { userId, date } = JSON.parse(event.body || "{}");
    if(!userId || !date) return { statusCode: 400, body: JSON.stringify({ error: "Parametri mancanti: userId, date" }) };

    const dayRef = db.collection("userDayBookings").doc(`${userId}__${date}`);

    await db.runTransaction(async (tx)=>{
      const daySnap = await tx.get(dayRef);
      if(!daySnap.exists) throw new Error("Nessuna prenotazione da annullare");

      const { slotId } = daySnap.data();
      const counterRef = db.collection("slotDayCounters").doc(`${slotId}__${date}`);

      // delete booking (find one)
      const bookingQuery = db.collection("bookings")
        .where("userId","==", userId)
        .where("date","==", date)
        .limit(5);

      const bookingsSnap = await bookingQuery.get();
      bookingsSnap.forEach(doc => tx.delete(doc.ref));

      tx.delete(dayRef);

      const counterSnap = await tx.get(counterRef);
      if(counterSnap.exists){
        const current = Number(counterSnap.data().count || 0);
        tx.set(counterRef, { count: Math.max(current - 1, 0) }, { merge: true });
      }
    });

    return { statusCode: 200, headers: {"Content-Type":"application/json"}, body: JSON.stringify({ ok:true }) };
  }catch(e){
    return { statusCode: 400, body: JSON.stringify({ error: e?.message || "Errore" }) };
  }
}
