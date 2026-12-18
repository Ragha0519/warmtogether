
const API_URL = "https://bhq816ro2g.execute-api.ap-southeast-2.amazonaws.com/records";

async function viewRecords() {

    const token = sessionStorage.getItem("access_token");

    if (!token) {
        alert("Please sign in first.");
        window.location.replace("/");
        return;
    }

    try {

        const response = await fetch(API_URL, {
            method: "GET",
            headers: {
                "Authorization": "Bearer " + token
            }
        });

        if (!response.ok) {
            throw new Error("API error: " + response.status);
        }

        const data = await response.json();

        displayRecords(data);

    } catch (error) {
        alert("Unable to fetch records: " + error.message);
        console.error(error);
    }
}

async function donateEssentials() {

    const item = prompt("Enter the item you want to donate:");

    if (!item || !item.trim()) return;

    const quantity = Number(prompt("Enter quantity:"));

    if (!Number.isInteger(quantity) || quantity <= 0) {
        alert("Please enter a valid quantity.");
        return;
    }

    const city = prompt("Enter your city:");

    if (!city || !city.trim()) return;

    const token = sessionStorage.getItem("access_token");

    if (!token) {
        alert("Please sign in first.");
        window.location.replace("/");
        return;
    }

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            },
            body: JSON.stringify({
                type: "donation",
                item: item.trim(),
                quantity: quantity,
                city: city.trim().toUpperCase(),
                priority: "Normal"
            })
        });

        if (!response.ok) {
            throw new Error("API error: " + response.status);
        }

        alert("Donation submitted successfully!");

        viewRecords();
        loadStats();

    } catch (error) {
        alert("Donation failed: " + error.message);
    }
}

async function requestHelp() {

    const item = prompt("What essential item do you need?");

    if (!item || !item.trim()) return;

    const quantity = Number(prompt("Enter required quantity:"));

    if (!Number.isInteger(quantity) || quantity <= 0) {
        alert("Please enter a valid quantity.");
        return;
    }

    const city = prompt("Enter your city:");

    if (!city || !city.trim()) return;

    const urgent = confirm("Is this an urgent request?");

    const priority = urgent ? "High" : "Normal";

    const token = sessionStorage.getItem("access_token");

    if (!token) {
        alert("Please sign in first.");
        window.location.replace("/");
        return;
    }

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            },
            body: JSON.stringify({
                type: "request",
                item: item.trim(),
                quantity: quantity,
                city: city.trim().toUpperCase(),
                priority: priority
            })
        });

        if (!response.ok) {
            throw new Error("API error: " + response.status);
        }

        alert("Help request submitted successfully!");

        viewRecords();

    } catch (error) {
        alert("Request failed: " + error.message);
    }
}

async function smartMatch(urgentOnly = false) {
    const token = sessionStorage.getItem("access_token");

    if (!token) {
        alert("Please sign in first.");
        return;
    }

    try {
        const response = await fetch(API_URL, {
            method: "GET",
            headers: {
                "Authorization": "Bearer " + token
            }
        });

        if (!response.ok) {
            throw new Error("API error: " + response.status);
        }

        const records = await response.json();

        const normalize = value =>
            String(value || "").trim().toLowerCase();

        const donations = records
            .filter(r => r.type === "donation" &&
                r.status === "Pending" &&
                Number(r.quantity) > 0)
            .map(r => ({
                ...r,
                remaining: Number(r.quantity)
            }));

        const priority = { high: 3, normal: 2, low: 1 };

        const requests = records
            .filter(r => r.type === "request" &&
                r.status === "Pending" &&
                Number(r.quantity) > 0)
            .sort((a, b) =>
                (priority[normalize(b.priority)] || 0) -
                (priority[normalize(a.priority)] || 0)
            );

        const matches = [];

        
for (const request of requests) {
    let needed = Number(request.quantity);
    let matchedQuantity = 0;

    for (const donation of donations) {
        if (needed <= 0) break;

        if (
            normalize(donation.item) ===
            normalize(request.item) &&
            normalize(donation.city) ===
            normalize(request.city) &&
            donation.remaining > 0
        ) {
            const quantity = Math.min(
                donation.remaining, needed
            );

            matchedQuantity += quantity;
            donation.remaining -= quantity;
            needed -= quantity;
        }
    }

    matches.push({
        item: request.item,
        city: request.city,
        requested: Number(request.quantity),
        quantity: matchedQuantity,
        priority: request.priority
    });
}


        displayUrgentNeeds(matches);

if (!urgentOnly) {
    displayMatches(matches);
}

    } catch (error) {
        alert("Matching failed: " + error.message);
    }
}
async function loadStats() {
    const token = sessionStorage.getItem("access_token");

    if (!token) return;

    try {
        const response = await fetch(API_URL, {
            method: "GET",
            headers: {
                "Authorization": "Bearer " + token
            }
        });

        if (!response.ok) {
            throw new Error("Unable to load statistics");
        }

        const data = await response.json();

        const donations = data.filter(
            record => record.type === "donation"
        );

        const requests = data.filter(
            record => record.type === "request"
        );

        const totalUnits = donations.reduce(
            (sum, record) => sum + Number(record.quantity || 0),
            0
        );

        const urgentRequests = requests.filter(
            record => record.priority === "High"
        );

        document.getElementById("totalDonations").textContent =
            donations.length;

        document.getElementById("totalRequests").textContent =
            requests.length;

        document.getElementById("totalUnits").textContent =
            totalUnits;

        document.getElementById("urgentRequests").textContent =
            urgentRequests.length;

    } catch (error) {
        console.error("Statistics error:", error);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    loadStats();

    if (sessionStorage.getItem("access_token")) {
        smartMatch(true);
    }
});
function displayRecords(data) {
    const container = document.getElementById("records");
    container.replaceChildren();

    const heading = document.createElement("h2");
    heading.textContent = "📋 Community Records";
    container.appendChild(heading);

    if (data.length === 0) {
        container.append("No records available.");
        return;
    }

    const table = document.createElement("table");
    table.className = "records-table";

    const header = table.insertRow();

    ["Type", "Item", "Quantity", "City",
     "Priority", "Status"].forEach(label => {
        const th = document.createElement("th");
        th.textContent = label;
        header.appendChild(th);
    });

    data.forEach(record => {
        const row = table.insertRow();

        const values = [
            record.type,
            record.item,
            record.quantity,
            record.city,
            record.priority,
            record.status
        ];

        values.forEach((value, index) => {
            const cell = row.insertCell();
            cell.textContent = value ?? "-";

            if (index === 0) {
                cell.className = value === "donation"
                    ? "donation-text"
                    : "request-text";
            }

            if (index === 4) {
                cell.className = value === "High"
                    ? "high-priority"
                    : "normal-priority";
            }

            if (index === 5 && value === "Pending") {
                cell.className = "pending-status";
            }
        });
    });

    container.appendChild(table);
}
function displayMatches(matches) {
    const container = document.getElementById("records");
    container.textContent = "";
    const fullMatches = matches.filter(m =>
    m.quantity >= m.requested
).length;

const partialMatches = matches.filter(m =>
    m.quantity > 0 && m.quantity < m.requested
).length;

const noMatches = matches.filter(m =>
    m.quantity === 0
).length;

const totalRequested = matches.reduce(
    (sum, m) => sum + Number(m.requested), 0
);

const totalMatched = matches.reduce(
    (sum, m) => sum + Number(m.quantity), 0
);

const overallCoverage = totalRequested > 0
    ? Math.round((totalMatched / totalRequested) * 100)
    : 0;

const summary = document.createElement("div");
summary.className = "matching-summary";

summary.innerHTML = `
    <h2>📊 Community Matching Summary</h2>

    <div class="summary-grid">

        <div class="summary-card summary-full">
            <h3>${fullMatches}</h3>
            <p>Fully Matched</p>
        </div>

        <div class="summary-card summary-partial">
            <h3>${partialMatches}</h3>
            <p>Partially Matched</p>
        </div>

        <div class="summary-card summary-none">
            <h3>${noMatches}</h3>
            <p>Unmatched</p>
        </div>

        <div class="summary-card summary-coverage">
            <h3>${overallCoverage}%</h3>
            <p>Overall Coverage</p>
        </div>

    </div>
`;

container.appendChild(summary);
const coverageBox = document.createElement("div");
coverageBox.className = "community-coverage";

coverageBox.innerHTML = `
    <h3>🌍 Community Coverage — ${overallCoverage}%</h3>

    <progress max="100" value="${overallCoverage}"></progress>

    <div class="coverage-details">
        <span>Requested: ${totalRequested}</span>
        <span>Matched: ${totalMatched}</span>
        <span>Still Needed: ${Math.max(0, totalRequested - totalMatched)}</span>
    </div>
`;

container.appendChild(coverageBox);

    const heading = document.createElement("h2");
    heading.textContent = "✨ Smart Match Results";
    container.appendChild(heading);

    if (matches.length === 0) {
        container.append("No suitable matches found.");
        return;
    }

    const grid = document.createElement("div");
    grid.className = "match-grid";

    matches.forEach(match => {
        const coverage = Math.round(
            (match.quantity / match.requested) * 100
        );

        const card = document.createElement("div");
        card.className = "match-card";

        const title = document.createElement("h3");
        
if (match.quantity >= match.requested) {
    title.textContent = "✓ Full Match";
    card.classList.add("full-match");
} else if (match.quantity > 0) {
    title.textContent = "⚠ Partial Match";
    card.classList.add("partial-match");
} else {
    title.textContent = "✕ No Match";
    card.classList.add("no-match");
}

        card.appendChild(title);

        const details = [
            "Item: " + match.item,
            "City: " + match.city,
            "Requested Quantity: " + match.requested,
            "Matched Quantity: " + match.quantity,
            "Remaining Quantity: " + Math.max(0, match.requested - match.quantity),
            "Priority: " + match.priority,
            "Coverage: " + coverage + "%"
        ];

        details.forEach(detail => {
            const p = document.createElement("p");
            p.textContent = detail;
            card.appendChild(p);
        });

        const progress = document.createElement("progress");
        progress.max = 100;
        progress.value = coverage;
        card.appendChild(progress);

        grid.appendChild(card);
    });

    container.appendChild(grid);
}

/* Donation and Request Popup Functions */

let formType = "donation";

function openForm(type) {
    formType = type;

    document.getElementById("supportForm").reset();

    document.getElementById("formTitle").textContent =
        type === "donation"
            ? "🎁 Donate Essentials"
            : "🤝 Request Help";

    document.getElementById("priorityGroup").style.display =
        type === "donation" ? "none" : "block";

    document.getElementById("formSubmit").textContent =
        type === "donation"
            ? "Submit Donation"
            : "Submit Request";

    document.getElementById("formModal").style.display = "flex";
}

function closeForm() {
    document.getElementById("formModal").style.display = "none";
}

document.getElementById("supportForm")
    ?.addEventListener("submit", async function (event) {

    event.preventDefault();

    const token = sessionStorage.getItem("access_token");

    if (!token) {
        alert("Please sign in first.");
        return;
    }

    const item = document.getElementById("formItem").value;
    const quantity = Number(
        document.getElementById("formQuantity").value
    );
    const city = document.getElementById("formCity")
        .value.trim().toUpperCase();

    const priority = formType === "donation"
        ? "Normal"
        : document.getElementById("formPriority").value;

    if (!item || !city || !Number.isInteger(quantity) || quantity < 1) {
        alert("Please enter valid details.");
        return;
    }

    const submitButton = document.getElementById("formSubmit");
    submitButton.disabled = true;
    submitButton.textContent = "Submitting...";

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            },
            body: JSON.stringify({
                type: formType,
                item: item,
                quantity: quantity,
                city: city,
                priority: priority
            })
        });

        if (!response.ok) {
            throw new Error("API error: " + response.status);
        }

        closeForm();

        alert(
            formType === "donation"
                ? "Donation submitted successfully!"
                : "Help request submitted successfully!"
        );

        viewRecords();
        loadStats();
        smartMatch(true);

    } catch (error) {
        alert("Submission failed: " + error.message);
    } finally {
        submitButton.disabled = false;
        submitButton.textContent =
            formType === "donation"
                ? "Submit Donation"
                : "Submit Request";
    }
});

function displayUrgentNeeds(matches) {
    const container = document.getElementById("urgentNeeds");

    container.replaceChildren();

    const urgent = matches.filter(match =>
        match.priority === "High" &&
        match.quantity < match.requested
    );

    if (urgent.length === 0) return;

    const section = document.createElement("div");
    section.className = "urgent-needs";

    const heading = document.createElement("h2");
    heading.textContent = "🚨 Urgent Community Needs";
    section.appendChild(heading);

    urgent.forEach(match => {
        const remaining = match.requested - match.quantity;

        const item = document.createElement("div");
        item.className = "urgent-item";

        const name = document.createElement("strong");
        name.textContent = match.item + " — " + match.city;

        const quantity = document.createElement("span");
        quantity.className = "urgent-quantity";
        quantity.textContent = remaining + " units needed";

        const donateButton = document.createElement("button");
donateButton.textContent = "Donate Now";
donateButton.className = "quick-donate-btn";
donateButton.type = "button";

donateButton.onclick = function () {
    openForm("donation");

    document.getElementById("formItem").value = match.item;
    document.getElementById("formQuantity").value = remaining;
    document.getElementById("formCity").value = match.city;
};

item.appendChild(name);
item.appendChild(quantity);
item.appendChild(donateButton);
section.appendChild(item);
    });

    container.appendChild(section);
}

