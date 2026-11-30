const API_URL = (window.APP_CONFIG?.API_URL || "").replace(/\/$/, "");

const taskForm = document.getElementById("taskForm");
const taskIdInput = document.getElementById("taskId");
const titleInput = document.getElementById("title");
const descriptionInput = document.getElementById("description");
const taskList = document.getElementById("taskList");
const feedback = document.getElementById("feedback");
const filterSelect = document.getElementById("filter");
const apiStatus = document.getElementById("apiStatus");

let tasks = [];

// Realiza as requisições para o backend.
async function apiRequest(path, options = {}) {

    if (!API_URL || API_URL.includes("COLOQUE_A_URL")) {
        throw new Error("Configure a URL do backend no config.js.");
    }

    const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {})
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || "Erro na operação.");
    }

    return data;
}

// Exibe mensagens para o usuário.
function showMessage(message, isError = false) {

    feedback.textContent = message;

    feedback.style.color = isError
        ? "#ff7d91"
        : "#c0adff";
}

// Atualiza os contadores.
function updateCounters() {

    document.getElementById("totalCount").textContent =
        tasks.length;

    document.getElementById("pendingCount").textContent =
        tasks.filter(task => !task.completed).length;

    document.getElementById("completedCount").textContent =
        tasks.filter(task => task.completed).length;
}

// Mostra as tarefas na tela.
function renderTasks() {

    updateCounters();

    const filter = filterSelect.value;

    const visibleTasks = tasks.filter(task => {

        if (filter === "pending") {
            return !task.completed;
        }

        if (filter === "completed") {
            return task.completed;
        }

        return true;
    });

    taskList.replaceChildren();

    if (visibleTasks.length === 0) {

        const empty = document.createElement("div");

        empty.className = "empty-state";

        empty.textContent = tasks.length
            ? "Nenhuma tarefa encontrada neste filtro."
            : "Você ainda não possui tarefas.";

        taskList.appendChild(empty);

        return;
    }

    visibleTasks.forEach(task => {

        const card = document.createElement("article");

        card.className = `task-card${task.completed ? " done" : ""}`;

        const check = document.createElement("input");

        check.type = "checkbox";
        check.className = "task-check";
        check.checked = Boolean(task.completed);

        check.addEventListener("change", () => {
            toggleTask(task);
        });

        const content = document.createElement("div");

        content.className = "task-content";

        const title = document.createElement("div");

        title.className = "task-title";
        title.textContent = task.title;

        content.appendChild(title);

        if (task.description) {

            const description = document.createElement("p");

            description.className = "task-description";
            description.textContent = task.description;

            content.appendChild(description);
        }

        const date = document.createElement("div");

        date.className = "task-date";

        date.textContent =
            "Criada em " +
            new Date(task.created_at).toLocaleString("pt-BR");

        content.appendChild(date);

        const actions = document.createElement("div");

        actions.className = "task-actions";

        const edit = document.createElement("button");

        edit.className = "icon-button";
        edit.type = "button";
        edit.textContent = "Editar";

        edit.addEventListener("click", () => {
            startEditing(task);
        });

        const remove = document.createElement("button");

        remove.className = "icon-button delete";
        remove.type = "button";
        remove.textContent = "Excluir";

        remove.addEventListener("click", () => {
            deleteTask(task.id);
        });

        actions.append(edit, remove);

        card.append(check, content, actions);

        taskList.appendChild(card);
    });
}

// READ: busca todas as tarefas no backend.
async function loadTasks() {

    try {

        tasks = await apiRequest("/api/tasks");

        apiStatus.textContent = "API conectada";

        renderTasks();

    } catch (error) {

        apiStatus.textContent = "API desconectada";

        taskList.textContent = error.message;

        showMessage(error.message, true);
    }
}

// CREATE e UPDATE: envia o formulário.
taskForm.addEventListener("submit", async event => {

    event.preventDefault();

    const id = taskIdInput.value;

    const payload = {
        title: titleInput.value.trim(),
        description: descriptionInput.value.trim()
    };

    if (!payload.title) {
        return showMessage("Informe o título.", true);
    }

    try {

        if (id) {

            await apiRequest(`/api/tasks/${id}`, {
                method: "PATCH",
                body: JSON.stringify(payload)
            });

            showMessage("Tarefa atualizada!");

        } else {

            await apiRequest("/api/tasks", {
                method: "POST",
                body: JSON.stringify(payload)
            });

            showMessage("Tarefa cadastrada!");
        }

        resetForm();

        await loadTasks();

    } catch (error) {

        showMessage(error.message, true);
    }
});

// Prepara os campos para edição.
function startEditing(task) {

    taskIdInput.value = task.id;

    titleInput.value = task.title;

    descriptionInput.value = task.description || "";

    document.getElementById("formHeading").textContent =
        "Editar tarefa";

    document.getElementById("saveButton").textContent =
        "Salvar alterações";

    document.getElementById("cancelEdit").classList.remove("hidden");

    titleInput.focus();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

// Limpa o formulário.
function resetForm() {

    taskForm.reset();

    taskIdInput.value = "";

    document.getElementById("formHeading").textContent =
        "Adicionar tarefa";

    document.getElementById("saveButton").textContent =
        "Adicionar tarefa";

    document.getElementById("cancelEdit").classList.add("hidden");
}

// Cancela a edição.
document.getElementById("cancelEdit").addEventListener("click", resetForm);

// UPDATE: altera o estado de conclusão.
async function toggleTask(task) {

    try {

        await apiRequest(`/api/tasks/${task.id}`, {
            method: "PATCH",
            body: JSON.stringify({
                completed: !task.completed
            })
        });

        await loadTasks();

    } catch (error) {

        showMessage(error.message, true);

        await loadTasks();
    }
}

// DELETE: exclui uma tarefa.
async function deleteTask(id) {

    const confirmation = confirm(
        "Tem certeza de que deseja excluir esta tarefa?"
    );

    if (!confirmation) return;

    try {

        await apiRequest(`/api/tasks/${id}`, {
            method: "DELETE"
        });

        showMessage("Tarefa excluída!");

        await loadTasks();

    } catch (error) {

        showMessage(error.message, true);
    }
}

// Atualiza a listagem ao mudar o filtro.
filterSelect.addEventListener("change", renderTasks);

// Inicializa o sistema.
loadTasks();