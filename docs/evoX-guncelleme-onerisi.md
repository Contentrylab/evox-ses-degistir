# evoX güncelleme önerisi: "Ses Çıkışı Değiştir" (iki cihaz arasında tek tuş)

**Kategori:** Araç Kutusu
**Önerilen eylem kimliği:** `core.quicktool.audioToggle`

## Ne istiyoruz?

Araç Kutusu'na yeni bir eylem: **tek tuşla ses çıkışını iki cihaz arasında değiştirsin.**

Örnek kullanım: Kulaklık (Arctis Nova 4) ile monitör hoparlörü (Gigabyte M32Q) arasında geçiş.

- Tuşa ilk basış: ses monitöre geçer.
- İkinci basış: ses kulaklığa geri döner.
- Tuşun üzerinde o an hangi cihazın aktif olduğu görünür (ikon/başlık değişir).

## Neden?

Şu an "Ses Cihazı Değiştir" (`integration.switchAudio.set`) eylemi sadece **tek bir** cihazı varsayılan yapıyor. İki cihaz arasında gidip gelmek için iki ayrı tuş gerekiyor ya da harici bir program (.exe) "Dosya / Uygulama Aç" ile çalıştırılıyor. Kulaklık ↔ hoparlör geçişi çok yaygın bir ihtiyaç, tek tuşta olmalı.

## Ayarlar (tuş ayar paneli)

| Alan | Tür | Açıklama |
|---|---|---|
| `deviceA` | select (ses çıkışları) | 1. cihaz, örn. Kulaklık |
| `deviceB` | select (ses çıkışları) | 2. cihaz, örn. Monitör |
| `allRoles` | checkbox (varsayılan: açık) | Varsayılan + iletişim cihazını birlikte değiştir |

Liste için mevcut `listAudioOutputDevices()` kullanılabilir.

## Mantık

1. Şu anki varsayılan çıkışı oku (`IMMDeviceEnumerator.GetDefaultAudioEndpoint(eRender, eMultimedia)`).
2. Şu anki cihaz `deviceA` ise `deviceB`'ye, değilse `deviceA`'ya geç.
3. Geçişi mevcut `setDefaultAudioOutputDevice(id)` ile yap. Bu fonksiyon zaten `IPolicyConfig.SetDefaultEndpoint` ile üç rolü de ayarlıyor.
4. Tuş başlığını/ikonunu yeni cihaza göre güncelle.

### Katalog girdisi (öneri)

```js
action({
  id: 'core.quicktool.audioToggle',
  name: 'Ses Çıkışı Değiştir',
  category: 'Araç Kutusu',
  icon: 'Headphones',
  sourceIcon: '',
  purpose: 'Ses çıkışını seçilen iki cihaz arasında değiştirir (kulaklık ↔ hoparlör).',
  settingsSchema: [
    { key: 'deviceA', label: '1. Cihaz', type: 'select' },
    { key: 'deviceB', label: '2. Cihaz', type: 'select' },
  ],
  order: 125,
}),
```

### Çalıştırıcı (öneri)

```js
async function coreAudioToggle({ settings = {} }) {
  const { deviceA, deviceB } = settings;
  if (!deviceA || !deviceB) return { ok: false, note: 'İki ses cihazı seçilmeli' };
  const current = await getDefaultAudioOutputDeviceId(); // yeni yardımcı, aşağıda
  const target = current === deviceA ? deviceB : deviceA;
  const result = await setDefaultAudioOutputDevice(target);
  return { ...result, activeDeviceId: target };
}
```

`getDefaultAudioOutputDeviceId()` için `setDefaultAudioOutputDevice` içindeki PowerShell/C# betiğine benzer şekilde
`IMMDeviceEnumerator.GetDefaultAudioEndpoint(0 /*eRender*/, 1 /*eMultimedia*/).GetId()` döndüren küçük bir yardımcı yeterli.
macOS için `SwitchAudioSource -c`, Linux için `pactl get-default-sink` kullanılabilir.

## Çalışan örnek

Bu davranış Windows'ta bağımsız bir program olarak denendi ve çalışıyor (C#, `IPolicyConfig` + `IMMDeviceEnumerator`, cihaz adına göre eşleştirme). İsterseniz kaynak kodunu da gönderebiliriz.

## Şimdilik: hazır eklenti

Bu özellik yerleşik eylem olana kadar evoX Developer SDK ile yazılmış bir eklenti olarak hazır:
bu repodaki `Ses Değiştir` eklentisi (`trusted-node`, yalnızca `key.display` izni). Uygulama dosyalarına dokunmuyor ve evoX 0.3.0+ tüm sürümlerde kurulabiliyor.

## SDK için küçük öneriler

Eklentiyi yazarken karşılaştığımız iki eksik:

1. **Dinamik seçenekli `select`:** `settingsSchema` içindeki `options` manifestte sabit. Ses cihazı gibi bilgisayara göre değişen listeler için eklentinin seçenekleri çalışma anında verebilmesi (örn. `settings.setOptions(contextId, key, options)`) ya da host'un hazır bir `audio-output` alan türü sunması çok işe yarar. Şimdilik cihaz adını metin olarak yazdırıp adla eşleştiriyoruz.
2. **T1'de `storage.*`:** T1 host şu an yalnızca `key.*` ve `settings.*` yöntemlerini destekliyor; küçük durum bilgisi (örn. son seçilen cihaz) için `storage.private` T1'de de olsa iyi olur.
