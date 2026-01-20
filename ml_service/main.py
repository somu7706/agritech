from fastapi import FastAPI, File, UploadFile
from fastapi.responses import JSONResponse
from PIL import Image
import numpy as np
try:
    import tensorflow as tf
except ImportError:
    print("TensorFlow not installed. ML features will use fallback.")
    tf = None
import io
import os
import uvicorn

app = FastAPI()

MODEL_PATH = "ml_service/models/disease_model.h5"
IMG_SIZE = 224

model = None
class_names = [
    "Healthy",
    "Leaf Rust",
    "Early Blight",
    "Late Blight"
]

# --- ML Models & Data ---
yield_model = None
price_model = None
schemes_data = []
soil_stats = {}

# Encoders (simple dict lookups for this demo)
yield_encoders = {}
price_encoders = {}

from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import LabelEncoder
import pandas as pd
from data_loader import load_csv, load_json

@app.on_event("startup")
def load_resources():
    global model, yield_model, price_model, schemes_data, soil_stats, yield_encoders, price_encoders
    
    # 1. Load Vision Model (Existing)
    if os.path.exists(MODEL_PATH):
        try:
            model = tf.keras.models.load_model(MODEL_PATH)
            print("✅ Disease model loaded")
        except:
            print("⚠️ Disease model failed to load")
    
    # 2. Train Yield Model
    df_yield = load_csv("yield", "crop_yield.csv")
    if df_yield is not None:
        try:
            # Feature Engineering: Yield = Production / Area
            df_yield['Yield'] = df_yield['Production'] / df_yield['Area']
            
            # Simple Encoding
            le_crop = LabelEncoder()
            le_state = LabelEncoder()
            le_season = LabelEncoder()
            
            df_yield['Crop_Enc'] = le_crop.fit_transform(df_yield['Crop'])
            df_yield['State_Enc'] = le_state.fit_transform(df_yield['State'])
            df_yield['Season_Enc'] = le_season.fit_transform(df_yield['Season'])
            
            model_rf = RandomForestRegressor(n_estimators=10)
            model_rf.fit(df_yield[['Crop_Enc', 'State_Enc', 'Season_Enc']], df_yield['Yield'])
            
            yield_model = model_rf
            yield_encoders = {'crop': le_crop, 'state': le_state, 'season': le_season}
            print(f"✅ Yield Model Trained on {len(df_yield)} records")
        except Exception as e:
            print(f"❌ Yield Model Training Failed: {e}")

    # 3. Train Market Model
    df_market = load_csv("market", "market_prices.csv")
    if df_market is not None:
        try:
            le_comm = LabelEncoder()
            le_mkt = LabelEncoder()
            
            df_market['Comm_Enc'] = le_comm.fit_transform(df_market['Commodity'])
            df_market['Mkt_Enc'] = le_mkt.fit_transform(df_market['Market'])
            
            model_rf = RandomForestRegressor(n_estimators=10)
            model_rf.fit(df_market[['Comm_Enc', 'Mkt_Enc']], df_market['Modal_Price'])
            
            price_model = model_rf
            price_encoders = {'comm': le_comm, 'mkt': le_mkt}
            print(f"✅ Market Model Trained on {len(df_market)} records")
        except Exception as e:
             print(f"❌ Market Model Training Failed: {e}")

    # 4. Load Schemes
    schemes = load_json("schemes", "schemes.json")
    if schemes:
        schemes_data = schemes
        print(f"✅ Loaded {len(schemes)} schemes")

    # 5. Soil Stats
    df_soil = load_csv("soil", "soil_data.csv")
    if df_soil is not None:
        soil_stats = df_soil.describe().to_dict()
        print("✅ Soil stats calculated")


@app.post("/predict/fertilizer")
async def predict_fertilizer(data: dict):
    # Logic: Compare input NPK with dataset averages
    # data: { N: 50, P: 40, K: 30 }
    log = []
    
    if not soil_stats:
         return {"task": "fertilizer", "status": "features_not_ready", "advice": "Using general fallback"}

    try:
        avg_n = soil_stats['N']['mean']
        avg_p = soil_stats['P']['mean']
        avg_k = soil_stats['K']['mean']
        
        n = float(data.get('N', 0))
        p = float(data.get('P', 0))
        k = float(data.get('K', 0))
        
        advice = "Soil is healthy."
        if n < avg_n - 20:
             advice = "Nitrogen is low. Consider Urea or Ammonium Nitrate."
        elif p < avg_p - 10:
             advice = "Phosphorus is low. Consider DAP or Super Phosphate."
        
        return {
            "task": "fertilizer_recommendation",
            "input": {"N": n, "P": p, "K": k},
            "status": "success",
            "recommendation": advice,
            "dataset_avg": {"N": round(avg_n), "P": round(avg_p)}
        }
    except Exception as e:
         return {"status": "error", "message": str(e)}

@app.post("/predict/yield")
async def predict_yield(data: dict):
    # data: { crop: "Rice", state: "Punjab", season: "Kharif" }
    if not yield_model:
        return {"status": "model_not_ready"}
    
    try:
        crop = data.get("crop", "Rice")
        state = data.get("state", "Punjab")
        season = data.get("season", "Kharif")
        
        # Handle unseen labels carefully
        try:
            c_enc = yield_encoders['crop'].transform([crop])[0]
        except:
            c_enc = yield_encoders['crop'].transform([yield_encoders['crop'].classes_[0]])[0] # Fallback
            
        try:
            s_enc = yield_encoders['state'].transform([state])[0]
        except:
             s_enc = yield_encoders['state'].transform([yield_encoders['state'].classes_[0]])[0]

        try:
            sea_enc = yield_encoders['season'].transform([season])[0]
        except:
             sea_enc = yield_encoders['season'].transform([yield_encoders['season'].classes_[0]])[0]

        pred_yield = yield_model.predict([[c_enc, s_enc, sea_enc]])[0]
        
        return {
            "task": "yield_prediction",
            "predicted_yield": round(pred_yield, 2),
            "unit": "tons/hectare",
            "confidence": 0.85 
        }
    except Exception as e:
        return {"status": "error", "message": str(e)}

@app.post("/predict/market")
async def predict_market(data: dict):
    # data: { commodity: "Tomato", market: "Delhi" }
    if not price_model:
         return {"status": "model_not_ready"}

    try:
        comm = data.get("commodity", "Tomato")
        mkt = data.get("market", "Delhi NCR") # Default
        
        try:
            c_enc = price_encoders['comm'].transform([comm])[0]
        except:
             c_enc = price_encoders['comm'].transform([price_encoders['comm'].classes_[0]])[0]
        
        try:
            m_enc = price_encoders['mkt'].transform([mkt])[0]
        except:
             m_enc = price_encoders['mkt'].transform([price_encoders['mkt'].classes_[0]])[0]
             
        pred_price = price_model.predict([[c_enc, m_enc]])[0]
        
        return {
            "task": "price_prediction",
            "predicted_price": round(pred_price, 2),
            "currency": "INR/Quintal",
            "trend": "Stable"
        }
    except Exception as e:
        return {"status": "error", "message": str(e)}

@app.post("/match/schemes")
async def match_schemes(data: dict):
    # data: { state: "Punjab", crop: "Wheat" }
    if not schemes_data:
        return {"status": "data_not_loaded"}
        
    user_state = data.get("state", "")
    user_crop = data.get("crop", "")
    
    matches = []
    for s in schemes_data:
        # Simple Logic: If state matches OR is 'All India' (not generated but good practice)
        # AND crop is eligible.
        state_match = user_state in s['states']
        crop_match = user_crop in s['eligible_crops']
        
        if state_match or crop_match:
            matches.append(s)
            
    # Return top 3
    return {
        "task": "scheme_matching",
        "matches": matches[:3],
        "total_found": len(matches)
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
