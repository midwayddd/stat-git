import "./style.css";

interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  quantity: number;
  featured: boolean;
}

const form = document.querySelector<HTMLFormElement>("#product-form");
const nameInput = document.querySelector<HTMLInputElement>("#name");
const categoryInput = document.querySelector<HTMLSelectElement>("#category");
const priceInput = document.querySelector<HTMLInputElement>("#price");
const quantityInput = document.querySelector<HTMLInputElement>("#quantity");
const featuredInput = document.querySelector<HTMLInputElement>("#featured");
const submitButton = document.querySelector<HTMLButtonElement>("#submit-button");
const cancelEditButton = document.querySelector<HTMLButtonElement>("#cancel-edit");
const formHeading = document.querySelector<HTMLHeadingElement>("#form-heading");
const errorElement = document.querySelector<HTMLParagraphElement>("#form-error");
const productList = document.querySelector<HTMLUListElement>("#product-list");
const categoryFilter = document.querySelector<HTMLSelectElement>("#category-filter");
const productCount = document.querySelector<HTMLSpanElement>("#product-count");
const summaryCount = document.querySelector<HTMLElement>("#summary-count");
const totalPrice = document.querySelector<HTMLElement>("#total-price");

if (
  form === null || nameInput === null || categoryInput === null
  || priceInput === null || quantityInput === null || featuredInput === null
  || submitButton === null || cancelEditButton === null || formHeading === null
  || errorElement === null || productList === null || categoryFilter === null
  || productCount === null || summaryCount === null || totalPrice === null
) {
  document.body.textContent = "Не удалось запустить приложение: в HTML отсутствует обязательный элемент.";
} else {
  let products: Product[] = [];
  let editingId: number | null = null;

  const categoryNames: Record<string, string> = {
    electronics: "Электроника",
    accessories: "Аксессуары",
    home: "Для дома",
    other: "Другое",
  };

  function showError(message: string): void {
    errorElement.textContent = message;
  }

  function clearError(): void {
    showError("");
  }

  function formatPrice(value: number): string {
    return new Intl.NumberFormat("ru-RU", {
      style: "currency",
      currency: "RUB",
      maximumFractionDigits: 2,
    }).format(value);
  }

  function updateSubmitState(): void {
    const nameIsValid = nameInput.value.trim().length > 0;
    const price = priceInput.valueAsNumber;
    const quantity = quantityInput.valueAsNumber;
    submitButton.disabled = !nameIsValid
      || !Number.isFinite(price) || price <= 0
      || !Number.isInteger(quantity) || quantity <= 0;
  }

  function resetForm(): void {
    form.reset();
    editingId = null;
    formHeading.textContent = "Добавить товар";
    submitButton.textContent = "Добавить товар ↗";
    cancelEditButton.hidden = true;
    clearError();
    updateSubmitState();
  }

  function render(): void {
    productList.replaceChildren();
    const selectedCategory = categoryFilter.value;
    const visibleProducts = products.filter((product) =>
      selectedCategory === "all" || product.category === selectedCategory
    );

    for (const product of visibleProducts) {
      const item = document.createElement("li");
      item.className = product.featured ? "product-item featured" : "product-item";

      const info = document.createElement("div");
      info.className = "product-info";
      const titleLine = document.createElement("div");
      titleLine.className = "title-line";
      const title = document.createElement("h3");
      title.textContent = product.name;
      titleLine.append(title);

      if (product.featured) {
        const badge = document.createElement("span");
        badge.className = "featured-badge";
        badge.textContent = "Рекомендуем";
        titleLine.append(badge);
      }

      const details = document.createElement("p");
      details.className = "product-details";
      details.textContent = `${categoryNames[product.category] ?? "Другое"} · ${product.quantity} шт. × ${formatPrice(product.price)}`;
      info.append(titleLine, details);

      const amount = document.createElement("strong");
      amount.className = "item-total";
      amount.textContent = formatPrice(product.price * product.quantity);

      const actions = document.createElement("div");
      actions.className = "item-actions";
      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.className = "action-button";
      editButton.dataset.action = "edit";
      editButton.dataset.productId = String(product.id);
      editButton.textContent = "Изменить";
      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "action-button delete";
      deleteButton.dataset.action = "delete";
      deleteButton.dataset.productId = String(product.id);
      deleteButton.textContent = "Удалить";
      actions.append(editButton, deleteButton);

      item.append(info, amount, actions);
      productList.append(item);
    }

    if (visibleProducts.length === 0) {
      const empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent = products.length === 0
        ? "Пока нет товаров. Добавьте первую позицию с помощью формы выше."
        : "В выбранной категории пока нет товаров.";
      productList.append(empty);
    }

    productCount.textContent = String(products.length);
    summaryCount.textContent = String(products.reduce((sum, product) => sum + product.quantity, 0));
    const total = products.reduce((sum, product) => sum + product.price * product.quantity, 0);
    totalPrice.textContent = formatPrice(total);
  }

  form.addEventListener("submit", (event: SubmitEvent) => {
    event.preventDefault();
    clearError();

    const name = nameInput.value.trim();
    const price = priceInput.valueAsNumber;
    const quantity = quantityInput.valueAsNumber;
    const category = categoryInput.value;

    if (name.length === 0) {
      showError("Введите название товара.");
      nameInput.focus();
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      showError("Цена должна быть конечным положительным числом.");
      priceInput.focus();
      return;
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      showError("Количество должно быть положительным целым числом.");
      quantityInput.focus();
      return;
    }

    const productData = {
      name,
      category,
      price,
      quantity,
      featured: featuredInput.checked,
    };

    if (editingId !== null) {
      products = products.map((product) =>
        product.id === editingId ? { ...product, ...productData } : product
      );
    } else {
      const newProduct: Product = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        ...productData,
      };
      products.push(newProduct);
    }

    resetForm();
    render();
  });

  productList.addEventListener("click", (event: MouseEvent) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>("button[data-action][data-product-id]");
    if (!button || !productList.contains(button)) return;

    const rawId = button.dataset.productId;
    if (rawId === undefined || rawId.trim() === "") return;
    const id = Number(rawId);
    if (!Number.isInteger(id)) return;

    const action = button.dataset.action;
    if (action === "delete") {
      products = products.filter((product) => product.id !== id);
      if (editingId === id) resetForm();
      render();
      return;
    }

    if (action === "edit") {
      const product = products.find((item) => item.id === id);
      if (!product) return;
      editingId = product.id;
      nameInput.value = product.name;
      categoryInput.value = product.category;
      priceInput.value = String(product.price);
      quantityInput.value = String(product.quantity);
      featuredInput.checked = product.featured;
      formHeading.textContent = "Редактировать товар";
      submitButton.textContent = "Сохранить изменения ↗";
      cancelEditButton.hidden = false;
      clearError();
      updateSubmitState();
      nameInput.focus();
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  cancelEditButton.addEventListener("click", resetForm);
  categoryFilter.addEventListener("change", render);
  form.addEventListener("input", updateSubmitState);
  updateSubmitState();
  render();
}
