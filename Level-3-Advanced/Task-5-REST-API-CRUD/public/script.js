document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('itemForm');
  const editIdEl = document.getElementById('editId');
  const titleEl = document.getElementById('title');
  const categoryEl = document.getElementById('category');
  const priorityEl = document.getElementById('priority');
  const statusEl = document.getElementById('status');
  const saveBtn = document.getElementById('saveBtn');
  const cancelEditBtn = document.getElementById('cancelEditBtn');
  const formHeading = document.getElementById('formHeading');
  const apiMessage = document.getElementById('apiMessage');
  const itemsList = document.getElementById('itemsList');
  const itemCount = document.getElementById('itemCount');
  const searchBox = document.getElementById('searchBox');
  const statusFilter = document.getElementById('statusFilter');

  function showAlert(msg, type = 'success') {
    apiMessage.textContent = msg;
    apiMessage.className = `alert ${type}`;
  }

  function resetFormMode() {
    editIdEl.value = '';
    form.reset();
    categoryEl.value = 'Full Stack';
    formHeading.textContent = 'Add New Task';
    saveBtn.textContent = 'Create Item';
    cancelEditBtn.classList.add('hidden');
  }

  async function fetchItems() {
    const params = new URLSearchParams();
    if (statusFilter.value !== 'All') params.set('status', statusFilter.value);
    if (searchBox.value.trim()) params.set('q', searchBox.value.trim());

    const res = await fetch(`/api/items?${params.toString()}`);
    const data = await res.json();
    itemCount.textContent = String(data.total || 0);
    renderItems(data.items || []);
  }

  function renderItems(items) {
    itemsList.innerHTML = '';
    if (items.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'meta';
      empty.textContent = 'No items found matching your filter.';
      itemsList.appendChild(empty);
      return;
    }

    items.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'item-row';

      const info = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = `#${item.id} ${item.title}`;
      const meta = document.createElement('div');
      meta.className = 'meta';
      meta.textContent = `Category: ${item.category} • Priority: ${item.priority} • Status: ${item.status}`;
      info.append(title, meta);

      const actions = document.createElement('div');
      actions.className = 'row-actions';

      const editBtn = document.createElement('button');
      editBtn.className = 'btn-edit';
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', () => {
        editIdEl.value = String(item.id);
        titleEl.value = item.title;
        categoryEl.value = item.category;
        priorityEl.value = item.priority;
        statusEl.value = item.status;
        formHeading.textContent = `Update Task #${item.id}`;
        saveBtn.textContent = 'Update Item';
        cancelEditBtn.classList.remove('hidden');
      });

      const delBtn = document.createElement('button');
      delBtn.className = 'btn-danger';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', async () => {
        const res = await fetch(`/api/items/${item.id}`, { method: 'DELETE' });
        if (res.ok) {
          showAlert(`Deleted task #${item.id}.`);
          fetchItems();
        }
      });

      actions.append(editBtn, delBtn);
      row.append(info, actions);
      itemsList.appendChild(row);
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      title: titleEl.value.trim(),
      category: categoryEl.value.trim(),
      priority: priorityEl.value,
      status: statusEl.value,
    };

    const editId = editIdEl.value;
    const url = editId ? `/api/items/${editId}` : '/api/items';
    const method = editId ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      showAlert(data.message || 'Request failed.', 'error');
      return;
    }

    showAlert(editId ? `Updated task #${editId}.` : `Created task #${data.item.id}.`);
    resetFormMode();
    fetchItems();
  });

  cancelEditBtn.addEventListener('click', resetFormMode);
  searchBox.addEventListener('input', fetchItems);
  statusFilter.addEventListener('change', fetchItems);

  fetchItems();
});
