import { db } from "./_firebaseAdmin.js";

function weekdayFromISO(dateStr){
  // JS: 0=Sun..6=Sat -> convert to 1=Mon..7=Sun
  const d = new Date(dateStr + "T00:00:00");
  const js = d.getDay();
  return js === 0 ? 7 : js; // Sunday->7
}

export async function handler(event){
  try{
    const { date, facility, userId } = event.queryStringParameters || {};
    if(!date || !facility || !userId){
      return { statusCode: 400, body: JSON.stringify({ error: "Parametri mancanti: date, facility, userId" }) };
    }

    const weekday = weekdayFromISO(date);

    const slotsSnap = await db.collection("slots")
      .where("active","==", true)
      .where("facility","==", facility)
      .where("weekday","==", weekday)
      .get();

    const slots = [];
    for(const doc of slotsSnap.docs){
      const s = doc.data();
      const counterId = `${doc.id}__${date}`;
      const counterSnap = await db.collection("slotDayCounters").doc(counterId).get();
      const booked = counterSnap.exists ? Number(counterSnap.data().count || 0) : 0;
      const capacity = Number(s.capacity ?? 0);
      const unlimited = capacity >= 999;
      const remaining = unlimited ? 999999 : Math.max(capacity - booked, 0);
      slots.push({
        id: doc.id,
        facility: s.facility,
        title: s.title,
        weekday: s.weekday,
        startTime: s.startTime,
        endTime: s.endTime,
        capacity,
        active: s.active,
        booked,
        remaining,
        unlimited
      });
    }

    // my booking for the day
    const daySnap = await db.collection("userDayBookings").doc(`${userId}__${date}`).get();
    const myBooking = daySnap.exists ? { slotId: daySnap.data().slotId, date } : null;

    slots.sort((a,b)=> (a.startTime.localeCompare(b.startTime)));

    return { statusCode: 200, headers: {"Content-Type":"application/json"}, body: JSON.stringify({ slots, myBooking }) };
  }catch(e){
    return { statusCode: 500, body: JSON.stringify({ error: e?.message || "Server error" }) };
  }
}
