document.addEventListener("DOMContentLoaded", () => {
  // State management
  let releaseNotes = [];
  let currentFilter = "all";
  let searchQuery = "";

  // DOM Elements
  const feedContainer = document.getElementById("feed-container");
  const feedLoading = document.getElementById("feed-loading");
  const feedError = document.getElementById("feed-error");
  const feedEmpty = document.getElementById("feed-empty");
  const errorText = document.getElementById("error-text");
  
  const refreshBtn = document.getElementById("refresh-btn");
  const lastFetchedTime = document.getElementById("last-fetched-time");
  const resultsCount = document.getElementById("results-count");
  
  const searchInput = document.getElementById("search-input");
  const categoryFilters = document.getElementById("category-filters");
  const clearFiltersBtn = document.getElementById("clear-filters-btn");
  const errorRetryBtn = document.getElementById("error-retry-btn");

  // Tweet Dialog Elements
  const tweetDialog = document.getElementById("tweet-dialog");
  const closeModalBtn = document.getElementById("close-modal-btn");
  const tweetTextarea = document.getElementById("tweet-textarea");
  const charCounter = document.getElementById("char-counter");
  const charWarning = document.getElementById("char-warning");
  const copyTweetBtn = document.getElementById("copy-tweet-btn");
  const sendTweetBtn = document.getElementById("send-tweet-btn");
  const progressCircle = document.querySelector(".progress-ring__circle");
  const toast = document.getElementById("toast");
  const toastMessage = document.getElementById("toast-message");

  // Fetch release notes
  async function fetchReleaseNotes(forceRefresh = false) {
    showLoading();
    refreshBtn.classList.add("spinning");
    refreshBtn.disabled = true;

    try {
      const url = `/api/release-notes${forceRefresh ? "?refresh=true" : ""}`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      
      if (data.success) {
        releaseNotes = data.notes;
        lastFetchedTime.textContent = `Updated: ${data.last_fetched}`;
        renderFeed();
      } else {
        throw new Error(data.error || "Failed to load release notes");
      }
    } catch (error) {
      console.error("Error fetching release notes:", error);
      showError(error.message);
    } finally {
      refreshBtn.classList.remove("spinning");
      refreshBtn.disabled = false;
    }
  }

  // UI State toggles
  function showLoading() {
    feedLoading.classList.remove("hidden");
    feedContainer.classList.add("hidden");
    feedError.classList.add("hidden");
    feedEmpty.classList.add("hidden");
  }

  function showError(msg) {
    errorText.textContent = msg || "Check your network connection and try again.";
    feedLoading.classList.add("hidden");
    feedContainer.classList.add("hidden");
    feedError.classList.remove("hidden");
    feedEmpty.classList.add("hidden");
  }

  // Render notes feed
  function renderFeed() {
    feedLoading.classList.add("hidden");
    feedError.classList.add("hidden");

    // Filter data
    const filteredNotes = releaseNotes.filter(note => {
      const matchesCategory = currentFilter === "all" || 
        note.type.toLowerCase() === currentFilter.toLowerCase() ||
        (currentFilter === "feature" && note.type.toLowerCase().includes("feature")) ||
        (currentFilter === "changed" && note.type.toLowerCase().includes("change")) ||
        (currentFilter === "deprecated" && note.type.toLowerCase().includes("deprecat")) ||
        (currentFilter === "fixed" && note.type.toLowerCase().includes("fix"));
        
      const matchesSearch = searchQuery === "" || 
        note.raw_text.toLowerCase().includes(searchQuery) ||
        note.type.toLowerCase().includes(searchQuery) ||
        note.date.toLowerCase().includes(searchQuery);

      return matchesCategory && matchesSearch;
    });

    // Update Results stats
    resultsCount.textContent = `Showing ${filteredNotes.length} of ${releaseNotes.length} updates`;

    if (filteredNotes.length === 0) {
      feedContainer.classList.add("hidden");
      feedEmpty.classList.remove("hidden");
      return;
    }

    feedEmpty.classList.add("hidden");
    feedContainer.classList.remove("hidden");
    
    // Build feed html
    feedContainer.innerHTML = filteredNotes.map(note => {
      const categoryClass = getCategoryClass(note.type);
      return `
        <article class="update-card ${categoryClass}" data-id="${note.id}">
          <header class="card-header">
            <div class="tag-wrapper">
              <span class="category-tag">${note.type}</span>
            </div>
            <span class="card-date">${note.date}</span>
          </header>
          
          <div class="card-body">
            ${note.content}
          </div>
          
          <footer class="card-footer">
            <div class="card-actions-left">
              <button class="btn btn-tweet" type="button" data-action="tweet" aria-label="Compose tweet about this update">
                <svg class="btn-icon" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                </svg>
                Tweet Update
              </button>
            </div>
            <div class="card-actions-right">
              <a href="${note.link}" class="card-link" target="_blank" rel="noopener">
                View Source
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                  <polyline points="15 3 21 3 21 9"></polyline>
                  <line x1="10" y1="14" x2="21" y2="3"></line>
                </svg>
              </a>
            </div>
          </footer>
        </article>
      `;
    }).join("");

    // Bind Tweet button listeners
    feedContainer.querySelectorAll('[data-action="tweet"]').forEach(btn => {
      btn.addEventListener("click", (e) => {
        const card = e.target.closest(".update-card");
        const noteId = card.dataset.id;
        const note = releaseNotes.find(n => n.id === noteId);
        if (note) {
          openTweetComposer(note);
        }
      });
    });
  }

  // Get CSS class according to release category type
  function getCategoryClass(type) {
    const t = type.toLowerCase();
    if (t.includes("feature")) return "feature";
    if (t.includes("change")) return "changed";
    if (t.includes("deprecat")) return "deprecated";
    if (t.includes("fix")) return "fixed";
    return "update";
  }

  // Tweet composer handlers
  function openTweetComposer(note) {
    // Compile pre-filled text
    // E.g. 📢 BigQuery Feature (June 23, 2026):
    // Short summary of the feature...
    // Source: https://docs.cloud.google.com/bigquery...
    // #BigQuery #GoogleCloud
    
    const categoryEmoji = {
      "feature": "📢",
      "changed": "⚙️",
      "deprecated": "⚠️",
      "fixed": "✅",
      "update": "🔄"
    }[getCategoryClass(note.type)] || "📢";

    const header = `${categoryEmoji} BigQuery [${note.type}] (${note.date}):\n\n`;
    const footer = `\n\nSource: ${note.link} #BigQuery #GoogleCloud`;
    
    // We want the text to fit comfortably in 280 characters
    // Twitter counts links as 23 characters
    const reservedLength = header.length + 23 + footer.length - note.link.length; 
    const maxDescLength = 280 - reservedLength;
    
    let description = note.raw_text;
    if (description.length > maxDescLength) {
      description = description.slice(0, maxDescLength - 3) + "...";
    }
    
    const fullTweetText = `${header}${description}${footer}`;
    
    tweetTextarea.value = fullTweetText;
    updateCharCounter();
    
    // Show Modal Dialog
    tweetDialog.showModal();
  }

  function updateCharCounter() {
    const tweetText = tweetTextarea.value;
    
    // Twitter URL shortening calculation:
    // Any http/https link is shortened to 23 characters.
    const urlRegex = /https?:\/\/[^\s]+/g;
    const computedText = tweetText.replace(urlRegex, "".padEnd(23, "x"));
    const charCount = computedText.length;
    
    charCounter.textContent = `${charCount} / 280`;

    // Calculate ring percentage
    const limit = 280;
    const percentage = Math.min(charCount / limit, 1);
    const circumference = 2 * Math.PI * 10; // radius is 10 -> 62.83
    const offset = circumference - (percentage * circumference);
    progressCircle.style.strokeDashoffset = offset;

    // Apply warn/danger classes
    if (charCount >= limit) {
      charCounter.className = "char-counter danger";
      progressCircle.setAttribute("stroke", "var(--accent-danger)");
      charWarning.classList.remove("hidden");
      sendTweetBtn.disabled = true;
    } else if (charCount >= limit - 20) {
      charCounter.className = "char-counter warning";
      progressCircle.setAttribute("stroke", "var(--accent-warning)");
      charWarning.classList.add("hidden");
      sendTweetBtn.disabled = false;
    } else {
      charCounter.className = "char-counter";
      progressCircle.setAttribute("stroke", "rgb(29, 155, 240)");
      charWarning.classList.add("hidden");
      sendTweetBtn.disabled = false;
    }
  }

  // Toast Notification handler
  function showToast(message) {
    toastMessage.textContent = message;
    toast.classList.remove("hidden");
    setTimeout(() => {
      toast.classList.add("hidden");
    }, 2500);
  }

  // Event Listeners
  refreshBtn.addEventListener("click", () => fetchReleaseNotes(true));
  
  errorRetryBtn.addEventListener("click", () => fetchReleaseNotes(true));
  
  clearFiltersBtn.addEventListener("click", () => {
    searchInput.value = "";
    searchQuery = "";
    currentFilter = "all";
    document.querySelectorAll("#category-filters .badge").forEach(b => {
      b.classList.toggle("active", b.dataset.category === "all");
    });
    renderFeed();
  });

  // Search input filter
  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value.toLowerCase().strip ? e.target.value.toLowerCase().trim() : e.target.value.toLowerCase();
    renderFeed();
  });

  // Category filter badges
  categoryFilters.addEventListener("click", (e) => {
    const badge = e.target.closest(".badge");
    if (!badge) return;

    document.querySelectorAll("#category-filters .badge").forEach(b => {
      b.classList.remove("active");
    });
    badge.classList.add("active");
    currentFilter = badge.dataset.category;
    renderFeed();
  });

  // Modal actions
  closeModalBtn.addEventListener("click", () => {
    tweetDialog.close();
  });

  // Close dialog on clicking backdrop
  tweetDialog.addEventListener("click", (e) => {
    const rect = tweetDialog.getBoundingClientRect();
    const isInDialog = (rect.top <= e.clientY && e.clientY <= rect.top + rect.height &&
      rect.left <= e.clientX && e.clientX <= rect.left + rect.width);
    if (!isInDialog) {
      tweetDialog.close();
    }
  });

  tweetTextarea.addEventListener("input", updateCharCounter);

  // Copy Tweet text
  copyTweetBtn.addEventListener("click", () => {
    tweetTextarea.select();
    navigator.clipboard.writeText(tweetTextarea.value)
      .then(() => {
        showToast("Copied to clipboard!");
      })
      .catch(err => {
        console.error("Failed to copy text: ", err);
        showToast("Failed to copy text.");
      });
  });

  // Send Tweet
  sendTweetBtn.addEventListener("click", () => {
    const tweetText = tweetTextarea.value;
    const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
    window.open(twitterIntentUrl, "_blank", "noopener,noreferrer");
    tweetDialog.close();
  });

  // Initial Load
  fetchReleaseNotes();
});
