import csv, json, random, datetime, os

BASE = "ml_service/datasets"

os.makedirs(BASE, exist_ok=True)

# ---------- SOIL DATA (100 rows) ----------
soil_path = f"{BASE}/soil/soil_data.csv"
os.makedirs(os.path.dirname(soil_path), exist_ok=True)
with open(soil_path, "w", newline="") as f:
    writer = csv.writer(f)
    writer.writerow(["N","P","K","pH","soil_type"])
    for i in range(100):
        writer.writerow([
            random.randint(40,140),
            random.randint(10,80),
            random.randint(10,90),
            round(random.uniform(5.5,7.8),1),
            random.choice(["Sandy","Loamy","Clay"])
        ])

# ---------- YIELD DATA (100 rows) ----------
yield_path = f"{BASE}/yield/crop_yield.csv"
os.makedirs(os.path.dirname(yield_path), exist_ok=True)
crops = ["Rice","Wheat","Tomato","Onion","Maize","Cotton","Chili","Sugarcane"]
states = ["Andhra Pradesh","Telangana","Maharashtra","Punjab","Karnataka","Tamil Nadu"]
seasons = ["Kharif","Rabi","Annual"]

with open(yield_path, "w", newline="") as f:
    writer = csv.writer(f)
    writer.writerow(["Crop","Area","Production","Season","State"])
    for i in range(100):
        crop = random.choice(crops)
        area = round(random.uniform(0.3,3.0),2)
        production = round(area * random.uniform(1.8,4.5),2)
        writer.writerow([crop, area, production, random.choice(seasons), random.choice(states)])

# ---------- MARKET DATA (100 rows) ----------
market_path = f"{BASE}/market/market_prices.csv"
os.makedirs(os.path.dirname(market_path), exist_ok=True)
markets = ["Delhi NCR","Mumbai","Chennai","Hyderabad","Kolkata","Bangalore"]
commodities = ["Tomato","Onion","Potato","Rice","Chili","Wheat"]

with open(market_path, "w", newline="") as f:
    writer = csv.writer(f)
    writer.writerow(["Commodity","Market","Date","Modal_Price","Demand_Level"])
    for i in range(100):
        date = datetime.date(2024, random.randint(1,12), random.randint(1,28))
        writer.writerow([
            random.choice(commodities),
            random.choice(markets),
            str(date),
            random.randint(800,3500),
            random.choice(["Low","Medium","High"])
        ])

# ---------- GOVERNMENT SCHEMES (100 objects) ----------
schemes_path = f"{BASE}/schemes/schemes.json"
os.makedirs(os.path.dirname(schemes_path), exist_ok=True)
categories = ["Insurance","Subsidy","Income","Irrigation","Storage"]

schemes = []
for i in range(100):
    schemes.append({
        "scheme_name": f"AgriScheme_{i+1}",
        "description": "Government support scheme for farmers covering productivity and income stability.",
        "eligible_crops": random.sample(crops, random.randint(2,4)),
        "states": random.sample(states, random.randint(2,4)),
        "category": random.choice(categories)
    })

with open(schemes_path, "w") as f:
    json.dump(schemes, f, indent=2)

print("✅ All datasets generated with EXACTLY 100 records each.")
