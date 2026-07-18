// imports using const
const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');
const searchButton = document.getElementById('submit-search');
const searchResults = document.getElementById('search-results');
const runningWord = document.getElementById('running-word');

// 2. Fetch Method
async function fetchAPI(query) {
    // encodeURIComponent handles spaces or special characters safely
    const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(query)}`;

    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Word Not Found");
        }
        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Fetch failed:", error);
        return null;
    }
}

// Pick the best phonetic text + audio available across the returned entries
function pickPhonetics(entries) {
    let text = '';
    let audio = '';
    for (const entry of entries) {
        if (!text && entry.phonetic) text = entry.phonetic;
        if (Array.isArray(entry.phonetics)) {
            for (const p of entry.phonetics) {
                if (!text && p.text) text = p.text;
                if (!audio && p.audio) audio = p.audio;
            }
        }
    }
    return { text, audio };
}

function escapeHTML(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

// Render one word entry (the API returns an array of entries, e.g. multiple etymologies)
function renderEntry(entries, query) {
    const headword = entries[0].word || query;
    const { text: phoneticText, audio } = pickPhonetics(entries);

    let html = `<article class="entry">`;
    html += `<div class="entry-head">`;
    html += `<h2 class="entry-word">${escapeHTML(headword)}</h2>`;

    if (phoneticText || audio) {
        html += `<span class="phonetic-chip">`;
        html += phoneticText ? escapeHTML(phoneticText) : 'no transcription';
        html += `<button type="button" class="play-btn" data-audio="${audio ? escapeHTML(audio) : ''}" ${audio ? '' : 'disabled'} aria-label="Play pronunciation">&#9654;</button>`;
        html += `</span>`;
    }
    html += `</div>`;

    // Group definitions by part of speech across every returned entry
    for (const entry of entries) {
        if (!Array.isArray(entry.meanings)) continue;

        for (const meaning of entry.meanings) {
            html += `<div class="sense-block">`;
            html += `<span class="pos-label">${escapeHTML(meaning.partOfSpeech || 'unlabeled')}</span>`;

            const defs = Array.isArray(meaning.definitions) ? meaning.definitions.slice(0, 4) : [];
            defs.forEach((def, i) => {
                html += `<span class="sense-num">${i + 1}</span>`;
                html += `<div class="sense-body">`;
                html += `<p class="definition">${escapeHTML(def.definition)}</p>`;
                if (def.example) {
                    html += `<p class="example">&ldquo;${escapeHTML(def.example)}&rdquo;</p>`;
                }
                const synonyms = (def.synonyms && def.synonyms.length ? def.synonyms : meaning.synonyms) || [];
                if (synonyms.length) {
                    html += `<p class="synonyms"><span class="label">Synonyms</span>${escapeHTML(synonyms.slice(0, 6).join(', '))}</p>`;
                }
                html += `</div>`;
            });

            html += `</div>`;
        }
    }

    html += `<p class="source-line">Source: Free Dictionary API</p>`;
    html += `</article>`;

    searchResults.innerHTML = html;

    const playBtn = searchResults.querySelector('.play-btn');
    if (playBtn && playBtn.dataset.audio) {
        playBtn.addEventListener('click', () => {
            const player = new Audio(playBtn.dataset.audio);
            player.play().catch(() => {});
        });
    }
}

function renderError(query) {
    searchResults.innerHTML = `
      <p class="status-line error">No entry found for &ldquo;${escapeHTML(query)}&rdquo;. Check the spelling and try again.</p>
    `;
}

async function runSearch() {
    const query = searchInput.value.trim();
    if (query === '') return;

    // Show loading state and unhide container
    searchResults.classList.remove('hidden');
    searchResults.innerHTML = `<p class="status-line">Searching&hellip;</p>`;

    const data = await fetchAPI(query);

    if (!data || !Array.isArray(data) || data.length === 0) {
        renderError(query);
        return;
    }

    renderEntry(data, query);
}

// 3. Event Listener for Form Submit (covers both button click and Enter key)
searchForm.addEventListener('submit', function (event) {
    event.preventDefault();
    runSearch();
});