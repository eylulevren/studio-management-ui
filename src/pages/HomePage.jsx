import StatCard from "../components/StatCard.jsx";
import ScheduleTable from "../components/Schedule Table.jsx";
import { rooms, members, trainers, sessions } from "../data/studioData.js";

export default function HomePage() {
  return (
    <>
      {
        <section className="stats" aria-label="Stüdyo Özeti">
          <StatCard label="Salon" value={rooms.length} />
          <StatCard label="Eğitmen" value={trainers.length} />
          <StatCard label="Üye" value={members.length} />
        </section>
      }
      {
        <section className="schedule" id="program">
          <h2>Bugünün Ders Programı</h2>
          <ScheduleTable rows={sessions} />
        </section>
      }
    </>
  );
}
