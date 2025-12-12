// src/IuranManager.jsx
import { useEffect, useMemo, useState } from "react";
import { auth, database } from "./firebase";
import { ref, push, onValue, remove, update } from "firebase/database";

import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function IuranManager({ role }) {
  const isAdmin = role === "admin";

  // FORM STATES
  const [nama, setNama] = useState("");
  const [blok, setBlok] = useState("");
  const [nomorRumah, setNomorRumah] = useState("");
  const [gang, setGang] = useState("");
  const [jumlah, setJumlah] = useState("");
  const [tanggal, setTanggal] = useState("");

  const [dataIuran, setDataIuran] = useState([]);
  const [editingId, setEditingId] = useState(null);

  // ============================
  // LOAD DATA IURAN
  // ============================
  useEffect(() => {
    const dbRef = ref(database, "iuran/");
    return onValue(dbRef, (snap) => {
      const val = snap.val() || {};
      const arr = Object.entries(val).map(([id, v]) => ({
        id,
        ...v,
        jumlah: Number(v.jumlah),
      }));

      arr.sort((a, b) => b.createdAt - a.createdAt);
      setDataIuran(arr);
    });
  }, []);

  // ============================
  // LOAD DATA WARGA
  // ============================
  const [wargaList, setWargaList] = useState([]);

  useEffect(() => {
    const wargaRef = ref(database, "warga");
    return onValue(wargaRef, (snap) => {
      const val = snap.val() || {};
      const arr = Object.keys(val).map((id) => ({ id, ...val[id] }));
      setWargaList(arr);
    });
  }, []);

  // ============================
  // AUTO-FILL NAMA → BLOK / NOMOR RUMAH / GANG
  // ============================
  const handleNamaChange = (value) => {
    setNama(value);

    const warga = wargaList.find(
      (w) => w.nama.toLowerCase() === value.toLowerCase()
    );

    if (warga) {
      setBlok(warga.blok);
      setNomorRumah(warga.no_rumah);
      setGang(warga.gang || "");
    } else {
      setBlok("");
      setNomorRumah("");
      setGang("");
    }
  };

  // ============================
  // SIMPAN / UPDATE
  // ============================
  const simpanIuran = () => {
    if (!isAdmin) return alert("Hanya admin dapat mengisi data!");

    if (!nama || !blok || !nomorRumah || !jumlah || !tanggal) {
      alert("Isi semua data!");
      return;
    }

    const payload = {
      nama,
      blok,
      nomorRumah,
      gang,
      jumlah: Number(jumlah),
      tanggal,
      createdAt: Date.now(),
    };

    if (editingId) {
      update(ref(database, `iuran/${editingId}`), payload);
      setEditingId(null);
    } else {
      push(ref(database, "iuran/"), payload);
    }

    setNama("");
    setBlok("");
    setNomorRumah("");
    setGang("");
    setJumlah("");
    setTanggal("");
  };

  // ============================
  // EDIT
  // ============================
  const startEdit = (row) => {
    if (!isAdmin) return alert("Akses terbatas!");

    setEditingId(row.id);
    setNama(row.nama);
    setBlok(row.blok);
    setNomorRumah(row.nomorRumah);
    setGang(row.gang || "");
    setJumlah(row.jumlah);
    setTanggal(row.tanggal);
  };

  // ============================
  // HAPUS
  // ============================
  const hapus = (id) => {
    if (!isAdmin) return alert("Akses terbatas!");
    if (!confirm("Hapus data ini?")) return;

    remove(ref(database, `iuran/${id}`));
  };

  // ============================
  // FILTER & TOTAL (otomatis)
  // ============================
  const total = dataIuran.reduce((sum, r) => sum + r.jumlah, 0);

  // ============================
  // EXPORT EXCEL
  // ============================
  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(dataIuran);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Iuran");
    XLSX.writeFile(wb, "iuran.xlsx");
  };

  // ============================
  // EXPORT PDF
  // ============================
  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text("Laporan Iuran Warga", 14, 16);

    autoTable(doc, {
      startY: 22,
      head: [["Nama", "Blok", "No Rumah", "Gang", "Jumlah", "Tanggal"]],
      body: dataIuran.map((r) => [
        r.nama,
        r.blok,
        r.nomorRumah,
        r.gang,
        r.jumlah.toLocaleString(),
        r.tanggal,
      ]),
    });

    doc.save("iuran.pdf");
  };

  return (
    <div>
      <h2>Formulir Input Iuran</h2>

      {/* ==============================
          FORM STICKY (TIDAK BERGERAK)
      =============================== */}
      <div
        style={{
          position: "sticky",
          top: 0,
          background: "white",
          paddingBottom: 12,
          borderBottom: "2px solid #ddd",
          zIndex: 20,
        }}
      >
        <div style={{ maxWidth: 650, marginBottom: 20 }}>

          {/* NAMA */}
          <label>Nama:</label>
          <input
            list="namaList"
            value={nama}
            onChange={(e) => handleNamaChange(e.target.value)}
            placeholder="Cari nama warga..."
            style={{ width: "100%" }}
          />

          <datalist id="namaList">
            {wargaList.map((w) => (
              <option key={w.id} value={w.nama} />
            ))}
          </datalist>

          {/* BLOK */}
          <label>Blok:</label>
          <input value={blok} readOnly style={{ background: "#eee" }} />

          {/* NOMOR RUMAH */}
          <label>No Rumah:</label>
          <input value={nomorRumah} readOnly style={{ background: "#eee" }} />

          {/* GANG */}
          <label>Gang:</label>
          <input value={gang} readOnly style={{ background: "#eee" }} />

          {/* JUMLAH */}
          <label>Jumlah Iuran:</label>
          <input
            type="number"
            value={jumlah}
            onChange={(e) => setJumlah(e.target.value)}
          />

          {/* TANGGAL */}
          <label>Tanggal:</label>
          <input
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
          />

          {/* BUTTON SIMPAN */}
          {isAdmin && (
            <button onClick={simpanIuran} style={{ marginTop: 10 }}>
              {editingId ? "Simpan Perubahan" : "Simpan"}
            </button>
          )}

          {editingId && (
            <button onClick={() => setEditingId(null)}>Batal</button>
          )}
        </div>
      </div>

      {/* ==============================
          TOTAL & EXPORT
      =============================== */}
      <h3>Total: Rp {total.toLocaleString()}</h3>
      <button onClick={exportExcel}>Export Excel</button>
      <button onClick={exportPDF} style={{ marginLeft: 10 }}>
        Export PDF
      </button>

      {/* ==============================
          TABEL DATA
      =============================== */}
      <h3 style={{ marginTop: 20 }}>Daftar Iuran</h3>

      <table border={1} cellPadding={6} style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>Nama</th>
            <th>Blok</th>
            <th>No Rumah</th>
            <th>Gang</th>
            <th>Jumlah</th>
            <th>Tanggal</th>
            <th>Aksi</th>
          </tr>
        </thead>

        <tbody>
          {dataIuran.map((r) => (
            <tr key={r.id}>
              <td>{r.nama}</td>
              <td>{r.blok}</td>
              <td>{r.nomorRumah}</td>
              <td>{r.gang}</td>
              <td>{r.jumlah.toLocaleString()}</td>
              <td>{r.tanggal}</td>

              <td>
                {isAdmin ? (
                  <>
                    <button onClick={() => startEdit(r)}>Edit</button>
                    <button
                      onClick={() => hapus(r.id)}
                      style={{ color: "red", marginLeft: 6 }}
                    >
                      Hapus
                    </button>
                  </>
                ) : (
                  <em>Akses terbatas</em>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
