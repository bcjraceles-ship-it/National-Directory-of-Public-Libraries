/* =========================================================
   NATIONAL DIRECTORY OF AFFILIATED PUBLIC LIBRARIES
   National Library of the Philippines
   Public Libraries Division
========================================================= */


/* =========================================================
   1. CONFIGURATION
========================================================= */

const TOTAL_LGUS = 43734;

const CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vQ5wpHtZ5CKMIzshvM2GdygD5mGP0q41dfzwBWGFN1cjIosxqVbGPHgWkdZMSwep8YND_rMba2WH2-j/pub?gid=1764217211&single=true&output=csv";

let libraries = [];

// Column position of the Directory Status in the sheet (detected from the header row).
let statusColumn = 9;


/* =========================================================
   2. GENERAL HELPERS
========================================================= */

function getElement(id) {
  return document.getElementById(id);
}

function setText(id, value) {
  const element = getElement(id);

  if (element) {
    element.textContent = value;
  }
}

function normalizeText(value) {
  return String(value || "").trim().toLowerCase();
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => {
    const characters = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return characters[character];
  });
}


/* =========================================================
   3. CSV PARSER
========================================================= */

function parseCSV(text) {
  const rows = [];
  let row = [];
  let value = "";
  let insideQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const character = text[i];
    const nextCharacter = text[i + 1];

    if (character === '"' && insideQuotes && nextCharacter === '"') {
      value += '"';
      i++;
    } else if (character === '"') {
      insideQuotes = !insideQuotes;
    } else if (character === "," && !insideQuotes) {
      row.push(value);
      value = "";
    } else if (
      (character === "\n" || character === "\r") &&
      !insideQuotes
    ) {
      if (character === "\r" && nextCharacter === "\n") {
        i++;
      }

      row.push(value);

      if (row.some(cell => cell.trim() !== "")) {
        rows.push(row);
      }

      row = [];
      value = "";
    } else {
      value += character;
    }
  }

  if (value.length > 0 || row.length > 0) {
    row.push(value);

    if (row.some(cell => cell.trim() !== "")) {
      rows.push(row);
    }
  }

  return rows;
}


/* =========================================================
   4. PREPARE LIBRARY RECORDS
========================================================= */

function prepareLibrary(row) {
  return {
    pplid: row[0] || "",
    region: row[1] || "",
    province: row[2] || "",
    municipality: row[3] || "",
    name: row[4] || "",
    type: row[5] || "",
    address: row[6] || "",
    email: row[7] || "",
    hours: row[8] || "",
    status: (row[statusColumn] || "").trim()
  };
}


/* =========================================================
   5. STATISTICS
========================================================= */

function countByType(keyword) {
  return libraries.filter(library =>
    normalizeText(library.type).includes(normalizeText(keyword))
  ).length;
}

function updateStatistics() {
  const total = libraries.length;

  setText("totalLGUs", TOTAL_LGUS.toLocaleString("en-US"));
  setText("affiliatedLibraries", total.toLocaleString("en-US"));

  const ratio = TOTAL_LGUS > 0
    ? (total / TOTAL_LGUS) * 100
    : 0;

  setText("lguCoverage", `${ratio.toFixed(2)}%`);

  setText("regionalLibraries", countByType("regional"));
  setText("provincialLibraries", countByType("provincial"));
  setText("congressionalLibraries", countByType("congressional"));
  setText("cityLibraries", countByType("city"));
  setText("municipalLibraries", countByType("municipal"));
  setText("brcLibraries", countByType("barangay reading"));

  setText("locallyFundedProjects", countByType("locally funded"));
}


/* =========================================================
   6. POPULATE FILTER OPTIONS
========================================================= */

function populateFilters() {
  const regionFilter = getElement("regionFilter");

  if (!regionFilter) return;

  const regions = [...new Set(
    libraries
      .map(library => library.region.trim())
      .filter(Boolean)
  )].sort((a, b) => a.localeCompare(b));

  regionFilter.innerHTML =
    '<option value="">All Regions</option>';

  regions.forEach(region => {
    const option = document.createElement("option");

    option.value = region;
    option.textContent = region;

    regionFilter.appendChild(option);
  });

  updateProvinceFilter();
}


function updateProvinceFilter() {
  const regionFilter = getElement("regionFilter");
  const provinceFilter = getElement("provinceFilter");

  if (!provinceFilter) return;

  const selectedRegion = regionFilter
    ? regionFilter.value
    : "";

  const previousProvince = provinceFilter.value;

  let filteredLibraries = libraries;

  if (selectedRegion) {
    filteredLibraries = libraries.filter(library =>
      library.region === selectedRegion
    );
  }

  const provinces = [...new Set(
    filteredLibraries
      .map(library => library.province.trim())
      .filter(Boolean)
  )].sort((a, b) => a.localeCompare(b));

  provinceFilter.innerHTML =
    '<option value="">All Provinces</option>';

  provinces.forEach(province => {
    const option = document.createElement("option");

    option.value = province;
    option.textContent = province;

    provinceFilter.appendChild(option);
  });

  if (provinces.includes(previousProvince)) {
    provinceFilter.value = previousProvince;
  }
}


/* =========================================================
   7. SEARCH-FIRST DIRECTORY DISPLAY
========================================================= */

function hasActiveFilters() {
  const searchInput = getElement("searchInput");
  const regionFilter = getElement("regionFilter");
  const provinceFilter = getElement("provinceFilter");
  const typeFilter = getElement("typeFilter");

  const hasSearch = searchInput &&
    searchInput.value.trim() !== "";

  const hasRegion = regionFilter &&
    regionFilter.value !== "";

  const hasProvince = provinceFilter &&
    provinceFilter.value !== "";

  const hasType = typeFilter &&
    typeFilter.value !== "" &&
    typeFilter.value.toLowerCase() !== "all";

  return Boolean(
    hasSearch || hasRegion || hasProvince || hasType
  );
}


function showInitialDirectoryMessage() {
  const libraryGrid = getElement("libraryGrid");
  const emptyState = getElement("emptyState");
  const resultCount = getElement("resultCount");

  if (libraryGrid) {
    libraryGrid.innerHTML = "";
  }

  if (resultCount) {
    resultCount.textContent = "Start exploring the directory";
  }

  if (emptyState) {
    emptyState.hidden = false;

    emptyState.innerHTML = `
      <div class="empty-state-content">
        <div class="empty-state-icon">📚</div>
        <h3>Start exploring the directory</h3>
        <p>
          Search by library name or select a region,
          province, or library type to view affiliated
          public libraries.
        </p>
      </div>
    `;
  }
}


/* =========================================================
   8. COMPACT LIBRARY CARDS
========================================================= */

function getStatusBadgeHTML(status) {
  const value = String(status || "").trim();

  // Fixed-height slot so every card keeps the same layout,
  // even when a library has no status.
  const slotStyle = "height: 26px; display: flex; align-items: center;";

  if (value === "" || value === "-") {
    return `<div style="${slotStyle}"></div>`;
  }

  const normalized = normalizeText(value);

  let background = "#6b7280";
  let color = "#ffffff";

  if (normalized.includes("closed")) {
    // CLOSED and TEMPORARILY CLOSED
    background = "#ffb3b3";
    color = "#5c0a0a";
  } else if (normalized === "inactive") {
    background = "#fff0a6";
    color = "#5c4a00";
  } else if (normalized === "active") {
    background = "#8ecbff";
    color = "#06315c";
  }

  return `
    <div style="${slotStyle}">
      <span
        class="library-status"
        style="
          display: inline-block;
          padding: 5px 12px;
          border-radius: 999px;
          font-size: 0.75rem;
          font-weight: 700;
          line-height: 1;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          background: ${background};
          color: ${color};
        "
      >
        ${escapeHTML(value)}
      </span>
    </div>
  `;
}


function displayLibraries(results) {
  const libraryGrid = getElement("libraryGrid");
  const emptyState = getElement("emptyState");
  const resultCount = getElement("resultCount");

  if (!libraryGrid) return;

  libraryGrid.innerHTML = "";

  if (resultCount) {
    resultCount.textContent =
      `${results.length.toLocaleString("en-US")} libraries found`;
  }

  if (results.length === 0) {
    if (emptyState) {
      emptyState.hidden = false;

      emptyState.innerHTML = `
        <div class="empty-state-content">
          <div class="empty-state-icon">🔎</div>
          <h3>No libraries found</h3>
          <p>
            No matching public libraries were found.
            Try another search term or adjust your filters.
          </p>
        </div>
      `;
    }

    return;
  }

  if (emptyState) {
    emptyState.hidden = true;
  }

  results.forEach(library => {
    const card = document.createElement("div");

    card.className = "library-card";
    card.style.display = "flex";
    card.style.flexDirection = "column";

    const location = [library.municipality, library.province]
      .map(part => part.trim())
      .filter(Boolean)
      .join(", ");

    const locationHTML = location
      ? `
        <p class="library-location" style="margin: 0; line-height: 1.4;">
          ${escapeHTML(location)}
        </p>
      `
      : "";

    card.innerHTML = `
      <div class="library-card-content" style="display: flex; flex-direction: column; flex: 1; gap: 12px;">

        <h3
          title="${escapeHTML(library.name || "Unnamed Library")}"
          style="margin: 0; line-height: 1.35; min-height: 4.05em; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;"
        >${escapeHTML(library.name || "Unnamed Library")}</h3>

        ${getStatusBadgeHTML(library.status)}

        ${locationHTML}

        <button
          type="button"
          class="view-details-btn"
          style="margin-top: auto; align-self: flex-start;"
        >
          View Library Details
        </button>

      </div>
    `;

    card.querySelector(".view-details-btn")
      .addEventListener("click", () => {
        showLibraryDetails(library);
      });

    libraryGrid.appendChild(card);
  });
}


/* =========================================================
   9. FILTER LIBRARIES
========================================================= */

function filterLibraries() {
  if (!hasActiveFilters()) {
    showInitialDirectoryMessage();
    return;
  }

  const searchInput = getElement("searchInput");
  const regionFilter = getElement("regionFilter");
  const provinceFilter = getElement("provinceFilter");
  const typeFilter = getElement("typeFilter");

  const searchTerm = searchInput
    ? normalizeText(searchInput.value)
    : "";

  const selectedRegion = regionFilter
    ? regionFilter.value
    : "";

  const selectedProvince = provinceFilter
    ? provinceFilter.value
    : "";

  const selectedType = typeFilter
    ? typeFilter.value
    : "";

  const filtered = libraries.filter(library => {

    const searchableText = normalizeText([
      library.name,
      library.region,
      library.province,
      library.municipality,
      library.type,
      library.address
    ].join(" "));

    const matchesSearch =
      !searchTerm || searchableText.includes(searchTerm);

    const matchesRegion =
      !selectedRegion || library.region === selectedRegion;

    const matchesProvince =
      !selectedProvince || library.province === selectedProvince;

    const matchesType =
      !selectedType ||
      selectedType.toLowerCase() === "all" ||
      normalizeText(library.type).includes(
        normalizeText(selectedType)
      );

    return (
      matchesSearch &&
      matchesRegion &&
      matchesProvince &&
      matchesType
    );
  });

  displayLibraries(filtered);
}


/* =========================================================
   10. LIBRARY DETAILS
========================================================= */

function showLibraryDetails(library) {
  const dialog = getElement("libraryDialog");
  const profileContent = getElement("profileContent");

  if (!dialog || !profileContent) return;

  profileContent.innerHTML = `
    <div class="profile-header">
      <h2>${escapeHTML(library.name || "Unnamed Library")}</h2>
    </div>

    <div class="profile-details">

      <div class="profile-detail-item">
        <p><strong style="display: inline;">Public Library ID:</strong> ${escapeHTML(library.pplid || "Not available")}</p>
      </div>

      <div class="profile-detail-item">
        <p><strong style="display: inline;">Official Address:</strong> ${escapeHTML(library.address || "Not available")}</p>
      </div>

      <div class="profile-detail-item">
        <p><strong style="display: inline;">Province:</strong> ${escapeHTML(library.province || "Not available")}</p>
      </div>

      <div class="profile-detail-item">
        <p><strong style="display: inline;">Library Type:</strong> ${escapeHTML(library.type || "Not available")}</p>
      </div>

      <div class="profile-detail-item">
        <p><strong style="display: inline;">Official Email:</strong> ${escapeHTML(library.email || "Not available")}</p>
      </div>

      <div class="profile-detail-item">
        <p><strong style="display: inline;">Operating Hours:</strong> ${escapeHTML(library.hours || "Not available")}</p>
      </div>

      <div class="profile-detail-item">
        <p><strong style="display: inline;">Directory Status:</strong> ${escapeHTML(library.status || "Not specified")}</p>
      </div>

    </div>
  `;

  if (typeof dialog.showModal === "function") {
    if (!dialog.open) {
      dialog.showModal();
    }
  } else {
    dialog.setAttribute("open", "");
  }
}


/* =========================================================
   11. DIALOG CLOSE BUTTON
========================================================= */

function initializeDialog() {
  const dialog = getElement("libraryDialog");

  if (!dialog) return;

  const closeButton = dialog.querySelector(".dialog-close");

  if (closeButton) {
    closeButton.addEventListener("click", () => {
      if (typeof dialog.close === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
    });
  }

  dialog.addEventListener("click", event => {
    if (event.target === dialog) {
      if (typeof dialog.close === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
    }
  });
}


/* =========================================================
   12. DOWNLOAD DIRECTORY AS CSV
========================================================= */

function downloadDirectory() {
  if (libraries.length === 0) {
    alert("No directory records are available to download.");
    return;
  }

  const headers = [
    "PPLID",
    "Region",
    "Province",
    "Municipality/City",
    "Library Name",
    "Library Type",
    "Official Address",
    "Official Email",
    "Operating Hours",
    "Directory Status"
  ];

  const rows = libraries.map(library => [
    library.pplid,
    library.region,
    library.province,
    library.municipality,
    library.name,
    library.type,
    library.address,
    library.email,
    library.hours,
    library.status
  ]);

  const csvContent = [headers, ...rows]
    .map(row =>
      row.map(value =>
        `"${String(value ?? "").replace(/"/g, '""')}"`
      ).join(",")
    )
    .join("\r\n");

  const blob = new Blob(
    ["\uFEFF" + csvContent],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "Philippine_Public_Libraries_Directory.csv";

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}


/* =========================================================
   13. LOAD LIBRARY DATA
========================================================= */

async function loadLibraries() {
  const libraryGrid = getElement("libraryGrid");

  if (libraryGrid) {
    libraryGrid.innerHTML = `
      <p class="loading-message">
        Loading public library directory...
      </p>
    `;
  }

  try {
    const response = await fetch(CSV_URL, {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error(
        `Unable to load directory data. HTTP ${response.status}`
      );
    }

    const csvText = await response.text();
    const rows = parseCSV(csvText);

    // Find the Directory Status column by its header name.
    const headerRow = (rows[0] || []).map(normalizeText);

    let detectedStatusColumn = headerRow.findIndex(header =>
      header.includes("directory status")
    );

    if (detectedStatusColumn < 0) {
      detectedStatusColumn = headerRow.findIndex(header =>
        header.includes("status")
      );
    }

    if (detectedStatusColumn >= 0) {
      statusColumn = detectedStatusColumn;
    }

    libraries = rows
      .slice(1)
      .filter(row => row.length >= 6)
      .map(prepareLibrary)
      .filter(library => library.name.trim() !== "");

    updateStatistics();
    populateFilters();

    // Keep the directory empty until the user searches or filters.
    showInitialDirectoryMessage();

  } catch (error) {
    console.error("Directory loading error:", error);

    if (libraryGrid) {
      libraryGrid.innerHTML = "";
    }

    const emptyState = getElement("emptyState");

    if (emptyState) {
      emptyState.hidden = false;

      emptyState.innerHTML = `
        <div class="empty-state-content">
          <h3>Unable to load the directory</h3>
          <p>
            Please refresh the page or try again later.
          </p>
        </div>
      `;
    }

    setText("resultCount", "Directory data unavailable");
  }
}


/* =========================================================
   13B. HEADER HEIGHT (used by the hero size and anchor scrolling)
========================================================= */

function updateHeaderOffset() {
  const header = document.querySelector(".site-header");

  if (!header) return;

  document.documentElement.style.setProperty(
    "--header-height",
    `${header.offsetHeight}px`
  );
}


/* =========================================================
   14. INITIALIZE EVENT LISTENERS
========================================================= */

function initializeDirectory() {
  const searchInput = getElement("searchInput");
  const regionFilter = getElement("regionFilter");
  const provinceFilter = getElement("provinceFilter");
  const typeFilter = getElement("typeFilter");
  const downloadButton = getElement("downloadCsv");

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

  updateHeaderOffset();
  window.addEventListener("resize", updateHeaderOffset);
  window.addEventListener("load", updateHeaderOffset);

  initializeDialog();
  loadLibraries();
}


/* =========================================================
   15. START APPLICATION
========================================================= */

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initializeDirectory
  );
} else {
  initializeDirectory();
}
