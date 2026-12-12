
/* =========================================
   NATIONAL DIRECTORY OF PUBLIC LIBRARIES
   Main Application Script
========================================= */

// NATIONAL REFERENCE VALUE
const TOTAL_LGUS = 43734;

// PUBLIC GOOGLE SHEETS CSV
const CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQ5wpHtZ5CKMIzshvM2GdygD5mGP0q41dfzwBWGFN1cjIosxqVbGPHgWkdZMSwep8YND_rMba2WH2-j/pub?gid=1764217211&single=true&output=csv";

let libraries = [];

// =========================================
// CSV PROCESSING
// =========================================

function parseCSV(text) {
  const rows = [];
  let row = [];
  let value = "";
  let insideQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"' && insideQuotes && next === '"') {
      value += '"';
      i++;
    } else if (char === '"') {
      insideQuotes = !insideQuotes;
    } else if (char === "," && !insideQuotes) {
      row.push(value.trim());
      value = "";
    } else if ((char === "\n" || char === "\r") && !insideQuotes) {
      if (char === "\r" && next === "\n") i++;

      row.push(value.trim());

      if (row.some(cell => cell !== "")) {
        rows.push(row);
      }

      row = [];
      value = "";
    } else {
      value += char;
    }
  }

  row.push(value.trim());

  if (row.some(cell => cell !== "")) {
    rows.push(row);
  }

  if (!rows.length) return [];

  const headers = rows[0].map(header =>
    header.replace(/^\uFEFF/, "").trim().toUpperCase()
  );

  return rows.slice(1).map(values => {
    const record = {};

    headers.forEach((header, index) => {
      record[header] = values[index] || "";
    });

    return record;
  });
}

// =========================================
// DATA NORMALIZATION
// =========================================

function normalize(value) {
  return String(value || "").trim();
}

function escapeHTML(value) {
  return String(value || "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function getField(record, possibleNames) {
  for (const name of possibleNames) {
    const value = record[name.toUpperCase()];

    if (value !== undefined && value !== null) {
      return normalize(value);
    }
  }

  return "";
}

function prepareLibrary(record) {
  return {
    id: getField(record, [
      "PHILIPPINE PUBLIC LIBRARY ID"
    ]),

    region: getField(record, [
      "REGION"
    ]),

    province: getField(record, [
      "PROVINCE"
    ]),

    municipality: getField(record, [
      "MUNICIPALITY/CITY",
      "MUNICIPALITY / CITY"
    ]),

    name: getField(record, [
      "NAME OF LIBRARY"
    ]),

    type: getField(record, [
      "TYPE OF PUBLIC LIBRARY"
    ]),

    address: getField(record, [
      "COMPLETE OFFICIAL ADDRESS"
    ]),

    email: getField(record, [
      "OFFICIAL EMAIL ADDRESS OF THE LIBRARY"
    ]),

    hours: getField(record, [
      "OPERATING HOURS"
    ]),

    website: getField(record, [
      "OFFICIAL WEBSITE"
    ]),

    status: getField(record, [
      "STATUS (BASED ON 2024 DIRECTORY)"
    ])
  };
}

// =========================================
// STATUS
// =========================================

function getStatusClass(status) {
  const value = normalize(status).toUpperCase();

  if (value === "ACTIVE") return "status-active";
  if (value === "INACTIVE") return "status-inactive";
  if (value === "CLOSED") return "status-closed";

  return "status-default";
}

// =========================================
// SAFE ELEMENT ACCESS
// =========================================

function setText(id, value) {
  const element = document.getElementById(id);

  if (element) {
    element.textContent = value;
  }
}

// =========================================
// STATISTICS
// =========================================

function countByType(keywords) {
  return libraries.filter(library => {
    const type = library.type.toLowerCase();

    return keywords.some(keyword =>
      type.includes(keyword.toLowerCase())
    );
  }).length;
}

function updateStatistics() {
  const total = libraries.length;

  // Total LGUs
  setText(
    "totalLGUs",
    TOTAL_LGUS.toLocaleString("en-US")
  );

  // Affiliated Public Libraries
  setText(
    "affiliatedLibraries",
    total.toLocaleString("en-US")
  );

  // Library-to-LGU Ratio
  const coverageRate = TOTAL_LGUS > 0
    ? (total / TOTAL_LGUS) * 100
    : 0;

  setText(
    "lguCoverage",
    `${coverageRate.toFixed(2)}%`
  );

  // Statistics by Library Type
  setText(
    "regionalLibraries",
    countByType(["regional"]).toLocaleString("en-US")
  );

  setText(
    "provincialLibraries",
    countByType(["provincial"]).toLocaleString("en-US")
  );

  setText(
    "congressionalLibraries",
    countByType(["congressional", "district"]).toLocaleString("en-US")
  );

  setText(
    "cityLibraries",
    countByType(["city"]).toLocaleString("en-US")
  );

  setText(
    "municipalLibraries",
    countByType(["municipal"]).toLocaleString("en-US")
  );

  setText(
    "brcLibraries",
    countByType(["barangay reading center", "brc"]).toLocaleString("en-US")
  );

  setText(
    "locallyFundedProjects",
    countByType(["locally funded"]).toLocaleString("en-US")
  );
}

// =========================================
// FILTERS
// =========================================

function populateFilters() {
  const regionFilter = document.getElementById("regionFilter");
  const provinceFilter = document.getElementById("provinceFilter");
  const typeFilter = document.getElementById("typeFilter");

  if (!regionFilter || !provinceFilter || !typeFilter) return;

  const regions = [...new Set(
    libraries.map(item => item.region).filter(Boolean)
  )].sort();

  const types = [...new Set(
    libraries.map(item => item.type).filter(Boolean)
  )].sort();

  regionFilter.innerHTML =
    '<option value="">All Regions</option>';

  regions.forEach(region => {
    regionFilter.innerHTML +=
      `<option value="${escapeHTML(region)}">${escapeHTML(region)}</option>`;
  });

  typeFilter.innerHTML =
    '<option value="">All Library Types</option>';

  types.forEach(type => {
    typeFilter.innerHTML +=
      `<option value="${escapeHTML(type)}">${escapeHTML(type)}</option>`;
  });

  updateProvinceFilter();
}

function updateProvinceFilter() {
  const regionFilter = document.getElementById("regionFilter");
  const provinceFilter = document.getElementById("provinceFilter");

  if (!regionFilter || !provinceFilter) return;

  const region = regionFilter.value;
  const previousValue = provinceFilter.value;

  const filtered = libraries.filter(item =>
    !region || item.region === region
  );

  const provinces = [...new Set(
    filtered.map(item => item.province).filter(Boolean)
  )].sort();

  provinceFilter.innerHTML =
    '<option value="">All Provinces</option>';

  provinces.forEach(province => {
    provinceFilter.innerHTML +=
      `<option value="${escapeHTML(province)}">${escapeHTML(province)}</option>`;
  });

  if (provinces.includes(previousValue)) {
    provinceFilter.value = previousValue;
  }
}

// =========================================
// LIBRARY DIRECTORY
// =========================================

function displayLibraries(data) {
  const grid = document.getElementById("libraryGrid");
  const resultCount = document.getElementById("resultCount");
  const emptyState = document.getElementById("emptyState");

  if (!grid || !resultCount || !emptyState) return;

  resultCount.textContent =
    `${data.length.toLocaleString("en-US")} libraries found`;

  if (data.length === 0) {
    grid.innerHTML = "";
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;

  grid.innerHTML = data.map(library => `
    <article class="library-card">

      <h3>${escapeHTML(library.name)}</h3>

      <span class="library-id">
        PPLID: ${escapeHTML(library.id || "Not available")}
      </span>

      <p>${escapeHTML(library.municipality)}</p>
      <p>${escapeHTML(library.province)}</p>
      <p>${escapeHTML(library.region)}</p>

      <p class="library-type">
        ${escapeHTML(library.type)}
      </p>

      <span class="status-tag ${getStatusClass(library.status)}">
        ${escapeHTML(library.status || "STATUS NOT INDICATED")}
      </span>

      <button
        type="button"
        class="view-library"
        data-index="${libraries.indexOf(library)}">
        View Details
      </button>

    </article>
  `).join("");

  grid.querySelectorAll(".view-library").forEach(button => {
    button.addEventListener("click", () => {
      const library = libraries[Number(button.dataset.index)];
      showLibraryDetails(library);
    });
  });
}

// =========================================
// SEARCH AND FILTER
// =========================================

function filterLibraries() {
  const searchInput = document.getElementById("searchInput");
  const regionFilter = document.getElementById("regionFilter");
  const provinceFilter = document.getElementById("provinceFilter");
  const typeFilter = document.getElementById("typeFilter");

  if (!searchInput || !regionFilter || !provinceFilter || !typeFilter) {
    return;
  }

  const search = normalize(searchInput.value).toLowerCase();
  const region = regionFilter.value;
  const province = provinceFilter.value;
  const type = typeFilter.value;

  const filtered = libraries.filter(library => {
    const searchable = [
      library.name,
      library.id,
      library.region,
      library.province,
      library.municipality,
      library.type,
      library.address
    ].join(" ").toLowerCase();

    return (
      searchable.includes(search) &&
      (!region || library.region === region) &&
      (!province || library.province === province) &&
      (!type || library.type === type)
    );
  });

  displayLibraries(filtered);
}

// =========================================
// LIBRARY PROFILE
// =========================================

function createDetailsDialog() {
  // Avoid creating duplicate dialogs
  if (document.getElementById("libraryDialog")) {
    return document.getElementById("libraryDialog");
  }

  const dialog = document.createElement("dialog");
  dialog.id = "libraryDialog";

  dialog.innerHTML = `
    <div class="dialog-content">
      <button type="button" class="dialog-close" aria-label="Close">×</button>
      <div id="profileContent"></div>
    </div>
  `;

  document.body.appendChild(dialog);

  dialog.querySelector(".dialog-close").addEventListener("click", () => {
    dialog.close();
  });

  dialog.addEventListener("click", event => {
    if (event.target === dialog) {
      dialog.close();
    }
  });

  const style = document.createElement("style");

  style.textContent = `
    #libraryDialog {
      width: min(600px, 92%);
      max-height: 85vh;
      margin: auto;
      padding: 0;
      border: none;
      border-radius: 14px;
      box-shadow: 0 15px 50px rgba(0,0,0,.2);
    }

    #libraryDialog::backdrop {
      background: rgba(10,25,45,.65);
    }

    .dialog-content {
      padding: 28px;
      position: relative;
      overflow-y: auto;
      max-height: 85vh;
    }

    .dialog-close {
      position: absolute;
      top: 12px;
      right: 15px;
      font-size: 25px;
      padding: 3px 12px;
    }

    #profileContent h2 {
      color: #173f70;
      margin: 15px 35px 15px 0;
      font-size: 22px;
    }

    #profileContent p {
      margin: 12px 0;
      font-size: 13px;
      overflow-wrap: anywhere;
    }

    #profileContent strong {
      color: #173f70;
    }

    .library-id {
      display: block;
      color: #7a8797;
      font-size: 12px;
      margin-bottom: 13px;
      letter-spacing: .3px;
    }

    .status-tag {
      display: inline-block;
      padding: 6px 12px;
      border-radius: 50px;
      font-size: 11px;
      font-weight: bold;
      letter-spacing: .5px;
      margin-top: 8px;
    }

    .status-active {
      background: #dbeafe;
      color: #1d4ed8;
    }

    .status-inactive {
      background: #fef3c7;
      color: #92400e;
    }

    .status-closed {
      background: #fee2e2;
      color: #b91c1c;
    }

    .status-default {
      background: #edf0f3;
      color: #475569;
    }

    .view-library {
      margin-top: 15px;
    }

    .library-type {
      color: #52657a;
      font-size: 12px;
      margin: 8px 0;
    }
  `;

  document.head.appendChild(style);

  return dialog;
}

function showLibraryDetails(library) {
  const dialog = document.getElementById("libraryDialog");
  const content = document.getElementById("profileContent");

  if (!dialog || !content) return;

  const safeWebsite = /^https?:\/\//i.test(library.website)
    ? library.website
    : "";

  content.innerHTML = `
    <h2>${escapeHTML(library.name)}</h2>

    <span class="library-id">
      PPLID: ${escapeHTML(library.id || "Not available")}
    </span>

    <p><strong>Library Type:</strong><br>
      ${escapeHTML(library.type)}
    </p>

    <p><strong>Region:</strong><br>
      ${escapeHTML(library.region)}
    </p>

    <p><strong>Province:</strong><br>
      ${escapeHTML(library.province)}
    </p>

    <p><strong>Municipality/City:</strong><br>
      ${escapeHTML(library.municipality)}
    </p>

    <p><strong>Official Address:</strong><br>
      ${escapeHTML(library.address)}
    </p>

    <p><strong>Email Address:</strong><br>
      ${library.email
        ? `<a href="mailto:${escapeHTML(library.email)}">${escapeHTML(library.email)}</a>`
        : "Not available"}
    </p>

    <p><strong>Operating Hours:</strong><br>
      ${escapeHTML(library.hours || "Not available")}
    </p>

    <p><strong>Official Website:</strong><br>
      ${safeWebsite
        ? `<a href="${escapeHTML(safeWebsite)}" target="_blank" rel="noopener noreferrer">Visit Website</a>`
        : "Not available"}
    </p>

    <p><strong>Status:</strong><br>
      <span class="status-tag ${getStatusClass(library.status)}">
        ${escapeHTML(library.status || "STATUS NOT INDICATED")}
      </span>
    </p>
  `;

  dialog.showModal();
}

// =========================================
// DOWNLOAD DIRECTORY
// =========================================

function downloadDirectory() {
  const headers = [
    "PHILIPPINE PUBLIC LIBRARY ID",
    "REGION",
    "PROVINCE",
    "MUNICIPALITY/CITY",
    "NAME OF LIBRARY",
    "TYPE OF PUBLIC LIBRARY",
    "COMPLETE OFFICIAL ADDRESS",
    "OFFICIAL EMAIL ADDRESS OF THE LIBRARY",
    "OPERATING HOURS",
    "OFFICIAL WEBSITE",
    "STATUS (BASED ON 2024 DIRECTORY)"
  ];

  const fields = [
    "id", "region", "province", "municipality", "name",
    "type", "address", "email", "hours", "website", "status"
  ];

  function csvCell(value) {
    return `"${String(value || "").replace(/"/g, '""')}"`;
  }

  const rows = [
    headers.map(csvCell).join(","),
    ...libraries.map(library =>
      fields.map(field => csvCell(library[field])).join(",")
    )
  ];

  const csv = "\uFEFF" + rows.join("\r\n");

  const blob = new Blob([csv], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "Philippine_Public_Libraries_Directory.csv";
  link.click();

  URL.revokeObjectURL(url);
}

// =========================================
// LOAD GOOGLE SHEETS DATA
// =========================================

async function loadLibraries() {
  const resultCount = document.getElementById("resultCount");
  const grid = document.getElementById("libraryGrid");

  try {
    if (resultCount) {
      resultCount.textContent = "Loading library records...";
    }

    const response = await fetch(CSV_URL);

    if (!response.ok) {
      throw new Error("Unable to retrieve Google Sheets data.");
    }

    const csvText = await response.text();
    const records = parseCSV(csvText);

    if (!records.length) {
      throw new Error("No records were found in the published spreadsheet.");
    }

    libraries = records
      .map(prepareLibrary)
      .filter(library => library.name !== "");

    // Update all statistics after successful data loading
    updateStatistics();

    // Populate filters and directory
    populateFilters();
    filterLibraries();

    // Create library profile dialog
    createDetailsDialog();

  } catch (error) {
    console.error("Directory loading error:", error);

    if (resultCount) {
      resultCount.textContent = "Unable to load directory data.";
    }

    if (grid) {
      grid.innerHTML = `
        <div class="empty-state">
          <strong>Unable to load the public library directory.</strong><br>
          Please refresh the page or try again later.
        </div>
      `;
    }
  }
}

// =========================================
// EVENT LISTENERS
// =========================================

function initializeDirectory() {
  const searchInput = document.getElementById("searchInput");
  const regionFilter = document.getElementById("regionFilter");
  const provinceFilter = document.getElementById("provinceFilter");
  const typeFilter = document.getElementById("typeFilter");
  const downloadButton = document.getElementById("downloadCsv");

  if (searchInput) {
    searchInput.addEventListener("input", filterLibraries);
  }

  if (regionFilter) {
    regionFilter.addEventListener("change", () => {
      updateProvinceFilter();
      filterLibraries();
    });
  }

  if (provinceFilter) {
    provinceFilter.addEventListener("change", filterLibraries);
  }

  if (typeFilter) {
    typeFilter.addEventListener("change", filterLibraries);
  }

  if (downloadButton) {
    downloadButton.addEventListener("click", downloadDirectory);
  }

  loadLibraries();
}

// START APPLICATION
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeDirectory);
} else {
  initializeDirectory();
}
