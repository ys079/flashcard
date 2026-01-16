const defaultFlashcards = [
    { word: "Serendipity", definition: "The occurrence and development of events by chance in a happy or beneficial way." },
    { word: "Ephemeral", definition: "Lasting for a very short time." },
    // ... (Keep other default items if you wish, or just a few for brevity)
];

class FlashcardApp {
    constructor() {
        // State
        this.projectData = {
            projects: [],
            activeProjectId: null
        };
        this.activeCards = []; // Shortcut to current deck
        this.currentIndex = 0;

        // Edit Mode State
        this.isEditMode = false;
        this.editIndex = -1;

        // DOM Elements
        this.card = document.getElementById('flashcard');
        this.wordEl = document.getElementById('card-word');
        this.definitionEl = document.getElementById('card-definition');

        this.prevBtn = document.getElementById('btn-prev');
        this.nextBtn = document.getElementById('btn-next');
        this.shuffleBtn = document.getElementById('btn-shuffle');

        this.currentIndexEl = document.getElementById('current-index');
        this.totalCountEl = document.getElementById('total-count');

        // Modal Elements (Add/Edit)
        this.addModal = document.getElementById('add-modal');
        this.addBtn = document.getElementById('btn-add');
        this.closeAddModalBtn = document.getElementById('close-add-modal');
        this.addForm = document.getElementById('add-card-form');
        this.modalTitle = document.getElementById('modal-title');
        this.modalSubmitBtn = document.getElementById('modal-submit-btn');

        // Modal Elements (Manage)
        this.manageModal = document.getElementById('manage-modal');
        this.manageBtn = document.getElementById('btn-manage');
        this.closeManageModalBtn = document.getElementById('close-manage-modal');
        this.wordListBody = document.getElementById('word-list-body');

        // Modal Elements (Projects)
        this.projectsModal = document.getElementById('projects-modal');
        this.projectsBtn = document.getElementById('btn-projects');
        this.closeProjectsModalBtn = document.getElementById('close-projects-modal');
        this.projectListEl = document.getElementById('project-list');
        this.newProjectInput = document.getElementById('new-project-name');
        this.createProjectBtn = document.getElementById('btn-create-project');

        this.init();
    }

    init() {
        this.loadData();
        this.addEventListeners();
        this.updateView();
    }

    // --- DATA MANAGEMENT ---

    loadData() {
        const stored = localStorage.getItem('flashcard_data');

        if (stored) {
            this.projectData = JSON.parse(stored);
        } else {
            // Check for legacy data
            const legacyData = localStorage.getItem('flashcards');
            if (legacyData) {
                // Migration
                const cards = JSON.parse(legacyData);
                const defaultProject = {
                    id: 'p-' + Date.now(),
                    name: 'Default Deck',
                    cards: cards
                };
                this.projectData = {
                    projects: [defaultProject],
                    activeProjectId: defaultProject.id
                };
                localStorage.removeItem('flashcards'); // Clean up
            } else {
                // Fresh Install
                const defaultProject = {
                    id: 'p-' + Date.now(),
                    name: 'My First Deck',
                    cards: [...defaultFlashcards]
                };
                this.projectData = {
                    projects: [defaultProject],
                    activeProjectId: defaultProject.id
                };
            }
            this.saveData();
        }

        this.setActiveDeck();
    }

    saveData() {
        localStorage.setItem('flashcard_data', JSON.stringify(this.projectData));
    }

    setActiveDeck() {
        const project = this.projectData.projects.find(p => p.id === this.projectData.activeProjectId);
        if (project) {
            this.activeCards = project.cards;
            // Ensure index is valid
            if (this.currentIndex >= this.activeCards.length) {
                this.currentIndex = 0;
            }
        } else {
            // Fallback if no project selected
            if (this.projectData.projects.length > 0) {
                this.projectData.activeProjectId = this.projectData.projects[0].id;
                this.setActiveDeck();
            } else {
                this.activeCards = [];
            }
        }
    }

    // --- VIEW UPDATES ---

    updateView() {
        this.updateCard();
        this.updateCount();
    }

    updateCount() {
        this.totalCountEl.textContent = this.activeCards.length;
    }

    updateCard() {
        if (this.activeCards.length === 0) {
            this.wordEl.textContent = "Empty Project";
            this.definitionEl.textContent = "Add some cards to get started!";
            this.currentIndexEl.textContent = "0";
            return;
        }

        const item = this.activeCards[this.currentIndex];
        this.wordEl.textContent = item.word;
        this.definitionEl.textContent = item.definition;
        this.currentIndexEl.textContent = this.currentIndex + 1;
    }

    // --- EVENT LISTENERS ---

    addEventListeners() {
        // Card Flip
        this.card.addEventListener('click', () => {
            if (this.activeCards.length > 0) this.card.classList.toggle('flipped');
        });

        // Navigation
        this.prevBtn.addEventListener('click', (e) => { e.stopPropagation(); this.prevCard(); });
        this.nextBtn.addEventListener('click', (e) => { e.stopPropagation(); this.nextCard(); });

        this.shuffleBtn.addEventListener('click', () => this.shuffleCards());

        // Modals
        this.addBtn.addEventListener('click', () => this.openAddModal());
        this.closeAddModalBtn.addEventListener('click', () => this.closeAddModal());

        this.manageBtn.addEventListener('click', () => this.openManageModal());
        this.closeManageModalBtn.addEventListener('click', () => this.closeManageModal());

        this.projectsBtn.addEventListener('click', () => this.openProjectsModal());
        this.closeProjectsModalBtn.addEventListener('click', () => this.closeProjectsModal());

        // Project Creation
        this.createProjectBtn.addEventListener('click', () => this.createProject());

        // Outside Click
        window.addEventListener('click', (e) => {
            if (e.target === this.addModal) this.closeAddModal();
            if (e.target === this.manageModal) this.closeManageModal();
            if (e.target === this.projectsModal) this.closeProjectsModal();
        });

        // Form Submission
        this.addForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleFormSubmit();
        });

        // Keyboard
        document.addEventListener('keydown', (e) => {
            if (this.addModal.classList.contains('show') ||
                this.manageModal.classList.contains('show') ||
                this.projectsModal.classList.contains('show')) return;

            if (e.code === 'Space' || e.code === 'Enter') {
                if (this.activeCards.length > 0) this.card.classList.toggle('flipped');
            } else if (e.code === 'ArrowRight') {
                this.nextCard();
            } else if (e.code === 'ArrowLeft') {
                this.prevCard();
            }
        });
    }

    // --- PROJECTS LOGIC ---

    openProjectsModal() {
        this.renderProjectList();
        this.projectsModal.classList.add('show');
    }

    closeProjectsModal() {
        this.projectsModal.classList.remove('show');
    }

    createProject() {
        const name = this.newProjectInput.value.trim();
        if (!name) return;

        const newProject = {
            id: 'p-' + Date.now(),
            name: name,
            cards: []
        };

        this.projectData.projects.push(newProject);

        // Auto-switch to new project
        this.projectData.activeProjectId = newProject.id;
        this.setActiveDeck();
        this.saveData();

        this.newProjectInput.value = '';
        this.renderProjectList();
        this.updateView();

        // Optional: Close modal to let them start adding
        this.closeProjectsModal();
    }

    deleteProject(id, e) {
        e.stopPropagation();
        if (confirm('Delete this project and all its cards?')) {
            this.projectData.projects = this.projectData.projects.filter(p => p.id !== id);

            // If we deleted the active one, switch to another
            if (this.projectData.activeProjectId === id) {
                if (this.projectData.projects.length > 0) {
                    this.projectData.activeProjectId = this.projectData.projects[0].id;
                } else {
                    // Create default if all gone
                    this.createDefaultProject();
                }
            }

            this.setActiveDeck();
            this.saveData();
            this.renderProjectList();
            this.updateView();
        }
    }

    createDefaultProject() {
        const defaultProject = {
            id: 'p-' + Date.now(),
            name: 'Default Deck',
            cards: [...defaultFlashcards]
        };
        this.projectData = {
            projects: [defaultProject],
            activeProjectId: defaultProject.id
        };
    }

    switchProject(id) {
        this.projectData.activeProjectId = id;
        this.currentIndex = 0;
        this.card.classList.remove('flipped');

        this.setActiveDeck();
        this.saveData();
        this.renderProjectList(); // Update "active" class
        this.updateView();

        // Close modal for convenience
        setTimeout(() => this.closeProjectsModal(), 200);
    }

    renderProjectList() {
        this.projectListEl.innerHTML = '';
        this.projectData.projects.forEach(p => {
            const li = document.createElement('li');
            li.className = `project-item ${p.id === this.projectData.activeProjectId ? 'active' : ''}`;
            li.innerHTML = `
                <span class="project-name">${p.name}</span>
                <span class="project-count">${p.cards.length} cards</span>
                <button class="delete-btn btn-delete-project" style="margin:0;">Delete</button>
            `;

            // Switch on click
            li.addEventListener('click', () => this.switchProject(p.id));

            // Delete button
            const delBtn = li.querySelector('.btn-delete-project');
            delBtn.addEventListener('click', (e) => this.deleteProject(p.id, e));

            this.projectListEl.appendChild(li);
        });
    }

    // --- CARD LOGIC ---

    nextCard() {
        if (this.activeCards.length === 0) return;
        this.card.classList.remove('flipped');
        setTimeout(() => {
            this.currentIndex = (this.currentIndex + 1) % this.activeCards.length;
            this.updateCard();
        }, 200);
    }

    prevCard() {
        if (this.activeCards.length === 0) return;
        this.card.classList.remove('flipped');
        setTimeout(() => {
            this.currentIndex = (this.currentIndex - 1 + this.activeCards.length) % this.activeCards.length;
            this.updateCard();
        }, 200);
    }

    shuffleCards() {
        if (this.activeCards.length < 2) return;

        // Feedback
        const originalText = this.shuffleBtn.innerText;
        this.shuffleBtn.innerText = "Shuffled!";
        this.shuffleBtn.style.transform = "scale(1.1)";
        setTimeout(() => {
            this.shuffleBtn.innerText = originalText;
            this.shuffleBtn.style.transform = "";
        }, 1000);

        // Fisher-Yates
        for (let i = this.activeCards.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.activeCards[i], this.activeCards[j]] = [this.activeCards[j], this.activeCards[i]];
        }

        this.currentIndex = 0;
        this.card.classList.remove('flipped');
        this.saveData();
        this.updateCard();

        this.card.style.transform = 'scale(0.8) rotate(5deg)';
        setTimeout(() => { this.card.style.transform = ''; }, 300);
    }

    // --- FORM & MANAGE MODAL LOGIC ---

    openAddModal() {
        this.isEditMode = false;
        this.modalTitle.textContent = "Add New Card";
        this.modalSubmitBtn.textContent = "Save Card";
        this.addForm.reset();
        this.addModal.classList.add('show');
    }

    openEditModal(index) {
        this.isEditMode = true;
        this.editIndex = index;
        this.modalTitle.textContent = "Edit Card";
        this.modalSubmitBtn.textContent = "Update Card";

        const item = this.activeCards[index];
        document.getElementById('input-word').value = item.word;
        document.getElementById('input-def').value = item.definition;

        this.addModal.classList.add('show');
    }

    closeAddModal() {
        this.addModal.classList.remove('show');
        this.addForm.reset();
    }

    handleFormSubmit() {
        const word = document.getElementById('input-word').value;
        const definition = document.getElementById('input-def').value;

        if (this.isEditMode) {
            this.activeCards[this.editIndex] = { word, definition };
            if (this.currentIndex === this.editIndex) this.updateCard();
        } else {
            this.activeCards.push({ word, definition });
            this.currentIndex = this.activeCards.length - 1;
            this.card.classList.remove('flipped');
        }

        this.saveData();
        this.updateCount();
        this.closeAddModal();
        this.updateCard();
    }

    openManageModal() {
        this.renderWordList();
        this.manageModal.classList.add('show');
    }

    closeManageModal() {
        this.manageModal.classList.remove('show');
    }

    renderWordList() {
        this.wordListBody.innerHTML = '';
        this.activeCards.forEach((item, index) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><strong>${item.word}</strong></td>
                <td style="color: var(--text-muted);">${item.definition.substring(0, 40)}${item.definition.length > 40 ? '...' : ''}</td>
                <td style="white-space: nowrap;">
                    <button class="edit-btn" data-index="${index}">Edit</button>
                    <button class="delete-btn" data-index="${index}">Delete</button>
                </td>
            `;
            this.wordListBody.appendChild(row);
        });

        this.wordListBody.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.target.dataset.index);
                this.deleteCard(idx);
            });
        });

        this.wordListBody.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.target.dataset.index);
                this.closeManageModal();
                this.openEditModal(idx);
            });
        });
    }

    deleteCard(index) {
        if (confirm('Are you sure you want to delete this card?')) {
            this.activeCards.splice(index, 1);
            this.saveData();
            this.updateCount();

            if (this.currentIndex >= this.activeCards.length) {
                this.currentIndex = Math.max(0, this.activeCards.length - 1);
            }
            this.updateCard();
            this.renderWordList();
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new FlashcardApp();
});
