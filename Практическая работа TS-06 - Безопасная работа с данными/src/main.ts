import "./style.css";

interface Product {
  id: number;
  name: string;
  price: number;
  available: boolean;
  category?: string;
}

interface StoredCatalog {
  version: 1;
  products: Product[];
}

const STORAGE_KEY = "ts06-safe-product-catalog";
const textarea = document.querySelector<HTMLTextAreaElement>("#json-input");
const importButton = document.querySelector<HTMLButtonElement>("#import-button");
const sampleButton = document.querySelector<HTMLButtonElement>("#sample-button");
const resetButton = document.querySelector<HTMLButtonElement>("#reset-button");
const statusElement = document.querySelector<HTMLParagraphElement>("#status");
const productsElement = document.querySelector<HTMLDivElement>("#products");
const emptyElement = document.querySelector<HTMLParagraphElement>("#empty");
const counterElement = document.querySelector<HTMLSpanElement>("#counter");

if (!textarea || !importButton || !sampleButton || !resetButton ||
    !statusElement || !productsElement || !emptyElement || !counterElement) {
  throw new Error("Не удалось найти необходимые элементы страницы.");
}

let products: Product[] = [];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isProduct(value: unknown): value is Product {
  if (!isRecord(value)) return false;
  return Number.isInteger(value.id) && Number(value.id) > 0 &&
    typeof value.name === "string" && value.name.trim().length > 0 &&
    typeof value.price === "number" && Number.isFinite(value.price) && value.price >= 0 &&
    typeof value.available === "boolean" &&
    (value.category === undefined || typeof value.category === "string");
}

function validateProductArray(value: unknown): { valid: Product[]; errors: string[] } {
  if (!Array.isArray(value)) {
    return { valid: [], errors: ["Корневое значение JSON должно быть массивом."] };
  }

  const valid: Product[] = [];
  const errors: string[] = [];
  const ids = new Set<number>();

  value.forEach((item: unknown, index: number) => {
    if (!isProduct(item)) {
      errors.push(`Запись №${index + 1}: неверная структура или значения полей.`);
      return;
    }
    if (ids.has(item.id)) {
      errors.push(`Запись №${index + 1}: повторяется id ${item.id}.`);
      return;
    }
    ids.add(item.id);
    valid.push({ ...item, name: item.name.trim(), ...(item.category === undefined ? {} : { category: item.category.trim() }) });
  });

  return { valid, errors };
}

function showStatus(message: string, kind: "success" | "error" | "info" = "info"): void {
  statusElement.textContent = message;
  statusElement.className = `status ${kind}`;
}

function render(): void {
  productsElement.replaceChildren();
  emptyElement.hidden = products.length > 0;
  counterElement.textContent = `${products.length} товаров`;

  for (const product of products) {
    const card = document.createElement("article");
    card.className = "product";
    const title = document.createElement("h3");
    title.textContent = product.name;
    const price = document.createElement("p");
    price.textContent = `Цена: ${product.price.toLocaleString("ru-RU")} ₽`;
    const availability = document.createElement("p");
    availability.textContent = product.available ? "В наличии" : "Нет в наличии";
    const category = document.createElement("span");
    category.className = "tag";
    category.textContent = product.category || "Без категории";
    card.append(title, price, availability, category);
    productsElement.append(card);
  }
}

function saveProducts(): boolean {
  try {
    const stored: StoredCatalog = { version: 1, products };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    return true;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "неизвестная ошибка";
    showStatus(`Не удалось сохранить каталог: ${message}`, "error");
    return false;
  }
}

function loadProducts(): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      products = [];
      render();
      return;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.version !== 1) {
      throw new Error("Неизвестная версия или формат сохранённого каталога.");
    }
    const result = validateProductArray(parsed.products);
    if (result.errors.length > 0) {
      throw new Error(result.errors.join(" "));
    }
    products = result.valid;
    render();
    showStatus("Сохранённый каталог восстановлен и повторно проверен.", "success");
  } catch (error: unknown) {
    products = [];
    render();
    const message = error instanceof Error ? error.message : "неизвестная ошибка";
    showStatus(`Сохранённые данные повреждены. Каталог открыт пустым: ${message}`, "error");
  }
}

importButton.addEventListener("click", () => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(textarea.value) as unknown;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "неизвестная ошибка JSON";
    showStatus(`Ошибка синтаксиса JSON: ${message}`, "error");
    return;
  }

  const result = validateProductArray(parsed);
  if (result.errors.length > 0) {
    showStatus(`Импорт отклонён. ${result.errors.join(" ")}`, "error");
    return;
  }

  const previous = products;
  products = result.valid;
  if (!saveProducts()) {
    products = previous;
    render();
    return;
  }
  render();
  showStatus(`Успешно импортировано товаров: ${products.length}.`, "success");
});

sampleButton.addEventListener("click", () => {
  textarea.value = JSON.stringify([
    { id: 1, name: "Клавиатура", price: 4500, available: true, category: "Периферия" },
    { id: 2, name: "Монитор", price: 18000, available: true, category: "Комплектующие" },
    { id: 3, name: "Коврик", price: 900, available: false }
  ], null, 2);
  showStatus("Пример JSON вставлен. Нажмите «Проверить и импортировать».");
});

resetButton.addEventListener("click", () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
    products = [];
    render();
    showStatus("Сохранение удалено, каталог очищен.", "success");
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "неизвестная ошибка";
    showStatus(`Не удалось очистить хранилище: ${message}`, "error");
  }
});

loadProducts();
