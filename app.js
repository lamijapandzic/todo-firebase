const app = firebase.initializeApp(firebaseConfig);
const database = firebase.database();

const taskInput = document.getElementById('task-input');
const addTaskBtn = document.getElementById('add-task-btn');
const tasksList = document.getElementById('tasks-list');
const emptyState = document.getElementById('empty-state');
const filterBtns = document.querySelectorAll('.filter-btn');

const totalCount = document.getElementById('total-count');
const activeCount = document.getElementById('active-count');
const completedCount = document.getElementById('completed-count');

let currentFilter = 'all';

addTaskBtn.addEventListener('click', addTask);
taskInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        addTask();
    }
});

function addTask() {
    const taskText = taskInput.value.trim();
    if (!taskText) {
        return;
    }

    const tasksRef = database.ref('tasks');
    const newTaskRef = tasksRef.push();
    
    newTaskRef.set({
        text: taskText,
        completed: false,
        createdAt: new Date().toISOString()
    });

    taskInput.value = '';
}

function loadTasks() {
    const tasksRef = database.ref('tasks');
    
    tasksRef.on('value', (snapshot) => {
        tasksList.innerHTML = '';
        const tasks = snapshot.val();
        
        if (!tasks) {
            emptyState.classList.remove('hidden');
            updateStats();
            return;
        }

        emptyState.classList.add('hidden');
        
        const tasksArray = Object.entries(tasks);
        let filteredTasks = tasksArray;

        if (currentFilter === 'active') {
            filteredTasks = tasksArray.filter(([_, task]) => !task.completed);
        } else if (currentFilter === 'completed') {
            filteredTasks = tasksArray.filter(([_, task]) => task.completed);
        }

        filteredTasks.sort((a, b) => {
            return new Date(b[1].createdAt) - new Date(a[1].createdAt);
        });

        filteredTasks.forEach(([taskId, task]) => {
            createTaskElement(taskId, task);
        });

        updateStats(tasks);
    });
}

function createTaskElement(taskId, task) {
    const li = document.createElement('li');
    li.className = `task-item ${task.completed ? 'completed' : ''}`;
    li.dataset.taskId = taskId;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.completed;
    checkbox.addEventListener('change', () => toggleTask(taskId, !task.completed));

    const taskText = document.createElement('span');
    taskText.className = 'task-text';
    taskText.textContent = task.text;

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn btn-delete';
    deleteBtn.textContent = 'Obriši';
    deleteBtn.addEventListener('click', () => deleteTask(taskId));

    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'task-actions';
    actionsDiv.appendChild(deleteBtn);

    li.appendChild(checkbox);
    li.appendChild(taskText);
    li.appendChild(actionsDiv);

    tasksList.appendChild(li);
}

function toggleTask(taskId, completed) {
    const taskRef = database.ref(`tasks/${taskId}`);
    taskRef.update({ completed });
}

function deleteTask(taskId) {
    if (!confirm('Da li ste sigurni da želite obrisati ovaj zadatak?')) {
        return;
    }

    const taskRef = database.ref(`tasks/${taskId}`);
    taskRef.remove();
}

filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        loadTasks();
    });
});

function updateStats(tasks = {}) {
    const tasksArray = Object.values(tasks || {});
    const total = tasksArray.length;
    const completed = tasksArray.filter(task => task.completed).length;
    const active = total - completed;

    totalCount.textContent = total;
    activeCount.textContent = active;
    completedCount.textContent = completed;
}

loadTasks();
