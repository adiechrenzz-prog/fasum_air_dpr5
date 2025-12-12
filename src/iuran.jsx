import { useEffect, useState } from "react";
import { database } from "./firebase";
import { ref, push, onValue } from "firebase/database";

export default function Iuran() {
  const [nama, setNama] = useState("");
  const [jumlah, setJumlah] = useState("");
  const [tanggal, setTanggal] = useState("");

  const [dataIuran, setDataIuran] = useState([]);

  useEffect(() => {
    const iuranRef = ref(database, "iuran/");
    onValue(iuranRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const arr = Object.entries(data).map(([id, value]) => ({
          id,
          ...value
        }));
        setDataIuran(arr);
      }
    });
  }, []);

  const simpanIuran = () => {
    if (!nama || !jumlah || !tanggal) {
      alert("Isi semua data!");
      return;
    }

    const iuranRef = ref(database, "iuran/");
    push(iuranRef, {
      nama,
      jumlah: Number(jumlah),
      tanggal,
      createdAt: Date.now(),
    });

    setNama("");
    setJumlah("");
    setTanggal("");
  };

  return (
    <div style={{ padding: 20, fontFamily: "Arial" }}>
      <h2>Form Input Iuran</h2>

      <div style={{ marginBottom: 10 }}>
        <label>Nama:</label><br />
        <input value={nama} onChange={(e) => setNama(e.target.value)} />
      </div>

      <div style={{ marginBottom: 10 }}>
        <label>Jumlah Iuran (Rp):</label><br />
        <input
          type="number"
          value={jumlah}
          onChange={(e) => setJumlah(e.target.value)}
        />
      </div>

      <div style={{ marginBottom: 10 }}>
        <label>Tanggal:</label><br />
        <input
          type="date"
          value={tanggal}
          onChange={(e) => setTanggal(e.target.value)}
        />
      </div>

      <button
        onClick={simpanIuran}
        style={{
          padding: "10px 20px",
          backgroundColor: "green",
          color: "white",
          border: "none",
          cursor: "pointer",
          borderRadius: 5,
        }}
      >
        Simpan
      </button>

      <hr style={{ margin: "20px 0" }} />

      <h2>Daftar Iuran</h2>

      <table border="1" cellPadding="8" style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>Nama</th>
            <th>Jumlah (Rp)</th>
            <th>Tanggal</th>
          </tr>
        </thead>

        <tbody>
          {dataIuran.map((item) => (
            <tr key={item.id}>
              <td>{item.nama}</td>
              <td>{item.jumlah.toLocaleString()}</td>
              <td>{item.tanggal}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
