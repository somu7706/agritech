import os
import pandas as pd
import json

BASE_DATASET_PATH = os.path.join(os.path.dirname(__file__), "datasets")

def load_csv(dataset_name, filename):
    path = os.path.join(BASE_DATASET_PATH, dataset_name, filename)
    if not os.path.exists(path):
        return None
    return pd.read_csv(path)

def load_json(dataset_name, filename):
    path = os.path.join(BASE_DATASET_PATH, dataset_name, filename)
    if not os.path.exists(path):
        return None
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)

def dataset_exists(dataset_name):
    return os.path.exists(os.path.join(BASE_DATASET_PATH, dataset_name))
