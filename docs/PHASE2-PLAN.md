# כמהקל? — Phase 2 Feature Plan

> מצלם. מודד. יודע כמה קל.

## Phase 1 (Done)

- [x] Home screen with action cards
- [x] Chat with GPT-4o (text + image analysis)
- [x] BMI Calculator
- [x] User Profile (basic info + daily calorie calc)
- [x] Google Sign-in (Firebase, guest mode for dev)
- [x] Cloudflare Pages deployment ready
- [x] Hebrew RTL UI

---

## Phase 2 Features

### 1. Food Logging & 30-Day Tracking

**Goal:** Let users log every meal and track calories over time.

**How it works:**
- After the AI analyzes a food photo/question, a "שמור ארוחה" (Save Meal) button appears
- User confirms the meal name, calorie count (editable), and meal type (breakfast/lunch/dinner/snack)
- Meals are saved to `localStorage` (keyed by date)
- A "היום שלי" (My Day) view shows today's logged meals and total calories vs. daily target

**Data model:**
```json
{
  "date": "2026-06-17",
  "meals": [
    {
      "id": "uuid",
      "type": "lunch",
      "name": "פיצה מרגריטה",
      "calories": 280,
      "image": "data:image/...",  // optional thumbnail
      "timestamp": "2026-06-17T12:30:00",
      "source": "ai" | "manual"
    }
  ]
}
```

**Storage:** localStorage for MVP. Key: `kamakal_log_YYYY-MM-DD`

---

### 2. Progress Dashboard

**Goal:** Visualize calorie intake trends over 7/14/30 days.

**Views:**
- **Daily bar chart** — calories per day vs. target (green = under, red = over)
- **Weekly average** — rolling 7-day average
- **Streak counter** — consecutive days logged
- **Summary cards** — avg daily intake, best day, total meals logged

**Implementation:**
- Pure CSS/SVG bars (no charting library needed for MVP)
- Time range toggle: 7 / 14 / 30 days
- Data read from localStorage meal logs

---

### 3. Enhanced User Profile

**Goal:** Complete profile with personal info that feeds into calorie calculations.

**Fields:**
- Name, gender, age
- Height (cm), current weight (kg)
- Target weight (kg)
- Activity level (sedentary / light / moderate / active / very active)
- Dietary preferences (optional tags: vegan, vegetarian, gluten-free, etc.)
- Daily calorie goal (auto-calculated or manual override)

**Calorie formula:** Mifflin-St Jeor (already implemented) with goal adjustment:
- Lose weight: TDEE - 500 kcal
- Maintain: TDEE
- Gain weight: TDEE + 500 kcal

**Storage:** localStorage key `kamakal_profile`

---

### 4. Recommended Daily Calorie Calculator

**Goal:** Standalone calculator page (separate from profile) that anyone can use.

**Inputs:**
- Gender, age, height, weight
- Activity level
- Goal (lose / maintain / gain)

**Output:**
- BMR (Basal Metabolic Rate)
- TDEE (Total Daily Energy Expenditure)
- Recommended daily intake based on goal
- Macro split suggestion (protein / carbs / fat percentages)

**Note:** This overlaps with profile — if profile is filled, auto-populate inputs.

---

### 5. "My Day" View (Today's Summary)

**Goal:** Quick glance at today's food log from the home screen.

**Design:**
- Card on home page showing: "היום אכלת X קלוריות מתוך Y"
- Progress ring/bar showing percentage of daily goal
- Quick-add button for manual calorie entry
- Tap to expand and see individual meals

---

### 6. Weight Tracking

**Goal:** Log weight over time, see trend.

**How:**
- Simple weight input on profile page or dedicated widget
- Weekly weigh-in reminder (optional)
- Line chart showing weight over 30/60/90 days
- BMI auto-updates as weight changes

**Storage:** localStorage key `kamakal_weight_log`
```json
[
  { "date": "2026-06-17", "weight": 75.2 },
  { "date": "2026-06-24", "weight": 74.8 }
]
```

---

## Implementation Priority

| Priority | Feature | Effort | Impact | Status |
|----------|---------|--------|--------|--------|
| 1 | Food Logging (save meal from chat) | Medium | High | Done |
| 2 | My Day view (today's summary on home) | Small | High | Done |
| 3 | Enhanced User Profile | Small | Medium | Done |
| 4 | Daily Calorie Calculator | Small | Medium | Done |
| 5 | Progress Dashboard (charts) | Medium | High | Done |
| 6 | Weight Tracking | Small | Medium | Done |

---

## Technical Decisions

- **Storage:** Firebase Cloud Firestore (NoSQL)
  - Already using Firebase for auth — same project, zero extra setup
  - Multi-device sync out of the box (data follows Google account)
  - Free tier: 50k reads/day, 20k writes/day (more than enough)
  - No server-side code needed — Firestore JS SDK talks directly from the client
- **No new dependencies** for charts — use SVG/CSS for progress bars and simple charts
- **Data retention:** unlimited (Firestore free tier: 1GB storage)
- **Export:** Future option to export data as CSV/JSON

## Firestore Data Structure

```
users/{uid}/
  profile: { gender, age, height, weight, targetWeight, activity, goal, dailyCalorieTarget }

users/{uid}/meals/{mealId}
  { date, type, name, calories, image?, timestamp, source }

users/{uid}/weight/{entryId}
  { date, weight }
```

- `uid` = Firebase Auth user ID (automatic from Google sign-in)
- Queries: meals by date range, weight by date range
- Security rules: users can only read/write their own data
