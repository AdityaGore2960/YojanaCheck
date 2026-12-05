<<<<<<< HEAD
# YojanaCheck
=======
# YojanaCheck — Government Scheme Eligibility System

Upload documents (income certificate, Aadhaar, etc.) and check eligibility for government schemes automatically using OCR, RAG, and an LLM.

## Stack
- **Frontend**: React (Vite), plain CSS, axios
- **Backend**: Python 3.11+, FastAPI
- **OCR**: pytesseract + Pillow + OpenCV
- **RAG**: ChromaDB + sentence-transformers
- **LLM**: Gemini API
- **Database**: MySQL via SQLAlchemy + PyMySQL

---

## Installing System Dependencies (OCR)

The OCR step requires two external tools — **Tesseract** and **Poppler** — installed on your machine, not via pip.

### Tesseract (required for all files)

**Windows:**
1. Download the installer from https://github.com/UB-Mannheim/tesseract/wiki
2. Run the installer — the default path is `C:\Program Files\Tesseract-OCR\`
3. During install, tick **"Hindi"** (hin) under "Additional language data" if you need Hindi OCR
4. Add this to your `.env`:
   ```
   TESSERACT_PATH=C:\Program Files\Tesseract-OCR\tesseract.exe
   ```

**Mac:**
```bash
brew install tesseract
brew install tesseract-lang   # includes Hindi
# No TESSERACT_PATH needed — it's on PATH automatically
```

---

### Poppler (required only for PDF files)

**Windows:**
1. Download a pre-built Windows release from https://github.com/oschwartz10612/poppler-windows/releases
2. Extract it, e.g. to `C:\poppler\`
3. Add this to your `.env`:
   ```
   POPPLER_PATH=C:\poppler\Library\bin
   ```

**Mac:**
```bash
brew install poppler
# No POPPLER_PATH needed
```

---

## Running Locally

### Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows  |  source venv/bin/activate  (Mac/Linux)
pip install -r requirements.txt
cp .env.example .env         # fill in real values
uvicorn main:app --reload
```
Runs at http://localhost:8000

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Runs at http://localhost:5173
>>>>>>> 1f533fd (initial commit)
