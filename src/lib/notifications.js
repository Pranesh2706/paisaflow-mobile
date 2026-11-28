// Phone notifications for PaisaFlow (local only, nothing goes through a server).
// 1) Budget alerts: "Food budget 80% used" and "Food budget exceeded".
// 2) Recurring reminders: "Rent (₹12,000) is due tomorrow".

import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { store } from "./api";

const ALERTED_KEY = "paisaflow_budget_alerts"; // remembers which alerts were already sent
const REMINDER_HOUR = 9; // recurring reminders arrive at 9 AM the day before

// Show notifications even while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let permission = null;
let channelReady = false; // our own Android channel; Expo Go sometimes refuses to create it

// Android only: which notification channel to use (Expo Go's default if ours failed).
const channel = () =>
  Platform.OS === "android" && channelReady ? { channelId: "alerts" } : {};

export async function setupNotifications() {
  if (Platform.OS === "web") return false;
  if (Platform.OS === "android") {
    try {
      await Notifications.setNotificationChannelAsync("alerts", {
        name: "Budget alerts & reminders",
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#22C55E",
        sound: "default",
      });
      channelReady = true;
    } catch (e) {
      // Expo Go on some phones fails here; the default channel still works.
      channelReady = false;
    }
  }
  const current = await Notifications.getPermissionsAsync();
  permission = current.granted
    ? current
    : await Notifications.requestPermissionsAsync();
  return permission.granted;
}

const canNotify = () => Platform.OS !== "web" && permission?.granted;

function sendNow(title, body) {
  return Notifications.scheduleNotificationAsync({
    content: { title, body },
    trigger: channelReady ? channel() : null, // null = show right now
  });
}

// ---------- Budget alerts ----------

// Budgets are monthly; the budget amount is stored in `limit`.
const budgetLimit = (b) => Number(b.limit ?? b.amount ?? 0);

export async function checkBudgets({ transactions, budgets, settings, money }) {
  if (!canNotify() || !budgets?.length) return;

  const month = new Date().toISOString().slice(0, 7); // "2026-11"
  const warnAt = Number(settings?.budgetAlertPercent) || 80;

  // This month's spending per category.
  const spent = {};
  for (const t of transactions) {
    if (t.type !== "expense" || !String(t.date).startsWith(month)) continue;
    spent[t.category] = (spent[t.category] || 0) + Number(t.amount || 0);
  }

  let alerted = {};
  try {
    alerted = JSON.parse((await store.get(ALERTED_KEY)) || "{}");
  } catch {
    alerted = {};
  }
  // Forget alerts from earlier months.
  for (const key of Object.keys(alerted))
    if (!key.startsWith(month)) delete alerted[key];

  let changed = false;
  for (const b of budgets) {
    const limit = budgetLimit(b);
    if (!(limit > 0)) continue;
    const used = spent[b.category] || 0;
    const pct = Math.round((used / limit) * 100);

    const overKey = `${month}|${b.category}|100`;
    const warnKey = `${month}|${b.category}|${warnAt}`;

    if (pct >= 100 && !alerted[overKey]) {
      await sendNow(
        `${b.category} budget exceeded`,
        `You've spent ${money(used)} of your ${money(limit)} budget this month.`,
      );
      alerted[overKey] = alerted[warnKey] = true;
      changed = true;
    } else if (pct >= warnAt && pct < 100 && !alerted[warnKey]) {
      await sendNow(
        `${b.category} budget ${pct}% used`,
        `${money(limit - used)} left for this month.`,
      );
      alerted[warnKey] = true;
      changed = true;
    }
  }
  if (changed) await store.set(ALERTED_KEY, JSON.stringify(alerted));
}

// ---------- Recurring reminders ----------

// Clears old reminders and schedules one for each recurring item, the day before it's due.
export async function scheduleRecurringReminders({ recurring, money }) {
  if (!canNotify()) return;
  await Notifications.cancelAllScheduledNotificationsAsync();

  const now = Date.now();
  for (const item of recurring || []) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.nextDate || "")) continue;
    const [y, m, d] = item.nextDate.split("-").map(Number);
    const when = new Date(y, m - 1, d - 1, REMINDER_HOUR, 0, 0);
    if (when.getTime() <= now) continue;

    const what = item.type === "income" ? "is expected" : "is due";
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `${item.name} ${what} tomorrow`,
        body: `${money(Number(item.amount))} · ${item.category}. Open PaisaFlow to record it.`,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: when,
        ...channel(),
      },
    });
  }
}
