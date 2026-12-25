# Armanio Dans Akademisi — Yönetim Paneli (React)

**Armanio**, bir dans kursunun salon, eğitmen, dans stili, ders programı, üye, aidat ve tahsilat
raporlarını yöneten React + Vite panelidir. Veriyi yalnızca kendi çalıştırdığım .NET API'den
(`studio-management-api`) alır; API de Supabase PostgreSQL'e bağlanır.

**Başlangıç reposu:** [goncakoprulu/studio-management-starter](https://github.com/goncakoprulu/studio-management-starter).
Kodda eklenen kısımlar `[Armanio]` yorumuyla işaretlidir.

## Çalıştırma
1. API: `studio-management-api` klasöründe `dotnet run --launch-profile supabase` (geçici örnek veri için `--launch-profile http`; ayrıntı API README'sinde).
2. UI: bu klasörde `npm ci`, sonra `npm run dev` → [localhost:5173](http://localhost:5173).
3. API başka adresteyse `.env.local` içinde `VITE_API_URL` değerini değiştirin. Servis testleri: `npm test`.

## Supabase bağlantısı

React, Supabase'e doğrudan bağlanmaz; bu depoda veritabanı parolası veya anahtarı yoktur. Bağlantı yalnızca API'de kurulur:

1. Supabase SQL Editor'da API deposundaki `database/01`–`07` dosyalarını sırayla çalıştırın.
2. `studio_backend` rolüne parola verin ve bağlantı cümlesini API klasöründe `dotnet user-secrets` ile kaydedin.
3. API'yi `dotnet run --launch-profile supabase` ile başlatın.

Komutların tamamı: [API README — Bağlantı kurulumu](https://github.com/eylulevren/studio-management-api#bağlantı-kurulumu).

## Katkılarım

### Hazır gelen
Ortak yerleşim (`DashboardLayout`, `Sidebar`, `Toolbar`), `useResource` kancası, `api.js` istek katmanı,
üye ekleme/düzenleme, oturum ekleme/düzenleme, ders türü kayıtları, aylık aidat ve eğitmen ücreti formları.

### Eklenen / değiştirilen
| Ekran | Ne eklendi |
|---|---|
| Tüm panel | Armanio görsel kimliği: koyu lacivert zemin, cam paneller, turkuaz / mavi / pembe ışıltılar, Playfair Display başlıklar (`studio-theme.css`). Telefonda açılır menü, tabletde iki sütun |
| Genel Bakış | Vitrin kartı (sıradaki ders), sayaçlar, bugünün dersleri ve salon filtresi, tek kutuda aidat hatırlatmaları |
| Aidatlar | Tahsil edilen / bekleyen / gecikmiş toplamları; durum süzgeci ve sade tablo |
| Üyeler | Silme: onay penceresi → `DELETE deleteMember/{id}` → liste API'den yeniden alınır. Aynı adlı üyelerden yalnızca seçilen (numarasıyla) silinir |
| Salonlar / Eğitmenler / Ders Türleri | Ekleme, düzenleme, silme. API 409 dönerse ("bu salonda oturum var") mesaj onay penceresinde görünür (`CatalogPage.jsx`) |
| Ders Programı | Oturum silme (`SessionsPage.jsx`) |
| Haftalık Takvim (yeni) | Pazartesi–Pazar sütunları, hafta ileri/geri (`WeekPage.jsx`) |
| Ders Kayıtları | Üye–oturum katılımı ekleme ve yanlış kaydı kaldırma; üye yalnızca kayıtlı olduğu ders türünün başlamamış oturumuna eklenebilir (`MemberRecordsPage.jsx`) |
| Aidatlar (yeni) | Dönem / durum filtresi, aidat ekleme, ödendi ↔ bekliyor, hatalı kaydı silme, üyeye özel aylık aidat; tutar boş bırakılırsa üyenin aylık aidatı yazılır. Düzenle ile tutar ve ödeme günü düzeltilir, Ödendi yapılırken ödeme günü seçilir. O ay kaydı olmayan üyeler ayrı listelenir (`DuesPage.jsx`) |
| Raporlar (yeni) | Haftalık / aylık tahsilat ve bekleyen ayrı kartlarda, günlük grafik, **Excel'e (CSV) aktarma** ve **PDF / yazdırma**. Tahsilat oranı, rapor ayına ait aidatların ödenen kısmıdır (`ReportsPage.jsx`, `utils/export.js`) |
| Üyeler / Salonlar | Telefon ve e-posta (bekleyen aidatlarda telefon da görünür), salon kontenjanı |
| Aidatlar | Ödenmiş aidat için **makbuz**: yazdır veya PDF olarak kaydet (`Receipt.jsx`) |
| Telefon görünümü | Üye ve aidat tabloları kart olarak listelenir; işlem düğmeleri ekranda kalır |
| Bildirimler | Kaydetme, silme ve taşıma sonuçları sağ altta kısa bildirim olarak görünür (`utils/toast.js`, `Toaster.jsx`) |
| Tablolar | Üyeler ve Aidatlar'da arama, sütuna tıklayarak sıralama ve 10'arlı sayfalama; durum adreste tutulur (`#members?sort=id&dir=desc&p=2`), yenileyince korunur (`useTable.js`, `TableControls.jsx`) |
| Haftalık Takvim | Dersi başka güne sürükle-bırak veya Alt + ← / → ile taşıma; çakışma varsa API'nin 409 mesajı bildirimde çıkar. Derse tıklamak yoklamayı açar |
| Haftalık Takvim | **Geçen haftayı kopyala**: önceki haftanın dersleri (istenirse katılımcılarıyla) görüntülenen haftaya eklenir; atlanan dersler nedeniyle listelenir |
| Ders Programı | Yaklaşan / Geçmiş / Tümü görünümü ve sayfalama; tarih seçilirse o günün dersleri |
| Yoklama (yeni) | `#attendance/{oturum}`: kayıtlı üyeler için Geldi / Gelmedi (`AttendancePage.jsx`) |
| Genel Bakış | Gecikmiş aidat uyarısı: hangi üye, hangi ay, kaç ay gecikme |
| Raporlar | Yeni sekmeler: **Eğitmen hakedişi** (CSV'ye aktarma) ve **Salon kullanımı ve popülerlik** (`InsightReports.jsx`) |
| Doğrulama | Boş ad formda engellenir ve nedeni gösterilir; API'nin 400 / 409 mesajları da ekranda görünür |
| Giriş (yeni) | API'de şifre tanımlıysa giriş ekranı gösterilir, menüde "Çıkış yap" çıkar. Anahtar yalnızca açık sekmede saklanır (`LoginPage.jsx`, `auth.service.js`) |
| Sesli komut (yeni) | Sol alttaki düğmeyle sayfa açma, üye işlemleri, aidat ödemesi, oturum ekleme ve yoklama (aşağıda) |
| Bekleme listesi (yeni) | Yoklama ekranında dolu derse sıraya üye yazma ve çıkarma; yer açılınca sıradaki üye derse alınır (`components/Waitlist.jsx`, `waitlist.service.js`) |
| Telefon görünümü | Rapor tablosunun sayfayı yana taşırması giderildi; bağlantı biçimindeki düğmeler parmakla basılacak boyutta |
| Servisler | `due.service.js`, `report.service.js`, `waitlist.service.js` yeni; diğer servislere silme/ekleme istekleri eklendi. Sayfalar doğrudan `fetch` yapmaz (`tests/services.test.js` bunu denetler) |

**Sunum örneği — "Sil'e basınca ne oluyor?":** Üyeler → Sil → onay → Network'te
`DELETE /api/members/deleteMember/7` (204) → ardından `GET /api/members/getMembers` ile liste yenilenir.
İstek başarısız olursa onay penceresinde hata kutusu çıkar ve liste değişmez.

---

## Sesli komut

Sol alttaki **Sesli komut** düğmesine basıp konuşun. Tarayıcının yerleşik ses tanıması kullanılır (Chrome veya Safari);
ek servis veya ücret yoktur. Chrome sesi Google sunucularında işleyebilir.

| Söylenen | Ne olur |
|---|---|
| Menü başlığı ("Aidatlar", "Raporlar", "Ders programı"…) | Sayfa açılır |
| "Yeni üye eklemek istiyorum" | Form açılır; ad, telefon, e-posta ve aidat sorulur |
| "Ayşe Yılmaz ara" | Üye araması yapılır |
| "Üyeyi düzenle" | Üye, alan ve yeni değer sorulur |
| "Üye sil Ayşe Yılmaz" | Uyarı okunur; yalnızca "evet sil" denirse silinir |
| "Ayşe Yılmaz aidatı ödendi" | En eski ödenmemiş aidat onayla ödendi yapılır |
| "Yeni ders ekle" | Gün, saat, ders türü, salon ve eğitmen sorulur |
| "Yoklama al" | Bugünkü ders için her üyeye "geldi mi?" diye sorulur |

Üye ekleme, silme, düzenleme, ödeme ve oturum ekleme onay alınmadan kaydedilmez. Yoklamada her cevap hemen kaydedilir.
"İptal" demek veya **Durdur** düğmesi akışı keser.

Kod: `components/VoiceCommand.jsx` (düğme), `utils/voice.js` (cümleyi anlama), `utils/memberDialog.js` ve
`utils/voiceActions.js` (soru-cevap), `utils/speech.js` (tarayıcı konuşma özellikleri). İstekler yine `services/` üzerinden gider.

---

## Dosya düzeni

- `src/pages/`: Sayfalar ve ekran akışları.
- `src/layouts/DashboardLayout.jsx`: Menü, üst bar, sayfa içeriği ve alt bilgi.
- `src/components/`: Tekrar kullanılan parçalar (form, onay penceresi, tablo denetimleri, bildirim, makbuz).
- `src/services/`: İstek adresleri, HTTP yöntemleri ve gönderilen veri; her konu kendi servisinde.
- `src/api.js`: Ortak API adresi, istek ve hata işleme.
- `src/hooks/`: `useResource` (yükleme, hata, iptal, yenileme) ve `useTable` (arama, sıralama, sayfalama).

Sayfa geçişi adresin `#` sonrasıyla yapılır (`App.jsx`). Parametre örnekleri: `#registrations/2`, `#dues/2`, `#attendance/1`.

Bir isteği izlemek için: `MembersPage.jsx` → `getMembers()` (`member.service.js`) → `request()` (`api.js`) →
Network sekmesinde `GET /api/members/getMembers`.
