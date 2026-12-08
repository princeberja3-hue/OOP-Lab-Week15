const userGreeting = document.getElementById("userGreeting");
const logoutBtn = document.getElementById("logoutBtn");
const savedUser = localStorage.getItem("rentalUser");

if (savedUser && userGreeting) {
    userGreeting.textContent = "Hi, " + savedUser;
}

if (logoutBtn) {
    logoutBtn.addEventListener("click", async function () {
        try {
            const response = await fetch("api.php?action=logout", {
                method: "POST",
                credentials: "same-origin"
            });
            if (!response.ok) {
                throw new Error("The server could not end the session.");
            }
            localStorage.removeItem("rentalUser");
            window.location.href = "login.html";
        } catch (error) {
            alert("Could not log out from the server. Please try again.");
            console.error(error);
        }
    });
}

const filterBtns = document.querySelectorAll(".filter-btn");
const carCards = document.querySelectorAll(".car-card");

filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
        filterBtns.forEach(function (b) {
            b.classList.remove("active");
        });
        btn.classList.add("active");

        const filter = btn.getAttribute("data-filter");

        carCards.forEach(function (card) {
            const category = card.getAttribute("data-category");
            if (filter === "all" || filter === category) {
                card.style.display = "block";
            } else {
                card.style.display = "none";
            }
        });
    });
});


const modal = document.getElementById("bookingModal");
const closeModal = document.getElementById("closeModal");
const modalCarTitle = document.getElementById("modalCarTitle");
const modalCarRate = document.getElementById("modalCarRate");
const rentalDaysInput = document.getElementById("rentalDays");
const estimatedTotal = document.getElementById("estimatedTotal");
const bookingForm = document.getElementById("bookingForm");
const bookingStatus = document.getElementById("bookingStatus");
const rentButtons = document.querySelectorAll(".rent-btn");
const bookCarSelect = document.getElementById("bookCarSelect");

let currentRate = 0;
let currentCar = "";

function updateTotal() {
    const days = Math.max(1, parseInt(rentalDaysInput.value, 10) || 1);
    const total = days * currentRate;
    estimatedTotal.textContent = "₱" + total.toLocaleString();
}

function syncFromSelect() {
    if (!bookCarSelect) return;
    const selectedOption = bookCarSelect.options[bookCarSelect.selectedIndex];
    if (!selectedOption) return;

    currentCar = selectedOption.value;
    currentRate = parseInt(selectedOption.getAttribute("data-price"), 10) || 0;

    if (modalCarTitle) modalCarTitle.textContent = "Reserve " + currentCar;
    if (modalCarRate) modalCarRate.textContent = "₱" + currentRate.toLocaleString() + " / day";

    const previewImg = document.getElementById("previewImg");
    const previewName = document.getElementById("previewName");
    const previewSpecs = document.getElementById("previewSpecs");
    const receiptRate = document.getElementById("receiptRate");
    const receiptDays = document.getElementById("receiptDays");
    const receiptTotal = document.getElementById("receiptTotal");

    const img = selectedOption.getAttribute("data-img");
    const specs = selectedOption.getAttribute("data-specs");
    const days = Math.max(1, parseInt(rentalDaysInput ? rentalDaysInput.value : 1, 10) || 1);
    const total = days * currentRate;

    if (previewImg && img) previewImg.src = img;
    if (previewName) previewName.textContent = currentCar;
    if (previewSpecs && specs) previewSpecs.textContent = specs;
    if (receiptRate) receiptRate.textContent = "₱" + currentRate.toLocaleString();
    if (receiptDays) receiptDays.textContent = days + (days === 1 ? " Day" : " Days");
    if (receiptTotal) receiptTotal.textContent = "₱" + total.toLocaleString();

    if (estimatedTotal) updateTotal();
}

if (bookCarSelect) {
    bookCarSelect.addEventListener("change", syncFromSelect);
    syncFromSelect();
}

rentButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
        const card = btn.closest(".car-card");
        currentCar = card.getAttribute("data-car");
        currentRate = parseInt(card.getAttribute("data-price"), 10);

        if (bookCarSelect) {
            bookCarSelect.value = currentCar;
        }

        modalCarTitle.textContent = "Reserve " + currentCar;
        modalCarRate.textContent = "₱" + currentRate.toLocaleString() + " / day";
        rentalDaysInput.value = 1;
        bookingStatus.textContent = "";
        updateTotal();
        syncFromSelect();

        modal.classList.add("open");
    });
});

rentalDaysInput.addEventListener("input", function () {
    updateTotal();
    syncFromSelect();
});

closeModal.addEventListener("click", function () {
    modal.classList.remove("open");
});

modal.addEventListener("click", function (e) {
    if (e.target === modal) {
        modal.classList.remove("open");
    }
});

bookingForm.addEventListener("submit", function (e) {
    e.preventDefault();
    const days = Math.max(1, parseInt(rentalDaysInput.value, 10) || 1);
    const total = "₱" + (days * currentRate).toLocaleString();
    bookingStatus.textContent =
        "Booked " + currentCar + " for " + days + " day(s) (" + total + ")!";
});