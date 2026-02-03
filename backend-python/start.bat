@echo off
REM Start script for Python ATS Backend (Windows)

echo Starting ATS Analysis Backend...
echo.

REM Check if virtual environment exists
if not exist "venv\" (
    echo Virtual environment not found!
    echo Please run: python -m venv venv
    exit /b 1
)

REM Activate virtual environment
echo Activating virtual environment...
call venv\Scripts\activate.bat

REM Check if .env exists
if not exist ".env" (
    echo .env file not found!
    echo Creating from .env.example...
    copy .env.example .env
    echo Please edit .env and add your API keys
    exit /b 1
)

REM Check if dependencies are installed
echo Checking dependencies...
python -c "import fastapi" 2>nul
if errorlevel 1 (
    echo Installing dependencies...
    pip install -r requirements.txt
)

REM Check if spaCy models are downloaded
echo Checking spaCy models...
python -c "import spacy; spacy.load('pt_core_news_lg')" 2>nul
if errorlevel 1 (
    echo spaCy models not found!
    echo Downloading models (this will take a few minutes)...
    python -m spacy download pt_core_news_lg
    python -m spacy download en_core_web_lg
    python -m spacy download es_core_news_lg
)

echo.
echo All checks passed!
echo.
echo Starting server...
echo API docs: http://localhost:8000/docs
echo Health check: http://localhost:8000/api/v1/health
echo.

REM Start the server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
