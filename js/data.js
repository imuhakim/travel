// Data statik: kategori, mata wang, info negara, template trip, checklist.
export const CATS = {
  transport:{n:"Pengangkutan",c:"var(--c-transport)",i:'<path d="M5 17h14M6 17V7a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v10M6 11h12M8 20l1.5-3M16 20l-1.5-3"/>'},
  food:{n:"Makan",c:"var(--c-food)",i:'<path d="M7 3v8a2 2 0 0 0 2 2v8M11 3v8M7 7h4M17 3c-2 2-2 6 0 8v10"/>'},
  ticket:{n:"Tiket & aktiviti",c:"var(--c-ticket)",i:'<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z"/><path d="M13 6v12" stroke-dasharray="2 2"/>'},
  shop:{n:"Belanja & ole-ole",c:"var(--c-shop)",i:'<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'},
  stay:{n:"Penginapan",c:"var(--c-stay)",i:'<path d="M3 18V8M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.6"/>'},
  other:{n:"Lain-lain",c:"var(--c-other)",i:'<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>'}
};

// kod: [nama, kadar anggaran RM, simbol]
export const CURS = {
  JPY:["Yen Jepun",0.030,"¥"], KRW:["Won Korea",0.0032,"₩"], THB:["Baht Thai",0.13,"฿"], IDR:["Rupiah",0.00027,"Rp"],
  SGD:["Dolar Singapura",3.35,"S$"], TWD:["Dolar Taiwan",0.14,"NT$"], CNY:["Yuan China",0.60,"¥"], HKD:["Dolar Hong Kong",0.55,"HK$"],
  VND:["Dong Vietnam",0.00017,"₫"], SAR:["Riyal Saudi",1.15,"SR"], AED:["Dirham UAE",1.17,"AED"], TRY:["Lira Turki",0.11,"₺"],
  USD:["Dolar AS",4.30,"US$"], EUR:["Euro",4.90,"€"], GBP:["Paun UK",5.70,"£"], AUD:["Dolar Australia",2.85,"A$"],
  NZD:["Dolar NZ",2.60,"NZ$"], CHF:["Franc Swiss",5.30,"CHF"], PHP:["Peso Filipina",0.075,"₱"], INR:["Rupee India",0.051,"₹"]
};

// Info negara. Visa: ringkasan umum untuk pasport Malaysia — sentiasa semak laman rasmi sebelum pergi.
export const COUNTRIES = {
  JP:{n:"Jepun",cur:"JPY",tz:"Asia/Tokyo",plug:"A / B · 100V",emerg:"Polis 110 · Ambulans & bomba 119",tip:"Tiada budaya tip. Memberi tip boleh dianggap janggal.",visa:"Pemegang pasport Malaysia: pengecualian visa untuk lawatan pendek (perlu daftar e-pasport mengikut syarat semasa). Semak syarat terkini.",visaUrl:"https://www.my.emb-japan.go.jp/",lang:"Jepun",drive:"Kiri. Perlu IDP (1949).",notes:["Bawa tunai, banyak kedai kecil tidak terima kad.","Kad IC transit (Suica/PASMO/ICOCA) boleh guna di kedai serbaneka.","Tax-free untuk pelancong: semak sistem pemulangan cukai terkini."]},
  KR:{n:"Korea Selatan",cur:"KRW",tz:"Asia/Seoul",plug:"C / F · 220V",emerg:"Polis 112 · Ambulans & bomba 119 · Talian pelancong 1330",tip:"Tiada budaya tip.",visa:"Pemegang pasport Malaysia biasanya perlu K-ETA sebelum terbang. Semak status pengecualian terkini.",visaUrl:"https://www.k-eta.go.kr/",lang:"Korea",drive:"Kanan. Perlu IDP.",notes:["Kad T-money untuk tren dan bas.","Naver Map dan KakaoMap lebih tepat daripada Google Maps di Korea."]},
  TH:{n:"Thailand",cur:"THB",tz:"Asia/Bangkok",plug:"A / B / C / O · 220V",emerg:"Polis 191 · Ambulans 1669 · Polis pelancong 1155",tip:"Tip kecil dihargai (20–50 baht).",visa:"Pengecualian visa untuk lawatan pelancongan pendek. Semak tempoh terkini.",visaUrl:"https://www.thaiembassy.com/",lang:"Thai",drive:"Kiri.",notes:["Grab dan Bolt mudah didapati.","Bawa pakaian sopan untuk masuk kuil (bahu dan lutut ditutup)."]},
  ID:{n:"Indonesia",cur:"IDR",tz:"Asia/Jakarta",plug:"C / F · 230V",emerg:"Polis 110 · Ambulans 118 · Kecemasan 112",tip:"Tip kecil dihargai.",visa:"Bebas visa ASEAN untuk lawatan pendek. Bali kenakan levi pelancong. Semak syarat terkini.",visaUrl:"https://evisa.imigrasi.go.id/",lang:"Indonesia",drive:"Kiri.",notes:["Bali: levi pelancong dibayar dalam talian sebelum tiba.","Gojek dan Grab untuk pengangkutan."]},
  TR:{n:"Turki",cur:"TRY",tz:"Europe/Istanbul",plug:"C / F · 230V",emerg:"Kecemasan 112",tip:"5–10% di restoran.",visa:"Pengecualian visa untuk lawatan pendek. Semak tempoh terkini.",visaUrl:"https://www.mfa.gov.tr/",lang:"Turki",drive:"Kanan. Perlu IDP.",notes:["Istanbulkart untuk tram, metro dan feri.","Harga tempat pelancongan sering dalam Euro."]},
  TW:{n:"Taiwan",cur:"TWD",tz:"Asia/Taipei",plug:"A / B · 110V",emerg:"Polis 110 · Ambulans & bomba 119",tip:"Tiada budaya tip.",visa:"Pengecualian visa untuk lawatan pendek. Semak tempoh terkini.",visaUrl:"https://www.boca.gov.tw/",lang:"Mandarin",drive:"Kanan.",notes:["Kad EasyCard untuk MRT, bas dan kedai serbaneka.","Logo halal: cari restoran 'Muslim Friendly' di aplikasi Taiwan Halal."]},
  SA:{n:"Arab Saudi",cur:"SAR",tz:"Asia/Riyadh",plug:"G (juga A / B / F) · 220–230V",emerg:"Kecemasan 911",tip:"Tidak wajib.",visa:"Visa umrah atau e-Visa pelancong diperlukan. Daftar permit Raudhah dan umrah melalui aplikasi Nusuk.",visaUrl:"https://www.nusuk.sa/",lang:"Arab",drive:"Kanan.",notes:["Aplikasi Nusuk untuk permit umrah dan Raudhah.","Tren Haramain menghubungkan Jeddah, Makkah dan Madinah."]},
  SG:{n:"Singapura",cur:"SGD",tz:"Asia/Singapore",plug:"G · 230V",emerg:"Polis 999 · Ambulans 995",tip:"Tidak wajib; caj servis sudah termasuk.",visa:"Tiada visa untuk rakyat Malaysia. Isi SG Arrival Card.",visaUrl:"https://eservices.ica.gov.sg/sgarrivalcard/",lang:"Inggeris",drive:"Kiri.",notes:["Kad bank tanpa sentuh boleh terus guna di MRT dan bas."]},
  CN:{n:"China",cur:"CNY",tz:"Asia/Shanghai",plug:"A / C / I · 220V",emerg:"Polis 110 · Ambulans 120",tip:"Tiada budaya tip.",visa:"Semak status pengecualian visa terkini untuk rakyat Malaysia.",visaUrl:"https://my.china-embassy.gov.cn/",lang:"Mandarin",drive:"Kanan.",notes:["Sediakan Alipay atau WeChat Pay (boleh paut kad antarabangsa).","Google, WhatsApp dan Instagram disekat; sediakan eSIM yang menyokong roaming."]},
  VN:{n:"Vietnam",cur:"VND",tz:"Asia/Ho_Chi_Minh",plug:"A / C · 220V",emerg:"Polis 113 · Ambulans 115",tip:"Tip kecil dihargai.",visa:"Bebas visa ASEAN untuk lawatan pendek.",visaUrl:"https://evisa.gov.vn/",lang:"Vietnam",drive:"Kanan.",notes:["Grab paling mudah untuk bergerak."]},
  AE:{n:"UAE",cur:"AED",tz:"Asia/Dubai",plug:"G · 230V",emerg:"Polis 999 · Ambulans 998",tip:"10% di restoran jika tiada caj servis.",visa:"Semak syarat visa terkini untuk rakyat Malaysia.",visaUrl:"https://u.ae/",lang:"Arab, Inggeris",drive:"Kanan.",notes:["Kad Nol untuk metro Dubai."]},
  GB:{n:"United Kingdom",cur:"GBP",tz:"Europe/London",plug:"G · 230V",emerg:"Kecemasan 999",tip:"10–12.5% jika tiada caj servis.",visa:"Perlu ETA UK sebelum perjalanan.",visaUrl:"https://www.gov.uk/eta",lang:"Inggeris",drive:"Kiri.",notes:["Kad tanpa sentuh boleh terus guna di tren bawah tanah London."]},
  EU:{n:"Eropah (Schengen)",cur:"EUR",tz:"Europe/Paris",plug:"C / F · 230V",emerg:"Kecemasan 112",tip:"5–10% di restoran.",visa:"Bebas visa untuk lawatan pendek di kawasan Schengen. Semak keperluan ETIAS terkini.",visaUrl:"https://travel-europe.europa.eu/etias_en",lang:"Pelbagai",drive:"Kanan.",notes:["Banyak kedai tutup pada hari Ahad."]},
  AU:{n:"Australia",cur:"AUD",tz:"Australia/Sydney",plug:"I · 230V",emerg:"Kecemasan 000",tip:"Tidak wajib.",visa:"Perlu ETA/eVisitor sebelum perjalanan.",visaUrl:"https://immi.homeaffairs.gov.au/",lang:"Inggeris",drive:"Kiri.",notes:["Peraturan biosekuriti ketat: isytihar semua makanan."]},
  US:{n:"Amerika Syarikat",cur:"USD",tz:"America/New_York",plug:"A / B · 120V",emerg:"Kecemasan 911",tip:"15–20% di restoran.",visa:"Perlu visa B1/B2.",visaUrl:"https://my.usembassy.gov/",lang:"Inggeris",drive:"Kanan.",notes:["Harga di kedai belum termasuk cukai jualan."]},
  MY:{n:"Malaysia",cur:"MYR",tz:"Asia/Kuala_Lumpur",plug:"G · 240V",emerg:"Kecemasan 999",tip:"Tidak wajib.",visa:"Tiada.",visaUrl:"",lang:"Melayu",drive:"Kiri.",notes:[]}
};

// Checklist asas. g = kumpulan
export const CHECK_BASE = [
  ["Dokumen","Pasport sah sekurang-kurangnya 6 bulan"],["Dokumen","Salinan pasport (cetak + simpan dalam telefon)"],["Dokumen","Tiket flight & tempahan hotel"],["Dokumen","Insurans perjalanan"],
  ["Kewangan","Tukar duit / bawa kad debit perjalanan"],["Kewangan","Maklumkan bank / aktifkan kad untuk luar negara"],
  ["Telefon & internet","eSIM atau SIM data"],["Telefon & internet","Muat turun peta luar talian"],["Telefon & internet","Power bank & kabel"],["Telefon & internet","Adaptor plag"],
  ["Kesihatan","Ubat peribadi & ubat asas (demam, cirit-birit, alahan)"],["Kesihatan","Hand sanitizer & pelitup muka"],
  ["Sebelum keluar rumah","Daftar MyTravelPass / maklum keluarga jadual perjalanan"],["Sebelum keluar rumah","Check-in online & pilih tempat duduk"]
];
export const PACK = {
  base:[["Pakaian","Pakaian ikut bilangan hari"],["Pakaian","Kasut selesa untuk berjalan"],["Pakaian","Pakaian tidur"],["Kelengkapan diri","Berus gigi, ubat gigi, sabun"],["Kelengkapan diri","Tuala kecil"],["Kelengkapan diri","Sejadah & telekung/kain pelikat"],["Lain-lain","Beg lipat untuk ole-ole"],["Lain-lain","Botol air"]],
  cold:[["Pakaian","Jaket tebal / winter coat"],["Pakaian","Heattech / baju dalam panas"],["Pakaian","Sarung tangan, mafla, beanie"],["Pakaian","Stokin tebal"],["Kelengkapan diri","Losyen & lip balm (udara kering)"],["Kelengkapan diri","Hot pack"]],
  hot:[["Pakaian","Pakaian nipis & mudah kering"],["Kelengkapan diri","Sunblock"],["Kelengkapan diri","Cermin mata hitam & topi"],["Lain-lain","Payung kecil (hujan/panas)"]],
  rain:[["Lain-lain","Payung atau baju hujan"],["Pakaian","Kasut tahan air"]],
  kids:[["Kanak-kanak","Stroller ringan"],["Kanak-kanak","Snek & botol susu"],["Kanak-kanak","Ubat kanak-kanak & termometer"],["Kanak-kanak","Mainan / tablet untuk flight"]],
  umrah:[["Umrah","Kain ihram (2 helai) & tali pinggang ihram"],["Umrah","Telekung & jubah putih"],["Umrah","Selipar & beg selipar"],["Umrah","Buku doa / aplikasi doa umrah"],["Umrah","Gunting kecil untuk tahallul"],["Umrah","Sabun & syampu tanpa wangian"],["Dokumen","Kad vaksin meningitis (ACYW)"],["Dokumen","Daftar permit Nusuk (umrah & Raudhah)"]]
};

// Template ringkas. Item: [masa, tajuk, tempat, kategori, harga, per('p'|'g'), lat, lng, nota?]
const T = (o) => o;
export const TEMPLATES = [
  T({key:"tokyo",name:"Tokyo & Mt Fuji",desc:"5H4M · Hotel dekat Ueno, sewa kereta ke Fuji, Skytree, Shibuya Sky",country:"JP",dest:"Tokyo, Jepun",cur:"JPY",lat:35.6812,lng:139.7671,adults:2,kids:2,budget:16000,
    notes:"Bawa pasport semua ahli. Check-in hotel 3 petang. Simpan tunai ¥10,000 untuk kedai kecil.",
    flights:[["Malaysia Airlines","MH88","KUL","HND",-1,"23:30",0,"07:30"],["Malaysia Airlines","MH89","HND","KUL",4,"16:30",4,"23:15"]],
    stays:[["Hotel dekat Stesen Ueno","Ueno Station",4,18000,true,35.7138,139.7773,"Bilik keluarga. 3 minit ke stesen JR & Keisei."]],
    fixed:[["Tiket flight KUL ⇄ HND","transport",1400,"MYR","p"],["Sewa kereta 1 hari (Mt Fuji)","transport",16500,"JPY","g"],["Kad Suica (top-up)","transport",5000,"JPY","p"],["Insurans perjalanan keluarga","other",120,"MYR","g"],["eSIM data 5 hari (2 telefon)","other",90,"MYR","g"]],
    days:[["Tiba & Ueno",[["07:30","Mendarat di Haneda","Haneda Airport Terminal 3","other",0,"g",35.5494,139.7798,"Imigresen ~1 jam"],["09:00","Keikyu ke Ueno","Keikyu Haneda Airport Station","transport",600,"p",35.5489,139.7840],["12:00","Makan tengah hari di Ameyoko","Ameya-Yokocho","food",1200,"p",35.7101,139.7745],["14:00","Taman Ueno","Ueno Park","ticket",0,"g",35.7156,139.7745],["19:00","Makan malam halal","Ueno","food",1500,"p",35.7120,139.7760]]],
      ["Asakusa & Skytree",[["09:00","Kuil Senso-ji","Senso-ji","ticket",0,"g",35.7148,139.7967],["10:30","Snek Nakamise","Nakamise Street","food",800,"p",35.7118,139.7965],["15:00","Skytree Tembo Deck","Tokyo Skytree","ticket",3100,"p",35.7101,139.8107,"Beli online lebih murah"],["19:00","Makan malam Solamachi","Tokyo Solamachi","food",1500,"p",35.7100,139.8100]]],
      ["Day trip Mt Fuji",[["07:30","Tol lebuh raya pergi-balik","Kawaguchiko","transport",4400,"g",35.4983,138.7690],["10:00","Chureito Pagoda","Chureito Pagoda","ticket",0,"g",35.5014,138.8019,"398 anak tangga"],["12:30","Hoto noodle","Kawaguchiko","food",1600,"p",35.5000,138.7650],["14:30","Oishi Park","Oishi Park","ticket",0,"g",35.5160,138.7517],["18:00","Minyak kereta","Tokyo","transport",3000,"g",null,null]]],
      ["Harajuku & Shibuya",[["09:30","Meiji Jingu","Meiji Jingu","ticket",0,"g",35.6764,139.6993],["10:30","Takeshita Street","Takeshita Street","shop",8000,"g",35.6716,139.7031],["16:30","Shibuya Sky (senja)","Shibuya Sky","ticket",2500,"p",35.6585,139.7022,"Tempah slot sunset awal"],["19:30","Don Quijote Shinjuku","Don Quijote Shinjuku","shop",15000,"g",35.6938,139.7034]]],
      ["Ole-ole & pulang",[["10:00","Belanja terakhir di Ameyoko","Ameya-Yokocho","shop",10000,"g",35.7101,139.7745],["13:00","Keikyu ke Haneda","Ueno Station","transport",600,"p",35.7138,139.7773],["16:30","Penerbangan pulang","Haneda Airport Terminal 3","other",0,"g",35.5494,139.7798]]]]}),
  T({key:"kansai",name:"Osaka, Kyoto & Nara",desc:"5H4M · Namba sebagai pangkalan, Fushimi Inari, Arashiyama, rusa Nara",country:"JP",dest:"Osaka, Jepun",cur:"JPY",lat:34.6937,lng:135.5023,adults:2,kids:0,budget:9000,
    stays:[["Hotel dekat Stesen Namba","Namba Station",4,12000,true,34.6664,135.5009,""]],
    fixed:[["Tiket flight KUL ⇄ KIX","transport",1300,"MYR","p"],["Kansai area pass / ICOCA","transport",6000,"JPY","p"],["Insurans","other",70,"MYR","g"]],
    days:[["Tiba & Dotonbori",[["10:00","Nankai Rapi:t ke Namba","Kansai International Airport","transport",1450,"p",34.4320,135.2304],["18:00","Dotonbori & Glico","Dotonbori","food",2500,"p",34.6687,135.5013]]],
      ["Kyoto klasik",[["08:00","Fushimi Inari","Fushimi Inari Taisha","ticket",0,"g",34.9671,135.7727,"Pergi awal untuk elak sesak"],["11:30","Kiyomizu-dera","Kiyomizu-dera","ticket",500,"p",34.9949,135.7850],["13:00","Makan halal di Gion","Gion, Kyoto","food",1500,"p",35.0037,135.7752]]],
      ["Arashiyama",[["09:00","Hutan buluh Arashiyama","Arashiyama Bamboo Grove","ticket",0,"g",35.0170,135.6713],["11:00","Monkey park Iwatayama","Iwatayama Monkey Park","ticket",800,"p",35.0094,135.6770]]],
      ["Nara & Osaka Castle",[["09:30","Taman Nara & rusa","Nara Park","ticket",200,"p",34.6851,135.8430,"Biskut rusa ¥200"],["15:00","Osaka Castle","Osaka Castle","ticket",600,"p",34.6873,135.5262],["18:30","Kuromon Market","Kuromon Market","food",2000,"p",34.6655,135.5066]]],
      ["Pulang",[["10:00","Shinsaibashi","Shinsaibashi-suji","shop",15000,"g",34.6748,135.5012],["14:00","Ke lapangan terbang","Kansai International Airport","transport",1450,"p",34.4320,135.2304]]]]}),
  T({key:"seoul",name:"Seoul & Nami",desc:"5H4M · Myeongdong, istana, Nami Island, Hongdae",country:"KR",dest:"Seoul, Korea Selatan",cur:"KRW",lat:37.5665,lng:126.9780,adults:2,kids:0,budget:8000,
    stays:[["Hotel dekat Myeongdong","Myeongdong Station",4,110000,true,37.5609,126.9863,""]],
    fixed:[["Tiket flight KUL ⇄ ICN","transport",1500,"MYR","p"],["K-ETA","other",10000,"KRW","p"],["Kad T-money (top-up)","transport",30000,"KRW","p"]],
    days:[["Tiba & Myeongdong",[["09:00","AREX ke Seoul Station","Incheon International Airport","transport",11000,"p",37.4602,126.4407],["18:00","Street food Myeongdong","Myeongdong","food",20000,"p",37.5637,126.9838]]],
      ["Istana & hanbok",[["09:00","Sewa hanbok","Gyeongbokgung","ticket",20000,"p",37.5780,126.9770,"Masuk istana percuma bila pakai hanbok"],["10:00","Gyeongbokgung","Gyeongbokgung","ticket",0,"g",37.5796,126.9770],["13:00","Bukchon Hanok Village","Bukchon Hanok Village","ticket",0,"g",37.5826,126.9830],["19:00","N Seoul Tower","N Seoul Tower","ticket",21000,"p",37.5512,126.9882]]],
      ["Nami Island",[["08:30","ITX ke Gapyeong","Yongsan Station","transport",10000,"p",37.5298,126.9648],["11:00","Nami Island (feri)","Nami Island","ticket",16000,"p",37.7906,127.5258]]],
      ["Itaewon & Hongdae",[["12:30","Masjid Seoul & makan halal","Seoul Central Mosque","food",15000,"p",37.5333,126.9973],["16:00","Hongdae","Hongdae","shop",100000,"g",37.5563,126.9220]]],
      ["Pulang",[["10:00","Gwangjang Market","Gwangjang Market","food",12000,"p",37.5701,126.9996],["14:00","AREX ke Incheon","Seoul Station","transport",11000,"p",37.5547,126.9707]]]]}),
  T({key:"bangkok",name:"Bangkok bajet",desc:"4H3M · Kuil, Chatuchak, Pratunam, pasar terapung",country:"TH",dest:"Bangkok, Thailand",cur:"THB",lat:13.7563,lng:100.5018,adults:2,kids:0,budget:3500,
    stays:[["Hotel dekat Pratunam","Pratunam",3,1500,true,13.7503,100.5401,"Dekat Airport Rail Link Ratchaprarop"]],
    fixed:[["Tiket flight KUL ⇄ BKK","transport",450,"MYR","p"],["eSIM","other",30,"MYR","p"]],
    days:[["Tiba & Pratunam",[["11:00","Airport Rail Link","Suvarnabhumi Airport","transport",45,"p",13.6900,100.7501],["15:00","Platinum Fashion Mall","Platinum Fashion Mall","shop",3000,"g",13.7503,100.5401]]],
      ["Kuil bersejarah",[["08:30","Grand Palace","Grand Palace","ticket",500,"p",13.7500,100.4913,"Pakaian sopan"],["11:00","Wat Pho","Wat Pho","ticket",300,"p",13.7465,100.4930],["13:00","Feri ke Wat Arun","Wat Arun","ticket",200,"p",13.7437,100.4889],["19:00","Asiatique","Asiatique The Riverfront","food",400,"p",13.7046,100.5030]]],
      ["Chatuchak & ICONSIAM",[["09:00","Chatuchak (Sabtu/Ahad)","Chatuchak Weekend Market","shop",3000,"g",13.7999,100.5503],["17:00","ICONSIAM","ICONSIAM","food",400,"p",13.7266,100.5103]]],
      ["Pulang",[["07:00","Pasar terapung Damnoen Saduak","Damnoen Saduak Floating Market","ticket",600,"p",13.5196,99.9593],["16:00","Ke lapangan terbang","Suvarnabhumi Airport","transport",45,"p",13.6900,100.7501]]]]}),
  T({key:"bali",name:"Bali santai",desc:"5H4M · Ubud, Tegallalang, Uluwatu, Jimbaran",country:"ID",dest:"Bali, Indonesia",cur:"IDR",lat:-8.4095,lng:115.1889,adults:2,kids:0,budget:5000,
    stays:[["Villa di Ubud","Ubud",2,900000,false,-8.5069,115.2625,""],["Hotel di Kuta","Kuta",2,600000,false,-8.7180,115.1686,""]],
    fixed:[["Tiket flight KUL ⇄ DPS","transport",700,"MYR","p"],["Levi pelancong Bali","other",150000,"IDR","p"],["Sewa kereta + pemandu (3 hari)","transport",2400000,"IDR","g"]],
    days:[["Tiba & Ubud",[["13:00","Mendarat di Ngurah Rai","Ngurah Rai International Airport","other",0,"g",-8.7482,115.1675],["17:00","Ubud Monkey Forest","Sacred Monkey Forest Sanctuary","ticket",100000,"p",-8.5188,115.2585]]],
      ["Ubud",[["08:00","Sawah Tegallalang","Tegallalang Rice Terrace","ticket",50000,"p",-8.4335,115.2793],["11:00","Tirta Empul","Tirta Empul","ticket",75000,"p",-8.4155,115.3153]]],
      ["Pantai selatan",[["16:00","Tanah Lot (senja)","Tanah Lot","ticket",75000,"p",-8.6211,115.0868]]],
      ["Uluwatu & Jimbaran",[["16:00","Uluwatu & tarian Kecak","Uluwatu Temple","ticket",250000,"p",-8.8291,115.0849],["19:00","Makan malam seafood Jimbaran","Jimbaran Beach","food",350000,"p",-8.7756,115.1650]]],
      ["Pulang",[["10:00","Ole-ole di Krisna","Krisna Oleh-oleh Khas Bali","shop",1000000,"g",-8.6870,115.1940]]]]}),
  T({key:"bandung",name:"Bandung & Lembang",desc:"4H3M · Kawah Putih, Lembang, factory outlet",country:"ID",dest:"Bandung, Indonesia",cur:"IDR",lat:-6.9175,lng:107.6191,adults:2,kids:2,budget:4500,
    stays:[["Hotel dekat Jalan Braga","Braga",3,700000,false,-6.9175,107.6094,""]],
    fixed:[["Tiket flight KUL ⇄ Bandung/Jakarta","transport",500,"MYR","p"],["Sewa van + pemandu (3 hari)","transport",2700000,"IDR","g"]],
    days:[["Tiba & Braga",[["15:00","Gedung Sate","Gedung Sate","ticket",0,"g",-6.9025,107.6188],["19:00","Jalan Braga","Braga","food",100000,"p",-6.9175,107.6094]]],
      ["Ciwidey",[["08:00","Kawah Putih","Kawah Putih","ticket",100000,"p",-7.1662,107.4021],["12:00","Ladang strawberi","Ciwidey","food",50000,"p",-7.1000,107.4500]]],
      ["Lembang",[["09:00","Tangkuban Perahu","Tangkuban Perahu","ticket",100000,"p",-6.7596,107.6098],["12:00","Floating Market Lembang","Floating Market Lembang","food",80000,"p",-6.8172,107.6177],["14:30","Farmhouse Lembang","Farmhouse Lembang","ticket",35000,"p",-6.8331,107.6056]]],
      ["Pulang",[["09:00","Factory outlet Jalan Riau","Jalan Riau Bandung","shop",1500000,"g",-6.9046,107.6155],["11:30","Pasar Baru","Pasar Baru Bandung","shop",1000000,"g",-6.9176,107.6036]]]]}),
  T({key:"istanbul",name:"Istanbul",desc:"5H4M · Sultanahmet, Bosphorus, Grand Bazaar",country:"TR",dest:"Istanbul, Turki",cur:"TRY",lat:41.0082,lng:28.9784,adults:2,kids:0,budget:12000,
    stays:[["Hotel di Sultanahmet","Sultanahmet",4,3500,true,41.0054,28.9768,"Dekat tram T1"]],
    fixed:[["Tiket flight KUL ⇄ IST","transport",2800,"MYR","p"],["Istanbulkart (top-up)","transport",1000,"TRY","p"],["Insurans","other",90,"MYR","g"]],
    days:[["Tiba",[["14:00","Havaist ke Sultanahmet","Istanbul Airport","transport",300,"p",41.2753,28.7519]]],
      ["Sultanahmet",[["08:30","Masjid Biru","Blue Mosque","ticket",0,"g",41.0054,28.9768],["10:00","Hagia Sophia","Hagia Sophia","ticket",0,"g",41.0086,28.9802],["13:00","Istana Topkapi","Topkapi Palace","ticket",2000,"p",41.0115,28.9834]]],
      ["Bazar & Galata",[["10:00","Grand Bazaar","Grand Bazaar","shop",5000,"g",41.0107,28.9681],["13:00","Spice Bazaar","Spice Bazaar","food",400,"p",41.0165,28.9706],["16:00","Menara Galata","Galata Tower","ticket",1000,"p",41.0256,28.9742]]],
      ["Bosphorus",[["10:00","Kapal Bosphorus","Eminonu","ticket",300,"p",41.0172,28.9734],["15:00","Masjid Suleymaniye","Suleymaniye Mosque","ticket",0,"g",41.0162,28.9639],["18:00","Istiklal & Taksim","Taksim Square","food",600,"p",41.0369,28.9850]]],
      ["Pulang",[["09:00","Ole-ole lokum","Sultanahmet","shop",2000,"g",41.0054,28.9768],["12:00","Ke lapangan terbang","Istanbul Airport","transport",300,"p",41.2753,28.7519]]]]}),
  T({key:"taipei",name:"Taipei & Jiufen",desc:"4H3M · Taipei 101, pasar malam, Jiufen, Shifen",country:"TW",dest:"Taipei, Taiwan",cur:"TWD",lat:25.0330,lng:121.5654,adults:2,kids:0,budget:6000,
    stays:[["Hotel dekat Ximending","Ximending",3,3000,true,25.0421,121.5081,""]],
    fixed:[["Tiket flight KUL ⇄ TPE","transport",1200,"MYR","p"],["EasyCard (top-up)","transport",800,"TWD","p"]],
    days:[["Tiba & Ximending",[["11:00","MRT lapangan terbang","Taoyuan International Airport","transport",160,"p",25.0797,121.2342],["18:00","Ximending","Ximending","food",400,"p",25.0421,121.5081]]],
      ["Taipei",[["09:00","Chiang Kai-shek Memorial","Chiang Kai-shek Memorial Hall","ticket",0,"g",25.0349,121.5218],["12:30","Masjid Besar Taipei & makan halal","Taipei Grand Mosque","food",300,"p",25.0306,121.5345],["17:00","Taipei 101 Observatory","Taipei 101","ticket",600,"p",25.0340,121.5645],["20:00","Pasar malam Raohe","Raohe Night Market","food",300,"p",25.0510,121.5775]]],
      ["Shifen & Jiufen",[["09:00","Lepas tanglung Shifen","Shifen Old Street","ticket",250,"g",25.0412,121.7754],["15:00","Jiufen Old Street","Jiufen Old Street","food",300,"p",25.1092,121.8452]]],
      ["Pulang",[["10:00","Pasar malam Shilin (siang: kedai)","Shilin Night Market","shop",2000,"g",25.0880,121.5241],["14:00","MRT ke lapangan terbang","Taipei Main Station","transport",160,"p",25.0478,121.5170]]]]}),
  T({key:"umrah",name:"Umrah DIY",desc:"10H9M · Makkah 5 malam, Madinah 4 malam, tren Haramain",country:"SA",dest:"Makkah, Arab Saudi",cur:"SAR",lat:21.4225,lng:39.8262,adults:2,kids:0,budget:14000,type:"umrah",
    stays:[["Hotel dekat Masjidil Haram","Makkah",5,600,true,21.4190,39.8250,"Jalan kaki ke Haram"],["Hotel dekat Masjid Nabawi","Madinah",4,450,true,24.4660,39.6100,""]],
    fixed:[["Tiket flight KUL ⇄ JED / MED","transport",3200,"MYR","p"],["Visa umrah / e-Visa","other",500,"MYR","p"],["Tren Haramain Makkah → Madinah","transport",200,"SAR","p"],["Insurans","other",150,"MYR","g"]],
    days:[["Tiba di Jeddah & ke Makkah",[["10:00","Mendarat di Jeddah","King Abdulaziz International Airport","other",0,"g",21.6796,39.1565],["12:00","Teksi / Haramain ke Makkah","Jeddah","transport",150,"g",21.5000,39.2000],["21:00","Umrah pertama","Masjidil Haram","ticket",0,"g",21.4225,39.8262]]],
      ["Ibadah di Masjidil Haram",[["04:00","Subuh di Masjidil Haram","Masjidil Haram","ticket",0,"g",21.4225,39.8262]]],
      ["Ziarah Makkah",[["07:00","Ziarah Arafah, Muzdalifah, Mina","Jabal Rahmah","transport",100,"p",21.3549,39.9840],["10:00","Jabal Thur","Jabal Thur","ticket",0,"g",21.3772,39.8494],["15:00","Miqat Tan'im (umrah kedua)","Masjid Aisyah Tan'im","transport",30,"g",21.4636,39.7972]]],
      ["Ibadah di Masjidil Haram",[]],
      ["Ibadah & ole-ole",[["10:00","Ole-ole kurma","Makkah","shop",500,"g",21.4200,39.8300]]],
      ["Tren ke Madinah",[["10:00","Tren Haramain","Makkah Haramain Station","transport",0,"g",21.3990,39.7928,"Harga dalam Kos besar"],["17:00","Check-in Madinah","Madinah","stay",0,"g",24.4660,39.6100]]],
      ["Masjid Nabawi & Raudhah",[["05:00","Raudhah (ikut permit Nusuk)","Masjid Nabawi","ticket",0,"g",24.4672,39.6111]]],
      ["Ziarah Madinah",[["07:00","Masjid Quba","Masjid Quba","ticket",0,"g",24.4393,39.6172],["09:00","Bukit Uhud","Mount Uhud","ticket",0,"g",24.5014,39.6136],["11:00","Ladang kurma","Madinah","shop",300,"g",24.4500,39.6000]]],
      ["Ibadah di Masjid Nabawi",[]],
      ["Pulang",[["09:00","Ke lapangan terbang Madinah","Prince Mohammad bin Abdulaziz Airport","transport",80,"g",24.5534,39.7051]]]]})
];
