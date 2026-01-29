
import React from 'react';

export const PYTHON_BLUEPRINT_CODE = `
# --- PLANT DISEASE DETECTION BLUEPRINT (YOLOv8) ---
# Environment: Python 3.9+, Ultralytics, Gradio

import os
from ultralytics import YOLO
import gradio as gr

# 1. SETUP & DATASET
# Download PlantVillage dataset and structure:
# data/
#   train/ (images & labels)
#   val/   (images & labels)

def train_model():
    # Initialize YOLOv8 Nano for edge deployment
    model = YOLO('yolov8n.pt') 
    
    # Train the model
    # data.yaml should point to your PlantVillage directories
    model.train(
        data='plant_village.yaml', 
        epochs=50, 
        imgsz=640, 
        batch=16,
        name='plant_disease_detector'
    )
    return model

# 2. INFERENCE FUNCTION
def predict_image(img):
    model = YOLO('runs/detect/plant_disease_detector/weights/best.pt')
    results = model.predict(source=img, conf=0.25)
    
    # Render results on image
    res_plotted = results[0].plot()
    return res_plotted

# 3. UI WITH GRADIO
demo = gr.Interface(
    fn=predict_image,
    inputs=gr.Image(type="pil"),
    outputs=gr.Image(type="pil"),
    title="AgroScan AI: YOLOv8 Plant Pathology",
    description="Upload a leaf photo to detect pests and diseases."
)

if __name__ == "__main__":
    # demo.launch(share=True)
    print("UI Ready for Deployment")

# --- AWS DEPLOYMENT GUIDE ---
# 1. Build Docker Image (Python + YOLO + Gradio)
# 2. Push to Amazon ECR (Elastic Container Registry)
# 3. Deploy to AWS App Runner or ECS on Fargate
# 4. Use S3 for storing training logs and RDS for user history.
`;

export const APP_DESCRIPTION = "Diagnose crop health instantly using your mobile camera. Our AI model identifies over 50 types of plant diseases with high precision.";
