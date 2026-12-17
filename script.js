
const donations = [];
const requests = [];
const matches = [];

const get = id => document.getElementById(id);

// Handle donation submissions
get("donationForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const donation = {
        name: get("donorName").value.trim(),
        item: get("donationItem").value,
        quantity: Number(get("donationQuantity").value),
        city: get("donationCity").value.trim().toLowerCase()
    };

    if (!donation.name || !donation.city ||
        !Number.isInteger(donation.quantity) ||
        donation.quantity < 1) {
        alert("Please enter valid donation details.");
        return;
    }

    donations.push(donation);

    alert("Thank you for your donation!");

    this.reset();
    matchDonations();
    updateDashboard();
});

// Handle assistance requests
get("requestForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const request = {
        name: get("requestName").value.trim(),
        item: get("requestItem").value,
        quantity: Number(get("requestQuantity").value),
        city: get("requestCity").value.trim().toLowerCase(),
        urgency: get("urgency").value
    };

    if (!request.name || !request.city ||
        !Number.isInteger(request.quantity) ||
        request.quantity < 1) {
        alert("Please enter valid request details.");
        return;
    }

    requests.push(request);

    alert("Your assistance request has been submitted!");

    this.reset();
    matchDonations();
    updateDashboard();
});

// Smart donation matching
function matchDonations() {
    const priority = {
        Critical: 3,
        High: 2,
        Normal: 1
    };

    requests.sort((a, b) =>
        priority[b.urgency] - priority[a.urgency]
    );

    requests.forEach(request => {
        donations.forEach(donation => {

            if (
                donation.item === request.item &&
                donation.city === request.city &&
                donation.quantity > 0 &&
                request.quantity > 0
            ) {
                const quantity = Math.min(
                    donation.quantity,
                    request.quantity
                );

                matches.push({
                    item: donation.item,
                    quantity: quantity,
                    city: donation.city,
                    urgency: request.urgency
                });

                donation.quantity -= quantity;
                request.quantity -= quantity;
            }
        });
    });
}

// Update community impact dashboard
function updateDashboard() {
    get("donationCount").textContent = donations.length;
    get("requestCount").textContent = requests.length;
    get("matchCount").textContent = matches.length;

    const results = get("matchResults");

    results.replaceChildren();

    const heading = document.createElement("h3");
    heading.textContent = "Smart Donation Matches";
    results.appendChild(heading);

    if (matches.length === 0) {
        const message = document.createElement("p");
        message.textContent =
            "Waiting for compatible donations and requests.";
        results.appendChild(message);
        return;
    }

    matches.forEach(match => {
        const card = document.createElement("div");

        card.style.cssText = `
            background: white;
            padding: 20px;
            margin: 15px 0;
            border-radius: 12px;
            border-left: 5px solid #287463;
        `;

        const details = [
            "🤝 Donation Matched!",
            `Item: ${match.item}`,
            `Quantity: ${match.quantity}`,
            `City: ${match.city.toUpperCase()}`,
            `Priority: ${match.urgency}`,
            "Status: Successfully matched"
        ];

        details.forEach(detail => {
            const line = document.createElement("p");
            line.textContent = detail;
            card.appendChild(line);
        });

        results.appendChild(card);
    });
}

updateDashboard();
