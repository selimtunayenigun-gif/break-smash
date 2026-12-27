# Break & Smash

Kır, parçala, ez geç! Break & Smash'te sollamak yok, önüne kim çıkarsa çarpmak var. Kaput uçar, kapı kopar, cam dağılır, motor yanar; araban pes edene kadar gittiğin her metre para yazar. Toprak, su, çamur, kar, otoban ve çölde 30 yol, 18 araba, 15 yarış seni bekliyor: monster truck'la trafik ez, drift at, dev kum solucanından kaç ya da Serbest Sürüş'te gece gündüz yol al.

Derleme gerektirmez; depo kökünde `python3 -m http.server` çalıştırıp ana adresi aç. `drift/` klasöründe ayrı bir oyun vardır.

Müzikler bu oyun için yazıldı ve `tools/music.py` ile üretildi (numpy, scipy, ffmpeg); hazır kayıt ya da başkasının ezgisi kullanılmadı. Araba modelleri `tools/bake.mjs` ile `a/*.bin` dosyalarına paketlenir.

Kayalar, eşyalar ve solucan Blender'da `tools/blend.py` ile modellenip pişirilir (`a/esya.glb`, `a/solucan.glb`). Açılışta el sallayan çarpışma test mankeni `tools/manken.py` ile yapılır (`a/manken.glb`), kemiklerini `js/dummy.js` oynatır.

Oyunu baştan sona kendi kendine deneyen test: `npm i playwright && node tools/test.mjs` (bütün bölümler, yarışlar, serbest sürüş, drift, eski kayıtlar ve ekran boyları).
