import "./style.css";

interface Product {
  id: number;
  name: string;
  price: number;
  category: string;
  description?: string;
}

type ProductCard = Pick<Product, "id" | "name" | "price">;
type ProductCreate = Omit<Product, "id">;
type ProductPatch = Partial<Pick<Product, "name" | "price" | "description">>;
type Result<T, E = string> =
  | { ok: true; value: T }
  | { ok: false; error: E };

interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

type Category = "electronics" | "accessories" | "home";
const categoryLabels: Record<Category, string> = {
  electronics: "Электроника",
  accessories: "Аксессуары",
  home: "Для дома",
};

function first<T>(items: T[]): T | undefined {
  return items[0];
}

function getProperty<T, K extends keyof T>(object: T, key: K): T[K] {
  return object[key];
}

function makePage<T>(items: T[], page = 1, pageSize = 12): Page<T> {
  return { items, total: items.length, page, pageSize };
}

class Repository<T extends { id: number }> {
  private items: T[] = [];

  add(item: T): void {
    this.items.push(item);
  }

  getById(id: number): T | undefined {
    return this.items.find((item) => item.id === id);
  }

  getAll(): T[] {
    return [...this.items];
  }

  update(id: number, patch: Partial<Omit<T, "id">>): boolean {
    const item = this.getById(id);
    if (!item) return false;
    Object.assign(item, patch);
    return true;
  }
}

function createProduct(name: string, price: number, category: string, description?: string): Product {
  const product: Product = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    name,
    price,
    category,
  };
  if (description) product.description = description;
  return product;
}

type CreateProductArgs = Parameters<typeof createProduct>;
type CreatedProduct = ReturnType<typeof createProduct>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isProduct(value: unknown): value is Product {
  if (!isRecord(value)) return false;
  return Number.isInteger(value.id)
    && typeof value.name === "string"
    && typeof value.price === "number"
    && Number.isFinite(value.price)
    && typeof value.category === "string"
    && (value.description === undefined || typeof value.description === "string");
}

function parseProduct(value: unknown): Result<Product> {
  if (isProduct(value)) return { ok: true, value };
  return { ok: false, error: "Объект не соответствует модели Product." };
}

const repository = new Repository<Product>();
const seedProducts: Product[] = [
  { id: 1, name: "Наушники Studio", price: 8490, category: "electronics", description: "Чистый звук и мягкие амбушюры для долгой работы." },
  { id: 2, name: "Механическая клавиатура", price: 6290, category: "accessories", description: "Компактный формат и приятный тактильный отклик." },
  { id: 3, name: "Настольная лампа", price: 3790, category: "home", description: "Мягкий свет для рабочего стола и вечернего чтения." },
  { id: 4, name: "Портативная колонка", price: 5190, category: "electronics", description: "Насыщенное звучание в компактном корпусе." },
  { id: 5, name: "Коврик для мыши", price: 990, category: "accessories", description: "Текстильная поверхность и нескользящая основа." },
  { id: 6, name: "Керамическая ваза", price: 2490, category: "home", description: "Лаконичный предмет для уютного интерьера." },
];
seedProducts.forEach((product) => repository.add(product));

const grid = document.querySelector<HTMLDivElement>("#product-grid")!;
const countElement = document.querySelector<HTMLSpanElement>("#product-count")!;
const searchInput = document.querySelector<HTMLInputElement>("#search")!;
const categoryFilter = document.querySelector<HTMLSelectElement>("#category-filter")!;
const form = document.querySelector<HTMLFormElement>("#product-form")!;

function formatPrice(price: number): string {
  return new Intl.NumberFormat("ru-RU").format(price) + " ₽";
}

function render(): void {
  const query = searchInput.value.trim().toLocaleLowerCase("ru");
  const category = categoryFilter.value;
  const products = repository.getAll().filter((product) => {
    const matchesQuery = product.name.toLocaleLowerCase("ru").includes(query);
    const matchesCategory = category === "all" || product.category === category;
    return matchesQuery && matchesCategory;
  });

  const page = makePage(products);
  countElement.textContent = String(page.total);
  grid.replaceChildren();

  if (page.items.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "Ничего не найдено. Попробуйте изменить запрос.";
    grid.append(empty);
    return;
  }

  for (const product of page.items) {
    const cardData: ProductCard = {
      id: getProperty(product, "id"),
      name: getProperty(product, "name"),
      price: getProperty(product, "price"),
    };
    const card = document.createElement("article");
    card.className = "product-card";
    const top = document.createElement("div");
    top.className = "card-top";
    const categoryTag = document.createElement("span");
    categoryTag.className = "category";
    const knownCategory = product.category as Category;
    categoryTag.textContent = knownCategory in categoryLabels
      ? categoryLabels[knownCategory]
      : "Другое";
    const number = document.createElement("span");
    number.className = "product-number";
    number.textContent = "#" + cardData.id.toString().padStart(3, "0");
    top.append(categoryTag, number);

    const symbol = document.createElement("div");
    symbol.className = "product-symbol";
    symbol.textContent = product.category === "electronics" ? "⌁" : product.category === "home" ? "◌" : "✳";
    const title = document.createElement("h3");
    title.textContent = cardData.name;
    const description = document.createElement("p");
    description.className = "description";
    description.textContent = product.description ?? "Описание пока не добавлено.";
    const bottom = document.createElement("div");
    bottom.className = "card-bottom";
    const price = document.createElement("strong");
    price.textContent = formatPrice(cardData.price);
    const edit = document.createElement("button");
    edit.className = "edit-button";
    edit.type = "button";
    edit.textContent = "Снизить цену на 5% ↘";
    edit.addEventListener("click", () => {
      const patch: ProductPatch = { price: Math.max(1, Math.round(product.price * 0.95)) };
      repository.update(product.id, patch);
      render();
    });
    bottom.append(price, edit);
    card.append(top, symbol, title, description, bottom);
    grid.append(card);
  }
}

form.addEventListener("submit", (event: SubmitEvent) => {
  event.preventDefault();
  const data = new FormData(form);
  const name = String(data.get("name") ?? "").trim();
  const price = Number(data.get("price"));
  const category = String(data.get("category"));
  const description = String(data.get("description") ?? "").trim();

  if (name.length < 2 || !Number.isFinite(price) || price <= 0) return;

  const args: CreateProductArgs = [name, price, category, description || undefined];
  const created: CreatedProduct = createProduct(...args);
  const checked = parseProduct(created as unknown);
  if (!checked.ok) {
    window.alert(checked.error);
    return;
  }

  const newProduct: ProductCreate = {
    name: checked.value.name,
    price: checked.value.price,
    category: checked.value.category,
    description: checked.value.description,
  };
  repository.add({ id: checked.value.id, ...newProduct });
  form.reset();
  render();
});

const firstProduct = first(repository.getAll());
if (firstProduct) {
  console.info("Первый товар каталога:", firstProduct.name);
}
searchInput.addEventListener("input", render);
categoryFilter.addEventListener("change", render);
render();