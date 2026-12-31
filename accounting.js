
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
    getAuth,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";


import {
    getFirestore,
    doc,
    getDoc,
    setDoc,
    collection,
    getDocs,
    query,
    orderBy,
    deleteDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Firebase configuration
// अपनी js/firebase.js फाइल से यही पूरा config कॉपी करना है।

const firebaseConfig = {
    apiKey: "AIzaSyCutFi0lx1C_ncGkEbU94vzrbyy7T2pwxY",
    authDomain: "sabkamitra-b9b6f.firebaseapp.com",
    projectId: "sabkamitra-b9b6f",
    storageBucket: "sabkamitra-b9b6f.firebasestorage.app",
    messagingSenderId: "117920542180",
    appId: "1:117920542180:web:4586d83a9892bbc2096bf1",
    measurementId: "G-5R5N5P529C"
};


// Accounting के लिए अलग Firebase App
const accountingApp = initializeApp(firebaseConfig, "accountingApp");
const auth = getAuth(accountingApp);
const db = getFirestore(accountingApp);

// केवल इसी UID को Accounting की अनुमति है
const ALLOWED_UID = "mH77qmGxijgIjlEESQU54mg2lIx1";

// HTML Elements
const loginPanel = document.getElementById("loginPanel");
const appPanel = document.getElementById("appPanel");

const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

const loginBtn = document.getElementById("loginBtn");
const logoutBtn = document.getElementById("logoutBtn");
const loginError = document.getElementById("loginError");

// Error message
function showError(message) {
    loginError.textContent = message;
}

// Login
loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    showError("");
    loginBtn.disabled = true;
    loginBtn.textContent = "Logging in...";

    try {
        const email = emailInput.value.trim();
        const password = passwordInput.value;

        await signInWithEmailAndPassword(auth, email, password);

    } catch (error) {
        console.error("Login Error:", error);

        if (error.code === "auth/invalid-credential") {
            showError("Email या Password गलत है।");
        } else if (error.code === "auth/too-many-requests") {
            showError("बहुत बार कोशिश हुई है। थोड़ी देर बाद प्रयास करें।");
        } else {
            showError("Login नहीं हुआ। कृपया दोबारा प्रयास करें।");
        }

    } finally {
        loginBtn.disabled = false;
        loginBtn.textContent = "Login";
    }
});


// Login status check
onAuthStateChanged(auth, async function (user) {

    if (user) {

        console.log("Authenticated UID:", user.uid);

        // Unauthorized user को बाहर निकालना
        if (user.uid !== ALLOWED_UID) {
            await signOut(auth);
            showError("आपको Accounting का access नहीं है।");
            return;
        }

        // Login panel hide
        loginPanel.classList.add("d-none");

        // Dashboard show
        appPanel.classList.remove("d-none");
        appPanel.style.display = "block";

        showError("");

        await loadAccountSummary();

    } else {

        // Login panel show
        loginPanel.classList.remove("d-none");
        loginPanel.style.display = "block";

        // Dashboard hide
        appPanel.classList.add("d-none");

        passwordInput.value = "";
    }
});


// Logout
logoutBtn.addEventListener("click", async function () {

    try {
        await signOut(auth);
    } catch (error) {
        console.error("Logout Error:", error);
        alert("Logout नहीं हुआ। दोबारा प्रयास करें।");
    }

});





const dailyEntryForm = document.getElementById("dailyEntryForm");
const entryMessage = document.getElementById("entryMessage");

const ACCOUNT_UID = "mH77qmGxijgIjlEESQU54mg2lIx1";

dailyEntryForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const saveButton = document.getElementById("saveEntryBtn");

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    try {
        const date = document.getElementById("entryDate").value;

        if (!date) {
            throw new Error("कृपया तारीख चुनें।");
        }

        const fields = [
            "cashReceived",
            "axisReceived",
            "bipinReceived",
            "axisPaid",
            "bipinPaid",
            "driverPayment",
            "otherExpense",
            "managerCash"
        ];

        const entry = {
            date: date,
            notes: document.getElementById("notes").value.trim(),
            updatedAt: serverTimestamp()
        };

        fields.forEach(function (field) {
            const value = Number(document.getElementById(field).value);

            if (!Number.isFinite(value) || value < 0) {
                throw new Error("राशि सही दर्ज करें।");
            }

            entry[field] = value;
        });

        const entryRef = doc(
            db,
            "school_accounts",
            ACCOUNT_UID,
            "entries",
            date
        );

        await setDoc(entryRef, entry);
        await loadAccountSummary();

        entryMessage.className = "alert alert-success mt-3";
        entryMessage.textContent = "Daily entry successfully saved!";

        dailyEntryForm.reset();

    } catch (error) {
        console.error("Entry Save Error:", error);

        entryMessage.className = "alert alert-danger mt-3";
        entryMessage.textContent = error.message || "Entry save नहीं हुई।";

    } finally {
        saveButton.disabled = false;
        saveButton.innerHTML = '<i class="bi bi-save me-2"></i> Save Daily Entry';
    }
});



console.log("Logged-in UID:", auth.currentUser?.uid);
console.log("Account UID:", ACCOUNT_UID);

async function loadAccountSummary() {

    try {
        console.log("Checking Firestore path:",
            `school_accounts/${ACCOUNT_UID}/settings/main`
        );

        console.log("Current Auth UID:", auth.currentUser?.uid);

        // Opening Balance
        const openingRef = doc(
            db,
            "school_accounts",
            ACCOUNT_UID,
            "settings",
            "main"
        );

        console.log("Testing Opening Balance Read...");

        const openingSnapshot = await getDoc(openingRef);

        console.log("Opening Balance Read Successful:", openingSnapshot.exists());

        let cash = 0;
        let axis = 0;
        let bipin = 0;

        if (openingSnapshot.exists()) {

            const opening = openingSnapshot.data();

            cash = Number(opening.cash || 0);
            axis = Number(opening.axis || 0);
            bipin = Number(opening.bipin || 0);

        }

        // Daily Entries
        const entriesRef = collection(
            db,
            "school_accounts",
            ACCOUNT_UID,
            "entries"
        );

        console.log("Testing Daily Entries Read...");

        const snapshot = await getDocs(entriesRef);

        console.log("Daily Entries Read Successful:", snapshot.size);

        const entries = snapshot.docs
            .map(item => item.data())
            .sort((a, b) => a.date.localeCompare(b.date));

        entries.forEach(entry => {

            cash += Number(entry.cashReceived || 0);
            cash -= Number(entry.driverPayment || 0);
            cash -= Number(entry.otherExpense || 0);
            cash -= Number(entry.managerCash || 0);

            axis += Number(entry.axisReceived || 0);
            axis -= Number(entry.axisPaid || 0);

            bipin += Number(entry.bipinReceived || 0);
            bipin -= Number(entry.bipinPaid || 0);

        });

        document.getElementById("cashBalance").textContent =
            "₹" + cash.toFixed(2);

        document.getElementById("axisBalance").textContent =
            "₹" + axis.toFixed(2);

        document.getElementById("bipinBalance").textContent =
            "₹" + bipin.toFixed(2);

    } catch (error) {

        console.error("Balance Error:", error);
        console.log("Error Code:", error.code);
        console.log("Error Message:", error.message);
        alert("Balance load नहीं हुआ। Console में error देखें।");

    }

}




// =====================================
// OPENING BALANCE SYSTEM
// =====================================

const openingBalanceForm = document.getElementById("openingBalanceForm");
const openingMessage = document.getElementById("openingMessage");

async function loadOpeningBalance() {

    const openingRef = doc(
        db,
        "school_accounts",
        ACCOUNT_UID,
        "settings",
        "main"
    );

    const snapshot = await getDoc(openingRef);

    if (snapshot.exists()) {

        const data = snapshot.data();

        document.getElementById("openingCash").value = data.cash || 0;
        document.getElementById("openingAxis").value = data.axis || 0;
        document.getElementById("openingBipin").value = data.bipin || 0;

    }
}

openingBalanceForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    const button = document.getElementById("saveOpeningBtn");

    button.disabled = true;
    button.textContent = "Saving...";

    try {

        const cash = Number(document.getElementById("openingCash").value);
        const axis = Number(document.getElementById("openingAxis").value);
        const bipin = Number(document.getElementById("openingBipin").value);

        if (![cash, axis, bipin].every(value =>
            Number.isFinite(value) && value >= 0
        )) {
            throw new Error("कृपया सही Opening Balance दर्ज करें।");
        }

        const openingRef = doc(
            db,
            "school_accounts",
            ACCOUNT_UID,
            "settings",
            "main"
        );

        await setDoc(openingRef, {
            cash: cash,
            axis: axis,
            bipin: bipin,
            updatedAt: serverTimestamp()
        });

        openingMessage.className = "alert alert-success mt-3";
        openingMessage.textContent = "Opening Balance Saved Successfully!";
        await loadOpeningBalance();

        await loadAccountSummary();
        await loadAnalysisData();

    } catch (error) {

        console.error(error);

        openingMessage.className = "alert alert-danger mt-3";
        openingMessage.textContent = error.message || "Balance save नहीं हुआ।";

    } finally {

        button.disabled = false;
        button.innerHTML = '<i class="bi bi-save me-2"></i> Save Opening Balance';

    }

});


// ==========================================
// SABKAMITRA - COMPLETE FINANCIAL ANALYSIS
// ==========================================

let accountingEntries = [];
let accountingOpening = { cash: 0, axis: 0, bipin: 0 };

let dailyChartInstance = null;
let expenseChartInstance = null;
let balanceChartInstance = null;

// Currency format
function accMoney(value) {
    return "₹" + Number(value || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

// Load all accounting data
async function loadAnalysisData() {
    try {
        const openingRef = doc(
            db, "school_accounts", ACCOUNT_UID, "settings", "main"
        );

        const openingSnap = await getDoc(openingRef);

        accountingOpening = openingSnap.exists()
            ? openingSnap.data()
            : { cash: 0, axis: 0, bipin: 0 };

        const entriesRef = collection(
            db, "school_accounts", ACCOUNT_UID, "entries"
        );

        const snapshot = await getDocs(entriesRef);

        accountingEntries = snapshot.docs.map(item => ({
            ...item.data(),
            date: item.data().date || item.id
        }));

        accountingEntries.sort((a, b) =>
            a.date.localeCompare(b.date)
        );

        renderAnalysis();

    } catch (error) {
        console.error("Analysis Error:", error);

        const message = document.getElementById("analysisMessage");
        if (message) {
            message.textContent = "Analysis load नहीं हुआ: " + error.message;
        }
    }
}

// Calculate running balances
function getRunningEntries() {
    let cash = Number(accountingOpening.cash || 0);
    let axis = Number(accountingOpening.axis || 0);
    let bipin = Number(accountingOpening.bipin || 0);

    return accountingEntries.map(entry => {
        cash += Number(entry.cashReceived || 0);
        cash -= Number(entry.driverPayment || 0);
        cash -= Number(entry.otherExpense || 0);
        cash -= Number(entry.managerCash || 0);

        axis += Number(entry.axisReceived || 0);
        axis -= Number(entry.axisPaid || 0);

        bipin += Number(entry.bipinReceived || 0);
        bipin -= Number(entry.bipinPaid || 0);

        return {
            ...entry,
            closingCash: cash,
            closingAxis: axis,
            closingBipin: bipin
        };
    });
}

// Date filter
function getFilteredEntries() {
    const month = document.getElementById("reportMonth")?.value || "";
    const from = document.getElementById("reportFrom")?.value || "";
    const to = document.getElementById("reportTo")?.value || "";

    let entries = getRunningEntries();

    if (month) {
        entries = entries.filter(item => item.date.startsWith(month));
    } else {
        if (from) {
            entries = entries.filter(item => item.date >= from);
        }

        if (to) {
            entries = entries.filter(item => item.date <= to);
        }
    }

    return entries;
}

// Main render function
function renderAnalysis() {
    const entries = getFilteredEntries();

    let income = 0;
    let expenses = 0;
    let manager = 0;

    entries.forEach(entry => {
        income +=
            Number(entry.cashReceived || 0) +
            Number(entry.axisReceived || 0) +
            Number(entry.bipinReceived || 0);

        expenses +=
            Number(entry.axisPaid || 0) +
            Number(entry.bipinPaid || 0) +
            Number(entry.driverPayment || 0) +
            Number(entry.otherExpense || 0);

        manager += Number(entry.managerCash || 0);
    });

    const net = income - expenses - manager;

    document.getElementById("reportIncome").textContent = accMoney(income);
    document.getElementById("reportExpense").textContent = accMoney(expenses);
    document.getElementById("reportManager").textContent = accMoney(manager);
    document.getElementById("reportNet").textContent = accMoney(net);

    renderDailyChart(entries);
    renderExpenseChart(entries);
    renderBalanceChart(entries);
    renderHistoryTable(entries);
}

// Daily income vs expense chart
function renderDailyChart(entries) {
    const canvas = document.getElementById("dailyChart");
    if (!canvas || typeof Chart === "undefined") return;

    if (dailyChartInstance) dailyChartInstance.destroy();

    const labels = entries.map(item => item.date);

    const income = entries.map(item =>
        Number(item.cashReceived || 0) +
        Number(item.axisReceived || 0) +
        Number(item.bipinReceived || 0)
    );

    const expenses = entries.map(item =>
        Number(item.axisPaid || 0) +
        Number(item.bipinPaid || 0) +
        Number(item.driverPayment || 0) +
        Number(item.otherExpense || 0)
    );

    dailyChartInstance = new Chart(canvas, {
        type: "bar",
        data: {
            labels,
            datasets: [
                {
                    label: "Income",
                    data: income,
                    backgroundColor: "#16a34a"
                },
                {
                    label: "Expenses",
                    data: expenses,
                    backgroundColor: "#dc2626"
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: "bottom" }
            },
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}

// Expense distribution chart
function renderExpenseChart(entries) {
    const canvas = document.getElementById("expenseChart");
    if (!canvas || typeof Chart === "undefined") return;

    if (expenseChartInstance) expenseChartInstance.destroy();

    const totals = [
        entries.reduce((s, e) => s + Number(e.axisPaid || 0), 0),
        entries.reduce((s, e) => s + Number(e.bipinPaid || 0), 0),
        entries.reduce((s, e) => s + Number(e.driverPayment || 0), 0),
        entries.reduce((s, e) => s + Number(e.otherExpense || 0), 0)
    ];

    expenseChartInstance = new Chart(canvas, {
        type: "doughnut",
        data: {
            labels: [
                "Axis Bank Paid",
                "Bipin Sir Paid",
                "Driver Payment",
                "Other Expenses"
            ],
            datasets: [{
                data: totals,
                backgroundColor: [
                    "#3157d5",
                    "#9333ea",
                    "#f59e0b",
                    "#ef4444"
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: "bottom" }
            }
        }
    });
}

// Balance trend chart
function renderBalanceChart(entries) {
    const canvas = document.getElementById("balanceChart");
    if (!canvas || typeof Chart === "undefined") return;

    if (balanceChartInstance) balanceChartInstance.destroy();

    balanceChartInstance = new Chart(canvas, {
        type: "line",
        data: {
            labels: entries.map(item => item.date),
            datasets: [
                {
                    label: "Cash Balance",
                    data: entries.map(item => item.closingCash),
                    borderColor: "#16a34a",
                    tension: 0.3
                },
                {
                    label: "Axis Bank",
                    data: entries.map(item => item.closingAxis),
                    borderColor: "#3157d5",
                    tension: 0.3
                },
                {
                    label: "Bipin Sir",
                    data: entries.map(item => item.closingBipin),
                    borderColor: "#9333ea",
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: "bottom" }
            }
        }
    });
}

// History table
function renderHistoryTable(entries) {
    const tbody = document.getElementById("historyTableBody");
    if (!tbody) return;

    tbody.replaceChildren();

    if (entries.length === 0) {
        tbody.innerHTML =
            '<tr><td colspan="7" class="text-center">No records found</td></tr>';
        return;
    }

    [...entries].reverse().forEach(entry => {
        const bankReceived =
            Number(entry.axisReceived || 0) +
            Number(entry.bipinReceived || 0);

        const totalExpense =
            Number(entry.axisPaid || 0) +
            Number(entry.bipinPaid || 0) +
            Number(entry.driverPayment || 0) +
            Number(entry.otherExpense || 0);

        const tr = document.createElement("tr");

        const values = [
            entry.date,
            accMoney(entry.cashReceived),
            accMoney(bankReceived),
            accMoney(totalExpense),
            accMoney(entry.managerCash),
            accMoney(entry.closingCash)
        ];

        values.forEach(value => {
            const td = document.createElement("td");
            td.textContent = value;
            tr.appendChild(td);
        });

        const actionCell = document.createElement("td");

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "btn btn-sm btn-outline-primary me-1";
        editBtn.textContent = "Edit";
        editBtn.dataset.editDate = entry.date;

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "btn btn-sm btn-outline-danger";
        deleteBtn.textContent = "Delete";
        deleteBtn.dataset.deleteDate = entry.date;

        actionCell.append(editBtn, deleteBtn);
        tr.appendChild(actionCell);

        tbody.appendChild(tr);
    });
}

// Edit and delete actions
document.getElementById("historyTableBody")?.addEventListener("click", async function (event) {
    const editBtn = event.target.closest("[data-edit-date]");
    const deleteBtn = event.target.closest("[data-delete-date]");

    if (editBtn) {
        const date = editBtn.dataset.editDate;
        const entry = accountingEntries.find(item => item.date === date);

        if (!entry) return;

        document.getElementById("entryDate").value = entry.date;
        document.getElementById("cashReceived").value = entry.cashReceived || 0;
        document.getElementById("axisReceived").value = entry.axisReceived || 0;
        document.getElementById("bipinReceived").value = entry.bipinReceived || 0;
        document.getElementById("axisPaid").value = entry.axisPaid || 0;
        document.getElementById("bipinPaid").value = entry.bipinPaid || 0;
        document.getElementById("driverPayment").value = entry.driverPayment || 0;
        document.getElementById("otherExpense").value = entry.otherExpense || 0;
        document.getElementById("managerCash").value = entry.managerCash || 0;
        document.getElementById("notes").value = entry.notes || "";

        document.getElementById("dailyEntryForm")
            ?.scrollIntoView({ behavior: "smooth" });

        const message = document.getElementById("entryMessage");
        if (message) message.textContent = "Editing " + date + ". Save to update this date.";

        return;
    }

    if (deleteBtn) {
        const date = deleteBtn.dataset.deleteDate;

        if (!confirm("क्या आप " + date + " का रिकॉर्ड delete करना चाहते हैं?")) {
            return;
        }

        try {
            const entryRef = doc(
                db, "school_accounts", ACCOUNT_UID, "entries", date
            );

            await deleteDoc(entryRef);

            await loadAccountSummary();
            await loadAnalysisData();

            alert("Record deleted successfully.");

        } catch (error) {
            console.error("Delete Error:", error);
            alert("Record delete नहीं हुआ: " + error.message);
        }
    }
});

// CSV export
document.getElementById("exportCSV")?.addEventListener("click", function () {
    const entries = getFilteredEntries();

    if (!entries.length) {
        alert("Export करने के लिए कोई रिकॉर्ड नहीं है।");
        return;
    }

    const headers = [
        "Date",
        "Cash Received",
        "Axis Received",
        "Bipin Received",
        "Axis Paid",
        "Bipin Paid",
        "Driver Payment",
        "Other Expense",
        "Manager Cash",
        "Closing Cash",
        "Closing Axis",
        "Closing Bipin",
        "Notes"
    ];

    const rows = entries.map(e => [
        e.date,
        e.cashReceived || 0,
        e.axisReceived || 0,
        e.bipinReceived || 0,
        e.axisPaid || 0,
        e.bipinPaid || 0,
        e.driverPayment || 0,
        e.otherExpense || 0,
        e.managerCash || 0,
        e.closingCash,
        e.closingAxis,
        e.closingBipin,
        e.notes || ""
    ]);

    const csv = [headers, ...rows]
        .map(row => row.map(value =>
            '"' + String(value).replace(/"/g, '""') + '"'
        ).join(","))
        .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "SabkaMitra_Accounting_Report.csv";
    link.click();

    URL.revokeObjectURL(url);
});

// Filter and refresh buttons
document.getElementById("reportMonth")?.addEventListener("change", function () {
    if (this.value) {
        document.getElementById("reportFrom").value = "";
        document.getElementById("reportTo").value = "";
    }
    renderAnalysis();
});

document.getElementById("reportFrom")?.addEventListener("change", function () {
    document.getElementById("reportMonth").value = "";
    renderAnalysis();
});

document.getElementById("reportTo")?.addEventListener("change", function () {
    document.getElementById("reportMonth").value = "";
    renderAnalysis();
});

document.getElementById("refreshAnalysis")?.addEventListener("click", function () {
    loadAnalysisData();
});

// Load analysis when accounting user is authenticated
onAuthStateChanged(auth, function (user) {
    if (user && user.uid === ALLOWED_UID) {
        loadAnalysisData();
    }
});
