
// ===================================
// MAMIKHA LAUNDRY - JAVASCRIPT
// ===================================

const PRICE_PER_KG = 5000;
const MINIMUM_PRICE = 10000;
const PRICE_BLANKET = 7000;
const PRICE_BEDSHEET = 7000;
const STORAGE_KEY = "mamikha_transactions";

// FORMAT RUPIAH
function rupiah(number) {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
    }).format(Number(number) || 0);
}

// MENCEGAH TEKS PELANGGAN DIBACA SEBAGAI HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// MENGAMBIL DATA TRANSAKSI
function getTransactions() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    } catch (error) {
        console.error("Data transaksi tidak dapat dibaca", error);
        return [];
    }
}

// MENYIMPAN TRANSAKSI
function saveTransactions(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// FORMAT TANGGAL
function formatDate(date) {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

// MENGAMBIL INPUT
const weightInput = document.getElementById("weight");
const blanketInput = document.getElementById("blanket");
const bedsheetInput = document.getElementById("bedsheet");
const paymentMethodInput = document.getElementById("payment-method");

// MENGHITUNG HARGA PAKAIAN
function calculateClothes() {
    const weight = Math.max(0, Number(weightInput.value) || 0);

    if (weight === 0) return 0;

    return Math.max(
        MINIMUM_PRICE,
        Math.round(weight * PRICE_PER_KG)
    );
}

// MENGHITUNG SELIMUT
function calculateBlanket() {
    return Math.max(0, Math.floor(Number(blanketInput.value) || 0))
        * PRICE_BLANKET;
}

// MENGHITUNG SEPRAI
function calculateBedsheet() {
    return Math.max(0, Math.floor(Number(bedsheetInput.value) || 0))
        * PRICE_BEDSHEET;
}

// MENGHITUNG TOTAL PEMBAYARAN
function calculateTotal() {
    const clothes = calculateClothes();
    const blanket = calculateBlanket();
    const bedsheet = calculateBedsheet();

    const total = clothes + blanket + bedsheet;

    // BAYAR DI AWAL = LUNAS
    // BAYAR DI AKHIR = BELUM BAYAR
    const paid = paymentMethodInput.value === "awal" ? total : 0;

    const remaining = total - paid;

    document.getElementById("clothes-total").textContent = rupiah(clothes);
    document.getElementById("blanket-total").textContent = rupiah(blanket);
    document.getElementById("bedsheet-total").textContent = rupiah(bedsheet);

    document.getElementById("summary-clothes").textContent = rupiah(clothes);
    document.getElementById("summary-blanket").textContent = rupiah(blanket);
    document.getElementById("summary-bedsheet").textContent = rupiah(bedsheet);

    document.getElementById("grand-total").textContent = rupiah(total);
    document.getElementById("paid-total").textContent = rupiah(paid);
    document.getElementById("remaining-total").textContent = rupiah(remaining);

    return {
        clothes,
        blanket,
        bedsheet,
        total,
        paid,
        remaining
    };
}

// PERBARUI HITUNGAN SAAT INPUT BERUBAH
[
    weightInput,
    blanketInput,
    bedsheetInput,
    paymentMethodInput
].forEach(input => {
    input.addEventListener("input", calculateTotal);
    input.addEventListener("change", calculateTotal);
});

// MEMBUAT NOMOR NOTA OTOMATIS
function generateInvoice() {
    const nums = getTransactions().map(t =>
        Number(String(t.invoice || "").split("-").pop()) || 0
    );

    return "ML-" + String(Math.max(0, ...nums) + 1).padStart(5, "0");
}

// MENYIMPAN TRANSAKSI BARU
document.getElementById("transaction-form").addEventListener("submit", function(event) {
    event.preventDefault();

    const name = document.getElementById("customer-name").value.trim();
    const phone = document.getElementById("customer-phone").value.trim();
    const notes = document.getElementById("notes").value.trim();
    const status = document.getElementById("status").value;

    const weight = Number(weightInput.value);
    const blanket = Number(blanketInput.value);
    const bedsheet = Number(bedsheetInput.value);

    const result = calculateTotal();

    if (
        ![weight, blanket, bedsheet].every(Number.isFinite) ||
        weight < 0 ||
        blanket < 0 ||
        bedsheet < 0 ||
        !Number.isInteger(blanket) ||
        !Number.isInteger(bedsheet)
    ) {
        alert("Periksa kembali berat dan jumlah cucian.");
        return;
    }

    if (weight === 0 && blanket === 0 && bedsheet === 0) {
        alert("Masukkan minimal satu jenis cucian.");
        return;
    }

    if (!Number.isSafeInteger(result.total)) {
        alert("Total transaksi tidak valid.");
        return;
    }

    const now = new Date().toISOString();

    const transaction = {
        invoice: generateInvoice(),
        name: name || "Pelanggan Umum",
        phone: phone,
        date: now,

        weight: weight,
        blanket: blanket,
        bedsheet: bedsheet,

        clothesPrice: result.clothes,
        blanketPrice: result.blanket,
        bedsheetPrice: result.bedsheet,

        total: result.total,
        paid: result.paid,
        remaining: result.remaining,

        paymentStatus: result.paid >= result.total
            ? "Lunas"
            : "Belum Bayar",

        paymentDate: result.paid > 0 ? now : null,
        paymentMethod: paymentMethodInput.value,

        status: status,
        notes: notes
    };

    const transactions = getTransactions();

    transactions.unshift(transaction);

    saveTransactions(transactions);

    alert(
        "Transaksi berhasil disimpan!\nNomor Nota: " +
        transaction.invoice
    );

    this.reset();

    calculateTotal();
    renderDashboard();
    renderHistory();
    renderIncome();

    showPage("riwayat");
});

// TAMPILAN STATUS CUCIAN
function statusBadge(status) {
    const classes = {
        "Menunggu": "status-menunggu",
        "Diproses": "status-diproses",
        "Selesai": "status-selesai",
        "Diambil": "status-diambil"
    };

    return `<span class="status ${classes[status] || ""}">
        ${escapeHTML(status || "Menunggu")}
    </span>`;
}

// STATUS PEMBAYARAN
function getPaymentStatus(item) {
    return item.paymentStatus ||
        (
            Number(item.paid) >= Number(item.total) &&
            Number(item.total) > 0
                ? "Lunas"
                : "Belum Bayar"
        );
}

// JUMLAH UANG DITERIMA
function getPaid(item) {
    return getPaymentStatus(item) === "Lunas"
        ? Number(item.total) || 0
        : 0;
}

// SISA TAGIHAN
function getRemaining(item) {
    return Math.max(
        0,
        (Number(item.total) || 0) - getPaid(item)
    );
}

// TAMPILAN STATUS PEMBAYARAN
function paymentBadge(status) {
    return `<span class="payment-pill ${
        status === "Lunas" ? "payment-lunas" : "payment-belum"
    }">${status}</span>`;
}

// DASHBOARD
function renderDashboard() {
    const transactions = getTransactions();

    document.getElementById("total-transaksi").textContent =
        transactions.length;

    document.getElementById("total-proses").textContent =
        transactions.filter(t =>
            ["Menunggu", "Diproses"].includes(t.status)
        ).length;

    document.getElementById("total-selesai").textContent =
        transactions.filter(t =>
            ["Selesai", "Diambil"].includes(t.status)
        ).length;

    document.getElementById("total-pendapatan").textContent =
        rupiah(
            transactions.reduce(
                (sum, t) => sum + getPaid(t),
                0
            )
        );

    const tbody = document.getElementById("dashboard-table");

    if (!transactions.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="empty">
                    Belum ada transaksi.
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = transactions.slice(0, 5).map(t => `
        <tr>
            <td><strong>${escapeHTML(t.invoice)}</strong></td>
            <td>${escapeHTML(t.name)}</td>
            <td>${formatDate(t.date)}</td>
            <td><strong>${rupiah(t.total)}</strong></td>
            <td>${statusBadge(t.status)}</td>
        </tr>
    `).join("");
}

// RIWAYAT TRANSAKSI
function renderHistory(keyword = "") {
    const key = keyword.toLowerCase();

    const filtered = getTransactions().filter(t =>
        [t.invoice, t.name, t.phone].some(value =>
            String(value || "").toLowerCase().includes(key)
        )
    );

    const tbody = document.getElementById("history-table");

    if (!filtered.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="empty">
                    Tidak ada transaksi yang ditemukan.
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = filtered.map(t => {
        const paymentStatus = getPaymentStatus(t);
        const remaining = getRemaining(t);

        return `
            <tr>
                <td><strong>${escapeHTML(t.invoice)}</strong></td>

                <td>${escapeHTML(t.name)}</td>

                <td>${escapeHTML(t.phone || "-")}</td>

                <td>${formatDate(t.date)}</td>

                <td>${rupiah(t.total)}</td>

                <td>
                    <div class="history-controls">
                        ${paymentBadge(paymentStatus)}

                        <select
                            aria-label="Ubah status pembayaran"
                            data-action="payment"
                            data-invoice="${escapeHTML(t.invoice)}"
                        >
                            <option value="Belum Bayar"
                                ${paymentStatus === "Belum Bayar" ? "selected" : ""}>
                                Belum Bayar
                            </option>

                            <option value="Lunas"
                                ${paymentStatus === "Lunas" ? "selected" : ""}>
                                Lunas
                            </option>
                        </select>
                    </div>
                </td>

                <td>${rupiah(remaining)}</td>

                <td>
                    <div class="history-controls">
                        ${statusBadge(t.status)}

                        <select
                            aria-label="Ubah status cucian"
                            data-action="laundry"
                            data-invoice="${escapeHTML(t.invoice)}"
                        >
                            ${[
                                "Menunggu",
                                "Diproses",
                                "Selesai",
                                "Diambil"
                            ].map(status => `
                                <option value="${status}"
                                    ${(t.status || "Menunggu") === status ? "selected" : ""}>
                                    ${status}
                                </option>
                            `).join("")}
                        </select>
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}

// MENGUBAH STATUS PEMBAYARAN DAN CUCIAN
document.getElementById("history-table").addEventListener("change", function(event) {
    const control = event.target.closest("select[data-action]");

    if (!control) return;

    const transactions = getTransactions();

    const item = transactions.find(t =>
        t.invoice === control.dataset.invoice
    );

    if (!item) return;

    // UBAH STATUS CUCIAN
    if (control.dataset.action === "laundry") {
        item.status = control.value;
    }

    // UBAH STATUS PEMBAYARAN
    if (control.dataset.action === "payment") {
        item.paymentStatus = control.value;

        if (control.value === "Lunas") {
            item.paid = Number(item.total) || 0;
            item.remaining = 0;
            item.paymentDate = new Date().toISOString();
        } else {
            item.paid = 0;
            item.remaining = Number(item.total) || 0;
            item.paymentDate = null;
        }
    }

    saveTransactions(transactions);

    renderHistory(document.getElementById("search").value);
    renderDashboard();
    renderIncome();
});

// FITUR PENCARIAN
document.getElementById("search").addEventListener("input", function() {
    renderHistory(this.value);
});

// REKAP PENGHASILAN
function renderIncome() {
    const transactions = getTransactions();
    const now = new Date();

    // AWAL MINGGU (SENIN)
    const monday = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    const day = (monday.getDay() + 6) % 7;

    monday.setDate(monday.getDate() - day);
    monday.setHours(0, 0, 0, 0);

    // AWAL BULAN DAN TAHUN
    const monthStart = new Date(
        now.getFullYear(),
        now.getMonth(),
        1
    );

    const yearStart = new Date(
        now.getFullYear(),
        0,
        1
    );

    const paidItems = transactions
        .filter(t => getPaid(t) > 0)
        .map(t => ({
            ...t,
            amount: getPaid(t),
            paidAt: new Date(t.paymentDate || t.date)
        }));

    function sumSince(start) {
        return paidItems
            .filter(t => t.paidAt >= start && t.paidAt <= now)
            .reduce((sum, t) => sum + t.amount, 0);
    }

    document.getElementById("income-week").textContent =
        rupiah(sumSince(monday));

    document.getElementById("income-month").textContent =
        rupiah(sumSince(monthStart));

    document.getElementById("income-year").textContent =
        rupiah(sumSince(yearStart));

    const tbody = document.getElementById("income-table");

    const sorted = paidItems.sort(
        (a, b) => b.paidAt - a.paidAt
    );

    tbody.innerHTML = sorted.length
        ? sorted.map(t => `
            <tr>
                <td><strong>${escapeHTML(t.invoice)}</strong></td>
                <td>${escapeHTML(t.name)}</td>
                <td>${formatDate(t.paidAt)}</td>
                <td><strong>${rupiah(t.amount)}</strong></td>
            </tr>
        `).join("")
        : `
            <tr>
                <td colspan="4" class="empty">
                    Belum ada pembayaran.
                </td>
            </tr>
        `;
}

// PINDAH HALAMAN
function showPage(pageId) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.remove("active");
    });

    const page = document.getElementById(pageId);

    if (!page) return;

    page.classList.add("active");

    const selectedLink = document.querySelector(
        `.nav-link[data-page="${pageId}"]`
    );

    if (selectedLink) {
        selectedLink.classList.add("active");
    }

    const titles = {
        dashboard: "Dashboard",
        transaksi: "Transaksi Baru",
        riwayat: "Riwayat Transaksi",
        rekap: "Rekap Penghasilan",
        layanan: "Daftar Harga"
    };

    document.getElementById("page-heading").textContent =
        titles[pageId];

    document.getElementById("breadcrumb").textContent =
        titles[pageId];

    if (pageId === "riwayat") renderHistory();
    if (pageId === "rekap") renderIncome();

    if (window.lucide) lucide.createIcons();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

// TOMBOL MENU SIDEBAR
document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", function() {
        showPage(this.dataset.page);
    });
});

// TANGGAL HARI INI
document.getElementById("current-date").textContent =
    new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });

// MENJALANKAN TAMPILAN AWAL
calculateTotal();
renderDashboard();
renderHistory();
renderIncome();

if (window.lucide) {
    lucide.createIcons();
}
