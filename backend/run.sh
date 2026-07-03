#!/bin/bash
echo "Installing dependencies..."
pip install flask flask-cors

echo ""
echo "Starting HostelFeed..."
python app.py
