// Hanya pemain yang sudah masuk yang boleh bermain
Akun.wajibLogin();

// ===== Pengaturan dasar =====
const JUMLAH_PETAK = 8;              // papan berukuran 8 x 8
const UKURAN_PETAK = 44;             // ukuran satu petak di papan
const UKURAN_PETAK_NAMPAN = 24;      // balok di nampan digambar lebih kecil
const PAPAN_X = 24;                  // posisi kiri papan di canvas
const PAPAN_Y = 18;                  // posisi atas papan di canvas
const LEBAR_CANVAS = 400;
const TINGGI_CANVAS = 560;
const NAMPAN_Y = 482;                // tinggi tempat ketiga balok menunggu
const NAMPAN_X = [67, 200, 333];     // titik tengah masing-masing slot balok
const JARAK_ANGKAT = 30;             // balok yang diseret melayang di atas jari
const DURASI_POP = 240;              // lama animasi balok "memantul" saat dipasang
const DURASI_EFEK_HAPUS = 400;       // lama animasi baris yang hilang

const WARNA_BALOK = [
    "#ff5d6c", "#ff9f43", "#ffd93d", "#4cd97b",
    "#35c7e8", "#5b8cff", "#b86bff"
];

// ===== Daftar bentuk balok =====
// Tanda # adalah petak yang terisi, tanda titik adalah petak kosong
function buatBentuk(nama, barisTeks) {
    const daftarPetak = [];

    barisTeks.forEach((teks, nomorBaris) => {
        [...teks].forEach((karakter, nomorKolom) => {
            if (karakter === "#") {
                daftarPetak.push({ baris: nomorBaris, kolom: nomorKolom });
            }
        });
    });

    return {
        nama: nama,
        daftarPetak: daftarPetak,
        tinggi: barisTeks.length,
        lebar: barisTeks[0].length
    };
}

const SEMUA_BENTUK = [
    buatBentuk("Balok 1x1", ["#"]),
    buatBentuk("Garis 2 mendatar", ["##"]),
    buatBentuk("Garis 2 menurun", ["#", "#"]),
    buatBentuk("Garis 3 mendatar", ["###"]),
    buatBentuk("Garis 3 menurun", ["#", "#", "#"]),
    buatBentuk("Garis 4 mendatar", ["####"]),
    buatBentuk("Garis 4 menurun", ["#", "#", "#", "#"]),
    buatBentuk("Garis 5 mendatar", ["#####"]),
    buatBentuk("Garis 5 menurun", ["#", "#", "#", "#", "#"]),

    buatBentuk("Kotak 2x2", ["##", "##"]),
    buatBentuk("Kotak 3x3", ["###", "###", "###"]),
    buatBentuk("Persegi panjang 3x2", ["###", "###"]),
    buatBentuk("Persegi panjang 2x3", ["##", "##", "##"]),

    buatBentuk("L kecil sudut kiri-bawah", ["#.", "##"]),
    buatBentuk("L kecil sudut kanan-bawah", [".#", "##"]),
    buatBentuk("L kecil sudut kiri-atas", ["##", "#."]),
    buatBentuk("L kecil sudut kanan-atas", ["##", ".#"]),

    buatBentuk("L panjang berdiri", ["#.", "#.", "##"]),
    buatBentuk("L panjang berdiri terbalik", ["##", "#.", "#."]),
    buatBentuk("J panjang berdiri", [".#", ".#", "##"]),
    buatBentuk("J panjang berdiri terbalik", ["##", ".#", ".#"]),

    buatBentuk("L besar sudut kiri-bawah", ["#..", "#..", "###"]),
    buatBentuk("L besar sudut kiri-atas", ["###", "#..", "#.."]),
    buatBentuk("L besar sudut kanan-atas", ["###", "..#", "..#"]),
    buatBentuk("L besar sudut kanan-bawah", ["..#", "..#", "###"]),

    buatBentuk("T menghadap bawah", ["###", ".#."]),
    buatBentuk("T menghadap atas", [".#.", "###"]),
    buatBentuk("T menghadap kanan", ["#.", "##", "#."]),
    buatBentuk("T menghadap kiri", [".#", "##", ".#"]),

    buatBentuk("S mendatar", [".##", "##."]),
    buatBentuk("Z mendatar", ["##.", ".##"]),
    buatBentuk("S menurun", ["#.", "##", ".#"]),
    buatBentuk("Z menurun", [".#", "##", "#."])
];

// Bentuk kecil dipakai kalau papan sudah sempit dan sulit mencari balok yang muat
const BENTUK_KECIL = SEMUA_BENTUK.filter(bentuk => bentuk.daftarPetak.length <= 4);

// ===== Elemen halaman =====
const canvas = document.getElementById("canvas-game");
const ctx = canvas.getContext("2d");
const teksSkor = document.getElementById("skor");
const teksSkorTertinggi = document.getElementById("skor-tertinggi");
const layarSelesai = document.getElementById("layar-selesai");
const teksSkorAkhir = document.getElementById("skor-akhir");
const teksInfoRekor = document.getElementById("info-rekor");
const tombolKeDashboard = document.getElementById("tombol-ke-dashboard");
const tombolKembali = document.getElementById("tombol-kembali");

if (!ctx.roundRect) {
    ctx.roundRect = function (x, y, lebar, tinggi) {
        this.rect(x, y, lebar, tinggi);
    };
}

let papan;                
let waktuPopPetak;          
let balokDiNampan;          
let balokDiseret = null;   
let skor = 0;
let skorTampil = 0;         
let skorTertinggi = 0;
let kombo = 0;
let statusGame = "main";    

let efekHapus = [];
let partikel = [];
let teksMelayang = [];

let waktuSekarang = 0;
let waktuTerakhir = 0;
const warnaTema = {};

// Skor terbaik diambil dari akun yang sedang masuk
const skorTerbaikAwal = Akun.ambilSkorTerbaik();
skorTertinggi = skorTerbaikAwal;

// ===== Aturan papan =====
function buatPapanKosong() {
    const hasil = [];

    for (let baris = 0; baris < JUMLAH_PETAK; baris++) {
        hasil.push(new Array(JUMLAH_PETAK).fill(0));
    }

    return hasil;
}

function salinPapan(papanAsal) {
    return papanAsal.map(baris => baris.slice());
}

function bisaDiletakkan(papanUji, bentuk, barisAwal, kolomAwal) {
    return bentuk.daftarPetak.every(petak => {
        const baris = barisAwal + petak.baris;
        const kolom = kolomAwal + petak.kolom;

        const masukPapan = baris >= 0 && baris < JUMLAH_PETAK
            && kolom >= 0 && kolom < JUMLAH_PETAK;

        return masukPapan && papanUji[baris][kolom] === 0;
    });
}

function adaTempatUntukBalok(papanUji, bentuk) {
    for (let baris = 0; baris < JUMLAH_PETAK; baris++) {
        for (let kolom = 0; kolom < JUMLAH_PETAK; kolom++) {
            if (bisaDiletakkan(papanUji, bentuk, baris, kolom)) {
                return true;
            }
        }
    }
    return false;
}

function isiPetakDenganBalok(papanUji, bentuk, barisAwal, kolomAwal, nilai) {
    bentuk.daftarPetak.forEach(petak => {
        papanUji[barisAwal + petak.baris][kolomAwal + petak.kolom] = nilai;
    });
}

function cariBarisKolomPenuh(papanUji) {
    const barisPenuh = [];
    const kolomPenuh = [];

    for (let nomor = 0; nomor < JUMLAH_PETAK; nomor++) {
        const barisIniPenuh = papanUji[nomor].every(isi => isi !== 0);
        const kolomIniPenuh = papanUji.every(baris => baris[nomor] !== 0);

        if (barisIniPenuh) barisPenuh.push(nomor);
        if (kolomIniPenuh) kolomPenuh.push(nomor);
    }

    return { barisPenuh, kolomPenuh };
}

function kosongkanBarisKolomPenuh(papanUji) {
    const { barisPenuh, kolomPenuh } = cariBarisKolomPenuh(papanUji);

    barisPenuh.forEach(baris => papanUji[baris].fill(0));
    kolomPenuh.forEach(kolom => {
        papanUji.forEach(baris => {
            baris[kolom] = 0;
        });
    });
}

function bisaDiselesaikanSemua(papanUji, sisaBentuk) {
    if (sisaBentuk.length === 0) {
        return true;
    }

    for (let i = 0; i < sisaBentuk.length; i++) {
        const bentukDicoba = sisaBentuk[i];
        const bentukLainnya = sisaBentuk.filter((_, urutan) => urutan !== i);

        for (let baris = 0; baris < JUMLAH_PETAK; baris++) {
            for (let kolom = 0; kolom < JUMLAH_PETAK; kolom++) {
                if (!bisaDiletakkan(papanUji, bentukDicoba, baris, kolom)) {
                    continue;
                }

                const papanSimulasi = salinPapan(papanUji);
                isiPetakDenganBalok(papanSimulasi, bentukDicoba, baris, kolom, 1);
                kosongkanBarisKolomPenuh(papanSimulasi);

                if (bisaDiselesaikanSemua(papanSimulasi, bentukLainnya)) {
                    return true;
                }
            }
        }
    }

    return false;
}

function pilihBentukAcak(daftarBentuk) {
    const urutan = Math.floor(Math.random() * daftarBentuk.length);
    return daftarBentuk[urutan];
}

function pilihTigaBentuk() {
    for (let percobaan = 0; percobaan < 150; percobaan++) {
        // Setelah 80 kali gagal, hanya pakai balok kecil supaya lebih mudah
        const sumber = percobaan < 80 ? SEMUA_BENTUK : BENTUK_KECIL;
        const tigaBentuk = [
            pilihBentukAcak(sumber),
            pilihBentukAcak(sumber),
            pilihBentukAcak(sumber)
        ];

        if (bisaDiselesaikanSemua(papan, tigaBentuk)) {
            return tigaBentuk;
        }
    }

    return SEMUA_BENTUK.slice(0, 3);
}

function isiNampanDenganBalokBaru() {
    const tigaBentuk = pilihTigaBentuk();

    balokDiNampan = tigaBentuk.map((bentuk, urutan) => ({
        bentuk: bentuk,
        nomorWarna: Math.floor(Math.random() * WARNA_BALOK.length),
        x: NAMPAN_X[urutan],
        y: TINGGI_CANVAS + 70 + urutan * 50,   
        ukuran: UKURAN_PETAK_NAMPAN
    }));
}

function mulaiPermainanBaru() {
    papan = buatPapanKosong();
    waktuPopPetak = papan.map(baris => baris.map(() => -Infinity));

    skor = 0;
    skorTampil = 0;
    kombo = 0;
    statusGame = "main";
    balokDiseret = null;
    efekHapus = [];
    partikel = [];
    teksMelayang = [];

    isiNampanDenganBalokBaru();

    layarSelesai.classList.remove("tampil");
    teksSkor.textContent = 0;
    teksSkorTertinggi.textContent = skorTertinggi;
}

function tambahSkor(jumlah) {
    skor += jumlah;

    if (skor > skorTertinggi) {
        skorTertinggi = skor;
        teksSkorTertinggi.textContent = skorTertinggi;

        Akun.simpanSkorTerbaik(skorTertinggi);
    }
}

function hitungBonusHapus(jumlahGaris) {
    return jumlahGaris * 10 * (jumlahGaris + kombo - 1);
}

function mulaiEfekHapus(barisPenuh, kolomPenuh, barisAsal, kolomAsal) {
    const kodePetak = new Set();

    barisPenuh.forEach(baris => {
        for (let kolom = 0; kolom < JUMLAH_PETAK; kolom++) {
            kodePetak.add(baris * JUMLAH_PETAK + kolom);
        }
    });

    kolomPenuh.forEach(kolom => {
        for (let baris = 0; baris < JUMLAH_PETAK; baris++) {
            kodePetak.add(baris * JUMLAH_PETAK + kolom);
        }
    });

    kodePetak.forEach(kode => {
        const baris = Math.floor(kode / JUMLAH_PETAK);
        const kolom = kode % JUMLAH_PETAK;
        const jarakDariAsal = Math.abs(baris - barisAsal) + Math.abs(kolom - kolomAsal);

        efekHapus.push({
            baris: baris,
            kolom: kolom,
            warna: WARNA_BALOK[papan[baris][kolom] - 1],
            waktuMulai: waktuSekarang + jarakDariAsal * 22,   // menyebar dari balok yang baru dipasang
            sudahMeledak: false
        });
    });
}

function munculkanTeksMelayang(teks, x, y) {
    const batasX = Math.min(LEBAR_CANVAS - 60, Math.max(60, x));
    teksMelayang.push({ teks: teks, x: batasX, y: y, waktuMulai: waktuSekarang });
}

function periksaGameOver() {
    const balokTersisa = balokDiNampan.filter(balok => balok !== null);
    const adaYangMuat = balokTersisa.some(balok => adaTempatUntukBalok(papan, balok.bentuk));

    if (adaYangMuat) {
        return;
    }

    statusGame = "selesai";
    SuaraGame.gameOver();
    setTimeout(tampilkanLayarSelesai, 900);
}

function tampilkanLayarSelesai() {
    if (statusGame !== "selesai") return;

    teksSkorAkhir.textContent = skor;
    teksInfoRekor.textContent = skor > skorTerbaikAwal ? "Rekor baru!" : "";
    layarSelesai.classList.add("tampil");

    // Beri waktu pemain melihat skornya, lalu kembali ke dashboard
    setTimeout(() => pindahHalaman("dashboard.html"), 3000);
}

function letakkanBalok(urutanNampan, barisAwal, kolomAwal) {
    const balok = balokDiNampan[urutanNampan];
    balokDiNampan[urutanNampan] = null;

    balok.bentuk.daftarPetak.forEach(petak => {
        waktuPopPetak[barisAwal + petak.baris][kolomAwal + petak.kolom] = waktuSekarang;
    });
    isiPetakDenganBalok(papan, balok.bentuk, barisAwal, kolomAwal, balok.nomorWarna + 1);
    SuaraGame.letakBalok();

    let tambahanSkor = balok.bentuk.daftarPetak.length;
    const { barisPenuh, kolomPenuh } = cariBarisKolomPenuh(papan);
    const jumlahGaris = barisPenuh.length + kolomPenuh.length;

    if (jumlahGaris > 0) {
        kombo++;
        mulaiEfekHapus(barisPenuh, kolomPenuh, barisAwal, kolomAwal);
        SuaraGame.hapusBaris(jumlahGaris);
        kosongkanBarisKolomPenuh(papan);
        tambahanSkor += hitungBonusHapus(jumlahGaris);

        const tengahX = PAPAN_X + (kolomAwal + balok.bentuk.lebar / 2) * UKURAN_PETAK;
        const tengahY = PAPAN_Y + (barisAwal + balok.bentuk.tinggi / 2) * UKURAN_PETAK;
        munculkanTeksMelayang("+" + tambahanSkor, tengahX, tengahY);

        if (kombo > 1) {
            munculkanTeksMelayang("Kombo x" + kombo, tengahX, tengahY + 34);
            SuaraGame.kombo(kombo);
        }
    } else {
        kombo = 0;
    }

    tambahSkor(tambahanSkor);

    const semuaBalokTerpakai = balokDiNampan.every(item => item === null);
    if (semuaBalokTerpakai) {
        isiNampanDenganBalokBaru();
    }

    periksaGameOver();
}

// ===== Kontrol pemain (mouse dan sentuhan) =====
function ambilPosisiPointer(event) {
    const kotak = canvas.getBoundingClientRect();

    return {
        x: (event.clientX - kotak.left) * LEBAR_CANVAS / kotak.width,
        y: (event.clientY - kotak.top) * TINGGI_CANVAS / kotak.height
    };
}

function cariSlotNampan(x, y) {
    return NAMPAN_X.findIndex((tengahX, urutan) => {
        const adaBalok = balokDiNampan[urutan] !== null;
        const dekatSecaraMendatar = Math.abs(x - tengahX) < 66;
        const dekatSecaraMenurun = Math.abs(y - NAMPAN_Y) < 70;

        return adaBalok && dekatSecaraMendatar && dekatSecaraMenurun;
    });
}

// Menghitung balok yang sedang diseret akan jatuh di petak mana
function hitungTargetPetak() {
    const balok = balokDiNampan[balokDiseret.urutan];
    const { lebar, tinggi } = balok.bentuk;

    const kiriBalok = balokDiseret.x - (lebar * UKURAN_PETAK) / 2;
    const atasBalok = balokDiseret.y - JARAK_ANGKAT - tinggi * UKURAN_PETAK;

    balokDiseret.kolomTarget = Math.round((kiriBalok - PAPAN_X) / UKURAN_PETAK);
    balokDiseret.barisTarget = Math.round((atasBalok - PAPAN_Y) / UKURAN_PETAK);
    balokDiseret.posisiValid = bisaDiletakkan(
        papan, balok.bentuk, balokDiseret.barisTarget, balokDiseret.kolomTarget
    );
}

function saatPointerDitekan(event) {
    if (statusGame !== "main" || balokDiseret) return;

    const posisi = ambilPosisiPointer(event);
    const urutan = cariSlotNampan(posisi.x, posisi.y);
    if (urutan < 0) return;

    canvas.setPointerCapture(event.pointerId);
    balokDiseret = { urutan: urutan, x: posisi.x, y: posisi.y };
    hitungTargetPetak();
}

function saatPointerBergerak(event) {
    if (!balokDiseret) return;

    const posisi = ambilPosisiPointer(event);
    balokDiseret.x = posisi.x;
    balokDiseret.y = posisi.y;
    hitungTargetPetak();
}

function saatPointerDilepas() {
    if (!balokDiseret) return;

    const dilepas = balokDiseret;
    balokDiseret = null;

    if (dilepas.posisiValid) {
        letakkanBalok(dilepas.urutan, dilepas.barisTarget, dilepas.kolomTarget);
    }
}

canvas.addEventListener("pointerdown", saatPointerDitekan);
canvas.addEventListener("pointermove", saatPointerBergerak);
canvas.addEventListener("pointerup", saatPointerDilepas);
canvas.addEventListener("pointercancel", () => { balokDiseret = null; });
tombolKeDashboard.addEventListener("click", () => pindahHalaman("dashboard.html"));
tombolKembali.addEventListener("click", () => pindahHalaman("dashboard.html"));

// ===== Memperbarui animasi di setiap frame =====
function perbaruiPosisiBalokNampan(selangWaktu) {
    // Semakin besar nilai ini, semakin cepat balok mengejar targetnya
    const kecepatan = 1 - Math.exp(-selangWaktu / 55);

    balokDiNampan.forEach((balok, urutan) => {
        if (!balok) return;

        const sedangDiseret = balokDiseret && balokDiseret.urutan === urutan;
        let targetX = NAMPAN_X[urutan];
        let targetY = NAMPAN_Y;
        let targetUkuran = UKURAN_PETAK_NAMPAN;

        if (sedangDiseret) {
            targetX = balokDiseret.x;
            targetY = balokDiseret.y - JARAK_ANGKAT - (balok.bentuk.tinggi * UKURAN_PETAK) / 2;
            targetUkuran = UKURAN_PETAK;
        }

        balok.x += (targetX - balok.x) * kecepatan;
        balok.y += (targetY - balok.y) * kecepatan;
        balok.ukuran += (targetUkuran - balok.ukuran) * kecepatan;
    });
}

function perbaruiSkorTampil(selangWaktu) {
    skorTampil += (skor - skorTampil) * (1 - Math.exp(-selangWaktu / 120));

    const angkaBulat = String(Math.round(skorTampil));
    if (teksSkor.textContent !== angkaBulat) {
        teksSkor.textContent = angkaBulat;
    }
}

function munculkanPartikel(efek) {
    for (let i = 0; i < 5; i++) {
        const arah = Math.random() * Math.PI * 2;
        const kecepatan = 0.05 + Math.random() * 0.18;

        partikel.push({
            x: PAPAN_X + (efek.kolom + 0.5) * UKURAN_PETAK,
            y: PAPAN_Y + (efek.baris + 0.5) * UKURAN_PETAK,
            kecepatanX: Math.cos(arah) * kecepatan,
            kecepatanY: Math.sin(arah) * kecepatan - 0.08,
            nyawa: 1,
            warna: efek.warna
        });
    }
}

function perbaruiEfek(selangWaktu) {
    efekHapus.forEach(efek => {
        if (!efek.sudahMeledak && waktuSekarang >= efek.waktuMulai) {
            efek.sudahMeledak = true;
            munculkanPartikel(efek);
        }
    });
    efekHapus = efekHapus.filter(efek => waktuSekarang - efek.waktuMulai < DURASI_EFEK_HAPUS);

    partikel.forEach(item => {
        item.x += item.kecepatanX * selangWaktu;
        item.y += item.kecepatanY * selangWaktu;
        item.kecepatanY += 0.0004 * selangWaktu;    // gravitasi
        item.nyawa -= selangWaktu / 600;
    });
    partikel = partikel.filter(item => item.nyawa > 0);

    teksMelayang = teksMelayang.filter(teks => waktuSekarang - teks.waktuMulai < 1000);
}

// ===== Menggambar =====
function gambarPetak(x, y, ukuran, warna, transparansi = 1, skala = 1) {
    const ukuranIsi = ukuran * 0.92 * skala;
    const geser = (ukuran - ukuranIsi) / 2;

    ctx.globalAlpha = transparansi;

    ctx.fillStyle = warna;
    ctx.beginPath();
    ctx.roundRect(x + geser, y + geser, ukuranIsi, ukuranIsi, ukuranIsi * 0.2);
    ctx.fill();

    // Kilau tipis di bagian atas supaya terlihat timbul
    ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
    ctx.beginPath();
    ctx.roundRect(
        x + geser + ukuranIsi * 0.08,
        y + geser + ukuranIsi * 0.08,
        ukuranIsi * 0.84,
        ukuranIsi * 0.34,
        ukuranIsi * 0.12
    );
    ctx.fill();

    ctx.globalAlpha = 1;
}

function tambahBentukPetak(baris, kolom) {
    ctx.roundRect(
        PAPAN_X + kolom * UKURAN_PETAK + 2,
        PAPAN_Y + baris * UKURAN_PETAK + 2,
        UKURAN_PETAK - 4,
        UKURAN_PETAK - 4,
        9
    );
}

function gambarPapan() {
    const ukuranPapan = JUMLAH_PETAK * UKURAN_PETAK;

    ctx.fillStyle = warnaTema.papan;
    ctx.beginPath();
    ctx.roundRect(PAPAN_X - 8, PAPAN_Y - 8, ukuranPapan + 16, ukuranPapan + 16, 18);
    ctx.fill();

    // Petak kosong digambar sekaligus dalam satu jalur
    ctx.fillStyle = warnaTema.petakKosong;
    ctx.beginPath();
    for (let baris = 0; baris < JUMLAH_PETAK; baris++) {
        for (let kolom = 0; kolom < JUMLAH_PETAK; kolom++) {
            if (papan[baris][kolom] === 0) {
                tambahBentukPetak(baris, kolom);
            }
        }
    }
    ctx.fill();

    for (let baris = 0; baris < JUMLAH_PETAK; baris++) {
        for (let kolom = 0; kolom < JUMLAH_PETAK; kolom++) {
            if (papan[baris][kolom] !== 0) {
                gambarPetakTerisi(baris, kolom);
            }
        }
    }
}

function gambarPetakTerisi(baris, kolom) {
    const x = PAPAN_X + kolom * UKURAN_PETAK;
    const y = PAPAN_Y + baris * UKURAN_PETAK;
    const warna = WARNA_BALOK[papan[baris][kolom] - 1];

    // Baru dipasang: petak sedikit membesar lalu mengecil ke ukuran normal
    const sisaPop = Math.max(0, 1 - (waktuSekarang - waktuPopPetak[baris][kolom]) / DURASI_POP);
    const skala = 1 + 0.3 * sisaPop * sisaPop;

    gambarPetak(x, y, UKURAN_PETAK, warna, 1, skala);
}

function gambarSorotanBarisKolom(papanSimulasi) {
    const { barisPenuh, kolomPenuh } = cariBarisKolomPenuh(papanSimulasi);
    const kedipan = 0.3 + 0.15 * Math.sin(waktuSekarang / 90);

    ctx.fillStyle = "rgba(255, 255, 255, " + kedipan + ")";
    ctx.beginPath();
    barisPenuh.forEach(baris => {
        for (let kolom = 0; kolom < JUMLAH_PETAK; kolom++) {
            tambahBentukPetak(baris, kolom);
        }
    });
    kolomPenuh.forEach(kolom => {
        for (let baris = 0; baris < JUMLAH_PETAK; baris++) {
            tambahBentukPetak(baris, kolom);
        }
    });
    ctx.fill();
}

// Bayangan tempat balok akan jatuh, plus sorotan baris yang akan terhapus
function gambarPratinjau() {
    if (!balokDiseret || !balokDiseret.posisiValid) return;

    const balok = balokDiNampan[balokDiseret.urutan];
    const { barisTarget, kolomTarget } = balokDiseret;

    balok.bentuk.daftarPetak.forEach(petak => {
        const x = PAPAN_X + (kolomTarget + petak.kolom) * UKURAN_PETAK;
        const y = PAPAN_Y + (barisTarget + petak.baris) * UKURAN_PETAK;
        gambarPetak(x, y, UKURAN_PETAK, WARNA_BALOK[balok.nomorWarna], 0.45);
    });

    const papanSimulasi = salinPapan(papan);
    isiPetakDenganBalok(papanSimulasi, balok.bentuk, barisTarget, kolomTarget, 1);
    gambarSorotanBarisKolom(papanSimulasi);
}

function gambarEfekHapus() {
    efekHapus.forEach(efek => {
        const x = PAPAN_X + efek.kolom * UKURAN_PETAK;
        const y = PAPAN_Y + efek.baris * UKURAN_PETAK;
        const kemajuan = (waktuSekarang - efek.waktuMulai) / DURASI_EFEK_HAPUS;

        // Belum waktunya hilang, petak tetap tampil seperti biasa
        if (kemajuan < 0) {
            gambarPetak(x, y, UKURAN_PETAK, efek.warna);
            return;
        }

        // Membesar sedikit di awal, lalu mengecil sampai hilang
        const skala = kemajuan < 0.2
            ? 1 + kemajuan
            : 1.2 * (1 - (kemajuan - 0.2) / 0.8);

        gambarPetak(x, y, UKURAN_PETAK, efek.warna, 1 - kemajuan * kemajuan, skala);

        // Kilatan putih yang memudar
        const ukuranKilat = UKURAN_PETAK * 0.92 * skala;
        const geser = (UKURAN_PETAK - ukuranKilat) / 2;
        ctx.fillStyle = "rgba(255, 255, 255, " + 0.8 * (1 - kemajuan) + ")";
        ctx.beginPath();
        ctx.roundRect(x + geser, y + geser, ukuranKilat, ukuranKilat, ukuranKilat * 0.2);
        ctx.fill();
    });
}

function gambarPartikel() {
    partikel.forEach(item => {
        ctx.globalAlpha = item.nyawa;
        ctx.fillStyle = item.warna;
        ctx.fillRect(item.x - 3, item.y - 3, 6, 6);
    });
    ctx.globalAlpha = 1;
}

function gambarSatuBalokNampan(balok, urutan) {
    const sedangDiseret = balokDiseret && balokDiseret.urutan === urutan;
    const masihMuat = adaTempatUntukBalok(papan, balok.bentuk);
    const transparansi = (sedangDiseret || masihMuat) ? 1 : 0.35;   // balok yang tidak muat dibuat pudar

    const kiri = balok.x - (balok.bentuk.lebar * balok.ukuran) / 2;
    const atas = balok.y - (balok.bentuk.tinggi * balok.ukuran) / 2;

    balok.bentuk.daftarPetak.forEach(petak => {
        gambarPetak(
            kiri + petak.kolom * balok.ukuran,
            atas + petak.baris * balok.ukuran,
            balok.ukuran,
            WARNA_BALOK[balok.nomorWarna],
            transparansi
        );
    });
}

function gambarBalokNampan() {
    // Balok yang sedang diseret digambar paling akhir supaya ada di lapisan atas
    balokDiNampan.forEach((balok, urutan) => {
        const sedangDiseret = balokDiseret && balokDiseret.urutan === urutan;
        if (balok && !sedangDiseret) {
            gambarSatuBalokNampan(balok, urutan);
        }
    });

    if (balokDiseret && balokDiNampan[balokDiseret.urutan]) {
        gambarSatuBalokNampan(balokDiNampan[balokDiseret.urutan], balokDiseret.urutan);
    }
}

function gambarTeksMelayang() {
    ctx.textAlign = "center";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "rgba(20, 20, 50, 0.8)";

    teksMelayang.forEach(item => {
        const waktu = (waktuSekarang - item.waktuMulai) / 1000;
        const y = item.y - waktu * 50;
        const ukuranHuruf = 26 + 10 * Math.max(0, 1 - waktu * 6);

        ctx.globalAlpha = 1 - waktu * waktu;
        ctx.font = "800 " + ukuranHuruf + "px system-ui, sans-serif";
        ctx.strokeText(item.teks, item.x, y);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(item.teks, item.x, y);
    });
    ctx.globalAlpha = 1;
}

function gambarSemua() {
    ctx.clearRect(0, 0, LEBAR_CANVAS, TINGGI_CANVAS);

    gambarPapan();
    gambarPratinjau();
    gambarEfekHapus();
    gambarPartikel();
    gambarBalokNampan();
    gambarTeksMelayang();
}

function sesuaikanUkuranCanvas() {
    const papanSkor = document.getElementById("papan-skor");
    const kerapatanLayar = window.devicePixelRatio || 1;

    const skalaLebar = (window.innerWidth - 16) / LEBAR_CANVAS;
    const skalaTinggi = (window.innerHeight - papanSkor.offsetHeight - 40) / TINGGI_CANVAS;
    const skala = Math.max(0.3, Math.min(skalaLebar, skalaTinggi, 1.35));

    canvas.style.width = LEBAR_CANVAS * skala + "px";
    canvas.style.height = TINGGI_CANVAS * skala + "px";
    papanSkor.style.width = LEBAR_CANVAS * skala + "px";

    canvas.width = Math.round(LEBAR_CANVAS * skala * kerapatanLayar);
    canvas.height = Math.round(TINGGI_CANVAS * skala * kerapatanLayar);
    ctx.setTransform(canvas.width / LEBAR_CANVAS, 0, 0, canvas.height / TINGGI_CANVAS, 0, 0);
}

function ambilWarnaTema() {
    const gaya = getComputedStyle(document.documentElement);

    warnaTema.papan = gaya.getPropertyValue("--warna-papan").trim();
    warnaTema.petakKosong = gaya.getPropertyValue("--warna-petak-kosong").trim();
}

function jalankanAnimasi(waktu) {
    // Dibatasi 40 ms agar animasi tidak "loncat" setelah tab sempat tidak aktif
    const selangWaktu = Math.max(0, Math.min(40, waktu - waktuTerakhir));
    waktuTerakhir = waktu;
    waktuSekarang = waktu;

    perbaruiPosisiBalokNampan(selangWaktu);
    perbaruiSkorTampil(selangWaktu);
    perbaruiEfek(selangWaktu);
    gambarSemua();

    requestAnimationFrame(jalankanAnimasi);
}

window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", ambilWarnaTema);
window.addEventListener("resize", sesuaikanUkuranCanvas);

ambilWarnaTema();
sesuaikanUkuranCanvas();
mulaiPermainanBaru();

waktuTerakhir = performance.now();
requestAnimationFrame(jalankanAnimasi);
