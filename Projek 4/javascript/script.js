// Dipakai di semua halaman: perpindahan halaman yang halus,
// suara tombol, balok dekoratif di latar, dan jendela pop-up.

const WARNA_DEKORASI = ["#ff5d6c", "#ff9f43", "#ffd93d", "#4cd97b", "#35c7e8", "#5b8cff", "#b86bff"];

// Halaman memudar dulu, baru pindah, supaya perpindahannya terasa halus
function pindahHalaman(alamat) {
    document.body.classList.add("halaman-keluar");
    setTimeout(() => {
        window.location.href = alamat;
    }, 260);
}

function goyangkan(elemen) {
    elemen.classList.remove("goyang");
    void elemen.offsetWidth;    // memaksa browser mengulang animasi dari awal
    elemen.classList.add("goyang");
}

function bukaModal(idModal) {
    document.getElementById(idModal).classList.add("tampil");
}

// Menampilkan avatar huruf pertama + username. Kalau ada alamat, chip bisa diklik.
function buatChipAkun(username, alamat) {
    const chip = document.createElement(alamat ? "a" : "div");
    chip.className = "chip-akun";
    if (alamat) chip.href = alamat;

    const avatar = document.createElement("span");
    avatar.className = "avatar";
    avatar.textContent = username[0].toUpperCase();

    chip.append(avatar, username);
    return chip;    
}

function buatLatarBalok() {
    const wadah = document.createElement("div");
    wadah.className = "latar-balok";

    for (let i = 0; i < 12; i++) {
        const balok = document.createElement("span");
        const ukuran = 24 + Math.random() * 40;

        balok.style.width = ukuran + "px";
        balok.style.height = ukuran + "px";
        balok.style.left = Math.random() * 100 + "%";
        balok.style.background = WARNA_DEKORASI[i % WARNA_DEKORASI.length];
        balok.style.animationDuration = 14 + Math.random() * 14 + "s";
        balok.style.animationDelay = "-" + Math.random() * 20 + "s";
        wadah.append(balok);
    }

    document.body.prepend(wadah);
}

function apakahTautanInternal(alamat) {
    return alamat && !alamat.startsWith("http") && !alamat.startsWith("#");
}

document.addEventListener("click", event => {
    const tombol = event.target.closest("button");
    const tautan = event.target.closest("a[href]");
    const pembukaModal = event.target.closest("[data-buka-modal]");
    const latarModal = event.target.closest(".modal-latar");
    const klikDiLuarModal = event.target === latarModal;
    const penutupModal = event.target.closest("[data-tutup]");

    if (tombol || tautan) {
        SuaraGame.klik();
    }

    if (pembukaModal) {
        bukaModal(pembukaModal.dataset.bukaModal);
    }

    if (latarModal && (klikDiLuarModal || penutupModal)) {
        latarModal.classList.remove("tampil");
    }

    if (tautan && apakahTautanInternal(tautan.getAttribute("href"))) {
        event.preventDefault();
        pindahHalaman(tautan.getAttribute("href"));
    }
});

// Saat pemain menekan tombol "kembali" di browser, halaman tidak boleh tetap transparan
window.addEventListener("pageshow", () => {
    document.body.classList.remove("halaman-keluar");
});

buatLatarBalok();
