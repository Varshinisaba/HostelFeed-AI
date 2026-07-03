# 🥗 SurplusConnect AI – Intelligent Food Waste Management Platform

## 📌 Overview

SurplusConnect AI is a full-stack web application designed to minimize food waste in hostels by connecting mess managers with registered NGOs for efficient food redistribution. The platform enables real-time food donation management while integrating Artificial Intelligence for demand forecasting and natural language database querying.

The system streamlines the complete donation lifecycle—from logging surplus food to NGO collection—helping institutions reduce food waste and improve resource utilization.

---

## ✨ Features

### 👨‍🍳 Mess Manager

* Log surplus food details
* Upload food images
* View pickup status
* Monitor donation history
* Access AI-powered demand forecasts

### 🤝 NGO

* View available food donations
* Accept or reject requests
* Track accepted donations
* Mark food as collected
* Interact with an AI chatbot using natural language

### 👨‍💼 Administrator

* Monitor all donation requests
* Manage NGO registrations
* View platform analytics
* Track overall food redistribution

---

# 🧠 AI Features

## 1. AI-Powered Database Assistant

The platform integrates Google's Gemini model to provide a conversational interface for querying the database.

Users can ask questions such as:

* "How many food requests are pending?"
* "Which NGO accepted the most donations?"
* "Show today's completed pickups."

The chatbot:

* Converts natural language into SQL queries
* Executes only safe **SELECT** statements
* Retrieves live data from the SQLite database
* Generates human-readable responses

---

## 2. AI Demand Forecasting

A Machine Learning model built using **Random Forest Regression** predicts hostel meal demand based on multiple factors such as:

* Day of the week
* Weather
* Holidays
* Meal type

These predictions help reduce over-preparation of food and minimize future food waste.

---

# 🏗️ System Architecture

```text
                   React Frontend
                          │
                    REST API Calls
                          │
                   Flask Backend
          ┌──────────────┼──────────────┐
          │              │              │
   Authentication   AI Chatbot    ML Forecast
          │              │              │
          └──────────────┼──────────────┘
                    SQLite Database
```

---

# 🚀 Tech Stack

### Frontend

* React.js
* JavaScript
* HTML5
* CSS3
* Vite

### Backend

* Python
* Flask
* Flask-CORS

### Database

* SQLite

### Artificial Intelligence

* Google Gemini API
* Prompt Engineering
* SQL Generation using LLM

### Machine Learning

* Scikit-learn
* Random Forest Regressor
* Pandas
* NumPy

---

# 📂 Project Structure

```text
SurplusConnect-AI
│
├── backend
│   ├── app.py
│   ├── ai_chat.py
│   ├── demand_forecast.py
│   ├── requirements.txt
│   └── static/
│
├── frontend-react
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
├── .env.example
└── README.md
```

---

# ⚙️ Installation

## Clone the Repository

```bash
git clone https://github.com/Varshinisaba/HostelFeed-AI.git
cd SurplusConnect-AI
```

---

## Backend Setup

```bash
cd backend
pip install -r requirements.txt
```

Create a `.env` file:

```env
GEMINI_API_KEY=your_gemini_api_key
SECRET_KEY=your_secret_key
```

Start the backend:

```bash
python app.py
```

---

## Frontend Setup

```bash
cd frontend-react
npm install
npm run dev
```

---

# 🔄 Workflow

1. Manager logs surplus food.
2. Food request is stored in the database.
3. NGOs view available donations.
4. NGOs accept or reject requests.
5. Pickup status is tracked in real time.
6. AI chatbot answers questions using live database information.
7. Machine Learning predicts future meal demand.

---

# 👩‍💻 Author

**Varshini Sabapathy**

Computer Science Student | AI & Full Stack Developer

Passionate about Artificial Intelligence, Machine Learning, and building intelligent software solutions that solve real-world problems.
