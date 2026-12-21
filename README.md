# Yerel Kanban

Kendi bilgisayarında çalışan, internete ihtiyaç duymayan basit bir kanban panosu.
Hesap açman ya da bir şey kurman gerekmez, tek bir exe dosyası yeterli. Veriler
bilgisayarındaki tek bir JSON dosyasında durur.

*English summary: [see below](#english).*

![Pano](docs/screenshot-board.png)

![Kart penceresi](docs/screenshot-card.png)

## Kurulum ve başlatma

**Kanban.exe (önerilen):**

1. [Son sürüm sayfasından](https://github.com/orhnch/kanban_board_local/releases/latest)
   `Kanban.exe`'yi indir.
2. Exe'yi yalnızca ona ayıracağın bir klasöre koy, örneğin `Belgeler\Kanban`. Veriler
   exe'nin yanındaki `data` klasöründe tutulur.
3. Çift tıkla, pano kendi penceresinde açılır.

Python ya da başka bir kurulum gerekmez. Windows 10 ve 11'de çalışır.

Exe imzasız olduğu için Windows ilk açılışta "Windows bilgisayarınızı korudu" uyarısı
gösterebilir. Bu durumda **Ek bilgi**'ye, ardından **Yine de çalıştır**'a tıkla.
Tarayıcı da exe'yi indirirken benzer bir uyarı verebilir.

Pencereyi kapatınca uygulama da kapanır; son değişiklik kapanmadan önce kaydedilir.
Kanban zaten açıkken exe'ye tekrar tıklarsan ikinci bir kopya açılmaz, açık pencere
öne gelir.

Masaüstüne kısayol koymak için `Kanban.exe` → sağ tık → **Gönder** →
**Masaüstü (kısayol oluştur)**. Exe'yi sonradan başka bir klasöre taşırsan `data`
klasörünü de birlikte taşı; exe tek başına taşınırsa boş bir pano açılır.

**Kanban.bat (Python ile):** Depoyu indirdiysen ve Python 3 kuruluysa panoyu
tarayıcıda açar (<http://127.0.0.1:8765>). Kapatmak için açılan konsol penceresini kapat.

## Neler var

- **Panolar:** Birden fazla pano açabilirsin (iş, ev, proje…). Üst çubuktaki listeden
  geçiş yapılır, `⋯` menüsünden yeni pano eklenir, ad değiştirilir ya da silinir.
- **Sütunlar:** Varsayılan sütunlar *Yapılacaklar*, *Devam Ediyor* ve *Tamamlandı*.
  Sütun eklemek, adını değiştirmek (başlığa çift tık), sürükleyerek sırasını değiştirmek
  ve silmek mümkün.
- **Kartlar:** Başlık, açıklama, öncelik (Düşük / Orta / Yüksek / Acil), bitiş tarihi,
  etiketler ve kontrol listesi. **Kart ekle** kartın bütün alanlarını içeren pencereyi
  açar; kart, **Kaydet**'e basınca panoya eklenir. Kaydedilmiş bir kartı düzenlemek için
  üstüne tıkla. Pencerede yaptığın değişiklikler **Kaydet**'e basınca işlenir, **İptal**
  hepsini geri alır. **Arşivle** ve **Sil** yalnızca kaydedilmiş kartlarda görünür.
- **Kaydedilmemiş kart uyarısı:** Kart penceresinde kaydedilmemiş bir değişiklik varken
  pencereyi kapatmaya çalışırsan önce sorulur. Uygulamayı kapatırken de aynı soru gelir.
- **Sürükle-bırak:** Kartları sütunlar arasında ve sütun içinde sürükleyerek taşı.
- **Kart limiti (WIP):** Bir sütuna "en fazla N kart" sınırı koyabilirsin. Sınır aşılınca
  sütun kırmızıyla işaretlenir.
- **Tamamlanan işler sütunu:** Bu şekilde işaretlenen sütundaki kartlar gecikmiş sayılmaz
  ve kartın tamamlandığı zaman kaydedilir.
- **Bitiş tarihi uyarıları:** Gecikmiş kartlar kırmızı, bugün bitmesi gerekenler turuncu
  görünür. Üst çubukta gecikmiş kart sayısı yazar; üstüne tıklayınca yalnızca onlar listelenir.
- **Arama ve filtre:** Metin, öncelik, tarih ve etikete göre filtreleme.
- **Arşiv:** Biten işleri silmeden panodan kaldırmak için kartı ya da bütün sütunu arşivle.
  Arşivden istediğin kartı geri yükleyebilirsin.
- **Geri al:** Silme, arşivleme ve sıralama işlemlerinden sonra çıkan bildirimdeki
  **Geri al** düğmesiyle son işlemi geri alabilirsin.
- **Açık / koyu tema:** Sağ üstteki düğmeyle.
- **Türkçe / İngilizce:** Uygulama ilk açılışta Windows'un dilini kullanır. Dili sağ
  üstteki **TR / EN** düğmesiyle değiştirebilirsin; seçimin hatırlanır.

## Kısayollar

| Tuş | İşlev |
| --- | --- |
| `N` | İlk sütunda yeni kart penceresini aç |
| `/` | Aramaya git |
| `Enter` | Seçili kartı aç; kart penceresinde başlıktan açıklamaya geç |
| `Ctrl + Enter` | Kart penceresinde kaydet |
| `Ctrl + ← / →` | Seçili kartı yandaki sütuna taşı |
| `Ctrl + ↑ / ↓` | Seçili kartı sütun içinde yukarı / aşağı taşı |
| `Esc` | Pencereyi ya da menüyü kapat |

## Veriler nerede?

Tüm panolar `data/board.json` dosyasında durur. Ayrıca:

- Her gün ilk değişiklikten önce dosyanın bir kopyası `data/backups/` klasörüne alınır
  (son 30 gün saklanır).
- Panonun `⋯` menüsündeki **Yedeği indir** ile tüm verileri tek bir JSON dosyası olarak
  indirebilir, **Yedekten geri yükle** ile geri alabilirsin.
- Exe'nin klasörü OneDrive içindeyse veri dosyası da OneDrive'a yedeklenir.

Bir yedeğe dönmek istersen uygulamayı kapat, `data/backups/` içindeki dosyayı
`data/board.json` adıyla kopyala ve uygulamayı yeniden başlat.

## Güvenlik

Sunucu yalnızca `127.0.0.1` adresini dinler; aynı ağdaki başka cihazlar panoya erişemez.

## Exe'yi yeniden derleme

Arayüzde ya da sunucuda bir değişiklik yaptıysan `build_exe.bat`'a çift tıkla. Gerekli
paketleri (pywebview, PyInstaller) kurar ve yeni `Kanban.exe`'yi proje klasörüne koyar.
Derlemeden önce açık olan Kanban penceresini kapat. Derleme için Python 3 gerekir;
derlenen exe'yi çalıştırmak için gerekmez.

## Sorun giderme

- Exe'nin günlük dosyası: `%LOCALAPPDATA%\YerelKanban\kanban.log`. Açılış ve kapanış
  kayıtları burada tutulur.
- Pencere açılmıyorsa bilgisayarda Microsoft Edge WebView2 bileşeni eksik olabilir
  (Windows 11'de hazır gelir). Bu durumda `Kanban.bat` ile tarayıcıda çalışmaya devam edebilirsin.

## Gelişmiş

```powershell
.\Kanban.exe --data-dir D:\kanban       # verileri başka klasörde tut
python server.py --port 9000            # farklı port
python server.py --no-browser           # tarayıcıyı otomatik açma
```

## Dosyalar

```
Kanban.exe      Masaüstü uygulaması (build_exe.bat ile üretilir)
Kanban.bat      Tarayıcıda açan başlatıcı
kanban_app.py   Masaüstü uygulamasının kaynağı (pencere + sunucu)
server.py       Yerel sunucu (yalnızca Python standart kütüphanesi)
web/            Arayüz (HTML, CSS, JavaScript)
assets/         Uygulama simgesi (tools/make_icon.py ile üretilir)
build_exe.bat   Exe derleme betiği
docs/           README'deki ekran görüntüleri
data/           Pano verileri ve günlük yedekler (ilk açılışta oluşur)
```

## Lisans

MIT lisansıyla yayımlanıyor. Kodu kullanabilir, değiştirebilir ve dağıtabilirsin.
Ayrıntılar [LICENSE](LICENSE) dosyasında.

## English

A simple kanban board for Windows that runs entirely on your own PC. There is no
account, no cloud and no installer: download `Kanban.exe` from the
[latest release](https://github.com/orhnch/kanban_board_local/releases/latest), put it
in a folder of its own and run it. Your boards are saved to a single JSON file in a
`data` folder next to the exe, with a daily backup kept for 30 days.

![Board](docs/screenshot-board-en.png)

![Card window](docs/screenshot-card-en.png)

The interface is available in English and Turkish. It follows your Windows display
language, and you can switch it with the **EN / TR** button in the top right corner.
It supports multiple boards, drag and drop, priorities, due dates, labels, checklists,
WIP limits, an archive and undo. The exe is not code signed, so Windows SmartScreen
may warn on first launch (**More info** → **Run anyway**).
Built with Python's standard library, vanilla JavaScript and pywebview. MIT licensed.
