// State
let allTidbits = [];
let filteredTidbits = [];
let currentFilter = { search: '', tag: '' };

// DOM Elements
const tidbitsList = document.getElementById('tidbitsList');
const searchInput = document.getElementById('searchInput');
const tagFilter = document.getElementById('tagFilter');
const clearFilterBtn = document.getElementById('clearFilterBtn');
const randomBtn = document.getElementById('randomBtn');
const exportBtn = document.getElementById('exportBtn');
const statsText = document.getElementById('statsText');
const tidbitTemplate = document.getElementById('tidbitTemplate');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  loadTidbits();
  setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
  searchInput.addEventListener('input', handleSearch);
  tagFilter.addEventListener('change', handleTagFilter);
  clearFilterBtn.addEventListener('click', clearFilters);
  randomBtn.addEventListener('click', showRandomTidbit);
  exportBtn.addEventListener('click', exportTidbits);
}

// Load tidbits from storage
function loadTidbits() {
  browser.runtime.sendMessage({ type: 'getTidbits' }).then(response => {
    allTidbits = response.tidbits || [];
    filteredTidbits = [...allTidbits];
    updateTagFilter();
    updateStats();
    renderTidbits();
  });
}

// Save tidbits to storage
function saveTidbits() {
  browser.runtime.sendMessage({
    type: 'updateTidbits',
    tidbits: allTidbits
  });
}

// Update tag filter dropdown
function updateTagFilter() {
  const tags = new Set();
  allTidbits.forEach(tidbit => {
    tidbit.tags.forEach(tag => tags.add(tag));
  });

  // Clear existing options except "All Tags"
  tagFilter.innerHTML = '<option value="">All Tags</option>';

  // Add tag options
  Array.from(tags).sort().forEach(tag => {
    const option = document.createElement('option');
    option.value = tag;
    option.textContent = tag;
    tagFilter.appendChild(option);
  });
}

// Update stats display
function updateStats() {
  const total = allTidbits.length;
  const filtered = filteredTidbits.length;

  let baseText = '';
  if (total === 0) {
    baseText = 'No tidbits yet';
    statsText.textContent = baseText;
  } else {
    if (filtered === total) {
      baseText = `${total} tidbit${total !== 1 ? 's' : ''}`;
    } else {
      baseText = `Showing ${filtered} of ${total} tidbits`;
    }

    // Get storage quota info
    browser.runtime.sendMessage({ type: 'getStorageInfo' }).then(info => {
      const quotaKB = Math.round(info.quota / 1024);
      const usedKB = (info.bytesInUse / 1024).toFixed(1);
      const quotaIndicator = info.percentUsed > 80 ? ' ⚠️' : '';
      statsText.textContent = `${baseText} • ${usedKB}KB / ${quotaKB}KB used${quotaIndicator}`;

      // Change color if quota is high
      if (info.percentUsed > 90) {
        statsText.style.color = '#d32f2f';
      } else if (info.percentUsed > 80) {
        statsText.style.color = '#f57c00';
      } else {
        statsText.style.color = '';
      }
    }).catch(() => {
      // If storage info fails, just show basic stats
      statsText.textContent = baseText;
    });
  }
}

// Render tidbits
function renderTidbits() {
  tidbitsList.innerHTML = '';

  if (filteredTidbits.length === 0) {
    if (allTidbits.length === 0) {
      tidbitsList.innerHTML = `
        <div class="empty-state">
          <p>No tidbits saved yet!</p>
          <p class="hint">Select text on any webpage, right-click, and choose "Save as Tidbit"</p>
        </div>
      `;
    } else {
      tidbitsList.innerHTML = `
        <div class="empty-state">
          <p>No tidbits match your filters</p>
          <p class="hint">Try adjusting your search or filter</p>
        </div>
      `;
    }
    return;
  }

  filteredTidbits.forEach(tidbit => {
    const card = createTidbitCard(tidbit);
    tidbitsList.appendChild(card);
  });
}

// Create tidbit card element
function createTidbitCard(tidbit) {
  const template = tidbitTemplate.content.cloneNode(true);
  const card = template.querySelector('.tidbit-card');

  // Set favorite state
  if (tidbit.favorite) {
    card.classList.add('favorite');
  }

  // Set content
  card.querySelector('.tidbit-source').textContent = tidbit.source;
  card.querySelector('.tidbit-date').textContent = formatDate(tidbit.timestamp);
  card.querySelector('.tidbit-text').textContent = tidbit.text;
  card.querySelector('.source-link').href = tidbit.url;

  // Set favorite button state
  const favoriteBtn = card.querySelector('.favorite-btn');
  if (tidbit.favorite) {
    favoriteBtn.classList.add('active');
  }

  // Render tags
  const tagsContainer = card.querySelector('.tidbit-tags');
  tidbit.tags.forEach(tag => {
    const tagEl = document.createElement('span');
    tagEl.className = 'tag';
    tagEl.textContent = tag;
    tagsContainer.appendChild(tagEl);
  });

  // Event listeners
  favoriteBtn.addEventListener('click', () => toggleFavorite(tidbit.id, card));
  card.querySelector('.edit-btn').addEventListener('click', () => toggleEditTags(tidbit, card));
  card.querySelector('.delete-btn').addEventListener('click', () => deleteTidbit(tidbit.id));

  // Edit form listeners
  const editForm = card.querySelector('.edit-tags-form');
  const tagsInput = card.querySelector('.tags-input');
  tagsInput.value = tidbit.tags.join(', ');

  card.querySelector('.save-tags-btn').addEventListener('click', () => {
    saveTags(tidbit.id, tagsInput.value, card);
  });

  card.querySelector('.cancel-tags-btn').addEventListener('click', () => {
    editForm.style.display = 'none';
  });

  return card;
}

// Toggle favorite
function toggleFavorite(id, card) {
  const tidbit = allTidbits.find(t => t.id === id);
  if (tidbit) {
    tidbit.favorite = !tidbit.favorite;
    saveTidbits();

    // Update UI
    const favoriteBtn = card.querySelector('.favorite-btn');
    if (tidbit.favorite) {
      card.classList.add('favorite');
      favoriteBtn.classList.add('active');
    } else {
      card.classList.remove('favorite');
      favoriteBtn.classList.remove('active');
    }
  }
}

// Toggle edit tags form
function toggleEditTags(tidbit, card) {
  const editForm = card.querySelector('.edit-tags-form');
  editForm.style.display = editForm.style.display === 'none' ? 'block' : 'none';
}

// Save tags
function saveTags(id, tagsString, card) {
  const tidbit = allTidbits.find(t => t.id === id);
  if (tidbit) {
    tidbit.tags = tagsString
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0);

    saveTidbits();
    updateTagFilter();

    // Update UI
    const tagsContainer = card.querySelector('.tidbit-tags');
    tagsContainer.innerHTML = '';
    tidbit.tags.forEach(tag => {
      const tagEl = document.createElement('span');
      tagEl.className = 'tag';
      tagEl.textContent = tag;
      tagsContainer.appendChild(tagEl);
    });

    card.querySelector('.edit-tags-form').style.display = 'none';
    applyFilters();
  }
}

// Delete tidbit
function deleteTidbit(id) {
  if (confirm('Are you sure you want to delete this tidbit?')) {
    browser.runtime.sendMessage({
      type: 'deleteTidbit',
      id: id
    }).then(() => {
      loadTidbits();
    });
  }
}

// Handle search
function handleSearch(e) {
  currentFilter.search = e.target.value.toLowerCase();
  applyFilters();
}

// Handle tag filter
function handleTagFilter(e) {
  currentFilter.tag = e.target.value;
  applyFilters();
}

// Apply filters
function applyFilters() {
  filteredTidbits = allTidbits.filter(tidbit => {
    // Search filter
    const searchMatch = !currentFilter.search ||
      tidbit.text.toLowerCase().includes(currentFilter.search) ||
      tidbit.source.toLowerCase().includes(currentFilter.search) ||
      tidbit.tags.some(tag => tag.toLowerCase().includes(currentFilter.search));

    // Tag filter
    const tagMatch = !currentFilter.tag ||
      tidbit.tags.includes(currentFilter.tag);

    return searchMatch && tagMatch;
  });

  updateStats();
  renderTidbits();
}

// Clear filters
function clearFilters() {
  searchInput.value = '';
  tagFilter.value = '';
  currentFilter = { search: '', tag: '' };
  applyFilters();
}

// Show random tidbit
function showRandomTidbit() {
  if (filteredTidbits.length === 0) {
    alert('No tidbits available!');
    return;
  }

  const randomIndex = Math.floor(Math.random() * filteredTidbits.length);
  const randomTidbit = filteredTidbits[randomIndex];

  // Scroll to the tidbit
  tidbitsList.innerHTML = '';
  const card = createTidbitCard(randomTidbit);
  tidbitsList.appendChild(card);

  // Add a back button
  const backBtn = document.createElement('button');
  backBtn.textContent = '← Back to All Tidbits';
  backBtn.className = 'small-btn';
  backBtn.style.marginTop = '16px';
  backBtn.addEventListener('click', () => renderTidbits());
  tidbitsList.appendChild(backBtn);
}

// Export tidbits
function exportTidbits() {
  if (allTidbits.length === 0) {
    alert('No tidbits to export!');
    return;
  }

  const dataStr = JSON.stringify(allTidbits, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(dataBlob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `tidbits-export-${new Date().toISOString().split('T')[0]}.json`;
  link.click();

  URL.revokeObjectURL(url);
}

// Format date
function formatDate(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;

  return date.toLocaleDateString();
}
