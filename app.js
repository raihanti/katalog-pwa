let db;
let editIndex = null;

window.onload = () => {
  initDB();
};

// ==== IndexedDB Setup ====
function initDB() {
  let request = indexedDB.open("KatalogBarangDB", 1);

  request.onerror = () => console.log("DB gagal dibuka");
  request.onsuccess = (e) => {
    db = e.target.result;
    tampilkanBarang();
  };

  request.onupgradeneeded = (e) => {
    db = e.target.result;
    if (!db.objectStoreNames.contains("barang")) {
      let store = db.createObjectStore("barang", { keyPath: "id", autoIncrement: true });
      store.createIndex("nama", "nama", { unique: false });
      store.createIndex("kode", "kode", { unique: false });
      store.createIndex("kategori", "kategori", { unique: false });
    }
  };
}

// ==== Tambah Barang ====
function tambahBarang() {
  const nama = document.getElementById("nama").value;
  const kode = document.getElementById("kode").value;
  const berat = document.getElementById("berat").value;
  const kategori = document.getElementById("kategori").value;
  const gambarInput = document.getElementById("gambar");

  if (!nama || !kode || !berat || !kategori) {
    alert("Lengkapi semua data barang!");
    return;
  }

  if (gambarInput.files.length === 0) {
    alert("Pilih gambar barang!");
    return;
  }

  const reader = new FileReader();
  reader.onload = function (event) {
    const barang = {
      id: Date.now(),
      nama,
      kode,
      berat,
      kategori,
      gambar: event.target.result
    };

    const tx = db.transaction(["barang"], "readwrite");
    const store = tx.objectStore("barang");
    store.add(barang);

    tx.oncomplete = function () {
      tampilkanBarang();
      resetForm();
    };
  };

  reader.readAsDataURL(gambarInput.files[0]);
}

// ==== Tampilkan Barang ====
function tampilkanBarang(filterList = null) {
  let container = document.getElementById("list-barang");
  container.innerHTML = "";

  let tx = db.transaction("barang", "readonly");
  let store = tx.objectStore("barang");

  store.getAll().onsuccess = (e) => {
    let list = e.target.result;
    if (filterList) list = filterList;

    if (list.length === 0) {
      container.innerHTML = "<p>Belum ada barang</p>";
      return;
    }

    list.forEach((b) => {
      container.innerHTML += `
        <div class="card">
          <img src="${b.gambar}" alt="${b.nama}">
          <h3>${b.nama}</h3>
          <p>Kode: ${b.kode}</p>
          <p>Berat: ${b.berat} gr</p>
          <p>Kategori: ${b.kategori}</p>
          <button onclick="editBarang(${b.id})">✏️ Edit</button>
          <button onclick="hapusBarang(${b.id})">🗑️ Hapus</button>
        </div>
      `;
    });
  };
}

// ==== Edit Barang ====
function editBarang(id) {
  let tx = db.transaction("barang", "readonly");
  tx.objectStore("barang").get(id).onsuccess = (e) => {
    let b = e.target.result;
    document.getElementById("nama").value = b.nama;
    document.getElementById("kode").value = b.kode;
    document.getElementById("berat").value = b.berat;
    document.getElementById("kategori").value = b.kategori;
    editIndex = b.id;

    document.getElementById("btn-simpan").style.display = "none";
    document.getElementById("btn-update").style.display = "inline-block";
  };
}

// ==== Update Barang ====
function updateBarang() {
  if (!editIndex) return;

  const nama = document.getElementById("nama").value;
  const kode = document.getElementById("kode").value;
  const berat = document.getElementById("berat").value;
  const kategori = document.getElementById("kategori").value;
  const gambarInput = document.getElementById("gambar");

  let tx = db.transaction("barang", "readwrite");
  let store = tx.objectStore("barang");

  store.get(editIndex).onsuccess = (e) => {
    let barang = e.target.result;
    barang.nama = nama;
    barang.kode = kode;
    barang.berat = berat;
    barang.kategori = kategori;

    if (gambarInput.files[0]) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        barang.gambar = ev.target.result;
        store.put(barang);
        tampilkanBarang();
        resetForm();
      };
      reader.readAsDataURL(gambarInput.files[0]);
    } else {
      store.put(barang);
      tampilkanBarang();
      resetForm();
    }
  };
}

// ==== Hapus Barang ====
function hapusBarang(id) {
  if (confirm("Hapus barang ini?")) {
    let tx = db.transaction("barang", "readwrite");
    tx.objectStore("barang").delete(id);
    tx.oncomplete = () => tampilkanBarang();
  }
}

// ==== Reset Form ====
function resetForm() {
  document.getElementById("nama").value = "";
  document.getElementById("kode").value = "";
  document.getElementById("berat").value = "";
  document.getElementById("gambar").value = "";
  document.getElementById("kategori").value = "";

  document.getElementById("btn-simpan").style.display = "inline-block";
  document.getElementById("btn-update").style.display = "none";
  editIndex = null;
}

// ==== Cari Barang ====
function cariBarang() {
  const keyword = document.getElementById("cari").value.toLowerCase();
  let tx = db.transaction("barang", "readonly");
  tx.objectStore("barang").getAll().onsuccess = (e) => {
    let hasil = e.target.result.filter(
      (b) =>
        b.nama.toLowerCase().includes(keyword) ||
        b.kode.toLowerCase().includes(keyword) ||
        b.kategori.toLowerCase().includes(keyword)
    );
    tampilkanBarang(hasil);
  };
}

// ==== Filter Kategori ====
function filterKategori() {
  const kategori = document.getElementById("filterKategori").value;
  let tx = db.transaction("barang", "readonly");
  tx.objectStore("barang").getAll().onsuccess = (e) => {
    let hasil = kategori ? e.target.result.filter((b) => b.kategori === kategori) : e.target.result;
    tampilkanBarang(hasil);
  };
}

// ==== Barcode Scanner ====
function mulaiScan(targetInput) {
  let readerElement = targetInput === "kode" ? "reader" : "readerCari";
  document.getElementById(readerElement).style.display = "block";

  const html5QrCode = new Html5Qrcode(readerElement);
  html5QrCode.start(
    { facingMode: "environment" },
    { fps: 10, qrbox: 250 },
    (decodedText) => {
      document.getElementById(targetInput).value = decodedText; // ✅ hasil scan langsung masuk input
      html5QrCode.stop(); // stop kamera
      document.getElementById(readerElement).style.display = "none";
    },
    (error) => {}
  );
}
