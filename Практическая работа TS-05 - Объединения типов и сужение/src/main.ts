interface Product {
  id: number;
  title: string;
  price: number;
}

type CatalogState =
  | { status: "idle" }
  | { status: "loading"; startedAt: number }
  | { status: "success"; products: Product[]; loadedAt: number }
  | { status: "empty"; loadedAt: number }
  | { status: "error"; message: string; retryable: boolean };

function assertNever(value: never): never {
  throw new Error(`Необработанный вариант состояния: ${JSON.stringify(value)}`);
}

function getStateMessage(state: CatalogState): string {
  switch (state.status) {
    case "idle":
      return "Каталог ожидает запуска.";
    case "loading":
      return `Загрузка началась: ${new Date(state.startedAt).toLocaleTimeString("ru-RU")}.`;
    case "success": {
      const total = state.products.reduce((sum, product) => sum + product.price, 0);
      return `Загружено товаров: ${state.products.length}. Общая стоимость: ${total.toFixed(2)}.`;
    }
    case "empty":
      return `Загрузка завершена: каталог пуст (${new Date(state.loadedAt).toLocaleTimeString("ru-RU")}).`;
    case "error":
      return `Ошибка: ${state.message}. Повтор: ${state.retryable ? "доступен" : "недоступен"}.`;
    default:
      return assertNever(state);
  }
}

function formatValue(value: string | number): string {
  if (typeof value === "string") return `Строка: ${value.trim().toUpperCase()}`;
  return `Число: ${value.toFixed(2)}`;
}

interface Book { title: string; pages: number }
interface VideoCourse { title: string; durationMinutes: number }
type LearningMaterial = Book | VideoCourse;

function describeMaterial(item: LearningMaterial): string {
  if ("pages" in item) return `Книга «${item.title}», страниц: ${item.pages}`;
  return `Видеокурс «${item.title}», минут: ${item.durationMinutes}`;
}

type IdentifiedProduct = Product & { sku: string };
function describeIdentifiedProduct(product: IdentifiedProduct): string {
  return `${product.sku}: ${product.title} — ${product.price.toFixed(2)}`;
}

function isProduct(value: unknown): value is Product {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return Number.isInteger(record.id) &&
    typeof record.title === "string" &&
    record.title.trim().length > 0 &&
    typeof record.price === "number" &&
    Number.isFinite(record.price) &&
    record.price >= 0;
}

const products: Product[] = [
  { id: 1, title: "Keyboard", price: 4500 },
  { id: 2, title: "Mouse", price: 1200 }
];

const states: CatalogState[] = [
  { status: "idle" },
  { status: "loading", startedAt: Date.now() },
  { status: "success", products, loadedAt: Date.now() },
  { status: "empty", loadedAt: Date.now() },
  { status: "error", message: "Сервер временно недоступен", retryable: true }
];

console.log("=== Состояния каталога ===");
states.forEach((state) => console.log(getStateMessage(state)));
console.log("\n=== Сужение примитивного объединения ===");
console.log(formatValue("  hello typescript  "));
console.log(formatValue(1250));
console.log("\n=== Сужение объектного объединения через in ===");
console.log(describeMaterial({ title: "TypeScript", pages: 320 }));
console.log(describeMaterial({ title: "Основы ООП", durationMinutes: 95 }));
console.log("\n=== Пересечение типов ===");
console.log(describeIdentifiedProduct({ id: 3, title: "Monitor", price: 18000, sku: "MON-003" }));
console.log("\n=== Пользовательский предикат ===");
console.log("Корректный объект:", isProduct({ id: 4, title: "Webcam", price: 3500 }));
console.log("Некорректный объект:", isProduct({ id: "4", title: "", price: -1 }));
