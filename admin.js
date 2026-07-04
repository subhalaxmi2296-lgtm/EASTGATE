const api = window.EastgateStore;

const els = {
  adminMetrics: document.getElementById("adminMetrics"),
  lowStockDetails: document.getElementById("lowStockDetails"),
  inventoryTable: document.getElementById("inventoryTable"),
  ordersTable: document.getElementById("ordersTable"),
  orderHistoryTable: document.getElementById("orderHistoryTable"),
  dashboardCharts: document.getElementById("statusChart"),
  categoryChart: document.getElementById("categoryChart"),
  recentChart: document.getElementById("recentChart"),
  categoriesTable: document.getElementById("categoriesTable"),
  customersTable: document.getElementById("customersTable"),
  cartTable: document.getElementById("cartTable"),
  wishlistTable: document.getElementById("wishlistTable"),
  adminLoginForm: document.getElementById("adminLoginForm"),
  adminEmail: document.getElementById("adminEmail"),
  adminPassword: document.getElementById("adminPassword"),
  adminAuthStatus: document.getElementById("adminAuthStatus"),
  categoryForm: document.getElementById("categoryForm"),
  categoryFormState: document.getElementById("categoryFormState"),
  categoryName: document.getElementById("categoryName"),
  categoryDescription: document.getElementById("categoryDescription"),
  categorySortOrder: document.getElementById("categorySortOrder"),
  categoryActive: document.getElementById("categoryActive"),
  deleteCategoryButton: document.getElementById("deleteCategoryButton"),
  productForm: document.getElementById("productForm"),
  productSelect: document.getElementById("productSelect"),
  productCategory: document.getElementById("productCategory"),
  productName: document.getElementById("productName"),
  productBrand: document.getElementById("productBrand"),
  productSubcategory: document.getElementById("productSubcategory"),
  productPrice: document.getElementById("productPrice"),
  productStock: document.getElementById("productStock"),
  productBadge: document.getElementById("productBadge"),
  productImageUrl: document.getElementById("productImageUrl"),
  productImageFile: document.getElementById("productImageFile"),
  productDescription: document.getElementById("productDescription"),
  productSpecs: document.getElementById("productSpecs"),
  productActive: document.getElementById("productActive"),
  productFeatured: document.getElementById("productFeatured"),
  deleteProductButton: document.getElementById("deleteProductButton"),
  orderDetailsModal: document.getElementById("orderDetailsModal"),
  orderDetailsContainer: document.getElementById("orderDetailsContainer"),
  closeOrderDetailsModal: document.getElementById("closeOrderDetailsModal"),
  closeOrderDetailsButton: document.getElementById("closeOrderDetailsButton"),
  printOrderDetailsButton: document.getElementById("printOrderDetailsButton"),
  modalOverlay: document.getElementById("modalOverlay"),
  storefrontForm: document.getElementById("storefrontForm"),
  storefrontHeroEyebrow: document.getElementById("storefrontHeroEyebrow"),
  storefrontHeroTitle: document.getElementById("storefrontHeroTitle"),
  storefrontHeroDescription: document.getElementById("storefrontHeroDescription"),
  storefrontBrandLead: document.getElementById("storefrontBrandLead"),
  storefrontBrandOne: document.getElementById("storefrontBrandOne"),
  storefrontBrandTwo: document.getElementById("storefrontBrandTwo"),
  storefrontAboutTitle: document.getElementById("storefrontAboutTitle"),
  storefrontVision: document.getElementById("storefrontVision"),
  storefrontMission: document.getElementById("storefrontMission"),
};

let store = api.getStore();
let adminAuthed = false;
let editingCategoryId = null;
let editingProductId = null;

if (!api.getAdminAuth()?.authed) {
  window.location.href = "./admin-login.html";
} else {
  adminAuthed = true;
}

function formatPrice(value) {
  return api.formatPrice(value);
}

function persistStore() {
  api.saveStore(store);
}

function showOrderDetailsModal(orderId) {
  const orders = store.orders || [];
  const order = orders.find(o => o.id === orderId);
  
  if (!order) {
    els.orderDetailsContainer.innerHTML = '<div class="empty-state">Order not found.</div>';
    els.orderDetailsModal.style.display = 'flex';
    return;
  }
  
  const html = `
    <div class="stack">
      <div class="section-heading compact">
        <p class="eyebrow">Order</p>
        <h3>${order.id} — ${order.status}</h3>
        <p class="muted">Receipt ${order.receiptNo} · Tracking ${order.trackingNo}</p>
      </div>
      <div class="panel-card">
        <div><strong>Customer</strong></div>
        <div>${order.customerName} &middot; ${order.phone} &middot; ${order.email}</div>
        <div style="padding-top:12px"><strong>Shipping address</strong></div>
        <div>${order.address}</div>
        <div style="padding-top:12px"><strong>Payment</strong></div>
        <div>${order.paymentMethod} · ${order.paymentStatus}</div>
        <div style="padding-top:12px"><strong>Items</strong></div>
        <div class="stack">
          ${order.items
            .map(
              (it) => `
              <div class="table-row">
                <div>${it.name} x ${it.qty}</div>
                <div>${api.formatPrice(it.price * it.qty)}</div>
              </div>
            `
            )
            .join('')}
        </div>
        <div class="receipt-row"><span>Subtotal</span><strong>${api.formatPrice(order.subtotal)}</strong></div>
        <div class="receipt-row"><span>Shipping</span><strong>${api.formatPrice(order.shipping)}</strong></div>
        <div class="panel-total" style="margin-top:12px"><span>Total</span><strong>${api.formatPrice(order.total)}</strong></div>
      </div>
    </div>
  `;
  
  els.orderDetailsContainer.innerHTML = html;
  els.orderDetailsModal.style.display = 'flex';
}

function closeOrderDetailsModal() {
  els.orderDetailsModal.style.display = 'none';
  els.orderDetailsContainer.innerHTML = '<div class="empty-state">Loading order details...</div>';
}

function persistStore() {
  api.saveStore(store);
}

function currentCategories() {
  return store.categories.slice().sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
}

function setManagementEnabled(enabled) {
  [
    els.categoryForm,
    els.productForm,
    els.deleteCategoryButton,
    els.deleteProductButton,
    els.storefrontForm,
  ].forEach((node) => {
    if (!node) return;
    node.querySelectorAll
      ? node.querySelectorAll("input, textarea, select, button").forEach((field) => {
          field.disabled = !enabled;
        })
      : (node.disabled = !enabled);
  });
}

function renderCategoryOptions() {
  const categories = currentCategories();
  const options =
    ['<option value="">Select category</option>']
      .concat(categories.map((category) => `<option value="${category.id}">${category.name}</option>`))
      .join("") || `<option value="">No categories</option>`;

  if (els.categorySelect) els.categorySelect.innerHTML = options;
  if (els.productCategory) els.productCategory.innerHTML = options;
}

function renderProductOptions() {
  if (!els.productSelect) return;
  els.productSelect.innerHTML = [
    `<option value="new">New product</option>`,
    ...store.products.map((product) => `<option value="${product.id}">${product.name}</option>`),
  ].join("");
}

function renderMetrics() {
  if (!els.adminMetrics) return;
  const cart = api.getCart();
  const wishlist = api.getWishlist();
  const totalRevenue = store.orders.reduce((sum, order) => sum + order.total, 0);
  const orderCounts = store.orders.reduce((counts, order) => {
    counts[order.status] = (counts[order.status] || 0) + 1;
    if (order.paymentStatus) counts[order.paymentStatus] = (counts[order.paymentStatus] || 0) + 1;
    return counts;
  }, {});
  const lowStock = store.products.filter((product) => product.stock <= 10).length;

  const metrics = [
    ["Categories", String(store.categories.length)],
    ["Products", String(store.products.length)],
    ["Total orders", String(store.orders.length)],
    ["Revenue", formatPrice(totalRevenue)],
    ["Processing", String(orderCounts.Processing || 0)],
    ["Shipped", String(orderCounts.Shipped || 0)],
    ["Delivered", String(orderCounts.Delivered || 0)],
    ["Cancelled", String(orderCounts.Cancelled || 0)],
    ["Refunded", String(orderCounts.Refunded || 0)],
    ["Paid", String(orderCounts.Paid || 0)],
    ["Pending", String(orderCounts.Pending || 0)],
    ["Low stock", String(lowStock)],
    ["Cart items", String(Object.keys(cart).length)],
    ["Wishlist items", String(wishlist.size)],
    ["Active products", String(store.products.filter((item) => item.active !== false).length)],
  ];

  els.adminMetrics.innerHTML = metrics
    .map(([label, value]) => {
      const actionAttr = label === "Low stock" ? ` data-action="low-stock"` : "";
      return `<div class="metric-card"${actionAttr}><span>${label}</span><strong>${value}</strong></div>`;
    })
    .join("");
}

function getLowStockProducts() {
  return store.products
    .filter((product) => product.stock <= 10)
    .map((product) => {
      const categoryName = api.resolveCategoryName(store, product.categoryId);
      const orderedCount = store.orders.reduce((sum, order) => {
        const item = order.items?.find((it) => it.productId === product.id);
        return sum + (item?.qty || 0);
      }, 0);
      const deliveredCount = store.orders.reduce((sum, order) => {
        if (order.status !== "Delivered") return sum;
        const item = order.items?.find((it) => it.productId === product.id);
        return sum + (item?.qty || 0);
      }, 0);
      return {
        product,
        categoryName,
        orderedCount,
        deliveredCount,
      };
    });
}

function renderLowStockDetails() {
  if (!els.lowStockDetails) return;
  const items = getLowStockProducts();
  if (!items.length) {
    els.lowStockDetails.innerHTML = `<div class="empty-state">No low-stock products available right now.</div>`;
    return;
  }

  els.lowStockDetails.innerHTML = items
    .map(({ product, categoryName, orderedCount, deliveredCount }) => {
      const pendingCount = Math.max(0, orderedCount - deliveredCount);
      return `
        <div class="low-stock-row">
          <div class="row">
            <div>
              <strong>${product.name}</strong>
              <div class="muted">${categoryName} · ${product.description || "No description"}</div>
            </div>
            <span class="badge">Stock ${product.stock}</span>
          </div>
          <div class="row">
            <span>Ordered total: ${orderedCount}</span>
            <span>Delivered total: ${deliveredCount}</span>
            <span>Pending delivery: ${pendingCount}</span>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderInventory() {
  if (!els.inventoryTable) return;
  els.inventoryTable.innerHTML = store.products
    .map((product) => {
      const categoryName = api.resolveCategoryName(store, product.categoryId);
      return `
        <div class="table-row">
          <div>
            <strong>${product.name}</strong>
            <div class="muted">${categoryName} | ${product.stock} in stock | ${product.active !== false ? "Active" : "Hidden"}</div>
          </div>
          <div class="control-card">
            <strong>${formatPrice(product.price)}</strong>
            <span class="badge">${product.featured ? "Featured" : "Standard"}</span>
            <button class="btn btn-secondary" type="button" data-action="edit-product" data-id="${product.id}">Edit</button>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderCategories() {
  if (!els.categoriesTable) return;
  els.categoriesTable.innerHTML = store.categories
    .map((category) => {
      const productsInCategory = store.products.filter((product) => product.categoryId === category.id).length;
      return `
        <div class="table-row">
          <div>
            <strong>${category.name}</strong>
            <div class="muted">${category.description || "No description"} | ${productsInCategory} products</div>
          </div>
          <div class="control-card">
            <span class="badge">Order ${category.sortOrder || 0}</span>
            <button class="btn btn-secondary" type="button" data-action="edit-category" data-id="${category.id}">Edit</button>
          </div>
        </div>
      `;
    })
    .join("");
}

function orderStatusHistoryText(order) {
  const history = order.statusHistory || [];
  if (!history.length) return order.status || "Unknown";
  return history
    .slice(-3)
    .map((entry) => `${entry.status}${entry.at ? ` (${new Date(entry.at).toLocaleDateString()})` : ""}`)
    .join(" → ");
}

function renderOrders() {
  if (!els.ordersTable) return;
  els.ordersTable.innerHTML = store.orders
    .map(
      (order) => `
        <div class="table-row">
          <div>
            <strong>${order.id}</strong>
            <div class="muted">${order.customerName} | ${order.trackingNo} | ${formatPrice(order.total)}</div>
            <div class="muted">${order.paymentMethod} | ${order.paymentStatus} | ${order.status}</div>
            <div class="muted">History: ${orderStatusHistoryText(order)}</div>
          </div>
          <div class="control-card">
            <select data-order-status="${order.id}">
              ${["Processing", "Packed", "Shipped", "Delivered", "Cancelled", "Refunded"]
                .map((status) => `<option value="${status}" ${status === order.status ? "selected" : ""}>${status}</option>`)
                .join("")}
            </select>
            <button class="btn btn-secondary" type="button" data-action="update-order" data-id="${order.id}">Update</button>
            <button class="btn btn-secondary" type="button" data-action="view-receipt" data-id="${order.id}">Receipt</button>
            <button class="btn btn-secondary" type="button" data-action="download-invoice" data-id="${order.id}">Download</button>
          </div>
        </div>
      `
    )
    .join("");
}

function renderCustomers() {
  if (!els.customersTable) return;
  const customers = store.orders.reduce((acc, order) => {
    const key = `${order.email}|${order.phone}`;
    if (!acc.has(key)) {
      acc.set(key, {
        name: order.customerName,
        email: order.email,
        phone: order.phone,
        lastOrder: order.id,
        status: order.status,
        total: order.total,
      });
    }
    return acc;
  }, new Map());

  els.customersTable.innerHTML = [...customers.values()]
    .map(
      (customer) => `
        <div class="table-row">
          <div>
            <strong>${customer.name}</strong>
            <div class="muted">${customer.email} | ${customer.phone}</div>
            <div class="muted">Last order ${customer.lastOrder} | ${customer.status}</div>
          </div>
          <span class="badge">${formatPrice(customer.total)}</span>
        </div>
      `
    )
    .join("");
}

function renderCartSnapshot() {
  if (!els.cartTable) return;
  const cart = api.getCart();
  const entries = Object.entries(cart)
    .map(([productId, quantity]) => {
      const product = store.products.find((item) => item.id === productId);
      return product ? { product, quantity } : null;
    })
    .filter(Boolean);

  els.cartTable.innerHTML = entries.length
    ? entries
        .map(
          ({ product, quantity }) => `
            <div class="table-row">
              <div>
                <strong>${product.name}</strong>
                <div class="muted">${quantity} pcs | ${api.resolveCategoryName(store, product.categoryId)}</div>
              </div>
              <span class="badge">${formatPrice(product.price * quantity)}</span>
            </div>
          `
        )
        .join("")
    : `<div class="empty-state">No active cart items.</div>`;
}

function renderWishlistSnapshot() {
  if (!els.wishlistTable) return;
  const wishlist = api.getWishlist();
  const items = store.products.filter((product) => wishlist.has(product.id));

  els.wishlistTable.innerHTML = items.length
    ? items
        .map(
          (product) => `
            <div class="table-row">
              <div>
                <strong>${product.name}</strong>
                <div class="muted">${api.resolveCategoryName(store, product.categoryId)}</div>
              </div>
              <span class="badge">${formatPrice(product.price)}</span>
            </div>
          `
        )
        .join("")
    : `<div class="empty-state">No wishlist items saved yet.</div>`;
}

function updateCategoryFormState() {
  if (!els.categoryFormState) return;
  els.categoryFormState.textContent = editingCategoryId
    ? `Editing category: ${store.categories.find((item) => item.id === editingCategoryId)?.name || "Unknown"}`
    : "New category";
}

function clearCategoryForm() {
  if (!els.categoryName || !els.categoryDescription || !els.categorySortOrder || !els.categoryActive) return;
  editingCategoryId = null;
  els.categoryName.value = "";
  els.categoryDescription.value = "";
  els.categorySortOrder.value = String((store.categories.length || 0) + 1);
  els.categoryActive.checked = true;
  updateCategoryFormState();
}

function fillCategoryForm(id) {
  if (!els.categoryName || !els.categoryDescription || !els.categorySortOrder || !els.categoryActive) return;
  const category = store.categories.find((item) => item.id === id);
  if (!category) return clearCategoryForm();
  editingCategoryId = category.id;
  els.categoryName.value = category.name;
  els.categoryDescription.value = category.description || "";
  els.categorySortOrder.value = String(category.sortOrder || 1);
  els.categoryActive.checked = category.active !== false;
  updateCategoryFormState();
}

function clearProductForm() {
  if (!els.productSelect || !els.productCategory || !els.productName || !els.productBrand || !els.productSubcategory || !els.productPrice || !els.productStock || !els.productBadge || !els.productImageUrl || !els.productImageFile || !els.productDescription || !els.productSpecs || !els.productActive || !els.productFeatured) return;
  editingProductId = null;
  els.productSelect.value = "new";
  els.productCategory.value = store.categories[0]?.id || "";
  els.productName.value = "";
  els.productBrand.value = "";
  els.productSubcategory.value = "";
  els.productPrice.value = "";
  els.productStock.value = "";
  els.productBadge.value = "";
  els.productImageUrl.value = "";
  els.productImageFile.value = "";
  els.productDescription.value = "";
  els.productSpecs.value = "";
  els.productActive.checked = true;
  els.productFeatured.checked = false;
}

function fillProductForm(id) {
  if (!els.productSelect || !els.productCategory || !els.productName || !els.productBrand || !els.productSubcategory || !els.productPrice || !els.productStock || !els.productBadge || !els.productImageUrl || !els.productImageFile || !els.productDescription || !els.productSpecs || !els.productActive || !els.productFeatured) return;
  const product = store.products.find((item) => item.id === id);
  if (!product) return clearProductForm();
  editingProductId = product.id;
  els.productSelect.value = product.id;
  els.productCategory.value = product.categoryId;
  els.productName.value = product.name;
  els.productBrand.value = product.brand || "";
  els.productSubcategory.value = product.subcategory || "";
  els.productPrice.value = String(product.price || 0);
  els.productStock.value = String(product.stock || 0);
  els.productBadge.value = product.badge || "";
  els.productImageUrl.value = product.image || "";
  els.productDescription.value = product.description || "";
  els.productSpecs.value = (product.specs || []).join(", ");
  els.productActive.checked = product.active !== false;
  els.productFeatured.checked = Boolean(product.featured);
}

function renderOrderHistory() {
  if (!els.orderHistoryTable) return;
  els.orderHistoryTable.innerHTML = store.orders
    .map((order) => {
      const history = order.statusHistory || [];
      const timeline = history
        .map((entry) => `<div>${new Date(entry.at || Date.now()).toLocaleString()}: ${entry.status}</div>`)
        .join("");
      return `
        <div class="table-row">
          <div>
            <strong>${order.id}</strong>
            <div class="muted">${order.customerName} | ${order.paymentStatus}</div>
            <div>${timeline}</div>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderDashboardCharts() {
  if (els.dashboardCharts) {
    const statusCounts = store.orders.reduce((counts, order) => {
      counts[order.status] = (counts[order.status] || 0) + 1;
      return counts;
    }, {});
    const total = store.orders.length || 1;
    els.dashboardCharts.innerHTML = Object.entries(statusCounts)
      .map(
        ([status, count]) => `
          <div class="chart-item">
            <strong>${status}</strong>
            <div class="chart-bar"><span style="width:${Math.round((count / total) * 100)}%"></span></div>
            <small>${count} order${count === 1 ? "" : "s"}</small>
          </div>
        `
      )
      .join("");
  }

  if (els.categoryChart) {
    const categoryCounts = store.categories.reduce((counts, category) => {
      counts[category.name] = store.products.filter((product) => product.categoryId === category.id).length;
      return counts;
    }, {});
    const maxCount = Math.max(...Object.values(categoryCounts), 1);
    els.categoryChart.innerHTML = Object.entries(categoryCounts)
      .map(
        ([name, count]) => `
          <div class="chart-item">
            <strong>${name}</strong>
            <div class="chart-bar"><span style="width:${Math.round((count / maxCount) * 100)}%"></span></div>
            <small>${count} product${count === 1 ? "" : "s"}</small>
          </div>
        `
      )
      .join("");
  }

  if (els.recentChart) {
    const recentOrders = store.orders.slice(0, 4);
    els.recentChart.innerHTML = recentOrders
      .map(
        (order) => `
          <div class="chart-item recent-item">
            <strong>${order.id}</strong>
            <div>${order.customerName}</div>
            <div class="muted">${order.status} · ${new Date(order.createdAt).toLocaleDateString()}</div>
          </div>
        `
      )
      .join("");
  }
}

function fillStorefrontForm() {
  if (!els.storefrontForm) return;
  const details = store.storefront || {};
  els.storefrontHeroEyebrow.value = details.heroEyebrow || "";
  els.storefrontHeroTitle.value = details.heroTitle || "";
  els.storefrontHeroDescription.value = details.heroDescription || "";
  els.storefrontBrandLead.value = details.brandStoryLead || "";
  els.storefrontBrandOne.value = details.brandStoryOne || "";
  els.storefrontBrandTwo.value = details.brandStoryTwo || "";
  els.storefrontAboutTitle.value = details.aboutTitle || "";
  els.storefrontVision.value = details.vision || "";
  els.storefrontMission.value = details.mission || "";
}

function saveStorefrontDetails(event) {
  event.preventDefault();
  if (!els.storefrontForm || !adminAuthed) return;
  store.storefront = {
    ...(store.storefront || {}),
    heroEyebrow: els.storefrontHeroEyebrow.value.trim(),
    heroTitle: els.storefrontHeroTitle.value.trim(),
    heroDescription: els.storefrontHeroDescription.value.trim(),
    brandStoryLead: els.storefrontBrandLead.value.trim(),
    brandStoryOne: els.storefrontBrandOne.value.trim(),
    brandStoryTwo: els.storefrontBrandTwo.value.trim(),
    aboutTitle: els.storefrontAboutTitle.value.trim(),
    vision: els.storefrontVision.value.trim(),
    mission: els.storefrontMission.value.trim(),
  };
  persistStore();
  fillStorefrontForm();
  alert("Storefront details saved.");
}

function renderAll() {
  store = api.getStore();
  renderMetrics();
  renderCategoryOptions();
  renderProductOptions();
  renderInventory();
  renderCategories();
  renderOrders();
  renderOrderHistory();
  renderCustomers();
  renderCartSnapshot();
  renderWishlistSnapshot();
  renderDashboardCharts();
  fillStorefrontForm();
  if (!editingCategoryId) clearCategoryForm();
  if (!editingProductId) clearProductForm();
}

async function saveCategory(event) {
  event.preventDefault();
  if (!els.categoryName || !els.categoryDescription || !els.categorySortOrder || !els.categoryActive) return;
  if (!adminAuthed) return;

  const name = els.categoryName.value.trim();
  if (!name) {
    alert("Category name is required.");
    return;
  }

  const category = {
    id: editingCategoryId || api.nextId("cat", store.counters.category++),
    name,
    description: els.categoryDescription.value.trim(),
    sortOrder: Number(els.categorySortOrder.value || 1),
    active: els.categoryActive.checked,
  };

  const index = store.categories.findIndex((item) => item.id === category.id);
  if (index >= 0) store.categories[index] = category;
  else store.categories.push(category);

  persistStore();
  renderAll();
  clearCategoryForm();
}

function deleteCategory() {
  if (!adminAuthed) return;
  if (!editingCategoryId) return;
  if (store.categories.length <= 1) {
    alert("At least one category must remain.");
    return;
  }

  const hasProducts = store.products.some((product) => product.categoryId === editingCategoryId);
  if (hasProducts && store.categories.length > 1) {
    const fallback = store.categories.find((item) => item.id !== editingCategoryId);
    store.products = store.products.map((product) =>
      product.categoryId === editingCategoryId ? { ...product, categoryId: fallback.id } : product
    );
  }

  store.categories = store.categories.filter((category) => category.id !== editingCategoryId);
  if (!store.categories.length) {
    alert("At least one category must remain.");
    store = api.getStore();
    return;
  }

  persistStore();
  editingCategoryId = null;
  renderAll();
  clearCategoryForm();
}

async function saveProduct(event) {
  event.preventDefault();
  if (!els.productName || !els.productCategory || !els.productBrand || !els.productSubcategory || !els.productPrice || !els.productStock || !els.productBadge || !els.productImageUrl || !els.productImageFile || !els.productDescription || !els.productSpecs || !els.productActive || !els.productFeatured) return;
  if (!adminAuthed) return;

  const name = els.productName.value.trim();
  const categoryId = els.productCategory.value;
  if (!name || !categoryId) {
    alert("Product name and category are required.");
    return;
  }

  const file = els.productImageFile.files[0];
  const uploadedImage = await api.exportImage(file);
  const image = uploadedImage || els.productImageUrl.value.trim();

  const product = {
    id: editingProductId || api.nextId("prd", store.counters.product++),
    categoryId,
    name,
    brand: els.productBrand.value.trim(),
    subcategory: els.productSubcategory.value.trim(),
    price: Number(els.productPrice.value || 0),
    stock: Number(els.productStock.value || 0),
    badge: els.productBadge.value.trim() || "Product",
    image,
    swatch: "linear-gradient(135deg, #f4f4f4, #e3e3e3)",
    description: els.productDescription.value.trim(),
    specs: els.productSpecs.value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    rating: 4.5,
    active: els.productActive.checked,
    featured: els.productFeatured.checked,
  };

  const index = store.products.findIndex((item) => item.id === product.id);
  if (index >= 0) store.products[index] = product;
  else store.products.push(product);

  persistStore();
  renderAll();
  clearProductForm();
}

function deleteProduct() {
  if (!adminAuthed) return;
  if (!editingProductId) return;

  store.products = store.products.filter((product) => product.id !== editingProductId);
  api.saveCart(
    Object.fromEntries(
      Object.entries(api.getCart()).filter(([productId]) => productId !== editingProductId)
    )
  );
  api.saveWishlist(new Set([...api.getWishlist()].filter((productId) => productId !== editingProductId)));
  persistStore();
  editingProductId = null;
  renderAll();
  clearProductForm();
}

function appendStatusHistory(order, status) {
  if (!order.statusHistory) order.statusHistory = [];
  const last = order.statusHistory[order.statusHistory.length - 1];
  if (!last || last.status !== status) {
    order.statusHistory.push({ status, at: new Date().toISOString() });
  }
}

function updateOrderStatus(orderId, nextStatus) {
  if (!els.ordersTable) return;
  if (!adminAuthed) return;
  const order = store.orders.find((item) => item.id === orderId);
  if (!order) return;
  order.status = nextStatus;
  appendStatusHistory(order, nextStatus);
  persistStore();
  renderAll();
}

function downloadOrderInvoice(orderId) {
  if (!adminAuthed) return;
  const order = store.orders.find((item) => item.id === orderId);
  if (!order) return;
  const lines = [
    `Invoice for order ${order.id}`,
    `Receipt: ${order.receiptNo}`,
    `Tracking: ${order.trackingNo}`,
    `Customer: ${order.customerName}`,
    `Email: ${order.email}`,
    `Phone: ${order.phone}`,
    `Address: ${order.address}`,
    `Payment: ${order.paymentMethod} (${order.paymentStatus})`,
    `Status: ${order.status}`,
    "",
    "Items:",
    ...order.items.map((item) => `${item.name} x ${item.qty} = ${formatPrice(item.price * item.qty)}`),
    "",
    `Subtotal: ${formatPrice(order.subtotal)}`,
    `Shipping: ${formatPrice(order.shipping)}`,
    `Total: ${formatPrice(order.total)}`,
    "",
    "Status history:",
    ...((order.statusHistory || []).map((entry) => `${new Date(entry.at).toLocaleString()}: ${entry.status}`)),
  ]; 
  const blob = new Blob([lines.join("\n")], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `invoice-${order.id}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function unlockAdmin(email, password) {
  if (email === "admin@chennaieastgate.com" && password === "Eastgate@2026") {
    adminAuthed = true;
    api.saveAdminAuth({ authed: true, at: new Date().toISOString() });
    if (els.adminAuthStatus) {
      els.adminAuthStatus.textContent = "Admin access granted. Management controls are unlocked.";
    }
    setManagementEnabled(true);
    renderAll();
  } else {
    adminAuthed = false;
    api.clearAdminAuth();
    if (els.adminAuthStatus) {
      els.adminAuthStatus.textContent = "Invalid credentials. Try the provided admin login.";
    }
    setManagementEnabled(false);
  }
}

if (els.adminLoginForm) {
  els.adminLoginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    unlockAdmin(els.adminEmail.value.trim().toLowerCase(), els.adminPassword.value.trim());
  });
}

if (els.categoryForm) els.categoryForm.addEventListener("submit", saveCategory);
if (els.productForm) els.productForm.addEventListener("submit", saveProduct);
if (els.storefrontForm) els.storefrontForm.addEventListener("submit", saveStorefrontDetails);
if (els.deleteCategoryButton) els.deleteCategoryButton.addEventListener("click", deleteCategory);
if (els.deleteProductButton) els.deleteProductButton.addEventListener("click", deleteProduct);

if (els.categorySelect) els.categorySelect.addEventListener("change", (event) => fillCategoryForm(event.target.value));
if (els.productSelect) {
  els.productSelect.addEventListener("change", (event) => {
    if (event.target.value === "new") clearProductForm();
    else fillProductForm(event.target.value);
  });
}

if (els.adminMetrics) {
  els.adminMetrics.addEventListener("click", (event) => {
    const metricCard = event.target.closest("[data-action='low-stock']");
    if (metricCard) renderLowStockDetails();
  });
}

if (els.ordersTable) {
  els.ordersTable.addEventListener("click", (event) => {
    const updateButton = event.target.closest("button[data-action='update-order']");
    const receiptButton = event.target.closest("button[data-action='view-receipt']");
    const downloadButton = event.target.closest("button[data-action='download-invoice']");
    if (updateButton) {
      const select = els.ordersTable.querySelector(`select[data-order-status="${updateButton.dataset.id}"]`);
      if (select) updateOrderStatus(updateButton.dataset.id, select.value);
      return;
    }
    if (receiptButton) {
      showOrderDetailsModal(receiptButton.dataset.id);
      return;
    }
    if (downloadButton) {
      downloadOrderInvoice(downloadButton.dataset.id);
      return;
    }
  });
}

if (els.categoriesTable) {
  els.categoriesTable.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action='edit-category']");
    if (!button) return;
    fillCategoryForm(button.dataset.id);
  });
}

if (els.inventoryTable) {
  els.inventoryTable.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action='edit-product']");
    if (!button) return;
    fillProductForm(button.dataset.id);
  });
}

document.addEventListener("click", (event) => {
  const logoutLink = event.target.closest("a[data-action='logout']");
  if (!logoutLink) return;
  event.preventDefault();
  api.clearAdminAuth();
  window.location.href = "./admin-login.html";
});

// Modal handlers
if (els.closeOrderDetailsModal) {
  els.closeOrderDetailsModal.addEventListener("click", closeOrderDetailsModal);
}

if (els.closeOrderDetailsButton) {
  els.closeOrderDetailsButton.addEventListener("click", closeOrderDetailsModal);
}

if (els.modalOverlay) {
  els.modalOverlay.addEventListener("click", closeOrderDetailsModal);
}

if (els.printOrderDetailsButton) {
  els.printOrderDetailsButton.addEventListener("click", () => {
    window.print();
  });
}

window.addEventListener("storage", renderAll);
window.addEventListener("eastgate-sync", renderAll);

setManagementEnabled(false);
setManagementEnabled(adminAuthed);
renderAll();

if (document.body?.dataset?.view === "categories") {
  renderCategoryOptions();
  renderCategories();
}
