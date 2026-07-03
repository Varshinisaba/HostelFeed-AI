"""
Demand forecasting for HostelFeed.

IMPORTANT / HONESTY NOTE FOR README:
We do not have real historical mess attendance data. This module generates
SYNTHETIC training data that encodes realistic, well-documented patterns
(weekday vs weekend dip, holiday spikes, rain reducing turnout, meal-type
baselines) and trains a small RandomForestRegressor on it. This is a
legitimate and common approach when real data isn't available yet, but it
must be disclosed as synthetic -- do not claim this was trained on real
mess records.

Swap `generate_synthetic_data()` for a query against real historical
`requests`/attendance logs once that data exists, and the rest of the
pipeline (features, model, endpoint) keeps working unchanged.
"""
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from datetime import datetime, timedelta

MEAL_TYPES = ['breakfast', 'lunch', 'dinner']
WEATHER_TYPES = ['clear', 'cloudy', 'rain', 'heatwave']

# Baseline headcount per meal (out of ~100 hostel residents typically eating)
BASE_COUNT = {'breakfast': 70, 'lunch': 85, 'dinner': 80}


def _weather_factor(weather):
    return {'clear': 1.00, 'cloudy': 0.97, 'rain': 0.85, 'heatwave': 0.90}.get(weather, 1.0)


def _weekday_factor(dow, meal):
    # dow: 0=Mon ... 6=Sun. Weekends see more people skip breakfast/lunch (home visits, sleeping in)
    if dow in (5, 6):  # Sat/Sun
        return {'breakfast': 0.75, 'lunch': 0.80, 'dinner': 0.90}[meal]
    return 1.0


def generate_synthetic_data(n_days=400, seed=42):
    rng = np.random.default_rng(seed)
    rows = []
    start = datetime(2025, 1, 1)
    for i in range(n_days):
        d = start + timedelta(days=i)
        dow = d.weekday()
        is_holiday = 1 if rng.random() < 0.08 else 0  # ~8% of days are holidays
        weather = rng.choice(WEATHER_TYPES, p=[0.55, 0.20, 0.18, 0.07])

        for meal in MEAL_TYPES:
            base = BASE_COUNT[meal]
            val = base * _weekday_factor(dow, meal) * _weather_factor(weather)
            if is_holiday:
                # holidays: many students travel home -> fewer meals, except sometimes local events raise dinner
                val *= 0.55 if meal != 'dinner' else 0.70
            # natural noise
            val *= rng.normal(1.0, 0.06)
            rows.append({
                'day_of_week': dow,
                'is_holiday': is_holiday,
                'weather': weather,
                'meal_type': meal,
                'meals_served': max(5, round(val)),
            })
    return pd.DataFrame(rows)


class DemandModel:
    def __init__(self):
        self.df = generate_synthetic_data()
        self.weather_map = {w: idx for idx, w in enumerate(WEATHER_TYPES)}
        self.meal_map = {m: idx for idx, m in enumerate(MEAL_TYPES)}
        X = self._featurize(self.df)
        y = self.df['meals_served'].values
        self.model = RandomForestRegressor(n_estimators=150, max_depth=8, random_state=42)
        self.model.fit(X, y)

    def _featurize(self, df):
        return np.column_stack([
            df['day_of_week'].values,
            df['is_holiday'].values,
            df['weather'].map(self.weather_map).values,
            df['meal_type'].map(self.meal_map).values,
        ])

    def predict(self, day_of_week, is_holiday, weather):
        weather = weather if weather in self.weather_map else 'clear'
        preds = {}
        for meal in MEAL_TYPES:
            row = pd.DataFrame([{
                'day_of_week': day_of_week,
                'is_holiday': int(is_holiday),
                'weather': weather,
                'meal_type': meal,
            }])
            X = self._featurize(row)
            preds[meal] = int(round(self.model.predict(X)[0]))
        return preds


# Singleton, trained once at process start
_model = None


def get_model():
    global _model
    if _model is None:
        _model = DemandModel()
    return _model


def predict_for_date(target_date, is_holiday=False, weather='clear'):
    m = get_model()
    return m.predict(target_date.weekday(), is_holiday, weather)
