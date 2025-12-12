// src/DataWarga.jsx
import { useEffect, useState } from "react";
import { database } from "./firebase";
import { ref, push, remove, onValue, update, set } from "firebase/database";
import * as XLSX from "xlsx";

export default function DataWarga({ role }) {

  const isAdmin = role === "admin";

  const [nama, setNama] = useState("");
  const [blok, setBlok] = useState("");
  const [noRumah, setNoRumah] = useState("");
  const [gang, setGang] = useState("");
  const [wargaList, setWargaList] = useState([]);
  const [editId, setEditId] = useState(null);

  // LOAD DATA
  useEffect(() => {
    const wargaRef = ref(database, "warga");
    onValue(wargaRef, (snapshot) => {
      const data = snapshot.val() || {};
      const arr = Object.keys(data).map((id) => ({
        id,
        ...data[id],
      }));
      setWargaList(arr);
    });
  }, []);

  // SIMPAN / UPDATE
  const handleSimpan = () => {
    if (!isAdmin) return alert("Akses terbatas!");

    if (!nama || !blok || !noRumah || !gang) {
      alert("Lengkapi semua data!");
      return;
    }

    const data = { nama, blok, no_rumah: noRumah, gang };

    if (editId) {
      update(ref(database, `warga/${editId}`), data);
    } else {
      push(ref(database, "warga"), data);
    }

    setNama("");
    setBlok("");
    setNoRumah("");
    setGang("");
    setEditId(null);
  };

  // EDIT
  const handleEdit = (w) => {
    if (!isAdmin) return alert("Akses terbatas!");

    setEditId(w.id);
    setNama(w.nama);
    setBlok(w.blok);
    setNoRumah(w.no_rumah);
    setGang(w.gang || "");
  };

  // HAPUS
  const handleHapus = (id) => {
    if (!isAdmin) return alert("Akses terbatas!");

    if (window.confirm("Hapus data warga ini?")) {
      remove(ref(database, `warga/${id}`));
    }
  };

  // HAPUS SEMUA
  const handleHapusSemua = () => {
    if (!isAdmin) return alert("Akses terbatas!");

    if (window.confirm("⚠ Yakin hapus SEMUA data warga?")) {
      set(ref(database, "warga"), null);
      alert("Semua data warga berhasil dihapus.");
    }
  };

  // EXPORT EXCEL
  const handleExport = () => {
    if (!isAdmin) return alert("Akses terbatas!");

    const dataToExport = wargaList.map((w) => ({
      Nama: w.nama,
      Blok: w.blok,
      No_Rumah: w.no_rumah,
      Gang: w.gang || "",
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "DataWarga");

    XLSX.writeFile(wb, "data_warga.xlsx");
  };

  // IMPORT EXCEL
  const handleImport = (e) => {
    if (!isAdmin) return alert("Akses terbatas!");

    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target.result;
      const workbook = XLSX.read(bstr, { type: "binary" });

      const wsname = workbook.Sheets[workbook.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(wsname);

      data.forEach((row) => {
        if (row.Nama && row.Blok && row.No_Rumah) {
          push(ref(database, "warga"), {
            nama: row.Nama,
            blok: row.Blok,
            no_rumah: row.No_Rumah,
            gang: row.Gang || "",
          });
        }
      });

      alert("Import Excel berhasil!");
    };

    reader.readAsBinaryString(file);
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>📋 Data Warga</h2>

      {/* FORM ADMIN ONLY */}
      {isAdmin && (
        <div style={{ marginBottom: 20 }}>
          <input
            type="text"
            placeholder="Nama Warga"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
          />
          <input
            type="text"
            placeholder="Blok"
            value={blok}
            onChange={(e) => setBlok(e.target.value)}
          />
          <input
            type="text"
            placeholder="No Rumah"
            value={noRumah}
            onChange={(e) => setNoRumah(e.target.value)}
          />
          <input
            type="text"
            placeholder="Gang"
            value={gang}
            onChange={(e) => setGang(e.target.value)}
          />

          <button onClick={handleSimpan}>
            {editId ? "Update" : "Simpan"}
          </button>

          <br /><br />

          <input type="file" accept=".xlsx, .xls" onChange={handleImport} />
          <button onClick={handleExport}>Export Excel</button>

          <button
            onClick={handleHapusSemua}
            style={{ marginLeft: 10, backgroundColor: "red", color: "white" }}
          >
            Hapus Semua
          </button>
        </div>
      )}

      <table border="1" cellPadding="6">
        <thead>
          <tr>
            <th>Nama</th>
            <th>Blok</th>
            <th>No Rumah</th>
            <th>Gang</th>
            <th>Aksi</th>
          </tr>
        </thead>

        <tbody>
          {wargaList.map((w) => (
            <tr key={w.id}>
              <td>{w.nama}</td>
              <td>{w.blok}</td>
              <td>{w.no_rumah}</td>
              <td>{w.gang}</td>

              <td>
                {isAdmin ? (
                  <>
                    <button onClick={() => handleEdit(w)}>Edit</button>
                    <button
                      onClick={() => handleHapus(w.id)}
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
