// stock.js
const stockGrid = document.getElementById('stockGrid');
const filterMake = document.getElementById('filterMake');
const filterModel = document.getElementById('filterModel');
let stockData = [];

async function loadStock() {
  try {
    const response = await fetch('/api/stock');
    const data = await response.json();
    stockData = data;
    populateFilters(data);
    renderStock(data);
  } catch (err) {
    console.error(err);
    stockGrid.innerHTML = '<p>Failed to load stock.</p>';
  }
}

function renderStock(data) {
  stockGrid.innerHTML = '';
  data.forEach(vehicle => {
    const slug = `${vehicle.make}-${vehicle.model}-${vehicle.id}`.toLowerCase().replace(/\s+/g, '-');
    const imageUrl = vehicle.images?.[0] || 'https://via.placeholder.com/400x300';
    const price = vehicle.price?.toLocaleString() || 'N/A';
    stockGrid.innerHTML += `
      <div class="vehicle-card">
        <a href="/stock/vehicle/${slug}">
          <img src="${imageUrl}" alt="${vehicle.make} ${vehicle.model}">
          <h2>${vehicle.make} ${vehicle.model} (${vehicle.year})</h2>
          <p class="price">£${price}</p>
        </a>
      </div>
    `;
  });
}

function populateFilters(data) {
  const makes = [...new Set(data.map(v => v.make).filter(Boolean))];
  filterMake.innerHTML = '<option value="">All Makes</option>';
  makes.forEach(make => {
    const option = document.createElement('option');
    option.value = make;
    option.textContent = make;
    filterMake.appendChild(option);
  });
}

filterMake.addEventListener('change', applyFilters);
filterModel.addEventListener('change', applyFilters);
document.getElementById('filterPrice').addEventListener('change', applyFilters);

function applyFilters() {
  const make = filterMake.value;
  const model = filterModel.value;
  const priceRange = document.getElementById('filterPrice').value;
  let filtered = [...stockData];

  if (make) filtered = filtered.filter(v => v.make === make);
  if (model) filtered = filtered.filter(v => v.model === model);
  if (priceRange) {
    const [min, max] = priceRange.split('-');
    filtered = filtered.filter(v =>
      max ? v.price >= +min && v.price <= +max : v.price >= +min
    );
  }

  renderStock(filtered);
}

loadStock();