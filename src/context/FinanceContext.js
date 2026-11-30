import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AppState } from "react-native";
import { useNetworkState } from "expo-network";
import { useAuth } from "./AuthContext";
import { api, isOfflineError, saveToken } from "../lib/api";
import {
  readCache,
  writeCache,
  readQueue,
  writeQueue,
  enqueue,
  tempId,
} from "../lib/offline";
import { makeMoney, makeDate, advanceDate, todayISO } from "../lib/format";
import {
  setupNotifications,
  checkBudgets,
  scheduleRecurringReminders,
} from "../lib/notifications";

// Same data and same backend routes as the website (/api/finance/...).

export const DEFAULT_SETTINGS = {
  currency: "INR",
  dateFormat: "DD MMM YYYY",
  budgetAlertPercent: 80,
  openingBalance: 0,
};

const empty = {
  transactions: [],
  categories: [],
  budgets: [],
  goals: [],
  recurring: [],
  profile: {},
  settings: DEFAULT_SETTINGS,
};

const FinanceContext = createContext(null);

const normalize = (d) => ({
  ...empty,
  ...d,
  settings: { ...DEFAULT_SETTINGS, ...(d?.settings || {}) },
});

// Pure helpers so online saves, offline saves and syncing all change data the same way.
function withUpdated(d, collection, id, saved) {
  const before = d[collection].find((x) => x.id === id);
  const next = {
    ...d,
    [collection]: d[collection].map((x) => (x.id === id ? saved : x)),
  };
  // Renaming a category renames it everywhere (the server does the same).
  if (collection === "categories" && before && saved.name !== before.name) {
    const rename = (x) =>
      x.category === before.name ? { ...x, category: saved.name } : x;
    next.transactions = next.transactions.map(rename);
    next.budgets = next.budgets.map(rename);
    next.recurring = next.recurring.map(rename);
  }
  return next;
}

function withRemoved(d, collection, id) {
  const next = {
    ...d,
    [collection]: d[collection].filter((x) => x.id !== id),
  };
  if (collection === "categories") {
    const gone = d.categories.find((c) => c.id === id);
    if (gone)
      next.budgets = next.budgets.filter((b) => b.category !== gone.name);
  }
  return next;
}

export function FinanceProvider({ children }) {
  const { user, updateUser } = useAuth();
  const uid = user?.id || user?.email;
  const [data, setData] = useState(empty);
  const dataRef = useRef(data);
  dataRef.current = data;
  const [ready, setReady] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // ---------- Offline state ----------
  const net = useNetworkState();
  // Unknown (still checking) counts as online.
  const deviceOnline =
    net.isConnected !== false && net.isInternetReachable !== false;
  const deviceOnlineRef = useRef(deviceOnline);
  deviceOnlineRef.current = deviceOnline;
  const [serverReachable, setServerReachable] = useState(true);
  const [pendingChanges, setPendingChanges] = useState(0);
  const [syncProblem, setSyncProblem] = useState("");
  const hasData = useRef(false); // true once there's cached or fresh data to show
  const queueRef = useRef([]); // changes waiting to be sent to the server
  const idMap = useRef({}); // temporary id -> real server id
  const syncing = useRef(false);

  const saveQueue = useCallback(
    (next) => {
      queueRef.current = next;
      setPendingChanges(next.length);
      writeQueue(uid, next).catch((e) =>
        console.log("Saving offline queue failed:", e?.message),
      );
    },
    [uid],
  );

  // Downloads everything from the server. With saved data on the phone,
  // a failure just keeps showing that data instead of an error screen.
  const fetchFresh = useCallback(async () => {
    try {
      const d = await api("/finance/bootstrap");
      setData(normalize(d));
      hasData.current = true;
      setServerReachable(true);
      setError("");
    } catch (e) {
      if (isOfflineError(e)) setServerReachable(false);
      if (!hasData.current) setError(e.message);
    } finally {
      setReady(true);
    }
  }, []);

  // Sends queued offline changes to the server, oldest first.
  // Stops (and keeps the rest) as soon as the server can't be reached.
  const sync = useCallback(async () => {
    if (syncing.current) return;
    syncing.current = true;
    let rejected = 0;
    try {
      while (queueRef.current.length) {
        const op = queueRef.current[0];
        op.sending = true; // stops new edits merging into a request already in flight
        try {
          if (op.op === "add") {
            const saved = await api(`/finance/${op.collection}`, {
              method: "POST",
              body: op.body,
            });
            idMap.current[op.id] = saved.id;
            // Swap the temporary id for the real one; local edits made since then win.
            setData((d) => ({
              ...d,
              [op.collection]: d[op.collection].map((x) =>
                x.id === op.id ? { ...saved, ...x, id: saved.id } : x,
              ),
            }));
            saveQueue(
              queueRef.current
                .slice(1)
                .map((q) => (q.id === op.id ? { ...q, id: saved.id } : q)),
            );
          } else if (op.op === "update") {
            await api(`/finance/${op.collection}/${op.id}`, {
              method: "PUT",
              body: op.body,
            });
            saveQueue(queueRef.current.slice(1));
          } else {
            await api(`/finance/${op.collection}/${op.id}`, {
              method: "DELETE",
            }).catch((e) => {
              if (e.status !== 404) throw e; // already gone is fine
            });
            saveQueue(queueRef.current.slice(1));
          }
        } catch (e) {
          op.sending = false;
          if (isOfflineError(e)) {
            setServerReachable(false);
            return;
          }
          // Server trouble, timeout or logged out: keep the change and try later.
          if (!e.status || e.status >= 500 || e.status === 401) return;
          // The server refused this change (e.g. invalid data): drop it so the rest can sync.
          console.log("Offline change rejected:", op.op, op.collection, e.message);
          rejected += 1;
          saveQueue(queueRef.current.slice(1));
        }
      }
      setServerReachable(true);
    } finally {
      syncing.current = false;
      if (rejected) {
        setSyncProblem(
          `${rejected} offline change${rejected === 1 ? "" : "s"} couldn't be saved by the server.`,
        );
      }
    }
  }, [saveQueue]);

  // Sync first, then download fresh data, so the server copy includes offline edits.
  const syncAndRefresh = useCallback(async () => {
    await sync();
    if (!queueRef.current.length) await fetchFresh();
  }, [sync, fetchFresh]);

  // App start / login: show the saved copy instantly, then update from the server.
  useEffect(() => {
    if (!uid) return;
    let alive = true;
    (async () => {
      const [cached, queue] = await Promise.all([
        readCache(uid),
        readQueue(uid),
      ]);
      if (!alive) return;
      queueRef.current = queue.map((q) => ({ ...q, sending: false }));
      setPendingChanges(queue.length);
      if (cached) {
        setData(normalize(cached));
        hasData.current = true;
        setReady(true);
      }
      await syncAndRefresh();
    })();
    return () => {
      alive = false;
    };
  }, [uid, syncAndRefresh]);

  // Keep the saved copy up to date (short delay so quick edits are written once).
  useEffect(() => {
    if (!uid || !hasData.current) return;
    const t = setTimeout(() => {
      writeCache(uid, data).catch((e) =>
        console.log("Saving offline copy failed:", e?.message),
      );
    }, 400);
    return () => clearTimeout(t);
  }, [uid, data]);

  // Back online: send queued changes and refresh.
  const wasOnline = useRef(deviceOnline);
  useEffect(() => {
    if (deviceOnline && !wasOnline.current && hasData.current) syncAndRefresh();
    wasOnline.current = deviceOnline;
  }, [deviceOnline, syncAndRefresh]);

  // App brought back to the front with changes still waiting: try again.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active" && queueRef.current.length) syncAndRefresh();
    });
    return () => sub.remove();
  }, [syncAndRefresh]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await syncAndRefresh();
    setRefreshing(false);
  }, [syncAndRefresh]);

  // Saves go straight to the server when possible. Without internet (or while
  // older offline changes are still waiting, to keep their order) they're
  // applied on the phone right away and queued for later.
  const canSendNow = () =>
    deviceOnlineRef.current && queueRef.current.length === 0;

  const queueChange = useCallback(
    (op) => {
      saveQueue(enqueue(queueRef.current, op));
      if (deviceOnlineRef.current) sync();
    },
    [saveQueue, sync],
  );

  const add = useCallback(
    async (collection, item) => {
      if (canSendNow()) {
        try {
          const saved = await api(`/finance/${collection}`, {
            method: "POST",
            body: item,
          });
          setData((d) => ({ ...d, [collection]: [saved, ...d[collection]] }));
          setServerReachable(true);
          return saved;
        } catch (e) {
          if (!isOfflineError(e)) throw e;
          setServerReachable(false);
        }
      }
      const local = {
        ...item,
        id: tempId(),
        createdAt: new Date().toISOString(),
      };
      setData((d) => ({ ...d, [collection]: [local, ...d[collection]] }));
      queueChange({ op: "add", collection, id: local.id, body: item });
      return local;
    },
    [queueChange],
  );

  const update = useCallback(
    async (collection, rawId, changes) => {
      // A screen may still hold the temporary id of an item that has since synced.
      const id = idMap.current[rawId] ?? rawId;
      if (canSendNow()) {
        try {
          const saved = await api(`/finance/${collection}/${id}`, {
            method: "PUT",
            body: changes,
          });
          setData((d) => withUpdated(d, collection, id, saved));
          setServerReachable(true);
          return saved;
        } catch (e) {
          if (!isOfflineError(e)) throw e;
          setServerReachable(false);
        }
      }
      const before = dataRef.current[collection].find((x) => x.id === id);
      const local = { ...before, ...changes, id };
      setData((d) => withUpdated(d, collection, id, local));
      queueChange({ op: "update", collection, id, body: changes });
      return local;
    },
    [queueChange],
  );

  const remove = useCallback(
    async (collection, rawId) => {
      const id = idMap.current[rawId] ?? rawId;
      if (canSendNow()) {
        try {
          await api(`/finance/${collection}/${id}`, { method: "DELETE" });
          setData((d) => withRemoved(d, collection, id));
          setServerReachable(true);
          return;
        } catch (e) {
          if (!isOfflineError(e)) throw e;
          setServerReachable(false);
        }
      }
      setData((d) => withRemoved(d, collection, id));
      queueChange({ op: "remove", collection, id });
    },
    [queueChange],
  );

  // Profile, settings, password and reset need the server (they aren't queued).
  const updateProfile = useCallback(
    async (changes) => {
      const saved = await api("/finance/profile", {
        method: "PUT",
        body: changes,
      });
      setData((d) => ({ ...d, profile: saved }));
      if (saved?.name) updateUser({ name: saved.name });
    },
    [updateUser],
  );

  const updateSettings = useCallback(async (changes) => {
    const saved = await api("/finance/settings", {
      method: "PUT",
      body: changes,
    });
    setData((d) => ({ ...d, settings: { ...DEFAULT_SETTINGS, ...saved } }));
  }, []);

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    const res = await api("/finance/password", {
      method: "PUT",
      body: { currentPassword, newPassword },
    });
    // The server logs out every other device and sends this phone a new token.
    // Save it, or the next request would log this phone out too.
    if (res?.token) await saveToken(res.token);
    return res;
  }, []);

  const resetAll = useCallback(async () => {
    await api("/finance/reset", { method: "DELETE" });
    saveQueue([]); // nothing left for queued changes to apply to
    await fetchFresh();
  }, [saveQueue, fetchFresh]);

  const contributeToGoal = useCallback(
    (goal, amount) =>
      update("goals", goal.id, {
        saved: Math.max(0, (Number(goal.saved) || 0) + Number(amount)),
      }),
    [update],
  );

  // Records a recurring item as a real transaction and moves it to the next date.
  const postRecurring = useCallback(
    async (item) => {
      await add("transactions", {
        name: item.name,
        amount: Number(item.amount),
        type: item.type,
        category: item.category,
        date: item.nextDate || todayISO(),
        paymentMethod: item.paymentMethod || "",
        note: "Recurring",
      });
      await update("recurring", item.id, {
        nextDate: advanceDate(item.nextDate, item.frequency),
      });
    },
    [add, update],
  );

  const categoryByName = useMemo(() => {
    const map = {};
    data.categories.forEach((c) => (map[c.name] = c));
    return map;
  }, [data.categories]);

  const money = useMemo(
    () => makeMoney(data.settings.currency),
    [data.settings.currency],
  );
  const fmtDate = useMemo(
    () => makeDate(data.settings.dateFormat),
    [data.settings.dateFormat],
  );

  // ---------- Notifications ----------
  const [notifyOn, setNotifyOn] = useState(false);

  // Ask for notification permission once the data has loaded.
  useEffect(() => {
    if (!ready) return;
    setupNotifications()
      .then(setNotifyOn)
      .catch((e) => {
        console.log("Notification setup failed:", e?.message);
        setNotifyOn(false);
      });
  }, [ready]);

  // Budget alerts: re-checked whenever transactions or budgets change.
  useEffect(() => {
    if (!notifyOn) return;
    checkBudgets({
      transactions: data.transactions,
      budgets: data.budgets,
      settings: data.settings,
      money,
    }).catch((e) => console.log("Budget alert failed:", e.message));
  }, [notifyOn, data.transactions, data.budgets, data.settings, money]);

  // Recurring reminders: rescheduled whenever the recurring list changes.
  useEffect(() => {
    if (!notifyOn) return;
    scheduleRecurringReminders({ recurring: data.recurring, money }).catch(
      (e) => console.log("Recurring reminders failed:", e.message),
    );
  }, [notifyOn, data.recurring, money]);

  const value = {
    ...data,
    ready,
    refreshing,
    error,
    reload: syncAndRefresh,
    refresh,
    offline: !deviceOnline || !serverReachable,
    pendingChanges,
    syncNow: syncAndRefresh,
    syncProblem,
    clearSyncProblem: () => setSyncProblem(""),
    categoryByName,
    money,
    fmtDate,
    add,
    update,
    remove,
    updateProfile,
    updateSettings,
    changePassword,
    resetAll,
    contributeToGoal,
    postRecurring,
  };

  return (
    <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>
  );
}

export const useFinance = () => useContext(FinanceContext);
