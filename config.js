// Ganti dengan URL Web App Apps Script Anda (harus berakhiran /exec)
const API_URL = "https://script.googleusercontent.com/a/macros/wahanavisi.org/echo?user_content_key=AYwcFupMLPXe70zhQPk00kc83oevpdZ4XYRW1e30gZTTemGy25ozi5XgvTfCfPRgbrhy4ORcWMO33phNbtosfAPPDgVxk4L5LpmtT1ESHN-QF-EP36e9VCz1HEc4jcSZDpmx00h7agU1gZOK_9jMWFvFl-b1Nnse5wZPOlLT_phR2W5XpVK_6JvLeYuoXCSisS74uuKP-BwZ10u6Iy2iNy7n9Bjd12qSROqaDd6s8r7x0pwX5HnSRuTM7C5XBlxzpkrZZF01BSY8QRLsNOwqY4gJpE4xWZbQgbh98Y1eJB0y-BhSZ-qsiw0&lib=MmVA1VMrUkQVfaG0_q25_FXxNvjfmEzOB";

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
