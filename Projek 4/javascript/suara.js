// Efek suara dibuat langsung oleh browser (tanpa file audio),
// dan volumenya mengikuti pengaturan pemain.

const SuaraGame = (function () {
    let konteksAudio = null;

    function ambilKonteksAudio() {
        if (!konteksAudio) {
            konteksAudio = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (konteksAudio.state === "suspended") {
            konteksAudio.resume();
        }
        return konteksAudio;
    }

    // Membunyikan satu nada, frekuensinya bisa meluncur dari awal ke akhir
    function bunyikanNada(pengaturan) {
        const volumeUtama = Akun.ambilVolume() / 100;
        if (volumeUtama === 0) return;

        const frekuensiAwal = pengaturan.frekuensi;
        const frekuensiAkhir = pengaturan.frekuensiAkhir || frekuensiAwal;
        const durasi = pengaturan.durasi || 0.12;
        const kekerasan = (pengaturan.kekerasan || 0.4) * volumeUtama;

        const audio = ambilKonteksAudio();
        const waktuMulai = audio.currentTime + (pengaturan.tunda || 0);
        const osilator = audio.createOscillator();
        const penguat = audio.createGain();

        osilator.type = pengaturan.jenis || "sine";
        osilator.frequency.setValueAtTime(frekuensiAwal, waktuMulai);
        osilator.frequency.exponentialRampToValueAtTime(frekuensiAkhir, waktuMulai + durasi);

        // Suara naik cepat lalu menghilang pelan agar tidak terdengar "klik" kasar
        penguat.gain.setValueAtTime(0.0001, waktuMulai);
        penguat.gain.exponentialRampToValueAtTime(kekerasan, waktuMulai + 0.01);
        penguat.gain.exponentialRampToValueAtTime(0.0001, waktuMulai + durasi);

        osilator.connect(penguat);
        penguat.connect(audio.destination);
        osilator.start(waktuMulai);
        osilator.stop(waktuMulai + durasi + 0.02);
    }

    // Memainkan beberapa nada berurutan
    function mainkanUrutanNada(daftarFrekuensi, jeda, jenis, durasi) {
        daftarFrekuensi.forEach((frekuensi, urutan) => {
            bunyikanNada({
                frekuensi: frekuensi,
                durasi: durasi,
                jenis: jenis,
                tunda: urutan * jeda
            });
        });
    }

    return {
        klik() {
            bunyikanNada({ frekuensi: 660, frekuensiAkhir: 900, durasi: 0.07, jenis: "triangle", kekerasan: 0.35 });
        },

        letakBalok() {
            bunyikanNada({ frekuensi: 220, frekuensiAkhir: 90, durasi: 0.14, kekerasan: 0.7 });
            bunyikanNada({ frekuensi: 900, frekuensiAkhir: 600, durasi: 0.04, jenis: "triangle", kekerasan: 0.2 });
        },

        // Semakin banyak baris yang hilang, semakin panjang urutan nadanya
        hapusBaris(jumlahBaris) {
            const semuaNada = [523, 659, 784, 1047, 1319];
            const jumlahNada = Math.min(semuaNada.length, jumlahBaris + 2);
            mainkanUrutanNada(semuaNada.slice(0, jumlahNada), 0.07, "triangle", 0.18);
        },

        // Nadanya naik setiap kombo bertambah
        kombo(tingkatKombo) {
            const nadaDasar = 523 * Math.pow(2, Math.min(tingkatKombo, 12) / 12);
            const urutan = [1, 1.25, 1.5, 2].map(pengali => nadaDasar * pengali);
            mainkanUrutanNada(urutan, 0.06, "square", 0.14);
        },

        gameOver() {
            mainkanUrutanNada([392, 330, 262, 196], 0.18, "triangle", 0.28);
        },

        berhasil() {
            mainkanUrutanNada([523, 784], 0.09, "triangle", 0.16);
        },

        gagal() {
            bunyikanNada({ frekuensi: 180, frekuensiAkhir: 120, durasi: 0.2, jenis: "square", kekerasan: 0.25, tunda: 0.08 });
        }
    };
})();
