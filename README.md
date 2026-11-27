# Ses Değiştir — evoX eklentisi

Tek tuşla Windows ses çıkışını **iki cihaz arasında** değiştirir: kulaklık ↔ hoparlör, kulaklık ↔ monitör…
Tuşun üzerinde o an aktif olan cihazın adı görünür.

- evoX'un resmi eklenti sistemiyle (Developer SDK, `trusted-node`) çalışır; uygulama dosyalarına dokunmaz, yama gerektirmez.
- evoX **0.3.0 ve sonraki tüm sürümlerde** kurulabilir; evoX güncellense de eklenti yerinde kalır.
- Cihazlar **adla** eşleşir, yani her bilgisayarda aynı paket çalışır. Ek program (Node, .NET kurulumu vb.) gerekmez.

## Kurulum

1. [Releases](../../releases/latest) sayfasından `ses-degistir-x.y.z.zip` dosyasını indir ve bir klasöre çıkar.
2. evoX → **Eklentiler → Geliştirici eklentileri → Yerel sürümü kur** → çıkardığın `ses-degistir` klasörünü seç.
3. Listede çıkan **Ses Değiştir** için **Güven ver** ("Riski anladım…" kutusunu işaretle) → **Etkinleştir**.
4. **Ses Değiştir** eylemini bir tuşa sürükle ve ayarlarına iki cihazın adını yaz:
   - **1. cihaz:** örn. `Arctis`
   - **2. cihaz:** örn. `M32Q`

Bu kadar. Her basışta ses diğer cihaza geçer.

### Cihaz adını nereden bulurum?

Windows **Ayarlar → Sistem → Ses → Çıkış** listesindeki ad. Adın içinde geçen tek bir kelime yeter
(büyük/küçük harf fark etmez). Örnek: `Kulaklıklar (Arctis Nova 4)` için `arctis`, `Gigabyte M32Q (NVIDIA High Definition Audio)` için `m32q`.
Eklenti klasöründeki `cihazlari-listele.cmd` dosyası da bilgisayardaki tüm ses çıkışlarını listeler.

Aynı kelime birden fazla cihazda geçiyorsa (örn. iki NVIDIA monitör) daha belirgin bir parça yaz (`M32Q`, `S24H85`).

### Tuşta ne görünür?

| Başlık | Anlamı |
|---|---|
| Cihaz adı (örn. `Arctis Nova 4`) | Şu an aktif ses çıkışı |
| `Cihaz yaz` | Ayarlarda iki cihazdan biri boş |
| `1. bulunamadı` / `2. bulunamadı` | Yazılan ad hiçbir etkin ses çıkışında geçmiyor (cihaz takılı değil veya devre dışı) |

## Nasıl çalışır?

`bin/ses-cihazi.exe` küçük bir Windows yardımcısıdır (C#, Windows'ta hazır gelen .NET Framework 4 ile derlenir):

```
ses-cihazi.exe list        # her satır: <cihaz id>\t<ad>
ses-cihazi.exe get         # varsayılan çıkışın id'si
ses-cihazi.exe set <id>    # varsayılan çıkışı (Konsol + Multimedya + İletişim) <id> yapar
```

`runtime.mjs` tuşa basıldığında şu anki çıkışı okur; 1. cihazdaysa 2.'ye, değilse 1.'ye geçirir.
Yalnızca `key.display` izni ister (tuş başlığı ve başarılı/hata göstergesi).

## Geliştirme

Gereken: Node 20+, Windows (derleyici `csc.exe` her Windows'ta `C:\Windows\Microsoft.NET\Framework64\v4.0.30319\` altında var).

```sh
npm install
npm run build        # dist/ses-degistir/ + dist/ses-degistir-<sürüm>.zip
```

Geliştirirken evoX'ta **Projeyi dev çalıştır** ile `dist/ses-degistir` klasörünü bağlayıp her derlemeden sonra **Yeniden yükle** demek yeterli.

| Yol | Ne |
|---|---|
| `src/manifest.json` | Eklenti manifesti (evoX SDK `parsePluginManifest` ile doğrulanır) |
| `src/runtime.mjs` | Eklenti kodu; derlemede SDK ile tek dosyaya paketlenir |
| `yardimci/ses-cihazi.cs` | Windows ses yardımcısı (IMMDeviceEnumerator + IPolicyConfig) |
| `plugin-ek/` | Pakete olduğu gibi eklenen dosyalar (`cihazlari-listele.cmd`) |
| `scripts/build.mjs` | Derleme + zip |
| `docs/evoX-guncelleme-onerisi.md` | evoX ekibine: bu özelliğin yerleşik eylem olarak eklenmesi önerisi |

## Lisans

MIT

---

## English

**Ses Değiştir** ("Switch Audio") is an evoX plugin that toggles the Windows default audio output between two devices with a single key, and shows the active device on the key.
It uses the official evoX Developer SDK (`trusted-node` runtime), needs no app patching and works on evoX 0.3.0+.

Install: download the release zip → evoX → Plugins → Developer plugins → *Install local version* → pick the `ses-degistir` folder → *Grant trust* → *Enable*. Drop the action on a key and type part of each device's name (e.g. `Arctis`, `M32Q`).
