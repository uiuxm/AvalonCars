let allStock = [];

/**
 * INITIAL LOAD
 */
async function loadStock() {
  const stockGrid = document.getElementById('stockGrid');
  
  try {
    const res = await fetch('/api/stock');
    allStock = await res.json() || [];
    
    // 1. Fill all dropdowns (Make, Trans, Fuel, Body, Year)
    populateFilters();
    
    // 2. Initial render of all cars
    renderCars(allStock); 

    // 3. Set up the UI listeners (Sliders and Drawer)
    setupUIListeners();

  } catch (err) { 
    console.error("Initialization Error:", err); 
    if(stockGrid) stockGrid.innerHTML = '<p>Failed to load stock. Please refresh.</p>';
  }
}

/**
 * SETUP UI LISTENERS
 */
function setupUIListeners() {
    // Price Slider Label
    const priceRange = document.getElementById('filterPriceRange');
    const priceLabel = document.getElementById('priceLabel');
    priceRange?.addEventListener('input', (e) => {
        priceLabel.innerText = "£" + Number(e.target.value).toLocaleString();
    });

    // Mileage Slider Label
    const mileRange = document.getElementById('filterMileageRange');
    const mileLabel = document.getElementById('mileLabel');
    mileRange?.addEventListener('input', (e) => {
        mileLabel.innerText = Number(e.target.value).toLocaleString() + " mi";
    });

    // Update Models when Make changes
    document.getElementById('filterMake')?.addEventListener('change', updateModels);
}

/**
 * RENDER CARS: Using your exact original design
 */
function renderCars(cars) {
  const stockGrid = document.getElementById('stockGrid');
  if (!stockGrid) return;
  
  stockGrid.innerHTML = '';

  if (cars.length === 0) {
    stockGrid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 50px;">No vehicles match your search.</p>';
    return;
  }
  
  cars.forEach(car => {
    const slug = car.make.toLowerCase().replace(/\s+/g, '-') + '-' +
                 car.model.toLowerCase().replace(/\s+/g, '-') + '-' + car.id;

    const card = document.createElement('div');
    card.className = 'stock-card';
    card.innerHTML = `
      <!--<div class="highlight">+1 Year Warranty</div>-->
      <img src="${car.images[0]}" alt="${car.make} ${car.model}">
      <h3>${car.make} ${car.model} (${car.year})<br><strong class="price">£${car.price.toLocaleString()}</strong></h3>
      <div class="car-details">
        ${car.mileage ? `<p><strong>Mileage:</strong><br>${car.mileage.toLocaleString()} miles</p>` : ''}
        ${car.engineLitres || car.engineSize ? `<p><strong>Engine:</strong><br>${car.engineLitres || car.engineSize} L</p>` : ''}
        ${car.transmission ? `<p><strong>Transmission:</strong><br>${car.transmission}</p>` : ''}
        ${car.fuelType || car.fuel ? `<p><strong>Fuel Type:</strong><br>${car.fuelType || car.fuel}</p>` : ''}
        ${car.colour ? `<p><strong>Colour:</strong><br>${car.colour}</p>` : ''}
        ${car.bodyType ? `<p><strong>Body Type:</strong><br>${car.bodyType}</p>` : ''}
        ${car.year || car.registrationDate ? `<p><strong>Year:</strong><br>${car.year || car.registrationDate}</p>` : ''}
      </div>
      <a href="/available-cars/${slug}">View details</a>
    `;
    stockGrid.appendChild(card);
  });
}

/**
 * FILL DROPDOWNS
 */
function populateFilters() {
  const getUnique = (key) => [...new Set(allStock.map(c => c[key]))].filter(Boolean).sort();
  
  const fill = (id, data) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = el.options[0].outerHTML; 
    data.forEach(val => {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = val;
      el.appendChild(opt);
    });
  };

  fill('filterMake', getUnique('make'));
  fill('filterTrans', getUnique('transmission'));
  fill('filterFuel', getUnique('fuelType'));
  fill('filterBody', getUnique('bodyType'));
  fill('filterYear', getUnique('year'));
}

/**
 * MODEL DEPENDENCY
 */
function updateModels() {
  const make = document.getElementById('filterMake').value;
  const group = document.getElementById('modelGroup');
  const select = document.getElementById('filterModel');
  
  if (!make || !select) { 
    if(group) group.style.display = 'none'; 
    return; 
  }
  
  const models = [...new Set(allStock.filter(c => c.make === make).map(c => c.model))].sort();
  select.innerHTML = '<option value="">All Models</option>';
  models.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m;
    opt.textContent = m;
    select.appendChild(opt);
  });
  
  if(group) group.style.display = 'block';
}

/**
 * APPLY FILTERS: Only runs when button is clicked
 */
function applyFilters() {
  const make = document.getElementById('filterMake')?.value || "";
  const model = document.getElementById('filterModel')?.value || "";
  const priceMax = parseInt(document.getElementById('filterPriceRange')?.value) || 200000;
  const mileMax = parseInt(document.getElementById('filterMileageRange')?.value) || 150000;
  const trans = document.getElementById('filterTrans')?.value || "";
  const fuel = document.getElementById('filterFuel')?.value || "";
  const body = document.getElementById('filterBody')?.value || "";
  const year = document.getElementById('filterYear')?.value || "";

  const filtered = allStock.filter(c => {
    return (!make || c.make === make) &&
           (!model || c.model === model) &&
           (c.price <= priceMax) &&
           (c.mileage <= mileMax) &&
           (!trans || c.transmission === trans) &&
           (!fuel || (c.fuelType || c.fuel) === fuel) &&
           (!body || c.bodyType === body) &&
           (!year || c.year.toString() === year);
  });

  renderCars(filtered);
  toggleFilters(); // Close drawer
}

/**
 * RESET
 */
function resetFilters() {
    document.querySelectorAll('.filter-group select').forEach(s => s.value = "");
    const pRange = document.getElementById('filterPriceRange');
    const mRange = document.getElementById('filterMileageRange');
    
    if (pRange) pRange.value = 200000;
    if (mRange) mRange.value = 150000;
    
    document.getElementById('priceLabel').innerText = "£200,000";
    document.getElementById('mileLabel').innerText = "150,000";
    document.getElementById('modelGroup').style.display = 'none';
    
    renderCars(allStock);
}

/**
 * TOGGLE DRAWER
 */
function toggleFilters() {
  const drawer = document.getElementById('filterDrawer');
  drawer?.classList.toggle('active');
}

// Start everything
document.addEventListener('DOMContentLoaded', loadStock);