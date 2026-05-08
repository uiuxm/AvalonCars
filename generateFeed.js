const fs = require('fs');
const path = require('path');
const SftpClient = require('ssh2-sftp-client');

const SITE_URL = "https://avalonluxecars.com"; 
const LOCAL_FEED_PATH = path.join(__dirname, 'ivendi_stock_feed.txt');
const REMOTE_FILENAME = 'hallmarkd.txt'; 

async function generateAndUploadFeed() {
    const sftp = new SftpClient();
    try {
        console.log("📂 Loading cars.json...");
        const rawData = fs.readFileSync(path.join(__dirname, 'data', 'cars.json'), 'utf8');
        const stockData = JSON.parse(rawData);

        // THE EXACT 47 HEADERS FROM YOUR APPENDIX
        const headers = "Feed_ID|Vehicle_ID|VRM|VRMYear|VIN|DateFirstRegistered|MOTExpiryDate|Make|Model|Variant|VehicleType|Mileage|BodyType|Doors|Colour|FuelType|EngineSize|Poweroutput|CO2|Transmission|PreviousOwners|Price|PriceIncludesVat|TradePrice|TradePriceIncludesVat|PurchaseCondition|WebSite|Origin|V5|ExDemo|FranchiseApproved|PictureUrls|ServiceHistory|FourWheel Drive|Attention Grabber|Options|Description|CapId|GlassID|Dealer Reference|Currency|Mileage Unit|Driving Position|Auction Id|Country Code|Power Unit|VideoUrls|AdvertLink";
        
        const rows = stockData.map(car => {
            const fullImageUrls = (car.images || []).map(img => img.startsWith('http') ? img : `${SITE_URL}${img.startsWith('/') ? img : '/' + img}`).join(',');
            
            // iVendi docs say: No pipes in descriptions!
            const cleanDescription = (car.description || "").replace(/\|/g, " ").replace(/\r?\n|\r/g, " ").trim();

            // Constructing the 47-column array in the EXACT order of the Appendix
            const rowArray = [
                "avalonluxecars.com",                 // Feed_ID
                car.id,                      // Vehicle_ID
                car.id,                      // VRM
                car.year || "",              // VRMYear
                "",                          // VIN
                "",                          // DateFirstRegistered (dd/mm/yyyy)
                "",                          // MOTExpiryDate
                (car.make || "").toUpperCase(),
                (car.model || "").toUpperCase(),
                "",                          // Variant
                "car",                       // VehicleType
                car.mileage || 0,            // Mileage
                car.bodyType || "",          // BodyType
                "5",                         // Doors
                car.colour || "",            // Colour
                car.fuelType || "",          // FuelType
                "",                          // EngineSize
                "",                          // Poweroutput
                "",                          // CO2
                car.transmission || "",      // Transmission
                "",                          // PreviousOwners
                car.price,                   // Price
                "true",                      // PriceIncludesVat
                "",                          // TradePrice
                "false",                     // TradePriceIncludesVat
                "Used",                      // PurchaseCondition
                "",                          // WebSite
                "UK",                        // Origin
                "true",                      // V5
                "false",                     // ExDemo
                "false",                     // FranchiseApproved
                fullImageUrls,               // PictureUrls
                "",                          // ServiceHistory
                "false",                     // FourWheel Drive
                "",                          // Attention Grabber
                "",                          // Options (Mandatory field, empty string okay)
                cleanDescription,            // Description
                "",                          // CapId
                "",                          // GlassID
                "",                          // Dealer Reference
                "GBP",                       // Currency
                "miles",                     // Mileage Unit
                "RHD",                       // Driving Position
                "",                          // Auction Id
                "GB",                        // Country Code
                "Bhp",                       // Power Unit
                "",                          // VideoUrls
                ""                           // AdvertLink
            ];

            return rowArray.join('|');
        });

        const finalContent = headers + "\n" + rows.join("\n");
        fs.writeFileSync(LOCAL_FEED_PATH, finalContent, 'utf8');
        console.log(`✅ File generated with ${rows.length} cars and 47 columns.`);

        console.log("🚀 Connecting to iVendi SFTP...");
        await sftp.connect({
            host: 'stockftp.ivendi.com',
            port: 22,
            username: 'hallmarkd',
            password: '87SPG&TuDw0r'
        });

        await sftp.put(fs.readFileSync(LOCAL_FEED_PATH), REMOTE_FILENAME);
        console.log("✨ SUCCESS: hallmarkd.txt uploaded to iVendi.");

    } catch (err) {
        console.error("❌ CRITICAL ERROR:", err.message);
    } finally {
        await sftp.end();
    }
}

generateAndUploadFeed();