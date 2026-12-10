
// GET HTML ELEMENTS
const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const categoryInput = document.getElementById("category-input");
const reminderInput = document.getElementById("reminder-input");
const taskList = document.getElementById("task-list");
const searchInput = document.getElementById("search-input");
const categoryFilter = document.getElementById("category-filter");
const submitBtn = document.getElementById("submit-btn");
const cancelEdit = document.getElementById("cancel-edit");
const formHeading = document.getElementById("form-heading");

const totalCount = document.getElementById("total-count");
const completedCount = document.getElementById("completed-count");
const pendingCount = document.getElementById("pending-count");

// LOAD TASKS FROM LOCAL STORAGE
let tasks = JSON.parse(localStorage.getItem("ricoTasks")) || [];

let editingId = null;
let currentFilter = "all";

// SAVE TASKS
function saveTasks() {
    localStorage.setItem("ricoTasks", JSON.stringify(tasks));
}

// UPDATE COUNTERS
function updateCounters() {
    totalCount.textContent = tasks.length;

    completedCount.textContent =
        tasks.filter(task => task.completed).length;

    pendingCount.textContent =
        tasks.filter(task => !task.completed).length;
}

// FORMAT REMINDER DATE
function formatReminder(date) {
    if (!date) return "";

    return new Date(date).toLocaleString();
}

// DISPLAY TASKS
function displayTasks() {
    taskList.innerHTML = "";

    const searchText = searchInput.value.toLowerCase();
    const selectedCategory = categoryFilter.value;

    const filteredTasks = tasks.filter(task => {
        const matchesSearch = task.text.toLowerCase().includes(searchText);

        const matchesCategory =
            selectedCategory === "all" ||
            task.category === selectedCategory;

        const matchesStatus =
            currentFilter === "all" ||
            (currentFilter === "completed" && task.completed) ||
            (currentFilter === "pending" && !task.completed);

        return matchesSearch && matchesCategory && matchesStatus;
    });

    if (filteredTasks.length === 0) {
        taskList.innerHTML = "<p>No tasks found.</p>";
    }

    filteredTasks.forEach(task => {
        const taskElement = document.createElement("div");
        taskElement.className = "task-card";

        const reminderHTML = task.reminderAt
            ? `<p class="task-reminder">⏰ Reminder: ${formatReminder(task.reminderAt)}</p>`
            : "";

        taskElement.innerHTML = `
            <div class="task-info">
                <h3 class="${task.completed ? "completed" : ""}">
                    ${escapeHTML(task.text)}
                </h3>
                <p>${escapeHTML(task.category)}</p>
                ${reminderHTML}
            </div>

            <div class="task-actions">
                <button onclick="toggleComplete(${task.id})">
                    ${task.completed ? "Undo" : "Complete"}
                </button>

                <button onclick="editTask(${task.id})">Edit</button>

                <button onclick="deleteTask(${task.id})">Delete</button>
            </div>
        `;

        taskList.appendChild(taskElement);
    });

    updateCounters();
}

// SAFELY DISPLAY USER TEXT
function escapeHTML(text) {
    return String(text).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// ADD OR UPDATE TASK
taskForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const text = taskInput.value.trim();
    const category = categoryInput.value;
    const reminderAt = reminderInput.value;

    if (text === "") {
        alert("Please enter a task!");
        return;
    }

    if (reminderAt && new Date(reminderAt).getTime() <= Date.now()) {
        alert("Please choose a reminder time in the future!");
        return;
    }

    if (editingId !== null) {
        const task = tasks.find(task => task.id === editingId);

        if (task) {
            task.text = text;
            task.category = category;

            if (task.reminderAt !== reminderAt) {
                task.reminderNotified = false;
            }

            task.reminderAt = reminderAt;
        }

        editingId = null;
        submitBtn.textContent = "Add Task";
        formHeading.textContent = "Add New Task";
        cancelEdit.style.display = "none";

    } else {
        const newTask = {
            id: Date.now(),
            text: text,
            category: category,
            reminderAt: reminderAt,
            reminderNotified: false,
            completed: false
        };

        tasks.push(newTask);
    }

    saveTasks();
    displayTasks();
    taskForm.reset();
});

// EDIT TASK
function editTask(id) {
    const task = tasks.find(task => task.id === id);

    if (!task) return;

    taskInput.value = task.text;
    categoryInput.value = task.category;
    reminderInput.value = task.reminderAt || "";

    editingId = id;

    submitBtn.textContent = "Update Task";
    formHeading.textContent = "Edit Task";
    cancelEdit.style.display = "inline-block";
}

// CANCEL EDIT
cancelEdit.addEventListener("click", function() {
    taskForm.reset();

    editingId = null;
    submitBtn.textContent = "Add Task";
    formHeading.textContent = "Add New Task";
    cancelEdit.style.display = "none";
});

// DELETE TASK
function deleteTask(id) {
    if (confirm("Are you sure you want to delete this task?")) {
        tasks = tasks.filter(task => task.id !== id);

        saveTasks();
        displayTasks();
    }
}

// COMPLETE OR UNCOMPLETE TASK
function toggleComplete(id) {
    const task = tasks.find(task => task.id === id);

    if (task) {
        task.completed = !task.completed;

        saveTasks();
        displayTasks();
    }
}

// SEARCH TASKS
searchInput.addEventListener("input", displayTasks);

// CATEGORY FILTER
categoryFilter.addEventListener("change", displayTasks);

// STATUS FILTER BUTTONS
document.querySelectorAll(".filter-btn").forEach(button => {
    button.addEventListener("click", function() {
        document.querySelectorAll(".filter-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        this.classList.add("active");

        currentFilter = this.dataset.filter;

        displayTasks();
    });
});

// CHECK REMINDERS
function checkReminders() {
    let reminderFound = false;

    tasks.forEach(task => {
        if (
            task.reminderAt &&
            !task.completed &&
            !task.reminderNotified &&
            new Date(task.reminderAt).getTime() <= Date.now()
        ) {
            task.reminderNotified = true;
            reminderFound = true;

            alert(
                "⏰ TASK REMINDER!\n\nIt's time to do: " +
                task.text
            );
        }
    });

    if (reminderFound) {
        saveTasks();
        displayTasks();
    }
}

// CHECK EVERY SECOND
setInterval(checkReminders, 1000);

// SHOW TASKS WHEN PAGE OPENS
displayTasks();
checkReminders();
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./service-worker.js")
            .then(() => console.log("Rico Tasks app is ready!"))
            .catch(error => console.log("Service Worker error:", error));
    });
}
