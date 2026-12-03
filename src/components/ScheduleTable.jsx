export default function ScheduleTable({ rows }) {
  return (
    <table>
      <thead>
        <tr>
          <th>Saat</th>
          <th>Ders</th>
          <th>Salon</th>
          <th>Eğitmen</th>
        </tr>
      </thead>

      <tbody>
        {" "}
        {rows.map((s) => (
          <tr key={s.id}>
            <td>{s.time}</td>
            <td>{s.lesson}</td>
            <td>{s.room}</td>
            <td>{s.trainer}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
//map her kayıt fonkisyon çalıştırır . key aynı liste içindeki satırı güncelelermeler arasında tanııtlır.
//s yerine session yazabilir önemli olan yanı adı bütün alan g,rşimlerinde kullanmak ok işaretinin sağındaki parantez jsx satırını doğrudan döndürür.her td bir veri hücresidir ve sırada başlıkların sırsıyla eşleşmelidiri.
//key için her kayıtta farklı ve zaman içinde aynı kalan ıd kullanırız .bu değer tabloya ayrıca basılmaz.

