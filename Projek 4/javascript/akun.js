const KUNCI_DAFTAR_AKUN = "bb-akun";   
const KUNCI_SESI = "bb-sesi";          
const KUNCI_VOLUME = "bb-volume";       
const VOLUME_AWAL = 70;

const Akun = {
    ambilSemuaAkun() {
        try {
            return JSON.parse(localStorage.getItem(KUNCI_DAFTAR_AKUN)) || {};
        } catch (error) {
            return {};
        }
    },

    simpanSemuaAkun(daftarAkun) {
        localStorage.setItem(KUNCI_DAFTAR_AKUN, JSON.stringify(daftarAkun));
    },

    adaAkun(username) {
        return Object.prototype.hasOwnProperty.call(this.ambilSemuaAkun(), username);
    },

    daftar(username, password) {
        if (this.adaAkun(username)) return false;

        const daftarAkun = this.ambilSemuaAkun();
        daftarAkun[username] = { password: password, skorTerbaik: 0 };
        this.simpanSemuaAkun(daftarAkun);
        return true;
    },

    cocokkan(username, password) {
        if (!this.adaAkun(username)) return false;

        return this.ambilSemuaAkun()[username].password === password;
    },

    masuk(username) {
        localStorage.setItem(KUNCI_SESI, username);
    },

    keluar() {
        localStorage.removeItem(KUNCI_SESI);
    },

    ambilUsernameAktif() {
        const username = localStorage.getItem(KUNCI_SESI);
        return username && this.adaAkun(username) ? username : null;
    },

    wajibLogin() {
        const username = this.ambilUsernameAktif();

        if (!username) {
            window.location.replace("login.html");
        }
        return username;
    },

    ambilSkorTerbaik() {
        const username = this.ambilUsernameAktif();
        if (!username) return 0;

        return this.ambilSemuaAkun()[username].skorTerbaik || 0;
    },

    simpanSkorTerbaik(skor) {
        const username = this.ambilUsernameAktif();
        if (!username) return;

        const daftarAkun = this.ambilSemuaAkun();
        if (skor > (daftarAkun[username].skorTerbaik || 0)) {
            daftarAkun[username].skorTerbaik = skor;
            this.simpanSemuaAkun(daftarAkun);
        }
    },

    ambilVolume() {
        const tersimpan = localStorage.getItem(KUNCI_VOLUME);
        return tersimpan === null ? VOLUME_AWAL : Number(tersimpan);
    },

    simpanVolume(nilai) {
        localStorage.setItem(KUNCI_VOLUME, nilai);
    }
};
