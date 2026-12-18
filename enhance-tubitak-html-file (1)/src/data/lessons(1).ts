// ============================================================
// Kod Mahallesi — ders verileri
// ============================================================

export interface ClassInfo {
  id: string;
  name: string;
  icon: string; // lucide key
  roof: string;
  wall: string;
  desc: string;
}

export const CLASSES: ClassInfo[] = [
  { id: 'bilisim',   name: 'Bilişim Sınıfı',   icon: 'Monitor',      roof: '#3b82c4', wall: '#e3f3ff', desc: 'Blok kodlama ve Python dünyası burada!' },
  { id: 'matematik', name: 'Matematik Sınıfı', icon: 'Ruler',        roof: '#f2b134', wall: '#fff6dd', desc: 'Sayılarla oynayalım, örüntüleri çözelim.' },
  { id: 'fen',       name: 'Fen Sınıfı',       icon: 'FlaskConical', roof: '#37b57f', wall: '#e4fbf3', desc: 'Merak et, gözlemle, öğren!' },
  { id: 'turkce',    name: 'Türkçe Sınıfı',    icon: 'BookOpen',     roof: '#ef7a50', wall: '#fff0e8', desc: 'Sözcükler bir yapboz gibi: doğru yere koy!' },
  { id: 'muzik',     name: 'Müzik Sınıfı',     icon: 'Music',        roof: '#9b6fb5', wall: '#f5eaff', desc: 'Kulaklarını aç! Ritmi yakala, melodiyi çal.' },
];

export const CLASS_POS: Record<string, { x: number; z: number; rotY: number }> = {
  bilisim:   { x: -19, z: -14, rotY: Math.PI / 2 },
  matematik: { x: -19, z: 0,   rotY: Math.PI / 2 },
  fen:       { x: -19, z: 14,  rotY: Math.PI / 2 },
  turkce:    { x: 19,  z: -14, rotY: -Math.PI / 2 },
  muzik:     { x: 19,  z: 0,   rotY: -Math.PI / 2 },
};

// ---------------- Blok kodlama dersleri ----------------
export interface BlockLesson {
  id: string; classId: string; title: string; concept: string; tip: string;
  cols: number; rows: number; start: { x: number; y: number; dir: number };
  goal: { x: number; y: number }; par: number; walls: [number, number][]; log: string;
}

export const BLOCK_LESSONS: BlockLesson[] = [
  { id: 'b1', classId: 'bilisim', title: 'İlk Adımlar', concept: 'Sıralama',
    tip: 'Bloklar yukarıdan aşağıya sırayla çalışır. Robotu bayrağa götürmek için "İleri" bloklarını üst üste ekle.',
    cols: 7, rows: 5, start: { x: 1, y: 2, dir: 0 }, goal: { x: 5, y: 2 }, par: 4,
    walls: [[2,0],[2,1],[2,3],[3,0],[3,1],[3,3],[4,0],[4,1],[4,3],[5,1]],
    log: 'İpucu: robot doğuya bakıyor. Dört "İleri" bloğu yeterli!' },
  { id: 'b3', classId: 'bilisim', title: 'Köşeyi Dön', concept: 'Sıralama',
    tip: 'Bazen yol köşe dönüyor. Önce ilerle, sonra "Sola Dön" bloğunu ekle, sonra yine ilerle.',
    cols: 8, rows: 6, start: { x: 0, y: 4, dir: 0 }, goal: { x: 4, y: 1 }, par: 7,
    walls: [[0,2],[3,1],[3,2],[6,2],[6,3],[6,4],[6,5],[7,0],[7,1],[7,2],[7,3],[7,4],[7,5]],
    log: 'Bloklarını ekle ve Çalıştır\'a bas.' },
  { id: 'b5', classId: 'matematik', title: 'Dönüş Zamanı', concept: 'Yön ve Dönüş',
    tip: 'Robot kuzeye bakıyor. Önce ilerle, sonra sağa dönerek doğuya yönel. Dönüş blokları yönünü değiştirir.',
    cols: 8, rows: 6, start: { x: 1, y: 4, dir: 3 }, goal: { x: 6, y: 1 }, par: 8,
    walls: [[0,1],[0,2],[0,3],[0,4],[2,2],[3,2],[4,2],[5,2],[6,2],[7,2],[2,3],[3,3],[4,3],[5,3],[6,3],[7,3],[2,4],[3,4],[4,4],[5,4],[6,4],[7,4],[7,1]],
    log: 'İpucu: kuzeye 3 adım, sonra sağa dön ve doğuya 5 adım.' },
  { id: 'b7', classId: 'matematik', title: 'Sarmal Yol', concept: 'Yön ve Dönüş',
    tip: 'Bu yol bir sarmal gibi içe doğru kıvrılıyor. Her köşede aynı yöne dön.',
    cols: 8, rows: 8, start: { x: 0, y: 0, dir: 0 }, goal: { x: 2, y: 3 }, par: 13,
    walls: [[0,1],[0,2],[0,3],[0,7],[1,2],[1,3],[1,7],[2,1],[2,7],[3,2],[4,3],[6,2],[6,3],[6,4],[6,5],[7,2],[7,3],[7,4],[7,5]],
    log: 'Bloklarını ekle ve Çalıştır\'a bas.' },
  { id: 'b9', classId: 'fen', title: 'Tekrar Et', concept: 'Döngüler',
    tip: 'Aynı blokları tek tek yazmak yerine "Tekrar" bloğunun içine koy. Tekrar sayısını +/− ile ayarla.',
    cols: 9, rows: 6, start: { x: 1, y: 1, dir: 0 }, goal: { x: 7, y: 4 }, par: 9,
    walls: [[1,0],[2,0],[3,0],[4,0],[5,0],[6,0],[7,0],[2,2],[3,2],[4,2],[5,2],[6,2],[2,3],[3,3],[4,3],[5,3],[6,3],[8,1],[8,2],[8,3],[8,4],[8,5],[0,5],[1,5],[2,5],[3,5],[4,5],[5,5],[7,5]],
    log: 'İpucu: 6 kez ileri, sağa dön, 3 kez ileri. Tekrar bloklarıyla kısalt!' },
  { id: 'b10', classId: 'fen', title: 'Merdiven', concept: 'Döngüler',
    tip: 'Aynı desen tekrar ediyor: ileri, sola dön, ileri, sağa dön. Bu 4 bloğu "Tekrar" bloğunun içine koy!',
    cols: 9, rows: 7, start: { x: 0, y: 5, dir: 0 }, goal: { x: 4, y: 1 }, par: 8,
    walls: [[0,4],[1,0],[1,1],[1,2],[1,6],[2,0],[2,1],[2,2],[2,6],[3,6],[4,0],[4,6],[5,0],[5,3],[5,4],[6,0],[6,3],[6,4],[6,6],[7,3],[7,5],[7,6],[8,3],[8,4],[8,5]],
    log: 'Bloklarını ekle ve Çalıştır\'a bas.' },
  { id: 'b13', classId: 'turkce', title: 'Duvara Kadar', concept: 'Koşullu Döngü',
    tip: '"Duvara Kadar İlerle" bloğu, önü kapanana kadar robotu yürütür. Uzun koridorlarda harikadır!',
    cols: 9, rows: 7, start: { x: 1, y: 5, dir: 0 }, goal: { x: 7, y: 1 }, par: 10,
    walls: [[8,1],[8,2],[8,3],[8,4],[8,5],[6,1],[6,2],[6,3],[6,4],[7,0],[8,0],[2,4],[3,4],[4,4],[5,4],[2,6],[3,6],[4,6],[5,6],[6,6],[0,3]],
    log: 'İpucu: "Duvara Kadar" ile doğuya git, sola dön, yine "Duvara Kadar" ile kuzeye git.' },
  { id: 'b15', classId: 'turkce', title: 'İki Koridor', concept: 'Koşullu Döngü',
    tip: 'Önce duvara kadar ilerle, sonra dön ve yine duvara kadar ilerle.',
    cols: 9, rows: 7, start: { x: 0, y: 0, dir: 0 }, goal: { x: 8, y: 6 }, par: 14,
    walls: [[0,6],[3,2],[4,2],[6,1],[6,2],[7,6]],
    log: 'Bloklarını ekle ve Çalıştır\'a bas.' },
  { id: 'b17', classId: 'muzik', title: 'Büyük Görev', concept: 'Hepsi Bir Arada',
    tip: 'Tüm bildiklerini birleştir! Duvara kadar ilerle, dön ve tekrar bloğuyla son koridoru geç. Hedefin tam üstünde durmalısın.',
    cols: 10, rows: 8, start: { x: 1, y: 6, dir: 0 }, goal: { x: 2, y: 1 }, par: 18,
    walls: [[9,1],[9,2],[9,3],[9,4],[9,5],[9,6],[2,0],[3,0],[4,0],[5,0],[6,0],[7,0],[8,0],[7,2],[7,3],[7,4],[7,5],[2,2],[3,2],[4,2],[5,2],[6,2],[2,5],[3,5],[4,5],[5,5],[6,5]],
    log: 'İpucu: doğuya duvara kadar, sola dön, kuzeye duvara kadar, sola dön, 6 kez ileri.' },
  { id: 'b20', classId: 'muzik', title: 'Büyük Final', concept: 'Karma Görev',
    tip: 'Son görev! Önce koridorları dolaş, sonra merdiveni tırman. Şampiyon bir kodlayıcı gibi planla!',
    cols: 12, rows: 9, start: { x: 0, y: 0, dir: 0 }, goal: { x: 7, y: 6 }, par: 21,
    walls: [[0,2],[0,4],[0,5],[0,6],[0,8],[1,5],[2,5],[2,7],[2,8],[3,2],[3,5],[4,2],[4,4],[4,7],[5,3],[5,6],[5,7],[6,2],[6,8],[7,2],[7,3],[8,2],[9,1],[9,2],[10,3],[10,5]],
    log: 'Bloklarını ekle ve Çalıştır\'a bas.' },
];

// ---------------- Python dersleri ----------------
export interface PyLesson {
  id: string; no: number; unit: number; kind: 'R' | 'O';
  title: string; concept: string; tip: string; task: string;
  starter: string; hint: string; must?: string[] | null; expected?: string[];
  cols?: number; rows?: number; start?: { x: number; y: number; dir: number };
  goal?: { x: number; y: number }; walls?: [number, number][]; par?: number;
}

export const PY_UNITS = [
  'Bloktan Komuta', 'Tekrar ve Karar', 'Yazdır ve Değişken', 'Sayılar ve Döngü',
  'Karar Verme', 'Fonksiyon ve Liste', 'Veri Yapıları', 'İleri Fonksiyonlar',
  'Metinler ve Hata Yönetimi', 'Nesne Tabanlı Programlama (OOP)', 'İleri Python ve Modüller',
];

export const PY_LESSONS: PyLesson[] = [
  // ---- Ünite 0: Bloktan Komuta (robot) ----
  { id: 't1', no: 1, unit: 0, kind: 'R', title: 'İlk Komutun', concept: 'Komut',
    tip: 'Bilgisayara komut yazarak talimat veririz. Robot, yazdığın komutları yukarıdan aşağıya sırayla yapar.\n\n  forward()\n\nBu komut robotu bir kare ileri götürür. Parantezleri () unutma!\n\nBlok → Python\n  İleri bloğu  =  forward()',
    task: 'Robotu bayrağa ulaştır. Bayrak 3 kare ileride.',
    starter: '# Robotu bayrağa götür\nforward()\n',
    hint: 'forward()\nforward()\nforward()',
    cols: 7, rows: 3, start: { x: 0, y: 1, dir: 0 }, goal: { x: 3, y: 1 },
    walls: [[2,0],[3,0],[4,0]], par: 3 },
  { id: 't3', no: 2, unit: 0, kind: 'R', title: 'Sola Dön', concept: 'Dönüş komutu',
    tip: 'Robotu çevirmek için turn_left() yaz. Robot olduğu yerde sola döner; sonra forward() ile o yöne gider.\n\n  turn_left()\n\nBlok → Python\n  İleri bloğu  =  forward()\n  Sola Dön bloğu  =  turn_left()',
    task: 'Önce ileri git, sola dön, sonra yine ileri git.',
    starter: 'forward()\nforward()\nforward()\n# şimdi sola dön ve devam et\n',
    hint: 'forward()\nforward()\nforward()\nturn_left()\nforward()\nforward()',
    cols: 7, rows: 5, start: { x: 1, y: 3, dir: 0 }, goal: { x: 4, y: 1 },
    walls: [[0,0],[0,1],[0,2],[1,0],[1,1],[3,4],[4,4]], par: 5 },
  { id: 't4', no: 3, unit: 0, kind: 'R', title: 'Sağa Dön', concept: 'Dönüş komutu',
    tip: 'turn_left() gibi bir de turn_right() var. Yolu önceden kafanda çiz: nerede dönmen gerekiyor?\n\n  turn_right()\n\nBlok → Python\n  Sağa Dön bloğu  =  turn_right()',
    task: 'Bayrağa ulaşmak için iki kez sağa dönmen gerekecek.',
    starter: 'forward()\nforward()\n# turn_right() ekle\n',
    hint: 'forward()\nforward()\nturn_right()\nforward()\nforward()\nforward()\nturn_right()\nforward()',
    cols: 7, rows: 6, start: { x: 0, y: 1, dir: 0 }, goal: { x: 1, y: 4 },
    walls: [[3,0],[3,1],[3,2],[3,3],[4,0],[4,1],[4,2],[4,3]], par: 4 },
  { id: 't5', no: 4, unit: 0, kind: 'R', title: 'Sayı Vermek', concept: 'Parametre',
    tip: 'forward() komutunun parantezinin içine sayı yazabilirsin. Sayı kadar kare ilerler. Buna parametre denir.\n\n  forward(4)\n\nBlok → Python\n  İleri bloğundaki sayı  =  forward(4)',
    task: 'forward(sayı) kullanarak bayrağa ulaş. Dönüşleri unutma!',
    starter: 'forward(2)\n# devamını sen yaz\n',
    hint: 'forward(4)\nturn_right()\nforward(3)\nturn_left()\nforward(2)',
    cols: 9, rows: 6, start: { x: 0, y: 1, dir: 0 }, goal: { x: 6, y: 4 },
    walls: [[0,3],[0,4],[3,2],[7,0],[7,1],[7,2],[7,3],[8,0],[8,1],[8,2]], par: 9 },
  { id: 't7', no: 5, unit: 0, kind: 'R', title: 'Parantez Unutuldu', concept: 'Hata ayıklama',
    tip: 'Komutların sonunda () olmalı. Parantez yoksa Python komutu çalıştıramaz.\n\n  forward()   ← doğru\n  forward     ← yanlış\n\nBlok → Python\n  Bloklar hep kapalı parantezle biter: forward()',
    task: 'Hatayı bul ve düzelt, sonra robotu bayrağa ulaştır.',
    starter: 'forward()\nforward\nforward()\nturn_left()\nforward()\n',
    hint: 'forward()\nforward()\nforward()\nturn_left()\nforward()',
    cols: 6, rows: 5, start: { x: 0, y: 3, dir: 0 }, goal: { x: 3, y: 2 },
    walls: [[0,2],[1,2],[2,0],[2,1],[3,0],[3,1]], par: 4 },

  // ---- Ünite 1: Tekrar ve Karar (robot) ----
  { id: 't8', no: 6, unit: 1, kind: 'R', title: 'for Döngüsü', concept: 'for',
    tip: 'Aynı komutu birçok kez yazmak yerine for döngüsü kullanırız.\n\n  for i in range(6):\n      forward()\n\nrange(6) → 0,1,2,3,4,5 (6 sayı). Girintiye dikkat: döngüdeki satırlar 4 boşluk içeride yazılır.',
    task: 'for döngüsüyle robotu 6 kare ilerideki bayrağa ulaştır.',
    starter: '# for ile tekrar et\n',
    hint: 'for i in range(6):\n    forward()',
    must: ['for', 'range'],
    cols: 8, rows: 3, start: { x: 0, y: 1, dir: 0 }, goal: { x: 6, y: 1 },
    walls: [[0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0],[7,0],[0,2],[1,2],[2,2],[3,2],[4,2],[5,2],[6,2],[7,2],[7,1]], par: 6 },
  { id: 't9', no: 7, unit: 1, kind: 'R', title: 'Merdiven', concept: 'for',
    tip: 'Merdiven gibi tekrar eden desenlerde for döngüsü hayat kurtarır.\n\n  for i in range(3):\n      forward()\n      turn_left()\n      forward()\n      turn_right()\n\nHer turda robot bir basamak yukarı çıkar.',
    task: 'for döngüsüyle merdiveni tırman ve bayrağa ulaş.',
    starter: '# deseni döngüye koy\n',
    hint: 'for i in range(3):\n    forward()\n    turn_left()\n    forward()\n    turn_right()',
    must: ['for'],
    cols: 9, rows: 6, start: { x: 0, y: 5, dir: 0 }, goal: { x: 3, y: 2 },
    walls: [[0,4],[2,5],[3,5],[4,5],[0,3],[1,3],[2,2],[3,4],[4,4],[4,3],[4,2],[4,1],[3,1],[2,1],[1,1],[0,1],[0,2],[1,2],[5,2],[5,3],[5,4],[5,5]], par: 12 },
  { id: 't10', no: 8, unit: 1, kind: 'R', title: 'while ve Sensör', concept: 'while',
    tip: 'wall_ahead() sensörü, önünde duvar varsa True verir. while ile "duvar yokken ilerle" diyebiliriz.\n\n  while not wall_ahead():\n      forward()\n\nKoridorun uzunluğunu bilmesen bile robot duvara kadar gider!',
    task: 'while döngüsü ve sensörle robotu bayrağa ulaştır.',
    starter: '# sensörü kullan\n',
    hint: 'while not wall_ahead():\n    forward()',
    must: ['while', 'wall_ahead'],
    cols: 8, rows: 3, start: { x: 0, y: 1, dir: 0 }, goal: { x: 5, y: 1 },
    walls: [[0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0],[7,0],[0,2],[1,2],[2,2],[3,2],[4,2],[5,2],[6,2],[7,2],[6,1],[7,1]], par: 5 },
  { id: 't11', no: 9, unit: 1, kind: 'R', title: 'Duvar ve Bayrak', concept: 'while',
    tip: 'İki koridoru da while ile geçebilirsin: duvara kadar git, dön, duvara kadar git.\n\n  while not wall_ahead():\n      forward()\n  turn_left()\n  while not wall_ahead():\n      forward()',
    task: 'İki koridoru while döngüleriyle geç ve bayrağa ulaş.',
    starter: '# iki koridor, iki while\n',
    hint: 'while not wall_ahead():\n    forward()\nturn_left()\nwhile not wall_ahead():\n    forward()',
    must: ['while'],
    cols: 8, rows: 5, start: { x: 0, y: 2, dir: 0 }, goal: { x: 4, y: 1 },
    walls: [[5,2],[6,2],[7,2],[4,0],[5,0],[6,0],[7,0],[0,0],[1,0],[2,0],[3,0],[0,4],[1,4],[2,4],[3,4],[4,4],[5,4],[6,4],[7,4],[0,1],[1,1],[2,1],[3,1],[5,1],[6,1],[7,1],[0,3],[1,3],[2,3],[3,3],[5,3],[6,3],[7,3]], par: 6 },
  { id: 't12', no: 10, unit: 1, kind: 'R', title: 'Duvara Çarpmadan', concept: 'if / else',
    tip: 'if ile karar veririz: "eğer duvar varsa sola dön, yoksa ilerle".\n\n  if wall_ahead():\n      turn_left()\n  else:\n      forward()',
    task: 'if / else kullanarak robotu bayrağa ulaştır.',
    starter: 'forward()\n# duvar var mı diye bak\n',
    hint: 'forward()\nif wall_ahead():\n    turn_left()\nelse:\n    forward()\nforward()',
    must: ['if', 'else'],
    cols: 4, rows: 2, start: { x: 0, y: 1, dir: 0 }, goal: { x: 1, y: 0 },
    walls: [[2,1],[3,1],[0,0],[2,0],[3,0]], par: 3 },

  // ---- Ünite 2: Yazdır ve Değişken (çıktı) ----
  { id: 't31', no: 11, unit: 2, kind: 'O', title: 'Merhaba Dünya', concept: 'print()',
    tip: 'print() komutu ekrana yazı yazar. Yazılar tırnak içine alınır.\n\n  print("Merhaba")',
    task: 'Ekrana tam olarak  Merhaba Dünya  yazdır.',
    starter: '# print() ile ekrana bir şey yazdır\n',
    hint: 'print("Merhaba Dünya")',
    expected: ['Merhaba Dünya'] },
  { id: 't32', no: 12, unit: 2, kind: 'O', title: 'Hesap Makinesi', concept: 'print() ve işlem',
    tip: 'print() içine işlem de yazabilirsin. Python önce işlemi yapar, sonucu yazar.\n\n  print(3 + 4)   →  7',
    task: '3 ile 4\'ün toplamını yazdır.',
    starter: '# toplamı yazdır\n',
    hint: 'print(3 + 4)',
    expected: ['7'] },
  { id: 't33', no: 13, unit: 2, kind: 'O', title: 'Değişken', concept: 'Değişken',
    tip: 'Değişken, bir değeri saklayan kutudur. = işaretiyle kutuya değer koyarız.\n\n  ad = "Ada"\n  print(ad)',
    task: 'ad değişkenine "Ada" yaz, sonra ad\'ı yazdır.',
    starter: '# ad kutusunu hazırla\n',
    hint: 'ad = "Ada"\nprint(ad)',
    must: ['ad ='],
    expected: ['Ada'] },
  { id: 't34', no: 14, unit: 2, kind: 'O', title: 'Değişkenlerle İşlem', concept: 'Değişken',
    tip: 'Değişkenlerin içindeki değerlerle işlem yapabiliriz.\n\n  x = 5\n  y = 7\n  print(x + y)   →  12',
    task: 'x=5, y=7 olsun. x ile y\'nin toplamını yazdır.',
    starter: 'x = 5\ny = 7\n# toplamı yazdır\n',
    hint: 'x = 5\ny = 7\nprint(x + y)',
    expected: ['12'] },
  { id: 't35', no: 15, unit: 2, kind: 'O', title: 'Yazıları Birleştir', concept: 'Metin birleştirme',
    tip: 'İki yazıyı + ile yan yana getirebilirsin.\n\n  print("Mer" + "haba")   →  Merhaba',
    task: '"Kod" ve "Mahallesi" yazılarını birleştirip yazdır.',
    starter: '# iki yazıyı birleştir\n',
    hint: 'print("Kod" + "Mahallesi")',
    expected: ['KodMahallesi'] },
  { id: 't36', no: 16, unit: 2, kind: 'O', title: 'Bölme ve Kalan', concept: '// ve %',
    tip: '// tam bölme, % kalan verir.\n\n  print(17 // 5)   →  3\n  print(17 % 5)    →  2',
    task: '17\'yi 5\'e böl: önce bölüm, sonra kalanı yazdır.',
    starter: '# bölüm ve kalan\n',
    hint: 'print(17 // 5)\nprint(17 % 5)',
    expected: ['3', '2'] },

  // ---- Ünite 3: Sayılar ve Döngü (çıktı) ----
  { id: 't37', no: 17, unit: 3, kind: 'O', title: "1'den 5'e Say", concept: 'for ve range',
    tip: 'range(1, 6) → 1,2,3,4,5 üretir. Son sayı dahil DEĞİL, dikkat!\n\n  for i in range(1, 6):\n      print(i)',
    task: '1\'den 5\'e kadar sayıları alt alta yazdır.',
    starter: '# range ile say\n',
    hint: 'for i in range(1, 6):\n    print(i)',
    must: ['for', 'range'],
    expected: ['1', '2', '3', '4', '5'] },
  { id: 't38', no: 18, unit: 3, kind: 'O', title: 'Çift Sayılar', concept: 'range adımı',
    tip: 'range(2, 11, 2) → 2,4,6,8,10. Üçüncü sayı "adım"dır.\n\n  for i in range(2, 11, 2):\n      print(i)',
    task: '2\'den 10\'a kadar çift sayıları yazdır.',
    starter: '# adım büyüklüğünde say\n',
    hint: 'for i in range(2, 11, 2):\n    print(i)',
    expected: ['2', '4', '6', '8', '10'] },
  { id: 't39', no: 19, unit: 3, kind: 'O', title: 'Toplam Bulalım', concept: 'Biriktirici',
    tip: 'Toplamı bir kutuda biriktiririz. += "kutuya ekle" demektir.\n\n  toplam = 0\n  for i in range(1, 6):\n      toplam += i\n  print(toplam)   →  15',
    task: '1\'den 5\'e kadar sayıların toplamını yazdır.',
    starter: 'toplam = 0\n# döngüyle biriktir\n',
    hint: 'toplam = 0\nfor i in range(1, 6):\n    toplam += i\nprint(toplam)',
    must: ['+='],
    expected: ['15'] },
  { id: 't40', no: 20, unit: 3, kind: 'O', title: 'Geri Sayım', concept: 'range ters',
    tip: 'Adım negatif olursa geri sayar: range(5, 0, -1) → 5,4,3,2,1.\n\n  for i in range(5, 0, -1):\n      print(i)',
    task: '5\'ten 1\'e geri sayarak yazdır.',
    starter: '# ters yönde say\n',
    hint: 'for i in range(5, 0, -1):\n    print(i)',
    expected: ['5', '4', '3', '2', '1'] },

  // ---- Ünite 4: Karar Verme (çıktı) ----
  { id: 't41', no: 21, unit: 4, kind: 'O', title: 'Büyük mü Küçük mü', concept: 'if / else',
    tip: 'Karşılaştırma yaparız: > büyük, < küçük, == eşit demektir.\n\n  if 7 > 5:\n      print("Büyük")\n  else:\n      print("Küçük")',
    task: '7 ile 5\'i karşılaştır: büyük olanı yazdır.',
    starter: '# karşılaştır ve yazdır\n',
    hint: 'if 7 > 5:\n    print("Büyük")\nelse:\n    print("Küçük")',
    must: ['if', 'else'],
    expected: ['Büyük'] },
  { id: 't42', no: 22, unit: 4, kind: 'O', title: 'Tek mi Çift mi', concept: '% ile karar',
    tip: 'Bir sayının 2 ile bölümünden kalan 0 ise çift, değilse tektir.\n\n  if 8 % 2 == 0:\n      print("Çift")\n  else:\n      print("Tek")',
    task: '8 sayısının tek mi çift mi olduğunu yazdır.',
    starter: '# kalanla karar ver\n',
    hint: 'if 8 % 2 == 0:\n    print("Çift")\nelse:\n    print("Tek")',
    expected: ['Çift'] },
  { id: 't43', no: 23, unit: 4, kind: 'O', title: 'elif ile Not', concept: 'elif',
    tip: 'Birden çok ihtimalde elif kullanırız.\n\n  not_puan = 85\n  if not_puan >= 90:\n      print("Pekiyi")\n  elif not_puan >= 70:\n      print("İyi")\n  else:\n      print("Geliştir")',
    task: 'not_puan = 85 için doğru notu yazdır.',
    starter: 'not_puan = 85\n# elif ile karar ver\n',
    hint: 'not_puan = 85\nif not_puan >= 90:\n    print("Pekiyi")\nelif not_puan >= 70:\n    print("İyi")\nelse:\n    print("Geliştir")',
    must: ['elif'],
    expected: ['İyi'] },
  { id: 't44', no: 24, unit: 4, kind: 'O', title: 'En Büyük Sayı', concept: 'Karşılaştırma',
    tip: 'İki sayıyı karşılaştırıp büyük olanı seçebiliriz.\n\n  a = 12\n  b = 9\n  if a > b:\n      print(a)\n  else:\n      print(b)',
    task: 'a=12, b=9 olsun. Büyük olanı yazdır.',
    starter: 'a = 12\nb = 9\n# büyük olanı seç\n',
    hint: 'a = 12\nb = 9\nif a > b:\n    print(a)\nelse:\n    print(b)',
    expected: ['12'] },

  // ---- Ünite 5: Fonksiyon ve Liste (çıktı) ----
  { id: 't45', no: 25, unit: 5, kind: 'O', title: 'Selamlama', concept: 'def',
    tip: 'Fonksiyon, tekrar kullanılan kod paketidir. def ile tanımlanır.\n\n  def selamla(isim):\n      print("Merhaba " + isim)\n\n  selamla("Ada")',
    task: 'selamla adında bir fonksiyon tanımla ve "Ada" ile çağır.',
    starter: '# fonksiyonu tanımla\n',
    hint: 'def selamla(isim):\n    print("Merhaba " + isim)\n\nselamla("Ada")',
    must: ['def'],
    expected: ['Merhaba Ada'] },
  { id: 't46', no: 26, unit: 5, kind: 'O', title: 'Listede Dolaş', concept: 'Liste',
    tip: 'Liste, birden çok değeri tek kutuda tutar: [1, 2, 3]. for ile içinde dolaşırız.\n\n  meyveler = ["elma", "armut"]\n  for m in meyveler:\n      print(m)',
    task: 'meyveler listesini alt alta yazdır.',
    starter: 'meyveler = ["elma", "armut", "kiraz"]\n# listede dolaş\n',
    hint: 'meyveler = ["elma", "armut", "kiraz"]\nfor m in meyveler:\n    print(m)',
    must: ['for'],
    expected: ['elma', 'armut', 'kiraz'] },
  { id: 't47', no: 27, unit: 5, kind: 'O', title: 'Listeye Ekle', concept: 'append',
    tip: 'append() listeye yeni eleman ekler.\n\n  sayilar = [1, 2]\n  sayilar.append(3)\n  print(sayilar)   →  [1, 2, 3]',
    task: 'sayilar listesine 3 ekle ve listeyi yazdır.',
    starter: 'sayilar = [1, 2]\n# 3 ekle\n',
    hint: 'sayilar = [1, 2]\nsayilar.append(3)\nprint(sayilar)',
    must: ['append'],
    expected: ['[1, 2, 3]'] },
  { id: 't48', no: 28, unit: 5, kind: 'O', title: 'Liste Raporu', concept: 'len ve sum',
    tip: 'len() listenin uzunluğunu, sum() elemanların toplamını verir.\n\n  print(len([1, 2, 3]))   →  3\n  print(sum([1, 2, 3]))   →  6',
    task: 'sayilar listesinin uzunluğunu ve toplamını yazdır.',
    starter: 'sayilar = [4, 8, 15, 16, 23, 42]\n# raporu yazdır\n',
    hint: 'sayilar = [4, 8, 15, 16, 23, 42]\nprint(len(sayilar))\nprint(sum(sayilar))',
    expected: ['6', '108'] },

  // ---- Ünite 6: Veri Yapıları (çıktı) ----
  { id: 't49', no: 29, unit: 6, kind: 'O', title: 'Liste Dilimleri', concept: 'Dilimleme',
    tip: 'liste[1:3] → 1. ve 2. elemanlar (başlangıç dahil, bitiş hariç).\n\n  print([10, 20, 30, 40][1:3])   →  [20, 30]',
    task: 'sayilar listesinden 2. ve 3. elemanları yazdır.',
    starter: 'sayilar = [10, 20, 30, 40]\n# dilimi yazdır\n',
    hint: 'sayilar = [10, 20, 30, 40]\nprint(sayilar[1:3])',
    expected: ['[20, 30]'] },
  { id: 't50', no: 30, unit: 6, kind: 'O', title: 'Sözlük (dict)', concept: 'dict',
    tip: 'Sözlük, anahtar-değer çiftleri tutar.\n\n  ogrenci = {"ad": "Ada", "puan": 95}\n  print(ogrenci["ad"])   →  Ada',
    task: 'ogrenci sözlüğündeki "ad" değerini yazdır.',
    starter: 'ogrenci = {"ad": "Ada", "puan": 95}\n# ad değerini yazdır\n',
    hint: 'ogrenci = {"ad": "Ada", "puan": 95}\nprint(ogrenci["ad"])',
    expected: ['Ada'] },
  { id: 't51', no: 31, unit: 6, kind: 'O', title: 'Kümeler (set)', concept: 'set ve in',
    tip: 'Küme, tekrarları atar. in ile "içinde var mı" diye bakarız.\n\n  print(3 in {1, 2, 3})   →  True',
    task: '3 sayısının kümede olup olmadığını yazdır.',
    starter: '# in ile kontrol et\n',
    hint: 'print(3 in {1, 2, 3})',
    expected: ['True'] },
  { id: 't52', no: 32, unit: 6, kind: 'O', title: 'Liste Metotları', concept: 'sort ve pop',
    tip: 'sort() listeyi sıralar, pop() son elemanı çıkarır.\n\n  sayilar = [3, 1, 2]\n  sayilar.sort()\n  print(sayilar)   →  [1, 2, 3]',
    task: 'sayilar listesini sırala ve yazdır.',
    starter: 'sayilar = [3, 1, 2]\n# sırala\n',
    hint: 'sayilar = [3, 1, 2]\nsayilar.sort()\nprint(sayilar)',
    must: ['sort'],
    expected: ['[1, 2, 3]'] },

  // ---- Ünite 7: İleri Fonksiyonlar (çıktı) ----
  { id: 't53', no: 33, unit: 7, kind: 'O', title: 'List Comprehension', concept: 'Comprehension',
    tip: 'Tek satırda liste üretebilirsin:\n\n  kareler = [i * i for i in range(5)]\n  print(kareler)   →  [0, 1, 4, 9, 16]',
    task: '0\'dan 4\'e kadar sayıların karelerini tek satırda üret ve yazdır.',
    starter: '# comprehension ile üret\n',
    hint: 'kareler = [i * i for i in range(5)]\nprint(kareler)',
    must: ['for', 'in'],
    expected: ['[0, 1, 4, 9, 16]'] },
  { id: 't54', no: 34, unit: 7, kind: 'O', title: 'enumerate ve zip', concept: 'enumerate',
    tip: 'enumerate() hem sırayı hem değeri verir.\n\n  for i, m in enumerate(["elma", "armut"]):\n      print(i, m)',
    task: 'meyveleri sırasıyla birlikte yazdır.',
    starter: 'meyveler = ["elma", "armut"]\n# enumerate kullan\n',
    hint: 'meyveler = ["elma", "armut"]\nfor i, m in enumerate(meyveler):\n    print(i, m)',
    must: ['enumerate'],
    expected: ['0 elma', '1 armut'] },
  { id: 't55', no: 35, unit: 7, kind: 'O', title: 'Lambda ve sorted', concept: 'lambda',
    tip: 'lambda, isimsiz küçük fonksiyondur. sorted() key ile sıralama yapar.\n\n  print(sorted([3, 1, 2]))   →  [1, 2, 3]',
    task: 'sayilar listesini sorted ile sıralayıp yazdır.',
    starter: 'sayilar = [5, 2, 8, 1]\n# sorted kullan\n',
    hint: 'sayilar = [5, 2, 8, 1]\nprint(sorted(sayilar))',
    must: ['sorted'],
    expected: ['[1, 2, 5, 8]'] },
  { id: 't56', no: 36, unit: 7, kind: 'O', title: 'map ve filter', concept: 'map / filter',
    tip: 'map her elemana fonksiyon uygular, filter seçer.\n\n  print(list(map(str, [1, 2])))   →  [\'1\', \'2\']',
    task: 'sayilar listesindeki çift sayıları filter ile seç ve yazdır.',
    starter: 'sayilar = [1, 2, 3, 4, 5, 6]\n# filter kullan\n',
    hint: 'sayilar = [1, 2, 3, 4, 5, 6]\nprint(list(filter(lambda x: x % 2 == 0, sayilar)))',
    must: ['filter'],
    expected: ['[2, 4, 6]'] },

  // ---- Ünite 8: Metinler ve Hata Yönetimi (çıktı) ----
  { id: 't57', no: 37, unit: 8, kind: 'O', title: 'f-string', concept: 'f-string',
    tip: 'f-string ile değişkeni yazının içine gömeriz:\n\n  ad = "Ada"\n  print(f"Merhaba {ad}!")   →  Merhaba Ada!',
    task: 'ad değişkenini f-string ile cümleye göm ve yazdır.',
    starter: 'ad = "Ada"\n# f-string yaz\n',
    hint: 'ad = "Ada"\nprint(f"Merhaba {ad}!")',
    must: ['f"'],
    expected: ['Merhaba Ada!'] },
  { id: 't58', no: 38, unit: 8, kind: 'O', title: 'Metin Metotları', concept: 'upper / split / join',
    tip: 'Metinlerin metotları vardır: upper() büyütür, split() böler, join() birleştirir.\n\n  print("ada".upper())   →  ADA',
    task: '"ada" yazısını büyük harfle yazdır.',
    starter: '# upper kullan\n',
    hint: 'print("ada".upper())',
    must: ['upper'],
    expected: ['ADA'] },
  { id: 't59', no: 39, unit: 8, kind: 'O', title: 'try / except', concept: 'Hata yakalama',
    tip: 'try bloğundaki hata except ile yakalanır, program çökmez.\n\n  try:\n      print(10 / 0)\n  except:\n      print("Hata!")',
    task: 'Sıfıra bölme hatasını yakala ve "Hata!" yazdır.',
    starter: '# hatayı yakala\n',
    hint: 'try:\n    print(10 / 0)\nexcept:\n    print("Hata!")',
    must: ['try', 'except'],
    expected: ['Hata!'] },

  // ---- Ünite 9: OOP (çıktı) ----
  { id: 't60', no: 40, unit: 9, kind: 'O', title: 'Sınıf ve Nesne', concept: 'class',
    tip: 'Sınıf, nesnelerin şablonudur. __init__ nesnenin doğduğu yerdir.\n\n  class Kedi:\n      def __init__(self, isim):\n          self.isim = isim\n\n  k = Kedi("Pamuk")\n  print(k.isim)',
    task: 'Kedi sınıfı tanımla, "Pamuk" isimli bir kedi üret ve ismini yazdır.',
    starter: '# sınıfı tanımla\n',
    hint: 'class Kedi:\n    def __init__(self, isim):\n        self.isim = isim\n\nk = Kedi("Pamuk")\nprint(k.isim)',
    must: ['class', 'def __init__'],
    expected: ['Pamuk'] },
  { id: 't61', no: 41, unit: 9, kind: 'O', title: 'Kalıtım (Inheritance)', concept: 'Kalıtım',
    tip: 'Sınıf başka bir sınıftan türeyebilir: class Kopek(Kedi). Türetilen sınıf, üst sınıfın her şeyini alır.\n\n  class Kopek(Kedi):\n      pass',
    task: 'Kedi sınıfından türeyen Kopek sınıfı tanımla, nesne üret ve ismini yazdır.',
    starter: 'class Kedi:\n    def __init__(self, isim):\n        self.isim = isim\n\n# Kopek sınıfını tanımla\n',
    hint: 'class Kedi:\n    def __init__(self, isim):\n        self.isim = isim\n\nclass Kopek(Kedi):\n    pass\n\nk = Kopek("Karabaş")\nprint(k.isim)',
    must: ['class Kopek(Kedi)'],
    expected: ['Karabaş'] },

  // ---- Ünite 10: İleri Python ve Modüller (çıktı) ----
  { id: 't62', no: 42, unit: 10, kind: 'O', title: 'Modüller (math)', concept: 'import math',
    tip: 'Hazır araçlar modüllerdedir. import math ile matematik araçlarını getiririz.\n\n  import math\n  print(math.sqrt(16))   →  4.0',
    task: 'math modülüyle 16\'nın karekökünü yazdır.',
    starter: '# math modülünü kullan\n',
    hint: 'import math\nprint(math.sqrt(16))',
    must: ['import math'],
    expected: ['4.0'] },
  { id: 't63', no: 43, unit: 10, kind: 'O', title: 'Büyük Final: Veri İşleme', concept: 'Karma',
    tip: 'Öğrendiklerini birleştir: liste, döngü, koşul ve f-string.\n\n  puanlar = [85, 92, 78]\n  for p in puanlar:\n      if p >= 85:\n          print(f"Geçti: {p}")',
    task: '85 ve üzeri puanları f-string ile yazdır.',
    starter: 'puanlar = [85, 92, 78]\n# döngü ve koşul kullan\n',
    hint: 'puanlar = [85, 92, 78]\nfor p in puanlar:\n    if p >= 85:\n        print(f"Geçti: {p}")',
    must: ['for', 'if'],
    expected: ['Geçti: 85', 'Geçti: 92'] },
];

// ---------------- JS dersleri ----------------
export interface JsLesson { id: number; title: string; concept: string; tip: string; task: string; start: string; hint: string; expect: string[]; }
export const JS_LESSONS: JsLesson[] = [
  { id: 1, title: 'İlk Mesajın', concept: 'console.log',
    tip: 'JavaScript, web sitelerini canlandıran dildir. Ekrana yazı yazdırmak için console.log kullanılır.\n\n  console.log("Merhaba");\n\nYazıyı tırnak içine alırız. Satır sonuna ; koymak alışkanlıktır.',
    task: 'Ekrana Merhaba Dünya yazdır.', start: '// Kodunu buraya yaz\n', hint: 'console.log("Merhaba Dünya");', expect: ['Merhaba Dünya'] },
  { id: 2, title: 'Değişkenler', concept: 'let',
    tip: 'let ile bir kutu açıp içine değer koyarız.\n\n  let ad = "Ada";\n  let yas = 10;\n  console.log(yas + 1);\n\nKutunun adını yazarsak içindeki değer kullanılır.',
    task: 'sayi kutusunu 2 ile çarpıp sonucu yazdır. (14 çıkmalı)',
    start: 'let sayi = 7;\n// sayi kutusunu 2 ile çarpıp yazdır\n', hint: 'console.log(sayi * 2);', expect: ['14'] },
  { id: 3, title: 'Karar Verme', concept: 'if',
    tip: 'if ile koşul kontrolü yaparız.\n\n  if (yas >= 18) {\n    console.log("Yetişkin");\n  } else {\n    console.log("Çocuk");\n  }',
    task: 'yas = 12 ise "Çocuk" yazdır.', start: 'let yas = 12;\n// if ile karar ver\n',
    hint: 'if (yas >= 18) {\n  console.log("Yetişkin");\n} else {\n  console.log("Çocuk");\n}', expect: ['Çocuk'] },
  { id: 4, title: 'Döngüler', concept: 'for',
    tip: 'for döngüsü bir işi tekrarlar.\n\n  for (let i = 1; i <= 3; i++) {\n    console.log(i);\n  }',
    task: '1\'den 3\'e kadar sayıları yazdır.', start: '// for döngüsü yaz\n',
    hint: 'for (let i = 1; i <= 3; i++) {\n  console.log(i);\n}', expect: ['1', '2', '3'] },
  { id: 5, title: 'Fonksiyonlar', concept: 'function',
    tip: 'function ile kendi komutunu tanımlarsın.\n\n  function selamla(isim) {\n    console.log("Merhaba " + isim);\n  }\n  selamla("Ada");',
    task: 'selamla fonksiyonu tanımla ve "Ada" ile çağır.', start: '// fonksiyonu tanımla\n',
    hint: 'function selamla(isim) {\n  console.log("Merhaba " + isim);\n}\nselamla("Ada");', expect: ['Merhaba Ada'] },
  { id: 6, title: 'Diziler', concept: 'array',
    tip: 'Dizi, birden çok değeri tek kutuda tutar.\n\n  let meyveler = ["elma", "armut"];\n  console.log(meyveler[0]);   // elma',
    task: 'meyveler dizisinin ilk elemanını yazdır.', start: 'let meyveler = ["elma", "armut", "kiraz"];\n// ilk elemanı yazdır\n',
    hint: 'console.log(meyveler[0]);', expect: ['elma'] },
];

// ---------------- SQL dersleri ----------------
export interface SqlLesson { id: number; title: string; concept: string; tip: string; task: string; sol: string; }
export const SQL_TABLE = {
  name: 'ogrenciler',
  cols: ['id', 'ad', 'sinif', 'puan'],
  rows: [
    [1, 'Ada', '5-A', 95], [2, 'Mert', '5-A', 88], [3, 'Zeynep', '5-B', 92],
    [4, 'Emir', '5-B', 76], [5, 'Elif', '5-A', 100], [6, 'Can', '5-B', 84],
  ],
};
export const SQL_LESSONS: SqlLesson[] = [
  { id: 1, title: 'Tabloyu Gör', concept: 'SELECT *',
    tip: 'Veritabanı, bilgileri tablolarda saklar. Sağdaki ogrenciler tablosunda id, ad, sinif ve puan sütunları var.\n\n  SELECT * FROM ogrenciler',
    task: 'ogrenciler tablosundaki her şeyi getir.', sol: 'SELECT * FROM ogrenciler' },
  { id: 2, title: 'Sütun Seç', concept: 'SELECT ad, puan',
    tip: '* yerine istediğin sütunların adını virgülle yazabilirsin.\n\n  SELECT ad, sinif FROM ogrenciler',
    task: 'Sadece ad ve puan sütunlarını getir.', sol: 'SELECT ad, puan FROM ogrenciler' },
  { id: 3, title: 'Filtrele', concept: 'WHERE',
    tip: 'WHERE ile sadece istediğin satırları seçersin.\n\n  SELECT * FROM ogrenciler WHERE puan > 90',
    task: 'Puanı 90\'dan büyük öğrencileri getir.', sol: 'SELECT * FROM ogrenciler WHERE puan > 90' },
  { id: 4, title: 'Sırala', concept: 'ORDER BY',
    tip: 'ORDER BY ile sonuçları sıralarsın. DESC azalan, ASC artan demektir.\n\n  SELECT ad, puan FROM ogrenciler ORDER BY puan DESC',
    task: 'Öğrencileri puana göre azalan sırala (ad ve puan).', sol: 'SELECT ad, puan FROM ogrenciler ORDER BY puan DESC' },
  { id: 5, title: 'Sınırla', concept: 'LIMIT',
    tip: 'LIMIT ile kaç satır getireceğini belirlersin.\n\n  SELECT * FROM ogrenciler ORDER BY puan DESC LIMIT 3',
    task: 'En yüksek puanlı 3 öğrenciyi getir.', sol: 'SELECT * FROM ogrenciler ORDER BY puan DESC LIMIT 3' },
  { id: 6, title: 'Sınıf Seç', concept: 'WHERE + SELECT',
    tip: 'Metin karşılaştırmada tırnak kullanılır: WHERE sinif = \'5-A\'',
    task: '5-A sınıfındaki öğrencilerin ad ve puanlarını getir.', sol: "SELECT ad, puan FROM ogrenciler WHERE sinif = '5-A'" },
];

// ---------------- Web (HTML) dersleri ----------------
export interface WebLesson { id: number; title: string; concept: string; tip: string; task: string; start: string; hint: string; check: string; }
export const WEB_LESSONS: WebLesson[] = [
  { id: 1, title: 'İlk Başlığın', concept: 'h1',
    tip: 'HTML, bir web sayfasının iskeletidir. Etiketler < > içinde yazılır ve genelde açılıp kapanır.\n\n  <h1>Merhaba!</h1>\n\nh1 en büyük başlıktır. Kapanış etiketinde / işareti vardır.',
    task: 'Bir <h1> başlık yaz ve içine bir yazı koy.', start: '<!-- Kodunu buraya yaz -->\n', hint: '<h1>Merhaba Dünya!</h1>', check: 'h1' },
  { id: 2, title: 'Paragraf', concept: 'p',
    tip: 'Normal yazılar <p> etiketiyle yazılır.\n\n  <h1>Benim Sayfam</h1>\n  <p>Bu bir paragraf.</p>',
    task: 'Bir <h1> başlık ve altına bir <p> paragraf yaz.', start: '<h1>Benim Sayfam</h1>\n', hint: '<h1>Benim Sayfam</h1>\n<p>Bu bir paragraf.</p>', check: 'p' },
  { id: 3, title: 'Liste Yap', concept: 'ul / li',
    tip: 'Madde işaretli liste için <ul> ve <li> kullanılır.\n\n  <ul>\n    <li>Elma</li>\n    <li>Armut</li>\n  </ul>',
    task: 'İki maddelik bir liste yap.', start: '<!-- liste yaz -->\n', hint: '<ul>\n  <li>Elma</li>\n  <li>Armut</li>\n</ul>', check: 'li' },
  { id: 4, title: 'Bağlantı Ekle', concept: 'a',
    tip: 'Bağlantı için <a> etiketi kullanılır. href adresi belirtir.\n\n  <a href="https://www.meb.gov.tr">MEB</a>',
    task: 'meb.gov.tr adresine giden bir bağlantı yaz.', start: '<!-- bağlantı yaz -->\n', hint: '<a href="https://www.meb.gov.tr">MEB</a>', check: 'a' },
  { id: 5, title: 'Renk Ver', concept: 'style',
    tip: 'style ile görünümü değiştirirsin.\n\n  <p style="color: red;">Kırmızı yazı</p>',
    task: 'Kırmızı renkli bir paragraf yaz.', start: '<!-- renkli paragraf -->\n', hint: '<p style="color: red;">Kırmızı yazı</p>', check: 'style' },
  { id: 6, title: 'Mini Sayfa', concept: 'Hepsi bir arada',
    tip: 'Başlık, paragraf ve listeyi birleştirip mini bir sayfa yap!\n\n  <h1>Benim Sayfam</h1>\n  <p>Hoş geldin!</p>\n  <ul><li>Bir</li><li>İki</li></ul>',
    task: 'Başlık, paragraf ve en az 2 maddelik liste içeren bir sayfa yap.', start: '<!-- sayfanı yap -->\n', hint: '<h1>Benim Sayfam</h1>\n<p>Hoş geldin!</p>\n<ul><li>Bir</li><li>İki</li></ul>', check: 'mini' },
];

// ---------------- Mini değerlendirme (quiz) ----------------
export interface QuizQ { q: string; opts: string[]; a: number; }
export const QUIZ: QuizQ[] = [
  { q: 'Bilgisayarın anladığı dilde yazılan komutlara ne denir?', opts: ['Program', 'Oyun', 'Şarkı', 'Resim'], a: 0 },
  { q: 'print("Merhaba") komutu ne yapar?', opts: ['Robotu yürütür', 'Ekrana yazı yazar', 'Bilgisayarı kapatır', 'Ses çıkarır'], a: 1 },
  { q: 'Bir değeri saklayan kutuya ne denir?', opts: ['Döngü', 'Değişken', 'Fonksiyon', 'Liste'], a: 1 },
  { q: 'Aynı işi tekrar tekrar yapmak için ne kullanılır?', opts: ['if', 'Döngü (for/while)', 'print', 'Değişken'], a: 1 },
  { q: 'Robotun önünde duvar olup olmadığını öğrenmek için hangi sensör kullanılır?', opts: ['wall_ahead()', 'print()', 'range()', 'len()'], a: 0 },
  { q: 'SQL\'de tabloyu görmek için hangi komut yazılır?', opts: ['SELECT', 'PRINT', 'RUN', 'OPEN'], a: 0 },
];

// ---------------- Market ----------------
export interface ShopItem { id: string; name: string; price: number; desc: string; color: string; }
export const SHOP: ShopItem[] = [
  { id: 'tugla',   name: 'Tuğla',   price: 5,  desc: 'Duvarlar için temel inşaat bloğu', color: '#ff9a62' },
  { id: 'cam',     name: 'Cam',     price: 10, desc: 'Sınıf pencereleri için', color: '#7fd4ff' },
  { id: 'kapi',    name: 'Kapı',    price: 15, desc: 'Sınıfın giriş kapısı', color: '#b07a4a' },
  { id: 'kiremit', name: 'Kiremit', price: 8,  desc: 'Çatıyı kapatmak için', color: '#ff6b6b' },
];

// İnşaat slotları: 4x3 taban, 2 kat duvar + çatı
export interface BuildSlot { layer: number; type: string; x: number; y: number; z: number; tilt?: number; }
export const BUILD_SLOTS: BuildSlot[] = (() => {
  const s: BuildSlot[] = [];
  for (let layer = 0; layer < 2; layer++) {
    for (let iz = 0; iz < 3; iz++) {
      for (let ix = 0; ix < 4; ix++) {
        if (!(ix === 0 || ix === 3 || iz === 0 || iz === 2)) continue;
        let type = 'tugla';
        if (layer === 0 && ix === 1 && iz === 2) type = 'kapi';
        if (layer === 1 && ((ix === 2 && iz === 2) || (ix === 1 && iz === 0))) type = 'cam';
        s.push({ layer, type, x: ix - 1.5, y: 0.5 + layer, z: iz - 1 });
      }
    }
  }
  for (const half of [1, -1]) {
    for (let ix = 0; ix < 4; ix++) s.push({ layer: 2, type: 'kiremit', x: ix - 1.5, y: 2.37, z: half * 0.75, tilt: half * 0.35 });
  }
  return s;
})();

export const XP_PER_LESSON = 30;
export const COINS_PER_LESSON = 25;
export function levelFromXp(xp: number): number {
  return Math.floor(Math.sqrt(xp / 60)) + 1;
}
export function xpForLevel(level: number): number {
  return (level - 1) * (level - 1) * 60;
}
