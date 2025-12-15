var reservation = document.querySelector(".resv");

var resvBtn = document.querySelector("#resvBtn");

var resvClose = document.querySelector("#resvClose");

if (resvBtn) {
  resvBtn.addEventListener("click", function () {
    reservation.style.visibility = "visible";
  });
}
if (resvClose) {
  resvClose.addEventListener("click", function () {
    reservation.style.visibility = "hidden";
  });
}

(function () {
  const PRICES_PER_KG = {
    Pants: 8000,
    Shirt: 5000,
    Dress: 10000,
    Doll: 3000,
    "Bed Sheet": 12000,
    "Bed Cover": 12000,
  };

  const SERVICE_MULT = {
    "Dry Clean": 1.25,
    Standard: 1,
    Express: 1.5,
  };

  const form = document.getElementById("contact-form");
  const addBtn = document.getElementById("add-item");
  const itemsTbody = document.getElementById("items-tbody");
  const totalPriceEl = document.getElementById("total-price");
  const itemsSummaryInput = document.getElementById("items-summary");
  const statusEl = document.getElementById("form-status");

  let items = [];

  function formatCurrency(amount) {
    try {
      return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
      }).format(Math.round(amount));
    } catch (e) {
      return "Rp " + Math.round(amount).toLocaleString();
    }
  }

  function calcItemPrice(item) {
    const base = PRICES_PER_KG[item.type] || 0;
    const mult = SERVICE_MULT[item.service] || 1;
    return base * item.weight * mult;
  }

  function renderItems() {
    itemsTbody.innerHTML = "";
    let total = 0;
    items.forEach((it, idx) => {
      const tr = document.createElement("tr");
      const price = calcItemPrice(it);
      total += price;

      tr.innerHTML = `
            <td>${it.type}</td>
            <td>${Number(it.weight).toFixed(2)}</td>
            <td>${it.service}</td>
            <td class="right">${formatCurrency(price)}</td>
            <td><button type="button" data-idx="${idx}" class="remove-item">Remove</button></td>
          `;
      itemsTbody.appendChild(tr);
    });

    totalPriceEl.textContent = formatCurrency(total);

    // Create a summary text for email submission
    const summaryLines = items.map(
      (it) =>
        `${it.type} — ${Number(it.weight).toFixed(2)} kg — ${
          it.service
        } — ${formatCurrency(calcItemPrice(it))}`
    );
    itemsSummaryInput.value =
      summaryLines.join("\n") +
      (summaryLines.length
        ? "\n\nEstimated total: " + formatCurrency(total)
        : "");
  }

  // delegate remove button
  itemsTbody.addEventListener("click", (e) => {
    if (e.target.matches(".remove-item")) {
      const idx = Number(e.target.getAttribute("data-idx"));
      if (!Number.isNaN(idx)) {
        items.splice(idx, 1);
        renderItems();
      }
    }
  });

  addBtn.addEventListener("click", () => {
    const type = document.getElementById("item-type").value;
    const weightRaw = document.getElementById("item-weight").value;
    const service = document.getElementById("service-type").value;
    const weight = parseFloat(weightRaw);

    if (!type) {
      statusEl.textContent = "Please select an item type.";
      statusEl.style.color = "crimson";
      return;
    }
    if (!weight || weight <= 0) {
      statusEl.textContent = "Please enter a valid weight in kg.";
      statusEl.style.color = "crimson";
      return;
    }

    items.push({ type, weight, service });
    renderItems();

    // clear weight for next entry; keep type/service selected so user can add similar items quickly
    document.getElementById("item-weight").value = "";
    statusEl.textContent = "";
  });

  function showStatus(message, isError = false) {
    statusEl.textContent = message;
    statusEl.style.color = isError ? "crimson" : "green";
  }

  // Submit handler — converts items_summary into form data and uses fetch to send to FormSubmit
  form.addEventListener("submit", async function (e) {
    e.preventDefault();

    // attach current items summary (already kept in hidden input by renderItems)
    if (items.length === 0) {
      showStatus("Please add at least one item before submitting.", true);
      return;
    }

    showStatus("Sending...");

    const formData = new FormData(form);

    try {
      const resp = await fetch(form.action, {
        method: "POST",
        body: formData,
        headers: { Accept: "application/json" },
      });

      if (resp.ok) {
        try {
          await resp.json();
        } catch (e) {
          /* ignore non-json */
        }
        showStatus(
          "Order sent — thank you! We will contact you via the email you provided."
        );
        form.reset();
        items = [];
        renderItems();
      } else {
        const text = await resp.text();
        console.error("FormSubmit error", resp.status, text);
        showStatus(
          "Server returned an error while sending your order. Please try again later.",
          true
        );
      }
    } catch (err) {
      console.error("Network/CORS error", err);
      showStatus(
        "Could not send via AJAX; attempting normal form submit as fallback...",
        true
      );
      setTimeout(() => form.submit(), 700);
    }
  });

  // initial render
  renderItems();
})();
