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
| Servisler | `due.service.js`, `report.service.js` yeni; diğer servislere silme/ekleme istekleri eklendi. Sayfalar doğrudan `fetch` yapmaz (`tests/services.test.js` bunu denetler) |

**Sunum örneği — "Sil'e basınca ne oluyor?":** Üyeler → Sil → onay → Network'te
`DELETE /api/members/deleteMember/7` (204) → ardından `GET /api/members/getMembers` ile liste yenilenir.
İstek başarısız olursa onay penceresinde hata kutusu çıkar ve liste değişmez.

---

# Başlangıç projesinin belgeleri

## Studio Management UI

İzmir Tınaztepe Üniversitesi BPR215 dersinde kullanılan React + Vite stüdyo yönetim paneli. Genel Bakış, Ders Programı, Üyeler ve üye işlemleri, Salonlar, Eğitmenler ve Ders Türleri ekranlarını içerir.

## Yerelde çalıştırma

1. [Studio Management API](https://github.com/goncakoprulu/studio-management-api) projesini başlatın. Windows’ta Visual Studio’da `http` profilini seçin; terminalde proje klasöründen `dotnet run --launch-profile http` kullanabilirsiniz.
2. [Swagger’ı açın](http://localhost:5050/swagger/index.html). `GET /api/dashboard/getDashboardSummary` isteğinin JSON döndürdüğünü kontrol edin.
3. Node.js 22.12 veya üzeriyle bu deponun kökünde `npm ci`, ardından `npm run dev` çalıştırın. Paneli [localhost:5173](http://localhost:5173) adresinde açın.
4. API başka adreste çalışıyorsa `.env.example` dosyasını örnek alıp `.env.local` dosyasında `VITE_API_URL` değerini değiştirin ve Vite’ı yeniden başlatın. Bu adrese `/api` veya `/swagger` eklemeyin. Frontend adresi değişirse API’nin izinli CORS adreslerini de kontrol edin.

Üretim derlemesini kontrol etmek için: `npm run build`.

### Önceki sürümden geçiş

API ve UI depolarını birlikte güncelleyin. Çalışan API’yi durdurup güncel sürümü yeniden başlatın; ardından UI’ı yeniden çalıştırın. UI yalnızca işlem adı açıkça yazan adresleri kullanır. Örneğin üye listesi `GET /api/members/getMembers` isteğiyle gelir. Eski kısa adres için bir yedek istek gönderilmez.

Doğrulamak için Swagger’da `GET /api/members/getMembers` isteğini çalıştırın. Ardından tarayıcıda **Network → Fetch/XHR** açıkken **Üyeler** sayfasını açın. Aynı isteği seçip **Response** içindeki üyeleri ekrandaki listeyle karşılaştırın. Bu kontrolü API’nin yerel çalışma modunda yapın; herkese açık demo modu üye listesini göstermez.


## Dosya düzeni

- `src/pages/`: Sayfaların içerikleri ve ekran akışları.
- `src/layouts/DashboardLayout.jsx`: Menü, üst bar, sayfa içeriği ve footer için ortak yerleşim.
- `src/components/`: Sidebar, StatCard ve ScheduleTable gibi tekrar kullanılan parçalar.
- `src/services/`: İstek adresleri, HTTP yöntemleri ve gönderilecek veri; her konu kendi servisinde.
  - `dashboard.service.js` genel bakış özetini, `session.service.js` ders programını ve oturum işlemlerini yönetir.
  - `member.service.js` üyeler, ders kayıtları ve aidatları; `trainer.service.js` eğitmenleri ve ücretlerini yönetir.
  - `catalog.service.js` salonları ve ders türlerini listeler.
- `src/api.js`: Ortak API adresi, HTTP isteği ve hata işleme.
- `src/hooks/useResource.js`: Bir servis fonksiyonunu çalıştırır; yükleme, hata, iptal ve yenileme durumlarını yönetir.
- `src/studio-theme.css`: Renk, tipografi ve ortak görsel kimlik.

Örneğin üye listesini takip etmek için `MembersPage.jsx` → `getMembers()` (`member.service.js`) → `request()` (`api.js`) yolunu izleyin. Tarayıcıda Geliştirici Araçları → Network → Fetch/XHR bölümünde üye listesi için `GET /api/members/getMembers`, tek üye için `GET /api/members/getMemberById/1`, yeni üye için `POST /api/members/createMember` görünür. Servis adı ile URL’deki işlem adı aynıdır. Yeni bir istek eklerken adresi sayfaya değil ilgili servise yazın. Servis sözleşmesini kontrol etmek için `npm test` çalıştırın.

## Genel Bakış’ta hızlı işlemler

- **Yeni oturum** ve **Yeni üye** bağlantıları ilgili formu açar.
- **Bugünkü oturumlar** bölümünde salon seçimi, yüklenen listeyi ek bir API isteği olmadan filtreler.
- Üye listesindeki arama, ad veya tam üye numarasıyla çalışır.
