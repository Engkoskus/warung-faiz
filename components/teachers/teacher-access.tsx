"use client";

import { useState } from "react";

export function TeacherRegistrationForm() {
  const [form, setForm] = useState({
    fullName: "",
    whatsapp: "",
    schoolName: "",
    schoolLevel: "SD",
    schoolAddress: "",
    subject: "",
    email: "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/teachers/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Pendaftaran gagal.");
      setMessage(data.message ?? "Pendaftaran menunggu verifikasi.");
      setForm({ fullName: "", whatsapp: "", schoolName: "", schoolLevel: "SD", schoolAddress: "", subject: "", email: "" });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Pendaftaran gagal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="surface space-y-3 p-4 sm:p-6">
      <h2 className="text-lg font-extrabold text-ink-950">Daftar Mitra Guru</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-bold text-ink-700">Nama lengkap
          <input className="admin-input mt-1" required maxLength={100} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
        </label>
        <label className="text-xs font-bold text-ink-700">Nomor WhatsApp
          <input className="admin-input mt-1" required inputMode="tel" maxLength={24} value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />
        </label>
        <label className="text-xs font-bold text-ink-700">Nama sekolah
          <input className="admin-input mt-1" required maxLength={120} value={form.schoolName} onChange={(e) => setForm({ ...form, schoolName: e.target.value })} />
        </label>
        <label className="text-xs font-bold text-ink-700">Jenjang
          <select className="admin-input mt-1" value={form.schoolLevel} onChange={(e) => setForm({ ...form, schoolLevel: e.target.value })}>
            <option>SD</option><option>SMP</option><option>SMA</option><option>SMK</option>
          </select>
        </label>
        <label className="text-xs font-bold text-ink-700 sm:col-span-2">Alamat sekolah
          <textarea className="admin-input mt-1 min-h-20" required maxLength={300} value={form.schoolAddress} onChange={(e) => setForm({ ...form, schoolAddress: e.target.value })} />
        </label>
        <label className="text-xs font-bold text-ink-700">Mata pelajaran (opsional)
          <input className="admin-input mt-1" maxLength={100} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
        </label>
        <label className="text-xs font-bold text-ink-700">Email (opsional)
          <input className="admin-input mt-1" type="email" maxLength={120} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
      </div>
      <p className="text-xs text-ink-500">Akun mitra baru aktif setelah verifikasi admin. Login dashboard menggunakan OTP WhatsApp.</p>
      {message && <p role="status" className="text-sm font-semibold text-emerald-700">{message}</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Mengirim…" : "Kirim Pendaftaran"}</button>
    </form>
  );
}

export function TeacherOtpForm() {
  const [whatsapp, setWhatsapp] = useState("");
  const [code, setCode] = useState("");
  const [requested, setRequested] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function call(path: string, body: Record<string, string>) {
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await response.json()) as { message?: string; error?: string; redirectTo?: string };
    if (!response.ok) throw new Error(data.error ?? "Permintaan gagal.");
    return data;
  }

  async function requestCode() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const data = await call("/api/teachers/otp/request", { whatsapp });
      setMessage(data.message ?? "");
      setRequested(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal meminta kode.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await call("/api/teachers/otp/verify", { whatsapp, code });
      window.location.assign(data.redirectTo ?? "/mitra-guru/dashboard");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Kode tidak dapat diverifikasi.");
      setBusy(false);
    }
  }

  return (
    <section className="surface p-4 sm:p-6">
      <h2 className="text-lg font-extrabold text-ink-950">Masuk Mitra Guru</h2>
      <label className="mt-3 block text-xs font-bold text-ink-700">Nomor WhatsApp terdaftar
        <input className="admin-input mt-1" inputMode="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} maxLength={24} />
      </label>
      {!requested ? (
        <button className="btn btn-outline mt-3 w-full" onClick={() => void requestCode()} disabled={busy || !whatsapp}>
          {busy ? "Mengirim…" : "Kirim OTP WhatsApp"}
        </button>
      ) : (
        <form className="mt-3 space-y-2" onSubmit={verifyCode}>
          <label className="block text-xs font-bold text-ink-700">Kode 6 angka
            <input className="admin-input mt-1" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} required />
          </label>
          <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Memeriksa…" : "Masuk"}</button>
        </form>
      )}
      {message && <p role="status" className="mt-2 text-xs text-ink-600">{message}</p>}
      {error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}
    </section>
  );
}

export function TeacherProfileForm({
  initial,
}: {
  initial: {
    fullName: string;
    schoolName: string;
    schoolLevel: string;
    schoolAddress: string;
    subject: string;
    email: string;
  };
}) {
  const [form, setForm] = useState(initial);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/teachers/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Profil gagal diperbarui.");
      setMessage("Profil berhasil diperbarui.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Profil gagal diperbarui.");
    } finally {
      setBusy(false);
    }

  }

  return (
    <form onSubmit={submit} className="admin-card space-y-3 p-4">
      <h2 className="text-sm font-extrabold text-ink-900">Profil mitra</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {([
          ["fullName", "Nama lengkap"],
          ["schoolName", "Sekolah"],
          ["schoolAddress", "Alamat sekolah"],
          ["subject", "Mata pelajaran"],
          ["email", "Email"],
        ] as const).map(([key, label]) => (
          <label key={key} className="text-xs font-bold text-ink-700">
            {label}
            <input className="admin-input mt-1" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} maxLength={300} />
          </label>
        ))}
        <label className="text-xs font-bold text-ink-700">Jenjang
          <select className="admin-input mt-1" value={form.schoolLevel} onChange={(e) => setForm({ ...form, schoolLevel: e.target.value })}>
            <option>SD</option><option>SMP</option><option>SMA</option><option>SMK</option>
          </select>
        </label>
      </div>
      {message && <p className="text-xs text-emerald-700">{message}</p>}
      {error && <p className="text-xs text-red-700">{error}</p>}
      <button className="btn btn-primary btn-sm" disabled={busy}>{busy ? "Menyimpan…" : "Simpan profil"}</button>
    </form>
  );
}

export function TeacherLogoutButton() {
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    try {
      await fetch("/api/teachers/logout", { method: "POST" });
      window.location.assign("/mitra-guru");
    } finally {
      setBusy(false);
    }
  }
  return (
    <button
      type="button"
      className="btn btn-outline btn-sm"
      onClick={() => void logout()}
      disabled={busy}
    >
      {busy ? "Keluar…" : "Keluar"}
    </button>
  );
}
