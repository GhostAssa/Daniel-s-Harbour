# Project: Premier League Match Predictor

Goal: predict home win / draw / away win for Premier League matches, benchmark against bookmaker odds, and keep a public live record of predictions made before kick-off. Deadline: model by Dec 16; live record runs through the launch.

Environment: Colab or local Python 3.11+. Libraries: `pandas`, `numpy`, `scikit-learn`, `xgboost`, `matplotlib`.

## Agent instructions

### 1. Data
- Source: football-data.co.uk Premier League CSVs (`E0.csv`) for the 2010/11 season through the current season. Key columns: `Date`, `HomeTeam`, `AwayTeam`, `FTHG`, `FTAG`, `FTR`, and closing odds (`B365H/D/A` or `PSCH/D/A`, whichever exists).
- Upcoming fixtures: the site's `fixtures.csv`.
- Normalise team names across seasons with a mapping table `team_names.json`.

### 2. Features (computed only from matches before the one being predicted)
- Elo rating per team (K = 20, home advantage 60 points, carry 80% of rating across seasons, reset promoted teams to 1400).
- Rolling last-5 and last-10: points per game, goals for, goals against, shots and shots on target if available.
- Home and away form separately.
- Days since last match.
- Write a test that confirms no feature uses data from the match day or later.

### 3. Models
- Baselines: always-home-win; bookmaker implied probabilities (invert odds, remove the overround by normalising).
- Multinomial logistic regression on standardised features.
- XGBoost (`multi:softprob`), tuned with time-series cross-validation (train on seasons before, validate on the next season).
- Train on 2010/11–2023/24, validate 2024/25, test on 2025/26. Never shuffle.

### 4. Evaluation
- Accuracy, multiclass log loss, Brier score, and a calibration curve (`calibration.png`).
- Compare every model against the bookmaker baseline in one table. Being close to the bookmakers is a good result; say so honestly.
- `results.json` with all metrics and `calibration_points.json` for the site's `calibration-line` visual.

### 5. Live record
- `predict.py`: pulls the latest results and fixtures, updates features, and writes predictions for the next matchweek to `live/predictions_<YYYY-MM-DD>.csv` with a timestamp before kick-off.
- `score.py`: after matches, fills in outcomes and updates `live/record.json` (running accuracy, log loss, number of matches).
- Commit predictions to GitHub before kick-off; the commit timestamp is the proof.

### 6. Output
- `README.md` and `portfolio.mdx` (cluster `prediction`, visual `calibration-line`, headline metric = live accuracy over N matches).

## Error fallbacks
- Odds columns missing for a season: use whichever bookmaker column exists; if none, drop that season from the bookmaker comparison only.
- Fixtures file not yet published: build fixtures from a manually entered `fixtures_manual.csv`.
- Team name mismatch: fail loudly with the unmatched name, never silently drop matches.
- XGBoost overfits (validation log loss worse than logistic regression): keep logistic regression as the main model and report it.
