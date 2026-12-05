const schemes = {
    "pm-kisan": {
        title: "PM-KISAN",
        category: "Agriculture",
        description:
            "PM-KISAN is an income support initiative for eligible farmer families.",
        ministry: "Ministry of Agriculture & Farmers Welfare",
        eligibility: "Eligible farmer families as defined by the scheme guidelines.",
        benefits: "Income support provided through the scheme.",
        documents: "Identity, land and bank-related documents may be required.",
        official:
            "https://pmkisan.gov.in/"
    },

    "pm-mudra": {
        title: "PM MUDRA Yojana",
        category: "Finance",
        description:
            "PM MUDRA Yojana supports micro and small businesses through institutional credit.",
        ministry: "Ministry of Finance",
        eligibility: "Eligible micro and small business activities.",
        benefits: "Access to credit for eligible business activities.",
        documents: "KYC and business-related documents may be required.",
        official:
            "https://www.mudra.org.in/"
    },

    "pmay": {
        title: "Pradhan Mantri Awas Yojana",
        category: "Housing",
        description:
            "PMAY supports access to affordable housing for eligible beneficiaries.",
        ministry: "Ministry of Housing and Urban Affairs / Ministry of Rural Development",
        eligibility: "Eligibility depends on the applicable PMAY component.",
        benefits: "Housing-related financial and institutional support.",
        documents: "Identity, address and income-related documents may be required.",
        official:
            "https://pmaymis.gov.in/"
    },

    "pm-svanidhi": {
        title: "PM SVANidhi",
        category: "Finance",
        description:
            "PM SVANidhi provides credit support to eligible street vendors.",
        ministry: "Ministry of Housing and Urban Affairs",
        eligibility: "Eligible street vendors covered under scheme guidelines.",
        benefits: "Working-capital credit support and applicable incentives.",
        documents: "Identity and vendor-related documents may be required.",
        official:
            "https://pmsvanidhi.mohua.gov.in/"
    },

    "pm-jay": {
        title: "Ayushman Bharat PM-JAY",
        category: "Health",
        description:
            "PM-JAY provides health protection coverage to eligible beneficiary families.",
        ministry: "Ministry of Health & Family Welfare",
        eligibility: "Eligibility is determined according to PM-JAY criteria.",
        benefits: "Health coverage for eligible beneficiaries.",
        documents: "Beneficiary identification documents may be required.",
        official:
            "https://pmjay.gov.in/"
    },

    "kcc": {
        title: "Kisan Credit Card",
        category: "Agriculture",
        description:
            "Kisan Credit Card provides farmers access to agricultural credit.",
        ministry: "Ministry of Agriculture & Farmers Welfare",
        eligibility: "Farmers and eligible agricultural activities under applicable guidelines.",
        benefits: "Access to agricultural credit facilities.",
        documents: "KYC and agricultural/land-related documents may be required.",
        official:
            "https://www.myscheme.gov.in/"
    }
};


const searchInput = document.getElementById("serviceSearch");
const searchButton = document.getElementById("searchBtn");
const schemeFilter = document.getElementById("schemeFilter");
const schemeCards = document.querySelectorAll(".scheme-card");
const noResults = document.getElementById("noResults");
const modal = document.getElementById("schemeModal");
const closeModal = document.getElementById("closeModal");


function filterSchemes() {
    const searchValue = searchInput.value.trim().toLowerCase();
    const categoryValue = schemeFilter.value;

    let visibleCount = 0;

    schemeCards.forEach(card => {
        const category = card.dataset.category;
        const searchableText = card.dataset.search || "";

        const categoryMatch =
            categoryValue === "all" ||
            category === categoryValue;

        const searchMatch =
            !searchValue ||
            searchableText.includes(searchValue);

        if (categoryMatch && searchMatch) {
            card.style.display = "";
            visibleCount++;
        } else {
            card.style.display = "none";
        }
    });

    noResults.style.display =
        visibleCount === 0 ? "block" : "none";
}


function searchServices() {
    const value = searchInput.value.trim().toLowerCase();

    if (!value) {
        filterSchemes();
        return;
    }

    const categoryCards =
        document.querySelectorAll(".category-card");

    categoryCards.forEach(card => {
        const text = card.innerText.toLowerCase();

        if (text.includes(value)) {
            card.style.display = "";
        } else {
            card.style.display = "none";
        }
    });

    filterSchemes();

    document.querySelector(".popular-section").scrollIntoView({
        behavior: "smooth"
    });
}


function openScheme(schemeId) {
    const scheme = schemes[schemeId];

    if (!scheme) {
        return;
    }

    document.getElementById("modalCategory").textContent =
        scheme.category;

    document.getElementById("modalTitle").textContent =
        scheme.title;

    document.getElementById("modalDescription").textContent =
        scheme.description;

    document.getElementById("modalMinistry").textContent =
        scheme.ministry;

    document.getElementById("modalEligibility").textContent =
        scheme.eligibility;

    document.getElementById("modalBenefits").textContent =
        scheme.benefits;

    document.getElementById("modalDocuments").textContent =
        scheme.documents;

    document.getElementById("officialLink").href =
        scheme.official;

    const askAiLink =
        document.getElementById("askAiLink");

    askAiLink.href =
        `/ai-assistant?q=Explain ${encodeURIComponent(scheme.title)}`;

    modal.classList.add("active");

    document.body.style.overflow = "hidden";
}


function closeSchemeModal() {
    modal.classList.remove("active");
    document.body.style.overflow = "";
}


document.querySelectorAll(".view-scheme").forEach(button => {
    button.addEventListener("click", () => {
        openScheme(button.dataset.scheme);
    });
});


schemeFilter.addEventListener("change", filterSchemes);


searchButton.addEventListener("click", searchServices);


searchInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        searchServices();
    }
});


searchInput.addEventListener("input", filterSchemes);


closeModal.addEventListener("click", closeSchemeModal);


modal.addEventListener("click", event => {
    if (event.target === modal) {
        closeSchemeModal();
    }
});


document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeSchemeModal();
    }
});


document.querySelectorAll(".category-card").forEach(card => {
    card.addEventListener("click", () => {
        const category = card.dataset.category;

        const categoryMap = {
            schemes: "all",
            education: "all",
            jobs: "all",
            agriculture: "agriculture",
            finance: "finance",
            citizen: "all"
        };

        schemeFilter.value =
            categoryMap[category] || "all";

        if (category === "schemes") {
            document.querySelector(".popular-section").scrollIntoView({
                behavior: "smooth"
            });
        } else {
            document.querySelector(".popular-section").scrollIntoView({
                behavior: "smooth"
            });

            filterSchemes();
        }
    });
});


filterSchemes();