#!/bin/bash

# Start script for Python ATS Backend
# Makes it easy to start the server

echo "🚀 Starting ATS Analysis Backend..."
echo ""

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "❌ Virtual environment not found!"
    echo "Please run: python -m venv venv"
    exit 1
fi

# Activate virtual environment
echo "📦 Activating virtual environment..."
source venv/bin/activate

# Check if .env exists
if [ ! -f ".env" ]; then
    echo "⚠️  .env file not found!"
    echo "Creating from .env.example..."
    cp .env.example .env
    echo "✅ Please edit .env and add your API keys"
    exit 1
fi

# Check if dependencies are installed
echo "🔍 Checking dependencies..."
python -c "import fastapi" 2>/dev/null
if [ $? -ne 0 ]; then
    echo "📥 Installing dependencies..."
    pip install -r requirements.txt
fi

# Check if spaCy models are downloaded
echo "🔍 Checking spaCy models..."
python -c "import spacy; spacy.load('pt_core_news_lg')" 2>/dev/null
if [ $? -ne 0 ]; then
    echo "⚠️  spaCy models not found!"
    echo "📥 Downloading models (this will take a few minutes)..."
    python -m spacy download pt_core_news_lg
    python -m spacy download en_core_web_lg
    python -m spacy download es_core_news_lg
fi

echo ""
echo "✅ All checks passed!"
echo ""
echo "🚀 Starting server..."
echo "📖 API docs: http://localhost:8000/docs"
echo "❤️  Health check: http://localhost:8000/api/v1/health"
echo ""

# Start the server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
