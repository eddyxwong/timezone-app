// Define Core Constants and State
const DEFAULT_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;
const ALL_TIMEZONES = Intl.supportedValuesOf('timeZone');

const TZ_ALIASES = {
    'san francisco': 'America/Los_Angeles',
    'sanfrancisco': 'America/Los_Angeles',
    'colorado': 'America/Denver',
    'new york': 'America/New_York',
    'newyork': 'America/New_York',
    'texas': 'America/Chicago',
    'dallas': 'America/Chicago',
    'seattle': 'America/Los_Angeles',
    'boston': 'America/New_York',
    'miami': 'America/New_York',
    'las vegas': 'America/Los_Angeles',
    'california': 'America/Los_Angeles',
    'usa': 'America/New_York',
    'beijing': 'Asia/Shanghai',
    'china': 'Asia/Shanghai',
    'mumbai': 'Asia/Kolkata',
    'india': 'Asia/Kolkata',
    'japan': 'Asia/Tokyo',
    'korea': 'Asia/Seoul',
    'uk': 'Europe/London',
    'united kingdom': 'Europe/London',
    'england': 'Europe/London',
    'france': 'Europe/Paris',
    'germany': 'Europe/Berlin',
    'australia': 'Australia/Sydney',
    'brazil': 'America/Sao_Paulo',
    'mexico': 'America/Mexico_City',
    'canada': 'America/Toronto'
};

// Load stored timezones from localStorage or initialize with default user timezone + a couple common ones
const defaultList = [DEFAULT_TZ, 'UTC', 'Asia/Tokyo'];
let selectedTimezones = JSON.parse(localStorage.getItem('chrono_tz_list')) || defaultList;

// If explicitly stored as empty, maybe we reset. But let's assure local tz is always first internally or at least present.
if(selectedTimezones.length === 0) {
    selectedTimezones.push(DEFAULT_TZ);
}

// App State
let forecastOffsetHours = 0; // Value from slider: -24 to +24

// DOM Elements
const tzListEl = document.getElementById('timezone-list');
const timeSlider = document.getElementById('time-slider');
const forecastLabel = document.getElementById('forecast-label');
const resetBtn = document.getElementById('btn-reset');

const modal = document.getElementById('add-modal');
const openModalBtn = document.getElementById('btn-open-modal');
const closeModalBtn = document.getElementById('btn-close-modal');
const searchInput = document.getElementById('tz-search');
const resultsList = document.getElementById('tz-results');

// Initial Render
init();

function init() {
    buildTimezoneCards();
    updateTimes();
    setupEventListeners();
}

/**
 * Save user configuration to persistent local storage 
 */
function saveState() {
    localStorage.setItem('chrono_tz_list', JSON.stringify(selectedTimezones));
}

/**
 * Handle formatting an un-manipulated Date object for a target Timezone
 */
function formatTzDetails(date, tz) {
    try {
        const timeStr = new Intl.DateTimeFormat('en-US', {
            timeZone: tz,
            hour: 'numeric',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
        }).format(date);

        const dateStr = new Intl.DateTimeFormat('en-US', {
            timeZone: tz,
            weekday: 'short',
            month: 'short',
            day: 'numeric'
        }).format(date);

        const hour24 = parseInt(new Intl.DateTimeFormat('en-US', {
            timeZone: tz,
            hour: 'numeric',
            hour12: false
        }).format(date), 10);
        
        return { timeStr, dateStr, hour24 };
    } catch (e) {
        console.error("Invalid timezone:", tz);
        return null;
    }
}

/**
 * Builds the structure of the cards (called on add/remove)
 */
function buildTimezoneCards() {
    tzListEl.innerHTML = '';
    
    selectedTimezones.forEach((tz, index) => {
        const isPrimary = tz === DEFAULT_TZ;
        const cityName = tz.split('/').pop().replace(/_/g, ' ');

        const card = document.createElement('div');
        card.className = `tz-card glass-panel ${isPrimary ? 'tz-card-primary' : ''}`;
        card.dataset.tz = tz;
        card.style.animationDelay = `${index * 0.1}s`;

        let removeBtnHTML = isPrimary 
            ? '' 
            : `<button class="btn-remove" onclick="removeTimezone('${tz}')" title="Remove Timezone">
                 <ion-icon name="close-outline"></ion-icon>
               </button>`;

        card.innerHTML = `
            <div class="tz-info">
                <h3><ion-icon class="tz-icon" name="sunny"></ion-icon> ${cityName}</h3>
                <p class="tz-date"></p>
                <p class="tz-fullname">${tz.replace('/', ' - ')}</p>
            </div>
            <div class="tz-time">
                <h2></h2>
            </div>
            ${removeBtnHTML}
        `;
        tzListEl.appendChild(card);
    });
}

/**
 * Updates the text values of the existing cards efficiently
 */
function updateTimes() {
    const targetDate = new Date();
    targetDate.setMinutes(targetDate.getMinutes() + (forecastOffsetHours * 60));

    selectedTimezones.forEach(tz => {
        const details = formatTzDetails(targetDate, tz);
        if (!details) return;

        const card = tzListEl.querySelector('.tz-card[data-tz="' + tz + '"]');
        if (!card) return;

        const isNight = details.hour24 < 6 || details.hour24 >= 19;
        const iconName = isNight ? 'moon' : 'sunny';
        
        card.querySelector('.tz-icon').setAttribute('name', iconName);
        card.querySelector('.tz-date').textContent = details.dateStr;
        card.querySelector('.tz-time h2').textContent = details.timeStr;
    });

    if (forecastOffsetHours === 0) {
        forecastLabel.textContent = 'Current Time';
        forecastLabel.style.color = 'var(--text-main)';
    } else {
        const sign = forecastOffsetHours > 0 ? '+' : '';
        forecastLabel.textContent = `Forecasting ${sign}${forecastOffsetHours} hrs`;
        forecastLabel.style.color = 'var(--accent)';
    }
}

/**
 * Add a timezone and re-render
 */
window.addTimezone = function(tz) {
    if (!selectedTimezones.includes(tz)) {
        selectedTimezones.push(tz);
        saveState();
        buildTimezoneCards();
        updateTimes();
    }
    closeModal();
};

/**
 * Remove a timezone and re-render
 */
window.removeTimezone = function(tz) {
    selectedTimezones = selectedTimezones.filter(t => t !== tz);
    saveState();
    buildTimezoneCards();
    updateTimes();
};

/**
 * Setup Event Listeners
 */
function setupEventListeners() {
    // Slider Events
    timeSlider.addEventListener('input', (e) => {
        forecastOffsetHours = parseFloat(e.target.value);
        updateTimes();
    });

    // Reset Button Event
    resetBtn.addEventListener('click', () => {
        timeSlider.value = 0;
        forecastOffsetHours = 0;
        updateTimes();
    });

    // Modal Events
    openModalBtn.addEventListener('click', () => {
        modal.classList.remove('hidden');
        searchInput.value = '';
        renderSearchResults('');
        searchInput.focus();
    });

    closeModalBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });

    // Search Input Event
    searchInput.addEventListener('input', (e) => {
        renderSearchResults(e.target.value);
    });

    // Auto update every 1 second if we are looking at current time
    setInterval(() => {
        if (forecastOffsetHours === 0) {
            updateTimes();
        }
    }, 1000);
}

function closeModal() {
    modal.classList.add('hidden');
}

/**
 * Render modal search results
 */
function renderSearchResults(query) {
    const q = query.toLowerCase().trim();
    
    let matchedZones = [];
    
    // 1. Alias matching
    for (const [alias, tzVal] of Object.entries(TZ_ALIASES)) {
        // If query occurs in alias OR alias exact string match
        if (alias.includes(q) && !selectedTimezones.includes(tzVal)) {
            matchedZones.push(tzVal);
        }
    }
    
    // 2. Standard DB matching
    const dbMatches = ALL_TIMEZONES.filter(tz => {
        if (selectedTimezones.includes(tz)) return false;
        return tz.toLowerCase().includes(q) || tz.replace(/_/g, ' ').toLowerCase().includes(q);
    });
    
    matchedZones = [...new Set([...matchedZones, ...dbMatches])];

    // Show maximum 30 results for performance
    const topResults = matchedZones.slice(0, 30);
    
    if (topResults.length === 0) {
        resultsList.innerHTML = `<li style="text-align:center; color: var(--text-muted)">No timezones found.</li>`;
        return;
    }

    resultsList.innerHTML = topResults.map(tz => {
        const city = tz.split('/').pop().replace(/_/g, ' ');
        const parent = tz.split('/')[0];
        return `
            <li onclick="addTimezone('${tz}')">
                <strong>${city}</strong>
                <span>${parent} format (${tz})</span>
            </li>
        `;
    }).join('');
}
