// src/App.jsx
import { useEffect, useState } from "react";

// PAGES
import IuranManager from "./iuranManager.jsx";
import PengeluaranManager from "./PengeluaranManager.jsx";
import NeracaSaldo from "./NeracaSaldo.jsx";
import DataWarga from "./DataWarga.jsx";
import RekapIuran from "./RekapIuran.jsx";

// FIREBASE AUTH
import { auth } from "./firebase";
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";

// LOGO
import logo from "./assets/Logo Duta Pakis.png";

export default function App() {
  const [user, setUser] = useState(null);
  const [userRole, setUserRole] = useState("pemirsa");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [tab, setTab] = useState("iuran");

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setUserRole(u ? "admin" : "pemirsa");
    });
    return () => unsub();
  }, []);

  const login = async () => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
      setUserRole("admin");
      setEmail("");
      setPassword("");
    } catch (e) {
      alert("Login gagal: " + e.message);
    }
  };

  const logout = async () => {
    await signOut(auth);
    setUserRole("pemirsa");
  };

  return (
    <div style={{ fontFamily: "Arial", padding: 16 }}>
      {/* HEADER */}
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          paddingBottom: 14,
          borderBottom: "1px solid #333",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <img src={logo} alt="Logo" style={{ height: 55, borderRadius: 6 }} />
          <h1 style={{ margin: 0, fontWeight: 900 }}>
            Duta Pakis Residence Tahap 5
            <br />
            (Fasum Air)
          </h1>
        </div>

        {/* LOGIN AREA */}
        <div>
          {user ? (
            <>
              <span style={{ marginRight: 12 }}>
                {user.email} ({userRole})
              </span>
              <button onClick={logout}>Keluar</button>
            </>
          ) : (
            <>
              <input
                placeholder="e-mail"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{ marginRight: 6 }}
              />
              <input
                placeholder="kata sandi"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ marginRight: 6 }}
              />
              <button onClick={login}>Login</button>
            </>
          )}
        </div>
      </header>

      {/* MENU */}
      <nav style={{ marginTop: 18, display: "flex", gap: 10 }}>
        <button className={tab === "iuran" ? "active" : ""} onClick={() => setTab("iuran")}>
          Pemasukan
        </button>

        <button className={tab === "pengeluaran" ? "active" : ""} onClick={() => setTab("pengeluaran")}>
          Pengeluaran
        </button>

        <button className={tab === "neraca" ? "active" : ""} onClick={() => setTab("neraca")}>
          Neraca Saldo
        </button>

        <button className={tab === "datawarga" ? "active" : ""} onClick={() => setTab("datawarga")}>
          Data Warga
        </button>

        <button className={tab === "rekap" ? "active" : ""} onClick={() => setTab("rekap")}>
          Rekap Iuran
        </button>
      </nav>

      {/* CONTENT */}
      <main style={{ marginTop: 20 }}>
        {tab === "iuran" && <IuranManager role={userRole} />}
        {tab === "pengeluaran" && <PengeluaranManager role={userRole} />}
        {tab === "neraca" && <NeracaSaldo userRole={userRole} />}
        {tab === "datawarga" && <DataWarga role={userRole} />}
        {tab === "rekap" && <RekapIuran />}
      </main>
    </div>
  );
}
