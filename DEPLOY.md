# Deploy adımları

Hiçbir anahtarı ya da şifreyi sohbete yapıştırma. Hepsi aşağıda yazan panellere girilir.
Sıra önemli: Supabase → Edge Functions → Vercel → GitHub Actions → telefonlar.

## 0. Hazırlık (bilgisayarında, bir kez)
```
npm install
npm run gen:vapid        # iki satır basar: VAPID_PUBLIC_KEY ve VAPID_PRIVATE_KEY
```
Bu iki değeri bir password manager'a kaydet. Private key sadece Supabase'e gider.

## 1. Supabase
1. supabase.com → **Sign in with GitHub** → New project (region: Frankfurt `eu-central-1`, Türkiye'ye en yakını).
2. **SQL Editor** → `supabase/migrations/20261223000000_init.sql` dosyasının tamamını yapıştır → Run.
   Sonra `supabase/migrations/20261224000000_fokus.sql` dosyasını da aynı şekilde yapıştır → Run. İlkini daha önce çalıştırdıysan sadece bunu çalıştırman yeter; var olan verilere dokunmaz.
   En son `supabase/migrations/20261225000000_sharing.sql` → Run.
   (CLI kullanırsan: `npx supabase link --project-ref <ref>` sonra `npx supabase db push`.)
3. **Authentication → Providers → Email**: Email açık kalsın, "Confirm email" açık.
4. **Kendi SMTP'n (şart)**: Supabase'in hazır mail'i yalnızca proje ekibine gider ve şablonları kilitlidir. **Authentication → Emails → SMTP Settings** → Custom SMTP aç. Gmail ile: host `smtp.gmail.com`, port `465`, kullanıcı ve gönderen Gmail adresin, şifre olarak Google hesabından aldığın "App password" (normal şifren değil). Sender name: `Crimson`.
   Sonra **Email Templates** içinde hem **Magic Link** hem **Confirm signup** şablonuna `{{ .Token }}` ekle (uygulama link değil kod kullanıyor; ilk girişte Confirm signup, sonrakilerde Magic Link gider). Örnek: `Your code: {{ .Token }}`
5. **Authentication → URL Configuration**: Site URL = Vercel adresin (adım 3'ten sonra geri gelip güncelle).
6. İkiniz de hesap açıp eşleştikten sonra: **Authentication → Settings → "Allow new users to sign up"** kapat. Böylece üçüncü kişi hesap bile açamaz.

## 2. Edge Functions (bildirim, takvim, hatırlatıcı)
```
npx supabase login
npx supabase link --project-ref <ref>
npx supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:sen@ornek.com CRON_SECRET=<uzun-rastgele> APP_ORIGIN=https://<vercel-adresin>
npx supabase functions deploy send-push calendar-feed reminders fokus-chat
```
`supabase/config.toml` hangi fonksiyonun login istemediğini zaten söylüyor (takvim beslemesi ve cron).
Sonra **SQL Editor**'da `supabase/cron.sql` dosyasını aç, `<PROJECT_REF>` ve `<CRON_SECRET>` yerlerini doldur, Run. Bu, hatırlatıcıları 15 dakikada bir çalıştırır (hap hatırlatıcısı, takip hatırlatıcısı ve sana giden uyarı bu sayede zamanında gelir).

## 3. Vercel
1. vercel.com → **Continue with GitHub** → Add New Project → repo'yu seç.
2. **Environment Variables** (Production + Preview):
   - `NEXT_PUBLIC_SUPABASE_URL` = Supabase → Project Settings → API → Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = aynı sayfada `anon` `public` key
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY` = adım 0'daki public key
3. Deploy. Çıkan adresi Supabase Site URL'e ve `APP_ORIGIN` secret'ına yaz.

## 4. GitHub Actions (yedek + uyanık tutma)
Repo → Settings → Secrets and variables → Actions → New repository secret:
- `SUPABASE_DB_URL` = Supabase → Project Settings → Database → Connection string → URI (Session pooler)
- `BACKUP_PASSPHRASE` = uzun rastgele bir metin (kaybedersen yedek açılmaz, password manager'a kaydet)
- `SUPABASE_URL`, `SUPABASE_ANON_KEY` = Vercel'e girdiğin değerlerin aynısı

Actions sekmesinde **Backup** ve **Keep alive** workflow'larını bir kez elle "Run workflow" ile dene.
Yedekler `backups` branch'ine şifreli `.gpg` dosyası olarak düşer (son 12 hafta tutulur).
Geri yükleme: `cat backup-YYYY-MM-DD.dump.gpg* | gpg -d > db.dump && pg_restore --data-only -d "$SUPABASE_DB_URL" db.dump` (aynı Supabase projesine).

## Foküs (sonradan eklenenler)
Uygulamayı Foküs'tan önce kurduysan sırayla:
1. SQL Editor → `supabase/migrations/20261224000000_fokus.sql` → Run.
2. `npx supabase functions deploy reminders fokus-chat`
3. Vercel yeni sürümü kendisi kurar. İki telefonda da uygulamayı bir kez kapatıp aç.

1. ve 2. adımı yapmadan da uygulama ve hap hatırlatması eskisi gibi çalışır. Sadece Foküs'un selamları gelmez, hafızası da iki telefon arasında eşitlenmez.

- **Aile hikayeleri ve lakaplar**: bu repoda yok, çünkü repo herkese açık. Sana ayrıca verilen `family-pack.json` dosyasını kendi telefonundan yükle: Foküs sekmesi → en altta "Family file". Şifrelenip Rima'nın telefonuna geçer.
- **Yemek daveti**: Foküs sekmesi → "Invite her to dinner". Günü, saati ve menüyü yaz, zarfın ne zaman geleceğini seç. Rima mühürlü zarfı Foküs'un evinde bulur.
- **İlk açılış**: Rima uygulamayı ilk kez kurup hap ayarını kaydedince Foküs kapıyı çalar (bir kez). Kapıyı açınca "kayıp yıllar" ilk hikaye olur. "Later" derse Foküs sekmesinde bekler. O akşama kadar Foküs hiç bildirim yazmaz.
- **Hikaye hızı**: haftada iki yeni hikaye, zor bir günde bir tane erken gelebilir. Aradaki günlerde Foküs bildiklerinden birini yeniden anlatır. Restoran gecelerine ve üç özel gününüze ayrılan hikayeler o günü bekler; tarihler sadece aile dosyasında durur. Sırada 8 hikaye kalınca sana haber gider.
- **Menü**: Rima zarfı açtıktan sonra ikiniz de kendi telefonunuzdan yemek ekler, değiştirir, çıkarırsınız. Kimse diğerinin yazdığını sessizce silemez.
- **Sir Dent**: davet günlerinde Foküs sekmesinde ikinizi de rahatsız eder. Bildirim göndermez, içeri de giremez.
- **Hatıra defteri**: Foküs sekmesi → "Guest book". Her yemek için ikinizden birer cümle ve kişi başı 6 fotoğraf. Fotoğraf telefonda küçültülür (yaklaşık 200 KB), şifrelenir ve sadece sayfası açılınca çözülür. Ücretsiz Supabase (500 MB) yaklaşık 1.300 fotoğraf alır; 1.000'e gelince sana uyarı çıkar. Haftalık yedek fotoğrafları da kapsar.
- **Hesap**: defterdeki her gecenin altında. Seçilen ödeme "Us" sekmesindeki borç listesine yazılır.
- **Plak rafı**: Foküs sekmesi → "The record shelf". Şarkıları tek seferde, istediğin kadar seçersin; en rahatı bilgisayar (aynı hesapla Crimson, dosyaları sürükle bırak). Şarkılar telefonda şifrelenir, veritabanına değil ayrı bir dosya kutusuna gider: ücretsiz planda 1 GB, yaklaşık 180 şarkı. Bunun için bir kez SQL Editor → `supabase/migrations/20261226000000_songs.sql` → Run (yukarıdaki fokus.sql adımından sonra; iki kez çalıştırılabilir). Bu adımdan önce eklenen şarkılar o telefonda çalar ve adım tamamlanınca kendiliğinden gider. Haftalık yedek şarkıları kapsamaz, dosyaların aslını sakla.
- **Yapay zeka (isteğe bağlı, kapalı gelir)**: Foküs'un kendi cümleleri bununla hiç ilgisiz çalışır. Açmak için bir sağlayıcı seç, sonra:
  `npx supabase secrets set FOKUS_AI_URL=<.../chat/completions adresi> FOKUS_AI_KEY=... FOKUS_AI_MODEL=...`
  Vercel'e `NEXT_PUBLIC_FOKUS_AI` = `on` ekle ve yeniden deploy et. Rima da Settings → Foküs'tan açmadıkça hiçbir şey gitmez. Açıkken sadece sohbette yazdığı son birkaç mesaj gider; kayıtlar, ruh hali ve hap bilgisi gitmez.

## Rima'nın seçimi (sonradan eklenen)
Senin telefonun onun döngüsünden ne göreceğini o seçer: her şey, sadece battaniyenin rengi ya da hiçbiri. Cevap verene kadar hiçbiri.
1. SQL Editor → `supabase/migrations/20261225000000_sharing.sql` → Run. Var olan verilere dokunmaz, iki kez çalıştırılabilir.

Bu adımı yapmadan da telefonun o kayıtları istemez ve saklamaz. Bu adımdan sonra veritabanı da senin hesabına vermez.
Sınırı: ortak parolayı bilen ve veritabanını yöneten biri isterse yine kazıp açabilir. Uygulama bunu hiçbir zaman yapmaz.

## Deneme bildirimi (sonradan eklenen)
Settings → Notifications → "Send a test to this phone": sunucudan sadece o telefona gerçek bir bildirim yollar.
1. `npx supabase functions deploy send-push`

Bu adımdan önce de düğme çalışır ama bildirimi telefon kendisi gösterir ve bunu söyler; sunucu yarısı denenmemiş olur.

## Hap takibi: tekrar eden hatırlatma ve paket fotoğrafı (sonradan eklenen)
1. SQL Editor → `supabase/migrations/20261231000000_pill_repeat.sql` → Run. Sadece sütun ekler, iki kez çalıştırılabilir.
2. `npx supabase functions deploy reminders pill-photo`

1. ve 2. adımdan önce de her şey çalışır: ek hatırlatma eskisi gibi bir kez gelir, fotoğraflar şifreli saklanır ama okunmaz.
- **Fotoğraf okuma (isteğe bağlı, kapalı gelir)**: yukarıdaki yapay zeka ayarlarının aynısını kullanır (`FOKUS_AI_URL`, `FOKUS_AI_KEY`, `FOKUS_AI_MODEL`; resim okuyabilen bir model olmalı). Sohbet için ayrı bir model istersen resim okuyan modeli `FOKUS_AI_VISION_MODEL` olarak ayrıca girebilirsin. Vercel'de `NEXT_PUBLIC_FOKUS_AI` = `on` olmalı. Rima ilk fotoğrafta bir kez "okunsun mu" sorusunu görür; "hayır" derse fotoğraflar sadece saklanır. Okunan bilgi hep öneri olarak gelir; hap kaydı asla kendiliğinden değişmez.
- Fotoğraflar telefonda şifrelenip şarkılarla aynı dosya kutusuna gider (yukarıdaki `20261226000000_songs.sql` gerekli). Açık repoya hiç girmez.

## 5. Telefonlar
1. **Önce gizli görünüm kararı**: Ana ekranda "Crimson" mı, "Notes" mu, "Weather" mı görünsün? Uygulamayı Safari'de aç → Settings → Discreet look → seç. (Sonradan değiştirirsen ana ekrandan silip tekrar eklemek gerekir.)
2. iPhone: Safari → Paylaş → **Ana Ekrana Ekle**. Bildirimler iOS'ta sadece ana ekrandan açılan uygulamada çalışır (iOS 16.4+). Android: Chrome → ⋮ → **Ana ekrana ekle** → **Yükle** (kısayol değil).
3. Rima'nın telefonu: "I'm tracking my cycle" → "Sync between our two phones" → email + kod → **Start our space** → ortak parola → çıkan davet kodunu not al.
4. Senin telefonun: "I'm the partner" → aynı akış → **Join with an invite code** → kod + aynı ortak parola.
5. Rima'nın telefonunda Settings → **Pill**: paket tipi (21+7, 21+7 placebo, 24+4, 28 kesintisiz, mini pill), mevcut paketin ilk hap günü, hap saati. Kutudaki prospektüsün "unutulan hap" kısmını buraya yapıştırmak iyi olur; uygulama kendi tıbbi tavsiyesini vermez, sadece onu gösterir. Geçmiş ayları girmek için: Pill history → "Fill in earlier months" → eski paketin ilk günü + tipi, sonra "Mark the whole pack as taken" ya da gün gün düzeltme. Doktor için: Pill history → Doctor report → 1/3/6 ay → Print (PDF) ya da CSV. Sana uyarı gitmesi ("Tell Ata if I still haven't checked in") onun anahtarıdır, varsayılan kapalı.
6. İkinizde de Settings → **Turn on notifications**. İsterseniz Settings → App lock → Face ID / PIN.
7. Siluet fotoğrafları: Us → Reveal photos → Add a photo. Fotoğraf telefonda küçültülüp şifrelenir; GitHub'a ya da Vercel'e hiç gitmez.

## Bilinen sınırlar
- Ortak parola unutulursa veri geri gelmez (sunucuda anahtar yok, bilerek).
- Face ID kilidi bir gizlilik ekranı; asıl koruma şifreleme ve telefonun kendi kilidi.
- iPhone web bildirimlerinde titreşim deseni uygulanmaz; SOS bildirimi yine gelir.
- Hap hatırlatıcıları için sunucu şunları bilir: hatırlatma saati, hap olmayan günler ve "bugün işaretledi" bilgisi. Neyin hatırlatıldığını bilmez.
- Foküs'un selamları için sunucu sadece saati bilir. Ne söyleyeceği telefonda seçilir.
- Hap hatırlatmasında Foküs'un cümlesi "pill" kelimesini açıkça söyler ve kilit ekranında görünür. Settings → Foküs'tan kapatılırsa ya da gizli görünüm açıksa eski nötr metin gelir.
- Hap modunda ovülasyon ve doğurgan günler gösterilmez (kombine haplarda aynı şekilde geçerli değil); ara/placebo günleri "withdrawal bleed" olarak görünür.
- Takvim paylaşımı açıkken tahmini tarihler (nötr başlıklarla) sunucuda şifresiz durur.
- Libya Arapçası metinleri Claude yazdı, ana dili Libya Arapçası olan biri kontrol etmedi. En az emin olduğum kelimeler `src/i18n/ar.ts` başında listeli ve satırlarda `// ?` ile işaretli.
- Ödül maddeleri şimdilik İngilizce; Arapça modda kategoriler çevrili, maddeler İngilizce görünür.
