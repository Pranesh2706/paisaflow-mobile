# PaisaFlow 💸

A personal finance and expense tracker for Android and iOS, built for India.
Scan a bill with your camera and AI fills in the expense. Set budgets, save toward goals,
get reminders for recurring bills, and ask the AI about your own spending.
Amounts are shown in ₹ with Indian number formatting.

**Stack:** React Native 0.88 · Expo SDK 58 · React Navigation ·
API: [paisaflow-backend](https://github.com/Pranesh2706/paisaflow-backend) (Node.js, Express, PostgreSQL, Google Gemini)

<p align="center">
  <img src="docs/screenshots/home.jpg" width="180" alt="Home: balance, quick actions, AI insight, monthly spending" />
  &nbsp;
  <img src="docs/screenshots/scan.jpg" width="180" alt="Scan a bill with the camera" />
  &nbsp;
  <img src="docs/screenshots/ai.jpg" width="180" alt="PaisaFlow AI: suggested questions in English and Tamil" />
  &nbsp;
  <img src="docs/screenshots/ai-chat.jpg" width="180" alt="AI chat answering how much was spent this month" />
</p>
<p align="center"><sub>Home · Scan a bill · PaisaFlow AI · AI chat</sub></p>

## Features

- 📷 **Bill scanning:** take a photo or pick one from the gallery. AI reads the amount, date, shop and items and suggests a category. If AI is busy, it falls back to on-server OCR.
- 🤖 **PaisaFlow AI:** insights about your spending, plus a chat where you can ask things like "How much did I spend on food this month?", in English or Tamil ("Indha maasam food-ku evlo selavu?")
- 💰 **Transactions:** add, edit, delete, search and filter income and expenses
- 📊 **Analytics:** monthly trends and category breakdowns
- 🎯 **Budgets:** monthly limit per category, with a notification at 80% and when you go over
- 🏦 **Savings goals:** target, amount saved so far and deadline
- 🔁 **Recurring payments:** rent, subscriptions and salary, with a reminder the day before
- 📴 **Works offline:** your data is kept on the phone. Changes made without internet sync automatically when you're back online.
- 🔒 **App lock:** fingerprint, face or phone PIN when the app opens or after 30 seconds in the background
- 🔐 **Secure login:** the login token is stored in the phone's encrypted storage (SecureStore)

## Project structure

```
├── App.js                 Navigation: login/register, bottom tabs, screens
├── app.json               Expo config: name, icons, permissions, plugins
├── eas.json               Build profiles (development, preview, production)
├── assets/                App icon, splash screen
├── docs/screenshots/      Screenshots used in this README
├── backend/               Link to the paisaflow-backend repo (git submodule)
└── src/
    ├── screens/           One file per screen (Home, Scan, AI Chat, Budgets, …)
    ├── components/        Shared UI, charts, app lock, offline banner
    ├── context/           AuthContext (login), FinanceContext (all money data)
    ├── lib/               API client, offline storage, notifications, formatting, stats
    ├── config.js          Which API address the app uses
    └── theme.js           Colours, fonts, spacing
```

## Run it locally

You need **Node.js 20+** and the **Expo Go** app on your phone.

```bash
git clone --recurse-submodules https://github.com/Pranesh2706/paisaflow-mobile.git
cd paisaflow-mobile
npm install
npm start
```

Scan the QR code with Expo Go (Android) or the Camera app (iOS).

**Which API does it use?** This is worked out automatically in `src/config.js`:

| How you run it                                      | API used                                                   |
| --------------------------------------------------- | ---------------------------------------------------------- |
| `npm start` with the backend running on your laptop | `http://<your-laptop-IP>:5000/api`, detected automatically |
| `npm start` with a tunnel, or no local backend      | The live Railway API                                       |
| EAS builds                                          | The address set in `eas.json`                              |

To force a specific address, copy `.env.example` to `.env.local` and set `EXPO_PUBLIC_API_URL`.

To run the backend on your laptop, see [paisaflow-backend](https://github.com/Pranesh2706/paisaflow-backend).

## Build the app

Builds use [EAS](https://docs.expo.dev/build/introduction/):

| Command                     | What you get                                                        |
| --------------------------- | ------------------------------------------------------------------- |
| `npm run build:preview`     | Android APK to install and share for testing                        |
| `npm run build:prod`        | Android App Bundle for the Play Store                               |
| `npm run build:ios:preview` | iOS build for testing                                               |
| `npm run build:ios:prod`    | iOS build for the App Store                                         |
| `npm run build:dev`         | Development build (for native modules that Expo Go doesn't include) |

## Permissions

| Permission            | Why                                                                                          |
| --------------------- | -------------------------------------------------------------------------------------------- |
| Camera                | Scanning bills                                                                               |
| Photos                | Picking a bill photo from the gallery                                                        |
| Face ID / fingerprint | App lock                                                                                     |
| Notifications         | Budget alerts and recurring payment reminders (all on the phone, nothing sent from a server) |

The microphone permission is explicitly blocked.

## Related

- **[paisaflow-backend](https://github.com/Pranesh2706/paisaflow-backend):** the API this app talks to (hosted on Railway)

## Author

**Pranesh Raja**: [GitHub @Pranesh2706](https://github.com/Pranesh2706)
