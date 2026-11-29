interface Product {
  readonly id: number;
  name: string;
  price: number;
  stock: number;
  category?: string;
}

interface ProductCatalogContract {
  getAll(): Product[];
  getById(id: number): Product | undefined;
  add(product: Product): boolean;
  updatePrice(id: number, price: number): boolean;
  remove(id: number): boolean;
}

interface Logger {
  log(message: string): void;
}

class ConsoleLogger implements Logger {
  log(message: string): void {
    console.log(`[CATALOG] ${message}`);
  }
}

class ProductCatalog implements ProductCatalogContract {
  private products: Product[];

  constructor(
    initialProducts: Product[] = [],
    private readonly logger: Logger = new ConsoleLogger()
  ) {
    this.products = [];
    for (const product of initialProducts) {
      if (this.isValidProduct(product) && !this.products.some((item) => item.id === product.id)) {
        this.products.push({ ...product, name: product.name.trim() });
      }
    }
  }

  static isValidPrice(price: number): boolean {
    return Number.isFinite(price) && price >= 0;
  }

  private isValidProduct(product: Product): boolean {
    return Number.isInteger(product.id) && product.id > 0 &&
      typeof product.name === "string" && product.name.trim().length > 0 &&
      ProductCatalog.isValidPrice(product.price) &&
      Number.isInteger(product.stock) && product.stock >= 0 &&
      (product.category === undefined || typeof product.category === "string");
  }

  getAll(): Product[] {
    return this.products.map((product) => ({ ...product }));
  }

  getById(id: number): Product | undefined {
    const product = this.products.find((item) => item.id === id);
    return product ? { ...product } : undefined;
  }

  add(product: Product): boolean {
    if (!this.isValidProduct(product) || this.products.some((item) => item.id === product.id)) {
      this.logger.log(`Товар не добавлен: некорректные данные или id ${product.id} уже занят.`);
      return false;
    }
    this.products.push({ ...product, name: product.name.trim() });
    this.logger.log(`Добавлен товар «${product.name.trim()}» (id: ${product.id}).`);
    return true;
  }

  updatePrice(id: number, price: number): boolean {
    const product = this.products.find((item) => item.id === id);
    if (!product || !ProductCatalog.isValidPrice(price)) {
      this.logger.log(`Цена товара id ${id} не изменена.`);
      return false;
    }
    product.price = price;
    this.logger.log(`Обновлена цена товара id ${id}: ${price}.`);
    return true;
  }

  remove(id: number): boolean {
    const index = this.products.findIndex((item) => item.id === id);
    if (index < 0) return false;
    const [removed] = this.products.splice(index, 1);
    this.logger.log(`Удалён товар «${removed.name}» (id: ${id}).`);
    return true;
  }

  getDisplayPrice(id: number): number | undefined {
    return this.getById(id)?.price;
  }
}

class DiscountedProductCatalog extends ProductCatalog {
  constructor(
    initialProducts: Product[] = [],
    private readonly discountPercent = 10,
    logger: Logger = new ConsoleLogger()
  ) {
    super(initialProducts, logger);
    if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
      throw new RangeError("Скидка должна быть в диапазоне от 0 до 100 процентов.");
    }
  }

  override getDisplayPrice(id: number): number | undefined {
    const price = super.getDisplayPrice(id);
    return price === undefined ? undefined : Number((price * (1 - this.discountPercent / 100)).toFixed(2));
  }
}

abstract class CatalogExporter {
  constructor(protected readonly catalog: ProductCatalogContract) {}
  abstract export(): string;
}

class JsonCatalogExporter extends CatalogExporter {
  override export(): string {
    return JSON.stringify(this.catalog.getAll(), null, 2);
  }
}

const initialProducts: Product[] = [
  { id: 1, name: "Keyboard", price: 4500, stock: 12, category: "Периферия" },
  { id: 2, name: "Monitor", price: 18000, stock: 5, category: "Комплектующие" }
];

const logger = new ConsoleLogger();
const catalog = new ProductCatalog(initialProducts, logger);

console.log("=== Проверка каталога ===");
console.log("Начальные товары:", catalog.getAll());
console.log("Добавление нового:", catalog.add({ id: 3, name: "Mouse", price: 1200, stock: 20 }));
console.log("Повтор id:", catalog.add({ id: 3, name: "Duplicate", price: 100, stock: 1 }));
console.log("Пустое название:", catalog.add({ id: 4, name: "   ", price: 100, stock: 1 }));
console.log("Поиск id 2:", catalog.getById(2));
console.log("Поиск id 99:", catalog.getById(99));
console.log("Изменение цены:", catalog.updatePrice(1, 4200));
console.log("Отрицательная цена:", catalog.updatePrice(1, -10));
console.log("NaN:", catalog.updatePrice(1, Number.NaN));
console.log("Удаление id 3:", catalog.remove(3));
console.log("Удаление отсутствующего id:", catalog.remove(99));
console.log("Корректная цена:", ProductCatalog.isValidPrice(1500));
console.log("Некорректная цена:", ProductCatalog.isValidPrice(Number.POSITIVE_INFINITY));

const discounted = new DiscountedProductCatalog(initialProducts, 15, logger);
console.log("Цена со скидкой:", discounted.getDisplayPrice(1));
console.log("Цена отсутствующего товара:", discounted.getDisplayPrice(99));

const exporter = new JsonCatalogExporter(catalog);
console.log("\n=== Экспорт JSON ===");
console.log(exporter.export());

// Проверка изоляции ссылок: изменение копии не меняет внутренний каталог.
const externalCopy = catalog.getAll();
externalCopy[0].name = "Изменено снаружи";
console.log("Внутреннее имя после изменения копии:", catalog.getById(1)?.name);
