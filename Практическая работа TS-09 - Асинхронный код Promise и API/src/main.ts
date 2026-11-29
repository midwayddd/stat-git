import "./style.css";

interface ApiTask {
  userId: number;
  id: number;
  title: string;
  completed: boolean;
}

type LoadState<T> =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: T }
  | { status: "error"; message: string };

type TaskFilter = "all" | "active" | "done";

const API_URL = "https://jsonplaceholder.typicode.com/todos?_limit=10";
const loadButton = document.querySelector<HTMLButtonElement>("#load-button")!;
const cancelButton = document.querySelector<HTMLButtonElement>("#cancel-button")!;
const filterSelect = document.querySelector<HTMLSelectElement>("#filter")!;
const statusElement = document.querySelector<HTMLParagraphElement>("#status")!;
const taskList = document.querySelector<HTMLUListElement>("#task-list")!;

let state: LoadState<ApiTask[]> = { status: "idle" };
let controller: AbortController | null = null;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isApiTask(value: unknown): value is ApiTask {
  if (!isRecord(value)) return false;
  return Number.isInteger(value.userId)
    && Number.isInteger(value.id)
    && typeof value.title === "string"
    && typeof value.completed === "boolean";
}

function parseApiTasks(value: unknown): ApiTask[] {
  if (!Array.isArray(value)) throw new Error("API вернул не массив задач.");
  const result: ApiTask[] = [];
  for (const item of value as unknown[]) {
    if (!isApiTask(item)) throw new Error("В ответе найдена задача неверного формата.");
    result.push(item);
  }
  return result;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Произошла неизвестная ошибка.";
}

async function loadTasks(signal: AbortSignal): Promise<ApiTask[]> {
  const response = await fetch(API_URL, { signal });
  if (!response.ok) throw new Error(`Ошибка HTTP: ${response.status} ${response.statusText}`);
  const raw: unknown = await response.json();
  return parseApiTasks(raw);
}

function setState(next: LoadState<ApiTask[]>): void {
  state = next;
  render();
}

function render(): void {
  taskList.replaceChildren();
  loadButton.disabled = state.status === "loading";
  cancelButton.disabled = state.status !== "loading";

  switch (state.status) {
    case "idle":
      statusElement.textContent = "Нажмите «Загрузить задачи», чтобы получить данные с API.";
      statusElement.className = "status";
      return;
    case "loading":
      statusElement.textContent = "Загружаем задачи…";
      statusElement.className = "status loading";
      return;
    case "error":
      statusElement.textContent = `Не удалось загрузить задачи: ${state.message}`;
      statusElement.className = "status error";
      return;
    case "success": {
      const tasks = state.data;
      if (tasks.length === 0) {
        statusElement.textContent = "API вернул пустой список.";
        statusElement.className = "status";
        return;
      }
      const filter = filterSelect.value as TaskFilter;
      const visibleTasks = tasks.filter((task) => {
        if (filter === "active") return !task.completed;
        if (filter === "done") return task.completed;
        return true;
      });
      statusElement.textContent = `Загружено задач: ${tasks.length}. Сейчас показано: ${visibleTasks.length}.`;
      statusElement.className = "status success";
      for (const task of visibleTasks) {
        const item = document.createElement("li");
        item.className = task.completed ? "task completed" : "task";
        const marker = document.createElement("span");
        marker.className = "marker";
        marker.textContent = task.completed ? "✓" : "○";
        const content = document.createElement("div");
        content.className = "task-content";
        const title = document.createElement("p");
        title.className = "task-title";
        title.textContent = task.title;
        const meta = document.createElement("span");
        meta.className = "task-meta";
        meta.textContent = `Задача #${task.id} · Пользователь #${task.userId}`;
        content.append(title, meta);
        item.append(marker, content);
        taskList.append(item);
      }
    }
  }
}

async function handleLoad(): Promise<void> {
  controller?.abort();
  controller = new AbortController();
  setState({ status: "loading" });
  try {
    const tasks = await loadTasks(controller.signal);
    setState({ status: "success", data: tasks });
  } catch (error: unknown) {
    if (error instanceof Error && error.name === "AbortError") {
      setState({ status: "idle" });
      statusElement.textContent = "Загрузка отменена.";
      return;
    }
    setState({ status: "error", message: getErrorMessage(error) });
  } finally {
    controller = null;
    cancelButton.disabled = true;
    loadButton.disabled = false;
  }
}

loadButton.addEventListener("click", () => void handleLoad());
cancelButton.addEventListener("click", () => controller?.abort());
filterSelect.addEventListener("change", render);
render();