// Ganti dengan URL Web App Apps Script Anda (harus berakhiran /exec)
const API_URL = "https://script.google.com/macros/s/AKfycby3K9ICDQY8mFSlKOnQQtLRlHpP5bBoTU4grGyiVykJ-XEQfRk7F-VPHaDiCIIiU9i2DA/exec";

// Jembatan: meniru google.script.run memakai fetch ke doPost di Code.gs
(function () {
  const toData = {
    getAllData: () => ({}),
    searchParticipant: (query) => ({ query }),
    registerNewParticipant: (formData) => formData,
    submitAttendanceRecord: (attData) => attData,
    loginAdmin: (email, password) => ({ email, password }),
    updateParticipantData: (adminEmail, participant) => ({ adminEmail, participant }),
    bulkUpdateAttendeesAction: (adminEmail, idAbsensiList, updateType, newValue) =>
      ({ adminEmail, idAbsensiList, updateType, newValue }),
    deleteAttendanceRecord: (adminEmail, idAbsensi) => ({ adminEmail, idAbsensi }),
    deleteMultipleAttendanceRecords: (adminEmail, idAbsensiList) => ({ adminEmail, idAbsensiList }),
    saveEventItem: (adminEmail, namaKegiatan, lokasiKegiatan, tanggalMulai, tanggalSelesai) =>
      ({ adminEmail, namaKegiatan, lokasiKegiatan, tanggalMulai, tanggalSelesai }),
    updateEventItem: (adminEmail, idKegiatan, namaKegiatan, lokasiKegiatan, statusAktif, tanggalMulai, tanggalSelesai) =>
      ({ adminEmail, idKegiatan, namaKegiatan, lokasiKegiatan, statusAktif, tanggalMulai, tanggalSelesai }),
    deleteEventItem: (adminEmail, idKegiatan) => ({ adminEmail, idKegiatan }),
    updateAppBrandingWithLogo: (adminEmail, appName, logoDataUrl) => ({ adminEmail, appName, logoDataUrl }),
    manageAdminUsers: (adminEmail, operation, targetAdmin) => ({ adminEmail, operation, targetAdmin })
  };

  let warned = false;
  let token = "";
  document.addEventListener("click", (e) => {
    if (e.target.closest("#btnLogoutAdmin")) token = "";
  });
  function warn(message) {
    console.error(message);
    if (!warned) { warned = true; alert("Koneksi ke database gagal: " + message); }
  }

  async function call(action, args) {
    if (!API_URL.endsWith("/exec")) throw new Error("API_URL di config.js belum diisi dengan URL /exec.");
    // text/plain supaya browser tidak mengirim preflight yang ditolak Apps Script
    const sentToken = token;
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action, token, data: toData[action](...args) })
    });
    if (!response.ok) throw new Error("Server error " + response.status);
    const result = await response.json();
    if (action === "getAllData" && !result.success) warn(result.message);
    if (action === "loginAdmin" && result.success) token = result.token;
    if (action === "getAllData" && sentToken && sentToken === token && result.isAdmin === false) {
      token = "";
      alert("Sesi admin berakhir. Muat ulang halaman lalu login kembali.");
    }
    return result;
  }

  function makeRunner(onSuccess, onFailure) {
    const runner = {
      withSuccessHandler: (fn) => makeRunner(fn, onFailure),
      withFailureHandler: (fn) => makeRunner(onSuccess, fn)
    };
    Object.keys(toData).forEach((name) => {
      runner[name] = (...args) => {
        call(name, args).then(
          (res) => onSuccess && onSuccess(res),
          (err) => {
            if (name === "getAllData") warn(err.message);
            if (onFailure) onFailure(err);
          }
        );
      };
    });
    // Tautan portal tidak diperlukan di GitHub
    runner.getSeparatedPortalUrls = () => {};
    return runner;
  }

  window.google = { script: { get run() { return makeRunner(); } } };
})();
