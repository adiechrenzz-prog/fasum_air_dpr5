// src/PengeluaranManager.jsx
import { useEffect, useState } from "react";
import { database } from "./firebase";
import { ref, push, onValue, remove, update } from "firebase/database";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function PengeluaranManager({ role }) {
  const [nama, setNama] = useState("");
  const [jumlah, setJumlah] = useState("");
  const [tanggal, setTanggal] = useState("");

  const [data, setData] = useState([]);
  const [editingId, setEditingId] = useState(null);

  const isAdmin = role === "admin";

  // ============================================================
  // LOAD DATA
  // ============================================================
  useEffect(() => {
    const dbRef = ref(database, "pengeluaran/");
    return onValue(dbRef, (snap) => {
      const val = snap.val() || {};

      const arr = Object.entries(val).map(([id, v]) => ({
        id,
        ...v,
        jumlah: Number(v.jumlah || 0),
        tanggal: v.tanggal || "",
      }));

      arr.sort((a, b) => b.createdAt - a.createdAt);
      setData(arr);
    });
  }, []);

  // ============================================================
  // SIMPAN / UPDATE
  // ============================================================
  const simpan = async () => {
    if (!nama || !jumlah || !tanggal)
      return alert("Lengkapi semua data!");

    const tanggalIso = new Date(tanggal).toISOString().split("T")[0];

    const payload = {
      nama,
      jumlah: Number(jumlah),
      tanggal: tanggalIso,
      createdAt: Date.now(),
    };

    if (editingId) {
      await update(ref(database, "pengeluaran/" + editingId), payload);
      setEditingId(null);
    } else {
      await push(ref(database, "pengeluaran/"), payload);
    }

    setNama("");
    setJumlah("");
    setTanggal("");
  };

  // ============================================================
  // EDIT
  // ============================================================
  const startEdit = (row) => {
    if (!isAdmin) return alert("Hanya admin bisa mengedit data!");

    setEditingId(row.id);
    setNama(row.nama);
    setJumlah(row.jumlah);
    setTanggal(row.tanggal);
  };

  // ============================================================
  // HAPUS
  // ============================================================
  const hapus = async (id) => {
    if (!isAdmin) return alert("Hanya admin bisa menghapus data!");
    if (!confirm("Yakin hapus data ini?")) return;

    await remove(ref(database, "pengeluaran/" + id));
  };

  // ============================================================
  // TOTAL
  // ============================================================
  const total = data.reduce((sum, r) => sum + r.jumlah, 0);

  // ============================================================
  // EXPORT EXCEL
  // ============================================================
  const exportExcel = () => {
    const wsData = [["Nama", "Jumlah", "Tanggal"]];

    data.forEach((r) =>
      wsData.push([r.nama, r.jumlah, r.tanggal])
    );

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    XLSX.utils.book_append_sheet(wb, ws, "Pengeluaran");

    XLSX.writeFile(wb, "pengeluaran.xlsx");
  };

  // ============================================================
  // EXPORT PDF
  // ============================================================
  const exportPDF = () => {
    const doc = new jsPDF();
    doc.text("Laporan Pengeluaran", 14, 16);

    const rows = data.map((r) => [
      r.nama,
      r.jumlah.toLocaleString(),
      r.tanggal,
    ]);

    autoTable(doc, {
      head: [["Nama", "Jumlah (Rp)", "Tanggal"]],
      body: rows,
      startY: 22,
    });

    doc.save("pengeluaran.pdf");
  };

  return (
    <div>
      <h2>Formulir Pengeluaran</h2>

      {/* FORM STICKY */}
      <div
        style={{
          position: "sticky",
          top: 0,
          background: "white",
          paddingBottom: 12,
          borderBottom: "2px solid #ddd",
          zIndex: 10,
        }}
      >
        <div style={{ maxWidth: 600, marginBottom: 20 }}>
          <div style={{ marginBottom: 10 }}>
            <label>Nama Pengeluaran:</label>
            <input
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              style={{ width: "100%" }}
            />
          </div>

          <div style={{ marginBottom: 10 }}>
            <label>Jumlah (Rp):</label>
            <input
              type="number"
              value={jumlah}
              onChange={(e) => setJumlah(e.target.value)}
              style={{ width: "100%" }}
            />
          </div>

          <div style={{ marginBottom: 10 }}>
            <label>Tanggal:</label>
            <input
              type="date"
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              style={{ width: "100%" }}
            />
          </div>

          <button onClick={simpan}>
            {editingId ? "Simpan Perubahan" : "Simpan"}
          </button>

          {editingId && (
            <button
              onClick={() => {
                setEditingId(null);
                setNama("");
                setJumlah("");
                setTanggal("");
              }}
              style={{ marginLeft: 10 }}
            >
              Batal
            </button>
          )}
        </div>
      </div>

      <h3>Total Pengeluaran: Rp {total.toLocaleString()}</h3>

      <button onClick={exportExcel}>Export Excel</button>
      <button onClick={exportPDF} style={{ marginLeft: 10 }}>
        Export PDF
      </button>

      <h3 style={{ marginTop: 30 }}>Daftar Pengeluaran</h3>

      <table border={1} cellPadding={8} style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>Nama</th>
            <th>Jumlah (Rp)</th>
            <th>Tanggal</th>
            <th>Aksi</th>
          </tr>
        </thead>

        <tbody>
          {data.map((r) => (
            <tr key={r.id}>
              <td>{r.nama}</td>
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
