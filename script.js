/* ============================================================
   CARD CATALOG — a block-based note keeper
   Vanilla JS, no dependencies. State lives in localStorage.
   ============================================================ */

const STORAGE_KEY = "cardCatalog.notes";
const THEME_KEY = "cardCatalog.theme";

const BLOCK_LABELS = {
  paragraph: "PARA.",
  heading: "HEAD.",
  todo: "TODO",
  quote: "QUOT.",
  code: "CODE",
  divider: "DIV.",
};

let state = {
  notes: [],
  activeId: null,
};

let slashTargetBlockId = null; // which block opened the slash menu

// ---------- utils ----------

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function nowLabel() {
  return new Date().toLocaleString(undefined, {
    month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
  });
}

function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

const persist = debounce(() => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.notes));
}, 300);

function newBlock(type = "paragraph", content = "") {
  return { id: uid(), type, content, checked: false };
}

function newNote(title = "Untitled Card") {
  return {
    id: uid(),
    title,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    blocks: [newBlock("paragraph", "")],
  };
}

function getActiveNote() {
  return state.notes.find((n) => n.id === state.activeId) || null;
}

// ---------- seed data (first run only) ----------

function seedIfEmpty() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    state.notes = JSON.parse(saved);
    state.activeId = state.notes[0]?.id ?? null;
    return;
  }
  const intro = newNote("How This Catalog Works");
  intro.blocks = [
    newBlock("heading", "Welcome to the drawer"),
    newBlock("paragraph", "Every note here is filed as a card. Each card is built from small blocks, like this paragraph, that you can rearrange."),
    newBlock("paragraph", "Type / on an empty line to choose a block type, drag the punched hole on the left edge of any block to reorder it, and press Enter to start a fresh block below."),
    newBlock("todo", "Try checking off this line"),
    newBlock("todo", "File a new card from the drawer on the left"),
    newBlock("quote", "A card catalog is just a memory system that got tired of being forgotten."),
    newBlock("code", "backspace on an empty block removes it"),
    newBlock("divider", ""),
    newBlock("paragraph", "Everything you type is saved to this browser automatically. Pull the little brass lamp cord in the drawer header to switch between Reading Room and After Hours."),
  ];
  state.notes = [intro];
  state.activeId = intro.id;
  persist();
}

// ---------- rendering ----------

const el = {
  noteList: document.getElementById("noteList"),
  cardStack: document.getElementById("cardStack"),
  emptyState: document.getElementById("emptyState"),
  noteHeader: document.getElementById("noteHeader"),
  noteTitle: document.getElementById("noteTitle"),
  noteDate: document.getElementById("noteDate"),
  cardCount: document.getElementById("cardCount"),
  slashMenu: document.getElementById("slashMenu"),
  themeToggle: document.getElementById("themeToggle"),
};

function renderSidebar() {
  el.noteList.innerHTML = "";
  state.notes.forEach((note, i) => {
    const btn = document.createElement("button");
    btn.className = "tab" + (note.id === state.activeId ? " active" : "");
    btn.innerHTML = `<span class="tab-index">No. ${String(i + 1).padStart(3, "0")}</span>${escapeHtml(note.title || "Untitled Card")}`;
    btn.addEventListener("click", () => {
      state.activeId = note.id;
      renderAll();
    });
    el.noteList.appendChild(btn);
  });
  el.cardCount.textContent = `${state.notes.length} card${state.notes.length === 1 ? "" : "s"} filed`;
}

function renderNote() {
  const note = getActiveNote();
  if (!note) {
    el.noteHeader.style.display = "none";
    el.cardStack.style.display = "none";
    el.emptyState.classList.add("visible");
    document.getElementById("addBlockRow")?.remove();
    return;
  }
  el.noteHeader.style.display = "";
  el.cardStack.style.display = "";
  el.emptyState.classList.remove("visible");

  el.noteTitle.value = note.title;
  el.noteDate.textContent = `filed ${new Date(note.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })} · updated ${nowLabelFor(note.updatedAt)}`;

  el.cardStack.innerHTML = "";
  note.blocks.forEach((block, i) => {
    el.cardStack.appendChild(renderBlock(note, block, i));
  });

  let addRow = document.getElementById("addBlockRow");
  if (!addRow) {
    addRow = document.createElement("div");
    addRow.id = "addBlockRow";
    addRow.className = "add-block-row";
    addRow.textContent = "+ click to add a block, or type / inside any card";
    addRow.addEventListener("click", () => {
      const note = getActiveNote();
      const b = newBlock("paragraph", "");
      note.blocks.push(b);
      note.updatedAt = Date.now();
      persist();
      renderNote();
      focusBlock(b.id);
    });
  }
  el.cardStack.insertAdjacentElement("afterend", addRow);
}

function nowLabelFor(ts) {
  return new Date(ts).toLocaleString(undefined, { hour: "numeric", minute: "2-digit" });
}

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str;
  return d.innerHTML;
}

function renderBlock(note, block, index) {
  const wrap = document.createElement("div");
  wrap.className = "block";
  wrap.dataset.type = block.type;
  wrap.dataset.id = block.id;

  wrap.innerHTML = `
    <div class="punch-handle" draggable="true" title="Drag to reorder"></div>
    <span class="block-tag">${BLOCK_LABELS[block.type]}</span>
    <span class="block-number">No. ${String(index + 1).padStart(3, "0")}</span>
    ${block.type === "todo" ? `<div class="todo-check ${block.checked ? "checked" : ""}"></div>` : ""}
    ${block.type === "divider"
      ? `<div class="divider-line"></div>`
      : `<div class="block-content ${block.type === "todo" && block.checked ? "done" : ""}" contenteditable="true" data-placeholder="${placeholderFor(block.type)}"></div>`}
    <button class="block-delete">remove</button>
  `;

  if (block.type !== "divider") {
    const contentEl = wrap.querySelector(".block-content");
    contentEl.textContent = block.content;
    attachBlockEvents(contentEl, note, block);
  }

  if (block.type === "todo") {
    wrap.querySelector(".todo-check").addEventListener("click", () => {
      block.checked = !block.checked;
      note.updatedAt = Date.now();
      persist();
      renderNote();
    });
  }

  wrap.querySelector(".block-delete").addEventListener("click", () => {
    note.blocks = note.blocks.filter((b) => b.id !== block.id);
    if (note.blocks.length === 0) note.blocks.push(newBlock("paragraph", ""));
    note.updatedAt = Date.now();
    persist();
    renderNote();
  });

  const handle = wrap.querySelector(".punch-handle");
  handle.addEventListener("dragstart", (e) => {
    e.dataTransfer.setData("text/plain", block.id);
    wrap.classList.add("dragging");
  });
  handle.addEventListener("dragend", () => wrap.classList.remove("dragging"));
  wrap.addEventListener("dragover", (e) => {
    e.preventDefault();
    wrap.classList.add("drag-over");
  });
  wrap.addEventListener("dragleave", () => wrap.classList.remove("drag-over"));
  wrap.addEventListener("drop", (e) => {
    e.preventDefault();
    wrap.classList.remove("drag-over");
    const draggedId = e.dataTransfer.getData("text/plain");
    if (draggedId === block.id) return;
    const fromIdx = note.blocks.findIndex((b) => b.id === draggedId);
    const toIdx = note.blocks.findIndex((b) => b.id === block.id);
    const [moved] = note.blocks.splice(fromIdx, 1);
    note.blocks.splice(toIdx, 0, moved);
    note.updatedAt = Date.now();
    persist();
    renderNote();
  });

  return wrap;
}

function placeholderFor(type) {
  return {
    paragraph: "Write something…",
    heading: "Heading",
    todo: "A thing to do",
    quote: "A quotable line",
    code: "a line of code",
  }[type] || "";
}

// ---------- block editing behavior ----------

function attachBlockEvents(contentEl, note, block) {
  contentEl.addEventListener("input", () => {
    block.content = contentEl.textContent;
    note.updatedAt = Date.now();
    persist();

    if (block.content === "/" ) {
      openSlashMenu(contentEl, block);
    } else {
      closeSlashMenu();
    }
  });

  contentEl.addEventListener("keydown", (e) => {
    if (!el.slashMenu.hidden && (e.key === "Escape")) {
      closeSlashMenu();
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      closeSlashMenu();
      const idx = note.blocks.findIndex((b) => b.id === block.id);
      const fresh = newBlock("paragraph", "");
      note.blocks.splice(idx + 1, 0, fresh);
      note.updatedAt = Date.now();
      persist();
      renderNote();
      focusBlock(fresh.id);
    } else if (e.key === "Backspace" && contentEl.textContent === "" && note.blocks.length > 1) {
      e.preventDefault();
      const idx = note.blocks.findIndex((b) => b.id === block.id);
      note.blocks = note.blocks.filter((b) => b.id !== block.id);
      note.updatedAt = Date.now();
      persist();
      renderNote();
      const prev = note.blocks[Math.max(0, idx - 1)];
      if (prev) focusBlock(prev.id, true);
    }
  });

  contentEl.addEventListener("blur", () => {
    setTimeout(() => closeSlashMenu(), 150);
  });
}

function focusBlock(blockId, toEnd = false) {
  requestAnimationFrame(() => {
    const wrap = el.cardStack.querySelector(`[data-id="${blockId}"]`);
    const contentEl = wrap?.querySelector(".block-content");
    if (!contentEl) return;
    contentEl.focus();
    if (toEnd) {
      const range = document.createRange();
      range.selectNodeContents(contentEl);
      range.collapse(false);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }
  });
}

// ---------- slash menu ----------

function openSlashMenu(contentEl, block) {
  slashTargetBlockId = block.id;
  const rect = contentEl.getBoundingClientRect();
  el.slashMenu.style.top = `${rect.bottom + window.scrollY + 6}px`;
  el.slashMenu.style.left = `${rect.left + window.scrollX}px`;
  el.slashMenu.hidden = false;
}

function closeSlashMenu() {
  el.slashMenu.hidden = true;
  slashTargetBlockId = null;
}

el.slashMenu.addEventListener("mousedown", (e) => {
  const btn = e.target.closest("button[data-type]");
  if (!btn) return;
  e.preventDefault();
  const note = getActiveNote();
  const block = note.blocks.find((b) => b.id === slashTargetBlockId);
  if (!block) return;
  block.type = btn.dataset.type;
  block.content = "";
  note.updatedAt = Date.now();
  persist();
  closeSlashMenu();
  renderNote();
  if (block.type !== "divider") focusBlock(block.id);
});

document.addEventListener("click", (e) => {
  if (!el.slashMenu.hidden && !el.slashMenu.contains(e.target)) closeSlashMenu();
});

// ---------- header actions ----------

el.noteTitle.addEventListener("input", () => {
  const note = getActiveNote();
  if (!note) return;
  note.title = el.noteTitle.value;
  note.updatedAt = Date.now();
  persist();
  renderSidebar();
});

document.getElementById("newNoteBtn").addEventListener("click", () => {
  const note = newNote();
  state.notes.unshift(note);
  state.activeId = note.id;
  persist();
  renderAll();
  el.noteTitle.focus();
  el.noteTitle.select();
});

document.getElementById("deleteBtn").addEventListener("click", () => {
  const note = getActiveNote();
  if (!note) return;
  if (!confirm(`Discard "${note.title || "Untitled Card"}"? This can't be undone.`)) return;
  state.notes = state.notes.filter((n) => n.id !== note.id);
  state.activeId = state.notes[0]?.id ?? null;
  persist();
  renderAll();
});

document.getElementById("exportBtn").addEventListener("click", () => {
  const note = getActiveNote();
  if (!note) return;
  const md = blocksToMarkdown(note);
  const blob = new Blob([md], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${(note.title || "untitled-card").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`;
  a.click();
  URL.revokeObjectURL(url);
});

function blocksToMarkdown(note) {
  const lines = [`# ${note.title || "Untitled Card"}`, ""];
  note.blocks.forEach((b) => {
    switch (b.type) {
      case "heading": lines.push(`## ${b.content}`, ""); break;
      case "todo": lines.push(`- [${b.checked ? "x" : " "}] ${b.content}`); break;
      case "quote": lines.push(`> ${b.content}`, ""); break;
      case "code": lines.push("```", b.content, "```", ""); break;
      case "divider": lines.push("---", ""); break;
      default: lines.push(b.content, "");
    }
  });
  return lines.join("\n");
}

// ---------- theme ----------

function applyTheme(theme) {
  document.body.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
}

el.themeToggle.addEventListener("click", () => {
  const current = document.body.dataset.theme;
  applyTheme(current === "reading-room" ? "after-hours" : "reading-room");
});

// ---------- boot ----------

function renderAll() {
  renderSidebar();
  renderNote();
}

(function init() {
  const savedTheme = localStorage.getItem(THEME_KEY) || "reading-room";
  applyTheme(savedTheme);
  seedIfEmpty();
  renderAll();
})();
