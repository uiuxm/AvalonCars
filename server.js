const express = require('express');
const axios = require('axios');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;


// --- AUTO-CREATE DATA FOLDER & FILE ---
const dataFolder = './data';
const stockPath = path.join(dataFolder, 'cars.json');

if (!fs.existsSync(dataFolder)) {
    fs.mkdirSync(dataFolder);
    console.log("📁 Created /data folder");
}

if (!fs.existsSync(stockPath)) {
    fs.writeFileSync(stockPath, JSON.stringify([], null, 2));
    console.log("📄 Created empty cars.json");
}

// --- CONFIG ---
const SITE_URL = "https://avalonluxecars.com";

// --- MIDDLEWARE ---
app.use(express.json());
app.use(express.static(__dirname));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// --- MULTER CONFIG ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = './uploads/';
        if (!fs.existsSync(uploadPath)) fs.mkdirSync(uploadPath);
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname.replace(/\s+/g, '-'));
    }
});
const upload = multer({ storage });

// --- IVENDI CONFIG ---
const IVENDI_API_KEY = 'pxmbwT1nfw3AGqHFOQ3242SzpsfTIsRQ83F2Y2hL';
const IVENDI_CLIENT_ID = '7smvsmsqf7n5becbhnb8glbcid';
const IVENDI_CLIENT_SECRET = '6ufgdhr5uvp9b4c4kjpjhof92tuo037h3n62o0akh9hq65bk7e7';
const QUOTEE_UID = '641FD2A6-BCE4-4DDF-BCFF-4763E5B9938A';

// --- GET TOKEN ---
async function getIvendiToken() {
    const params = new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: IVENDI_CLIENT_ID,
        client_secret: IVENDI_CLIENT_SECRET,
        scope: 'app-quoting-read'
    });

    const res = await axios.post(
        'https://api.ivendi.com/identity/connect/token',
        params.toString(),
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );

    return res.data.access_token;
}

// --- STOCK API ---
app.get('/api/stock', (req, res) => {
    try {
        const data = JSON.parse(fs.readFileSync('./data/cars.json', 'utf8') || "[]");
        res.json(data);
    } catch {
        res.json([]);
    }
});

// --- ADD CAR ---
app.post('/api/admin/add-car', upload.array('carImages', 20), (req, res) => {
    try {
        const carData = JSON.parse(req.body.carDetails);
        const stockPath = './data/cars.json';

        const newUploads = req.files.map(file => `/uploads/${file.filename}`);
        carData.images = [...(carData.images || []), ...newUploads];

        let cars = JSON.parse(fs.readFileSync(stockPath, 'utf8') || "[]");

        cars = cars.filter(c => c.id !== carData.id);
        cars.push(carData);

        fs.writeFileSync(stockPath, JSON.stringify(cars, null, 2));

        res.json({ success: true });

    } catch (err) {
        console.error("Admin Error:", err);
        res.status(500).json({ error: err.message });
    }
});

// --- DELETE CAR ---
app.delete('/api/admin/car/:id', (req, res) => {
    try {
        const id = req.params.id;

        let cars = JSON.parse(fs.readFileSync('./data/cars.json', 'utf8'));
        cars = cars.filter(c => c.id !== id);

        fs.writeFileSync('./data/cars.json', JSON.stringify(cars, null, 2));

        res.json({ success: true });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- DOWNLOAD BACKUP ---
app.get('/api/admin/download-stock', (req, res) => {
    const filePath = path.join(__dirname, 'data', 'cars.json');

    if (!fs.existsSync(filePath)) {
        return res.status(404).json({ error: 'No stock file found' });
    }

    res.download(filePath, 'cars-backup.json');
});

// --- IVENDI QUOTE API (CORE) ---
app.post('/api/ivendi/quote', async (req, res) => {
    try {
        const {
            registration,
            price,
            mileage,
            deposit = 0,
            term = 48
        } = req.body;

        if (!registration || !price) {
            return res.status(400).json({ error: "Missing registration or price" });
        }

        const token = await getIvendiToken();

        const payload = {
            quoteeUid: QUOTEE_UID,
            vehicle: {
                vrm: registration.toUpperCase(),
                price: Number(price),
                mileage: Number(mileage || 0)
            },
            financeSearch: {
                deposit: Number(deposit),
                term: Number(term),
                annualMileage: 10000
            }
        };

        console.log("📤 Sending to iVendi:", payload);

        const response = await axios.post(
            'https://api.ivendi.com/v1/quotes',
            payload,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                    'x-api-key': IVENDI_API_KEY,
                    'Content-Type': 'application/json'
                }
            }
        );

        console.log("✅ Quote received");

        res.json(response.data);

    } catch (err) {
        console.error("❌ iVendi Error:");

        if (err.response) {
            console.error(err.response.data);
            return res.status(err.response.status).json(err.response.data);
        }

        res.status(500).json({ error: "Finance quote failed" });
    }
});

// --- ROUTING ---
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'home.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'admin.html')));
app.get('/admin/add', (req, res) => res.sendFile(path.join(__dirname, 'add-car.html')));
app.get('/available-cars', (req, res) => res.sendFile(path.join(__dirname, 'available-cars.html')));
app.get('/available-cars/:slug', (req, res) => res.sendFile(path.join(__dirname, 'car.html')));
app.get('/test-page', (req, res) => res.sendFile(path.join(__dirname, 'test.html')));

app.get('/:page', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();

    const cleanPath = req.params.page.replace('.html', '');
    const filePath = path.join(__dirname, `${cleanPath}.html`);

    if (fs.existsSync(filePath)) res.sendFile(filePath);
    else res.status(404).redirect('/');
});

// --- START SERVER ---
app.listen(PORT, () => {
    console.log(`
================================
🚀 AVALON SERVER RUNNING
📍 http://localhost:${PORT}
💰 iVendi Finance API: ACTIVE
================================
    `);
});