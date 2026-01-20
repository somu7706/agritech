import kagglehub
import os
import shutil

# Target base path
BASE_DIR = os.path.join(os.path.dirname(__file__), "datasets")

# Mapping: name -> (dataset_id, target_subfolder)
datasets = {
    "soil": ("sunilthite/soil-fertility-dataset", "soil"),
    "yield": ("abhinand05/crop-yield-prediction-dataset", "yield"),
    "market": ("rohanrao/agricultural-commodity-prices-in-india", "market"),
    "schemes": ("sudalairajkumar/india-government-schemes", "schemes"),
    "disease": ("emmarex/plantdisease", "disease/images")  # Large dataset (650MB+), moved to last
}

def move_contents(source, dest):
    os.makedirs(dest, exist_ok=True)
    for item in os.listdir(source):
        s = os.path.join(source, item)
        d = os.path.join(dest, item)
        try:
            if os.path.isdir(s):
                if os.path.exists(d):
                    shutil.rmtree(d)
                shutil.copytree(s, d)
            else:
                shutil.copy2(s, d)
        except Exception as e:
            print(f"Error copying {item}: {e}")

for name, (dataset_id, subfolder) in datasets.items():
    print(f"Downloading {name} dataset ({dataset_id})...")
    try:
        # Download (caches to ~/.cache/kagglehub/...)
        source_path = kagglehub.dataset_download(dataset_id)
        print(f"Downloaded to: {source_path}")
        
        target_path = os.path.join(BASE_DIR, subfolder)
        print(f"Populating {target_path}...")
        
        move_contents(source_path, target_path)
        print(f"Successfully populated {target_path}")
        print("-" * 30)
        
    except Exception as e:
        print(f"Failed to process {name}: {e}")
