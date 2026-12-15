import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
  Activity,
  AlertCircle,
  Bell,
  BellOff,
  BellRing,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  History,
  Loader2,
  Pencil,
  Pill,
  Plus,
  RefreshCw,
  Search,
  SkipForward,
  Trash2,
  Utensils,
  X,
  XCircle
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import DatePicker from "../components/DatePicker";
import "../styles/reminders.css";

const API_URL = "http://localhost:5000/api/reminders";
const MEDICINE_TYPES = ["Tablet", "Capsule", "Syrup", "Injection", "Other"];
const FREQUENCIES = [
  "Once Daily",
  "Twice Daily",
  "Three Times Daily",
  "Custom"
];
const FOOD_INSTRUCTIONS = ["Before Food", "After Food", "With Food"];
const FREQUENCY_TIME_COUNTS = {
  "Once Daily": 1,
  "Twice Daily": 2,
  "Three Times Daily": 3
};
const MAX_CUSTOM_TIMES = 12;
const FILTERS = ["All", "Active", "Upcoming", "Completed"];
const NOTIFY_STORAGE_KEY = "mm-med-reminder-notify-state";
const DUE_WINDOW_MS = 15 * 60 * 1000;
const SNOOZE_MS = 10 * 60 * 1000;

const pad = (value) => String(value).padStart(2, "0");

const toDateString = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const getTodayString = () => toDateString(new Date());

const parseDateString = (value) => {
  const [year, month, day] = String(value || "")
    .split("-")
    .map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
};

const addDaysToDateString = (dateString, days) => {
  const date = parseDateString(dateString);
  date.setDate(date.getDate() + days);
  return toDateString(date);
};

const formatDate = (value) => {
  if (!value) return "";
  const date = parseDateString(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
};

const formatTime = (value) => {
  if (!value) return "";
  const [hours, minutes] = value.split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return value;
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${pad(minutes)} ${suffix}`;
};

const formatDateTime = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit"
  });
};

const formatRelativeDate = (dateString, todayString) => {
  const target = parseDateString(dateString);
  const today = parseDateString(todayString);
  const diff = Math.round((target.getTime() - today.getTime()) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return formatDate(dateString);
};

const getCourseStatus = (medicine, todayString) => {
  if (medicine.startDate > todayString) return "Upcoming";
  if (medicine.endDate < todayString) return "Completed";
  return "Active";
};

const getDoseLog = (medicine, date, time) =>
  (medicine.doseLogs || []).find(
    (log) => log.date === date && log.time === time
  ) || null;

const getDoseListForDate = (reminders, dateString) => {
  const doses = [];
  for (const medicine of reminders) {
    if (dateString < medicine.startDate || dateString > medicine.endDate) {
      continue;
    }
    for (const time of medicine.reminderTimes || []) {
      const log = getDoseLog(medicine, dateString, time);
      doses.push({
        reminder: medicine,
        date: dateString,
        time,
        status: log?.status || "Pending",
        markedAt: log?.markedAt || null
      });
    }
  }
  return doses.sort(
    (a, b) =>
      a.time.localeCompare(b.time) ||
      a.reminder.medicineName.localeCompare(b.reminder.medicineName)
  );
};

const getUpcomingDoses = (reminders, now, limit = 5, windowDays = 370) => {
  const todayString = toDateString(now);
  const windowEnd = addDaysToDateString(todayString, windowDays - 1);
  const nowMs = now.getTime();
  const results = [];

  for (const medicine of reminders) {
    if (medicine.endDate < todayString) continue;
    const times = [...(medicine.reminderTimes || [])].sort();
    if (times.length === 0) continue;

    let cursor =
      medicine.startDate > todayString ? medicine.startDate : todayString;
    let guard = 0;

    while (
      cursor <= medicine.endDate &&
      cursor <= windowEnd &&
      guard < 400 &&
      results.length < limit * 3
    ) {
      if (cursor >= medicine.startDate) {
        for (const time of times) {
          const [hours, minutes] = time.split(":").map(Number);
          const [year, month, day] = cursor.split("-").map(Number);
          const scheduledAt = new Date(
            year,
            month - 1,
            day,
            hours,
            minutes,
            0,
            0
          ).getTime();

          if (scheduledAt <= nowMs) continue;

          if (cursor === todayString) {
            const log = getDoseLog(medicine, cursor, time);
            if (
              log &&
              ["Taken", "Missed", "Skipped"].includes(log.status)
            ) {
              continue;
            }
          }

          results.push({
            reminder: medicine,
            date: cursor,
            time,
            timestamp: scheduledAt
          });
        }
      }
      cursor = addDaysToDateString(cursor, 1);
      guard += 1;
    }
  }

  results.sort((a, b) => a.timestamp - b.timestamp);
  return results.slice(0, limit);
};

const createEmptyForm = () => ({
  medicineName: "",
  dosage: "",
  medicineType: "Tablet",
  frequency: "Once Daily",
  reminderTimes: [""],
  startDate: getTodayString(),
  endDate: "",
  foodInstructions: "After Food",
  additionalNotes: ""
});

// Used only for notification dedupe/snooze metadata; medicine data lives in MongoDB.
const readNotifyState = () => {
  try {
    const raw = window.localStorage.getItem(NOTIFY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const cleaned = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (
        value &&
        typeof value === "object" &&
        (value.updatedAt || 0) >= cutoff
      ) {
        cleaned[key] = value;
      }
    }
    return cleaned;
  } catch {
    return {};
  }
};

const persistNotifyState = (state) => {
  try {
    window.localStorage.setItem(NOTIFY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage failures; in-memory notification state still works.
  }
};

export default function Reminders() {
  const { user } = useAuth();
  const isPatient = user?.role === "patient";

  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [alert, setAlert] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [now, setNow] = useState(() => new Date());

  const [formOpen, setFormOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState(null);
  const [form, setForm] = useState(createEmptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const [doseAction, setDoseAction] = useState({ key: "", status: "" });

  const [notificationPermission, setNotificationPermission] = useState(() => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      return "unsupported";
    }
    return Notification.permission;
  });
  const [notifyState, setNotifyState] = useState(() =>
    typeof window === "undefined" ? {} : readNotifyState()
  );
  const [activeNotification, setActiveNotification] = useState(null);
  const activeNotificationRef = useRef(null);
  const alertTimerRef = useRef(null);

  const showAlert = useCallback((type, message, autoHide = false) => {
    if (alertTimerRef.current) {
      window.clearTimeout(alertTimerRef.current);
      alertTimerRef.current = null;
    }
    setAlert({ type, message });
    if (autoHide) {
      alertTimerRef.current = window.setTimeout(() => {
        setAlert(null);
        alertTimerRef.current = null;
      }, 4500);
    }
  }, []);

  useEffect(
    () => () => {
      if (alertTimerRef.current) {
        window.clearTimeout(alertTimerRef.current);
      }
    },
    []
  );

  const fetchReminders = useCallback(
    async (showLoader = true) => {
      if (!isPatient) {
        setLoading(false);
        return;
      }
      if (showLoader) {
        setLoading(true);
        setLoadError("");
      }
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(API_URL, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!response.data?.success) {
          throw new Error(
            response.data?.message || "Failed to load medicine reminders"
          );
        }
        setReminders(
          Array.isArray(response.data.reminders)
            ? response.data.reminders
            : []
        );
        setLoadError("");
      } catch (error) {
        console.error("Error fetching medicine reminders:", error);
        setLoadError(
          error.response?.data?.message ||
            "Unable to load your medicine reminders. Please try again."
        );
      } finally {
        if (showLoader) setLoading(false);
      }
    },
    [isPatient]
  );

  useEffect(() => {
    fetchReminders(true);
  }, [fetchReminders]);

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      return undefined;
    }
    const syncPermission = () =>
      setNotificationPermission(Notification.permission);
    window.addEventListener("focus", syncPermission);
    return () => window.removeEventListener("focus", syncPermission);
  }, []);

  useEffect(() => {
    if (!formOpen && !deleteTarget) return undefined;
    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;
      if (deleteTarget && !deleting) {
        setDeleteTarget(null);
        setDeleteError("");
      } else if (formOpen && !saving) {
        setFormOpen(false);
        setEditingReminder(null);
        setFormErrors({});
        setFormError("");
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [formOpen, deleteTarget, saving, deleting]);

  useEffect(() => {
    if (!formOpen && !deleteTarget) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [formOpen, deleteTarget]);

  const todayString = toDateString(now);
  const currentTimeString = `${pad(now.getHours())}:${pad(now.getMinutes())}`;

  const todayDoses = useMemo(
    () => getDoseListForDate(reminders, todayString),
    [reminders, todayString]
  );

  const upcomingDoses = useMemo(
    () => getUpcomingDoses(reminders, now, 5),
    [reminders, now]
  );

  const nextDose = upcomingDoses[0] || null;

  const upcomingCount = useMemo(
    () => getUpcomingDoses(reminders, now, 200, 7).length,
    [reminders, now]
  );

  const history = useMemo(() => {
    const entries = [];
    for (const medicine of reminders) {
      for (const log of medicine.doseLogs || []) {
        if (!["Taken", "Missed", "Skipped"].includes(log.status)) continue;
        entries.push({
          id: `${medicine._id}-${log.date}-${log.time}`,
          reminder: medicine,
          date: log.date,
          time: log.time,
          status: log.status,
          markedAt: log.markedAt
        });
      }
    }
    return entries.sort((a, b) => {
      const fallbackA = `${a.date}T${a.time}:00`;
      const fallbackB = `${b.date}T${b.time}:00`;
      const timeA = new Date(a.markedAt || fallbackA).getTime();
      const timeB = new Date(b.markedAt || fallbackB).getTime();
      return timeB - timeA;
    });
  }, [reminders]);

  const stats = useMemo(() => {
    const totalMedicines = reminders.length;
    const activeMedicines = reminders.filter(
      (medicine) => getCourseStatus(medicine, todayString) === "Active"
    ).length;
    const completedDoses = reminders.reduce(
      (sum, medicine) =>
        sum +
        (medicine.doseLogs || []).filter((log) => log.status === "Taken")
          .length,
      0
    );
    const takenToday = todayDoses.filter(
      (dose) => dose.status === "Taken"
    ).length;
    return {
      totalMedicines,
      activeMedicines,
      todaysDoses: todayDoses.length,
      completedDoses,
      upcomingCount,
      historyCount: history.length,
      takenToday
    };
  }, [reminders, todayString, todayDoses, upcomingCount, history.length]);

  const statusCounts = useMemo(() => {
    const counts = { All: reminders.length, Active: 0, Upcoming: 0, Completed: 0 };
    for (const medicine of reminders) {
      counts[getCourseStatus(medicine, todayString)] += 1;
    }
    return counts;
  }, [reminders, todayString]);

  const filteredMedicines = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return reminders.filter((medicine) => {
      if (
        statusFilter !== "All" &&
        getCourseStatus(medicine, todayString) !== statusFilter
      ) {
        return false;
      }
      if (query && !medicine.medicineName.toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });
  }, [reminders, searchQuery, statusFilter, todayString]);

  const setNotificationEntry = useCallback((key, entry) => {
    setNotifyState((previous) => {
      const next = {
        ...previous,
        [key]: {
          ...(previous[key] || {}),
          ...entry,
          updatedAt: Date.now()
        }
      };
      persistNotifyState(next);
      return next;
    });
  }, []);

  const markNotificationResolved = useCallback((key) => {
    setNotifyState((previous) => {
      if (!previous[key]) return previous;
      const next = {
        ...previous,
        [key]: {
          ...previous[key],
          resolved: true,
          snoozedUntil: null,
          updatedAt: Date.now()
        }
      };
      persistNotifyState(next);
      return next;
    });
  }, []);

  const clearActiveNotificationForReminder = useCallback((reminderId) => {
    if (activeNotificationRef.current?.reminderId === reminderId) {
      activeNotificationRef.current = null;
      setActiveNotification(null);
    }
  }, []);

  const triggerNotification = useCallback(
    (dose) => {
      activeNotificationRef.current = dose;
      setNotificationEntry(dose.key, {
        notifiedAt: Date.now(),
        snoozedUntil: null,
        resolved: false
      });
      setActiveNotification(dose);

      if (
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        try {
          const browserNotification = new Notification(
            "Medicine Reminder",
            {
              body: `Time to take ${dose.medicineName} (${dose.dosage}) — scheduled for ${formatTime(
                dose.time
              )}.`,
              tag: dose.key
            }
          );
          browserNotification.onclick = () => {
            window.focus();
            browserNotification.close();
          };
        } catch (error) {
          console.error("Unable to show browser notification:", error);
        }
      }
    },
    [setNotificationEntry]
  );

  useEffect(() => {
    if (!isPatient || loading) return undefined;

    const checkDueDoses = () => {
      if (activeNotificationRef.current) return;
      const current = new Date();
      const today = toDateString(current);
      const nowMs = current.getTime();
      const doses = getDoseListForDate(reminders, today);

      for (const dose of doses) {
        if (dose.status !== "Pending") continue;
        const [hours, minutes] = dose.time.split(":").map(Number);
        const scheduledAt = new Date(
          current.getFullYear(),
          current.getMonth(),
          current.getDate(),
          hours,
          minutes,
          0,
          0
        ).getTime();
        const key = `${dose.reminder._id}|${today}|${dose.time}`;
        const entry = notifyState[key];

        if (entry?.resolved) continue;

        const snoozedUntil =
          typeof entry?.snoozedUntil === "number" ? entry.snoozedUntil : null;
        if (snoozedUntil && nowMs < snoozedUntil) continue;

        if (!snoozedUntil) {
          if (nowMs < scheduledAt) continue;
          if (nowMs - scheduledAt > DUE_WINDOW_MS) continue;
          if (entry?.notifiedAt) continue;
        }

        triggerNotification({
          key,
          reminderId: dose.reminder._id,
          medicineName: dose.reminder.medicineName,
          dosage: dose.reminder.dosage,
          medicineType: dose.reminder.medicineType,
          foodInstructions: dose.reminder.foodInstructions,
          date: today,
          time: dose.time
        });
        break;
      }
    };

    checkDueDoses();
    const intervalId = window.setInterval(checkDueDoses, 20000);
    document.addEventListener("visibilitychange", checkDueDoses);
    window.addEventListener("focus", checkDueDoses);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", checkDueDoses);
      window.removeEventListener("focus", checkDueDoses);
    };
  }, [isPatient, loading, reminders, notifyState, triggerNotification]);

  const handleEnableNotifications = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      showAlert(
        "info",
        "This browser does not support system notifications. In-app reminders will still appear while this page is open.",
        true
      );
      return;
    }
    if (Notification.permission === "denied") {
      showAlert(
        "error",
        "Browser notifications are blocked. Allow notifications for this site in your browser settings, or keep this page open for in-app reminders."
      );
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      if (permission === "granted") {
        showAlert(
          "success",
          "Browser notifications enabled. You'll be notified when a dose is due.",
          true
        );
      } else if (permission === "denied") {
        showAlert(
          "error",
          "Browser notifications were blocked. You can still see in-app dose alerts while this page is open."
        );
      }
    } catch (error) {
      console.error("Error requesting notification permission:", error);
      showAlert("error", "Unable to request notification permission.");
    }
  };

  const openAddForm = () => {
    setEditingReminder(null);
    setForm(createEmptyForm());
    setFormErrors({});
    setFormError("");
    setFormOpen(true);
  };

  const openEditForm = (medicine) => {
    setEditingReminder(medicine);
    setForm({
      medicineName: medicine.medicineName || "",
      dosage: medicine.dosage || "",
      medicineType: medicine.medicineType || "Tablet",
      frequency: medicine.frequency || "Once Daily",
      reminderTimes:
        Array.isArray(medicine.reminderTimes) && medicine.reminderTimes.length
          ? [...medicine.reminderTimes]
          : [""],
      startDate: medicine.startDate || getTodayString(),
      endDate: medicine.endDate || "",
      foodInstructions: medicine.foodInstructions || "After Food",
      additionalNotes: medicine.additionalNotes || ""
    });
    setFormErrors({});
    setFormError("");
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setEditingReminder(null);
    setFormErrors({});
    setFormError("");
  };

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setFormErrors((previous) =>
      previous[field] ? { ...previous, [field]: "" } : previous
    );
  };

  const handleDateChange = (field, value) => {
    setForm((previous) => {
      const next = { ...previous, [field]: value };
      if (
        field === "startDate" &&
        value &&
        next.endDate &&
        next.endDate < value
      ) {
        next.endDate = "";
      }
      return next;
    });
    setFormErrors((previous) => ({
      ...previous,
      [field]: "",
      ...(field === "startDate" ? { endDate: "" } : {})
    }));
  };

  const handleFrequencyChange = (value) => {
    setForm((previous) => {
      let times = [...previous.reminderTimes];
      if (value !== "Custom") {
        const count = FREQUENCY_TIME_COUNTS[value] || 1;
        if (times.length > count) times = times.slice(0, count);
        while (times.length < count) times.push("");
      } else if (times.length === 0) {
        times = [""];
      }
      return { ...previous, frequency: value, reminderTimes: times };
    });
    setFormErrors((previous) => ({
      ...previous,
      frequency: "",
      reminderTimes: ""
    }));
  };

  const updateTime = (index, value) => {
    setForm((previous) => {
      const times = [...previous.reminderTimes];
      times[index] = value;
      return { ...previous, reminderTimes: times };
    });
    setFormErrors((previous) =>
      previous.reminderTimes ? { ...previous, reminderTimes: "" } : previous
    );
  };

  const addCustomTime = () => {
    if (form.frequency !== "Custom") return;
    setForm((previous) => {
      if (previous.reminderTimes.length >= MAX_CUSTOM_TIMES) return previous;
      return {
        ...previous,
        reminderTimes: [...previous.reminderTimes, ""]
      };
    });
    setFormErrors((previous) =>
      previous.reminderTimes ? { ...previous, reminderTimes: "" } : previous
    );
  };

  const removeCustomTime = (index) => {
    setForm((previous) => {
      if (previous.reminderTimes.length <= 1) return previous;
      return {
        ...previous,
        reminderTimes: previous.reminderTimes.filter(
          (_, timeIndex) => timeIndex !== index
        )
      };
    });
    setFormErrors((previous) =>
      previous.reminderTimes ? { ...previous, reminderTimes: "" } : previous
    );
  };

  const validateForm = () => {
    const errors = {};

    const medicineName = form.medicineName.trim();
    if (!medicineName) {
      errors.medicineName = "Medicine name is required.";
    } else if (medicineName.length > 120) {
      errors.medicineName = "Medicine name must be 120 characters or less.";
    }

    const dosage = form.dosage.trim();
    if (!dosage) {
      errors.dosage = "Dosage is required.";
    } else if (dosage.length > 100) {
      errors.dosage = "Dosage must be 100 characters or less.";
    }

    if (!MEDICINE_TYPES.includes(form.medicineType)) {
      errors.medicineType = "Please select a medicine type.";
    }

    if (!FREQUENCIES.includes(form.frequency)) {
      errors.frequency = "Please select a frequency.";
    }

    const rawTimes = form.reminderTimes.map((time) => (time || "").trim());
    if (rawTimes.length === 0) {
      errors.reminderTimes = "Add at least one reminder time.";
    } else if (rawTimes.some((time) => !/^\d{2}:\d{2}$/.test(time))) {
      errors.reminderTimes = "Please fill in all reminder times.";
    } else if (new Set(rawTimes).size !== rawTimes.length) {
      errors.reminderTimes = "Reminder times must be unique.";
    } else if (
      form.frequency !== "Custom" &&
      rawTimes.length !== FREQUENCY_TIME_COUNTS[form.frequency]
    ) {
      errors.reminderTimes = `${form.frequency} requires exactly ${
        FREQUENCY_TIME_COUNTS[form.frequency]
      } reminder time${
        FREQUENCY_TIME_COUNTS[form.frequency] > 1 ? "s" : ""
      }.`;
    } else if (
      form.frequency === "Custom" &&
      rawTimes.length > MAX_CUSTOM_TIMES
    ) {
      errors.reminderTimes = `You can add up to ${MAX_CUSTOM_TIMES} reminder times.`;
    }

    if (!form.startDate) {
      errors.startDate = "Start date is required.";
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(form.startDate)) {
      errors.startDate = "Please enter a valid start date.";
    }

    if (!form.endDate) {
      errors.endDate = "End date is required.";
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(form.endDate)) {
      errors.endDate = "Please enter a valid end date.";
    } else if (form.startDate && form.endDate < form.startDate) {
      errors.endDate = "End date must be on or after the start date.";
    }

    if (!FOOD_INSTRUCTIONS.includes(form.foodInstructions)) {
      errors.foodInstructions = "Please select food instructions.";
    }

    if (form.additionalNotes.length > 2000) {
      errors.additionalNotes = "Additional notes must be 2000 characters or less.";
    }

    return {
      errors,
      payload: {
        medicineName,
        dosage,
        medicineType: form.medicineType,
        frequency: form.frequency,
        reminderTimes: [...rawTimes].sort(),
        startDate: form.startDate,
        endDate: form.endDate,
        foodInstructions: form.foodInstructions,
        additionalNotes: form.additionalNotes.trim()
      }
    };
  };

  const handleSaveMedicine = async (event) => {
    event.preventDefault();
    setFormError("");
    const { errors, payload } = validateForm();
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };
      const isEdit = Boolean(editingReminder?._id);
      const response = isEdit
        ? await axios.put(`${API_URL}/${editingReminder._id}`, payload, {
            headers
          })
        : await axios.post(API_URL, payload, { headers });

      if (!response.data?.success || !response.data?.reminder) {
        throw new Error(
          response.data?.message || "Unable to save medicine reminder"
        );
      }

      const savedReminder = response.data.reminder;
      setReminders((previous) =>
        isEdit
          ? previous.map((item) =>
              item._id === savedReminder._id ? savedReminder : item
            )
          : [savedReminder, ...previous]
      );

      if (isEdit) {
        clearActiveNotificationForReminder(savedReminder._id);
      }

      setFormOpen(false);
      setEditingReminder(null);
      setFormErrors({});
      showAlert(
        "success",
        response.data.message ||
          (isEdit
            ? "Medicine reminder updated successfully."
            : "Medicine reminder added successfully."),
        true
      );
    } catch (error) {
      console.error("Error saving medicine reminder:", error);
      const serverErrors = error.response?.data?.errors;
      if (serverErrors && typeof serverErrors === "object") {
        setFormErrors(serverErrors);
      }
      setFormError(
        error.response?.data?.message ||
          error.message ||
          "Unable to save medicine reminder. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteError("");
    setDeleting(true);
    try {
      const token = localStorage.getItem("token");
      const response = await axios.delete(`${API_URL}/${deleteTarget._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Unable to delete medicine reminder"
        );
      }
      const deletedId = deleteTarget._id;
      setReminders((previous) =>
        previous.filter((item) => item._id !== deletedId)
      );
      clearActiveNotificationForReminder(deletedId);
      setDeleteTarget(null);
      setDeleteError("");
      showAlert(
        "success",
        response.data.message || "Medicine reminder deleted successfully.",
        true
      );
    } catch (error) {
      console.error("Error deleting medicine reminder:", error);
      setDeleteError(
        error.response?.data?.message ||
          error.message ||
          "Unable to delete medicine reminder. Please try again."
      );
    } finally {
      setDeleting(false);
    }
  };

  const markDose = async (reminderId, date, time, status) => {
    const key = `${reminderId}|${date}|${time}`;
    setDoseAction({ key, status });
    try {
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `${API_URL}/${reminderId}/dose`,
        { date, time, status },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!response.data?.success || !response.data?.reminder) {
        throw new Error(
          response.data?.message || "Unable to update dose status"
        );
      }
      const updatedReminder = response.data.reminder;
      setReminders((previous) =>
        previous.map((item) =>
          item._id === updatedReminder._id ? updatedReminder : item
        )
      );
      if (status !== "Pending") {
        markNotificationResolved(key);
        if (activeNotificationRef.current?.key === key) {
          activeNotificationRef.current = null;
          setActiveNotification(null);
        }
      }
      showAlert(
        "success",
        response.data.message || `Dose marked as ${status}.`,
        true
      );
      return true;
    } catch (error) {
      console.error("Error updating dose status:", error);
      showAlert(
        "error",
        error.response?.data?.message ||
          error.message ||
          "Unable to update dose status. Please try again."
      );
      return false;
    } finally {
      setDoseAction({ key: "", status: "" });
    }
  };

  const handleNotificationAction = async (status) => {
    if (!activeNotification || doseAction.key) return;
    await markDose(
      activeNotification.reminderId,
      activeNotification.date,
      activeNotification.time,
      status
    );
  };

  const handleSnoozeNotification = () => {
    if (!activeNotification || doseAction.key) return;
    const notification = activeNotification;
    setNotificationEntry(notification.key, {
      snoozedUntil: Date.now() + SNOOZE_MS,
      notifiedAt: null,
      resolved: false
    });
    activeNotificationRef.current = null;
    setActiveNotification(null);
    showAlert(
      "info",
      `${notification.medicineName} reminder snoozed for 10 minutes.`,
      true
    );
  };

  const renderHeader = (withActions) => (
    <div className="reminders-header">
      <div className="rm-header-copy">
        <p className="eyebrow">DAILY WELLNESS</p>
        <h1>Medicine Reminders</h1>
        <p className="reminders-subtitle">
          Manage your medicines, track every dose, and never miss a scheduled
          reminder.
        </p>
      </div>
      {withActions && (
        <div className="rm-header-actions">
          {notificationPermission === "granted" ? (
            <span className="rm-permission-pill is-on">
              <BellRing size={15} />
              Browser reminders on
            </span>
          ) : notificationPermission === "unsupported" ? null : (
            <button
              type="button"
              className="rm-btn rm-btn-secondary"
              onClick={handleEnableNotifications}
            >
              {notificationPermission === "denied" ? (
                <BellOff size={16} />
              ) : (
                <Bell size={16} />
              )}
              Enable Notifications
            </button>
          )}
          <button
            type="button"
            className="rm-btn rm-btn-primary"
            onClick={openAddForm}
          >
            <Plus size={17} />
            Add Medicine
          </button>
        </div>
      )}
    </div>
  );

  if (!isPatient) {
    return (
      <div className="reminders-container">
        {renderHeader(false)}
        <div className="rm-panel rm-state-panel">
          <BellOff size={38} />
          <h3>Patient feature</h3>
          <p>
            Medicine reminders are available for patient accounts. Sign in as a
            patient to add medicines and track your doses.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="reminders-container">
        {renderHeader(false)}
        <div className="rm-panel rm-state-panel">
          <Loader2 size={36} className="rm-spin" />
          <h3>Loading medicine reminders</h3>
          <p>Fetching your saved medicines from the database...</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="reminders-container">
        {renderHeader(false)}
        <div className="rm-alert rm-alert-error" role="alert">
          <AlertCircle size={18} />
          <span>{loadError}</span>
        </div>
        <div className="rm-panel rm-state-panel">
          <AlertCircle size={36} />
          <h3>Could not load reminders</h3>
          <p>{loadError}</p>
          <button
            type="button"
            className="rm-btn rm-btn-primary"
            onClick={() => fetchReminders(true)}
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      label: "Total Medicines",
      value: stats.totalMedicines,
      hint: "Saved reminders",
      icon: Pill,
      tone: "teal"
    },
    {
      label: "Active Medicines",
      value: stats.activeMedicines,
      hint: "Ongoing courses",
      icon: Activity,
      tone: "green"
    },
    {
      label: "Today's Doses",
      value: stats.todaysDoses,
      hint: `${stats.takenToday} taken today`,
      icon: CalendarClock,
      tone: "blue"
    },
    {
      label: "Completed Doses",
      value: stats.completedDoses,
      hint: "Marked as taken",
      icon: CheckCircle2,
      tone: "purple"
    },
    {
      label: "Upcoming Reminders",
      value: stats.upcomingCount,
      hint: "Next 7 days",
      icon: BellRing,
      tone: "orange"
    },
    {
      label: "Medicine History",
      value: stats.historyCount,
      hint: "Recorded doses",
      icon: History,
      tone: "slate"
    }
  ];

  return (
    <div className="reminders-container">
      {renderHeader(true)}

      {alert && (
        <div
          className={`rm-alert rm-alert-${alert.type}`}
          role={alert.type === "error" ? "alert" : "status"}
        >
          {alert.type === "error" ? (
            <AlertCircle size={18} />
          ) : alert.type === "success" ? (
            <CheckCircle2 size={18} />
          ) : (
            <Bell size={18} />
          )}
          <span>{alert.message}</span>
          <button
            type="button"
            className="rm-alert-close"
            onClick={() => setAlert(null)}
            aria-label="Dismiss message"
          >
            <X size={15} />
          </button>
        </div>
      )}

      <section className="rm-stats-grid" aria-label="Medicine reminder overview">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div className="rm-stat-card" key={card.label}>
              <span className={`rm-stat-icon tone-${card.tone}`}>
                <Icon size={18} />
              </span>
              <div>
                <p className="rm-stat-value">{card.value}</p>
                <p className="rm-stat-label">{card.label}</p>
                <p className="rm-stat-hint">{card.hint}</p>
              </div>
            </div>
          );
        })}
      </section>

      <div className="rm-today-grid">
        <div className="rm-panel rm-schedule-panel">
          <div className="rm-panel-head">
            <div>
              <h3>Today's Schedule</h3>
              <p className="rm-muted">
                {formatDate(todayString)} · {todayDoses.length} dose
                {todayDoses.length === 1 ? "" : "s"} scheduled
              </p>
            </div>
            {todayDoses.length > 0 && (
              <span className="rm-progress-pill">
                {stats.takenToday}/{stats.todaysDoses} taken
              </span>
            )}
          </div>

          {todayDoses.length === 0 ? (
            <div className="rm-empty-state is-compact">
              <CalendarClock size={32} />
              <h4>No doses scheduled today</h4>
              <p>
                Add a medicine or check your upcoming reminders to see future
                doses.
              </p>
            </div>
          ) : (
            <div className="rm-schedule-list">
              {todayDoses.map((dose) => {
                const key = `${dose.reminder._id}|${dose.date}|${dose.time}`;
                const busy = doseAction.key === key;
                const overdue =
                  dose.status === "Pending" && dose.time < currentTimeString;
                return (
                  <div
                    className={`rm-dose-item status-${dose.status.toLowerCase()} ${
                      overdue ? "is-overdue" : ""
                    }`}
                    key={key}
                  >
                    <div className="rm-dose-time">
                      <Clock size={13} />
                      {formatTime(dose.time)}
                    </div>
                    <div className="rm-dose-info">
                      <div className="rm-dose-name-row">
                        <h4>{dose.reminder.medicineName}</h4>
                        <span
                          className={`rm-badge rm-badge-status-${dose.status.toLowerCase()}`}
                        >
                          {overdue ? "Pending · Overdue" : dose.status}
                        </span>
                      </div>
                      <p className="rm-dose-meta">
                        {dose.reminder.dosage} ·{" "}
                        {dose.reminder.foodInstructions}
                      </p>
                    </div>
                    <div className="rm-dose-actions">
                      <button
                        type="button"
                        className={`rm-dose-btn is-taken ${
                          dose.status === "Taken" ? "active" : ""
                        }`}
                        onClick={() =>
                          markDose(
                            dose.reminder._id,
                            dose.date,
                            dose.time,
                            "Taken"
                          )
                        }
                        disabled={busy || dose.status === "Taken"}
                        title="Mark this dose as taken"
                      >
                        {busy && doseAction.status === "Taken" ? (
                          <Loader2 size={13} className="rm-spin" />
                        ) : (
                          <Check size={13} />
                        )}
                        Taken
                      </button>
                      <button
                        type="button"
                        className={`rm-dose-btn is-missed ${
                          dose.status === "Missed" ? "active" : ""
                        }`}
                        onClick={() =>
                          markDose(
                            dose.reminder._id,
                            dose.date,
                            dose.time,
                            "Missed"
                          )
                        }
                        disabled={busy || dose.status === "Missed"}
                        title="Mark this dose as missed"
                      >
                        {busy && doseAction.status === "Missed" ? (
                          <Loader2 size={13} className="rm-spin" />
                        ) : (
                          <XCircle size={13} />
                        )}
                        Missed
                      </button>
                      <button
                        type="button"
                        className={`rm-dose-btn is-skipped ${
                          dose.status === "Skipped" ? "active" : ""
                        }`}
                        onClick={() =>
                          markDose(
                            dose.reminder._id,
                            dose.date,
                            dose.time,
                            "Skipped"
                          )
                        }
                        disabled={busy || dose.status === "Skipped"}
                        title="Skip this dose"
                      >
                        {busy && doseAction.status === "Skipped" ? (
                          <Loader2 size={13} className="rm-spin" />
                        ) : (
                          <SkipForward size={13} />
                        )}
                        Skip
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rm-side-stack">
          <div className="rm-next-card">
            <div className="rm-next-card-head">
              <span className="rm-next-label">
                <CalendarClock size={15} />
                Next Scheduled Dose
              </span>
              {nextDose && (
                <span className="rm-next-day">
                  {formatRelativeDate(nextDose.date, todayString)}
                </span>
              )}
            </div>
            {nextDose ? (
              <>
                <div className="rm-next-time">
                  {formatTime(nextDose.time)}
                </div>
                <h3>{nextDose.reminder.medicineName}</h3>
                <p className="rm-next-meta">
                  {nextDose.reminder.dosage} · {nextDose.reminder.medicineType}
                </p>
                <div className="rm-next-footer">
                  <span>
                    <Utensils size={14} />
                    {nextDose.reminder.foodInstructions}
                  </span>
                  <span>{formatDate(nextDose.date)}</span>
                </div>
              </>
            ) : (
              <div className="rm-next-empty">
                <h3>No upcoming doses</h3>
                <p>
                  Add a medicine reminder or extend your course dates to see
                  the next scheduled dose here.
                </p>
              </div>
            )}
          </div>

          <div className="rm-panel">
            <div className="rm-panel-head">
              <div>
                <h3>Upcoming Reminders</h3>
                <p className="rm-muted">Next scheduled doses</p>
              </div>
            </div>
            {upcomingDoses.length === 0 ? (
              <div className="rm-empty-state is-compact">
                <Bell size={28} />
                <h4>Nothing upcoming</h4>
                <p>Future doses will appear here as your schedule advances.</p>
              </div>
            ) : (
              <ul className="rm-upcoming-list">
                {upcomingDoses.map((dose) => (
                  <li
                    className="rm-upcoming-item"
                    key={`${dose.reminder._id}|${dose.date}|${dose.time}`}
                  >
                    <div className="rm-upcoming-when">
                      <strong>
                        {formatRelativeDate(dose.date, todayString)}
                      </strong>
                      <span>{formatTime(dose.time)}</span>
                    </div>
                    <div className="rm-upcoming-info">
                      <strong>{dose.reminder.medicineName}</strong>
                      <span>{dose.reminder.dosage}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="rm-content-grid">
        <div className="rm-panel">
          <div className="rm-panel-head">
            <div>
              <h3>Your Medicines</h3>
              <p className="rm-muted">
                {filteredMedicines.length} of {reminders.length} reminder
                {reminders.length === 1 ? "" : "s"}
              </p>
            </div>
          </div>

          <div className="rm-toolbar">
            <div className="rm-search">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search by medicine name..."
                aria-label="Search medicines by name"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="rm-search-clear"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>
            <div
              className="rm-filters"
              role="group"
              aria-label="Filter medicine reminders"
            >
              {FILTERS.map((filter) => (
                <button
                  key={filter}
                  type="button"
                  className={`rm-filter-chip ${
                    statusFilter === filter ? "active" : ""
                  }`}
                  onClick={() => setStatusFilter(filter)}
                  aria-pressed={statusFilter === filter}
                >
                  {filter}
                  <span>{statusCounts[filter]}</span>
                </button>
              ))}
            </div>
          </div>

          {reminders.length === 0 ? (
            <div className="rm-empty-state">
              <Pill size={36} />
              <h4>No medicines added yet</h4>
              <p>
                Add your first medicine reminder to start tracking your daily
                doses and course schedule.
              </p>
              <button
                type="button"
                className="rm-btn rm-btn-primary"
                onClick={openAddForm}
              >
                <Plus size={16} />
                Add Medicine
              </button>
            </div>
          ) : filteredMedicines.length === 0 ? (
            <div className="rm-empty-state">
              <Search size={34} />
              <h4>No medicine reminders found</h4>
              <p>Try a different medicine name or filter.</p>
            </div>
          ) : (
            <div className="rm-med-grid">
              {filteredMedicines.map((medicine) => {
                const courseStatus = getCourseStatus(medicine, todayString);
                return (
                  <article className="rm-med-card" key={medicine._id}>
                    <div className="rm-med-top">
                      <div className="rm-med-icon">
                        <Pill size={18} />
                      </div>
                      <div className="rm-med-title">
                        <h4>{medicine.medicineName}</h4>
                        <div className="rm-med-badges">
                          <span
                            className={`rm-badge rm-badge-${courseStatus.toLowerCase()}`}
                          >
                            {courseStatus}
                          </span>
                          <span className="rm-badge rm-badge-type">
                            {medicine.medicineType}
                          </span>
                        </div>
                      </div>
                      <div className="rm-med-actions">
                        <button
                          type="button"
                          className="rm-icon-btn"
                          onClick={() => openEditForm(medicine)}
                          aria-label={`Edit ${medicine.medicineName}`}
                          title="Edit medicine"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="rm-icon-btn rm-danger"
                          onClick={() => {
                            setDeleteError("");
                            setDeleteTarget(medicine);
                          }}
                          aria-label={`Delete ${medicine.medicineName}`}
                          title="Delete medicine"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    <div className="rm-med-details">
                      <div className="rm-med-row">
                        <span className="rm-med-key">Dosage</span>
                        <span className="rm-med-val">{medicine.dosage}</span>
                      </div>
                      <div className="rm-med-row">
                        <span className="rm-med-key">Frequency</span>
                        <span className="rm-med-val">
                          {medicine.frequency}
                        </span>
                      </div>
                      <div className="rm-med-row">
                        <span className="rm-med-key">Times</span>
                        <span className="rm-time-chips">
                          {(medicine.reminderTimes || []).map((time) => (
                            <span className="rm-time-chip" key={time}>
                              {formatTime(time)}
                            </span>
                          ))}
                        </span>
                      </div>
                      <div className="rm-med-row">
                        <span className="rm-med-key">Course</span>
                        <span className="rm-med-val">
                          {formatDate(medicine.startDate)} –{" "}
                          {formatDate(medicine.endDate)}
                        </span>
                      </div>
                      <div className="rm-med-row">
                        <span className="rm-med-key">Food</span>
                        <span className="rm-med-val">
                          {medicine.foodInstructions}
                        </span>
                      </div>
                    </div>

                    {medicine.additionalNotes && (
                      <div className="rm-med-notes">
                        <FileText size={14} />
                        <span>{medicine.additionalNotes}</span>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <div className="rm-panel">
          <div className="rm-panel-head">
            <div>
              <h3>Medicine History</h3>
              <p className="rm-muted">Your recorded dose activity</p>
            </div>
            {history.length > 0 && (
              <span className="rm-count-pill">{history.length}</span>
            )}
          </div>

          {history.length === 0 ? (
            <div className="rm-empty-state is-compact">
              <History size={32} />
              <h4>No dose history yet</h4>
              <p>
                Mark a scheduled dose as taken, missed, or skipped to see it
                recorded here.
              </p>
            </div>
          ) : (
            <div className="rm-history-list">
              {history.map((entry) => (
                <div className="rm-history-item" key={entry.id}>
                  <span
                    className={`rm-history-icon status-${entry.status.toLowerCase()}`}
                  >
                    {entry.status === "Taken" ? (
                      <Check size={15} />
                    ) : entry.status === "Missed" ? (
                      <XCircle size={15} />
                    ) : (
                      <SkipForward size={15} />
                    )}
                  </span>
                  <div className="rm-history-info">
                    <strong>{entry.reminder.medicineName}</strong>
                    <span>
                      {formatRelativeDate(entry.date, todayString)} ·{" "}
                      {formatTime(entry.time)}
                      {entry.markedAt
                        ? ` · Logged ${formatDateTime(entry.markedAt)}`
                        : ""}
                    </span>
                  </div>
                  <span
                    className={`rm-badge rm-badge-status-${entry.status.toLowerCase()}`}
                  >
                    {entry.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {formOpen && (
        <div
          className="rm-modal-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <div
            className="rm-modal rm-form-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rm-form-title"
          >
            <div className="rm-modal-head">
              <div>
                <h3 id="rm-form-title">
                  {editingReminder
                    ? "Edit Medicine Reminder"
                    : "Add Medicine Reminder"}
                </h3>
                <p className="rm-muted">
                  {editingReminder
                    ? "Update the medicine details and schedule."
                    : "Enter the medicine details to create a reminder."}
                </p>
              </div>
              <button
                type="button"
                className="rm-icon-btn"
                onClick={closeForm}
                disabled={saving}
                aria-label="Close form"
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="rm-alert rm-alert-error" role="alert">
                <AlertCircle size={17} />
                <span>{formError}</span>
              </div>
            )}

            <form className="rm-form" onSubmit={handleSaveMedicine} noValidate>
              <div className="rm-form-grid">
                <div className="rm-field">
                  <label htmlFor="rm-medicine-name">
                    Medicine Name <span className="rm-required">*</span>
                  </label>
                  <input
                    id="rm-medicine-name"
                    type="text"
                    value={form.medicineName}
                    maxLength={120}
                    onChange={(event) =>
                      updateField("medicineName", event.target.value)
                    }
                    placeholder="e.g., Amoxicillin"
                    aria-invalid={Boolean(formErrors.medicineName)}
                    disabled={saving}
                  />
                  {formErrors.medicineName && (
                    <p className="rm-field-error">{formErrors.medicineName}</p>
                  )}
                </div>

                <div className="rm-field">
                  <label htmlFor="rm-dosage">
                    Dosage <span className="rm-required">*</span>
                  </label>
                  <input
                    id="rm-dosage"
                    type="text"
                    value={form.dosage}
                    maxLength={100}
                    onChange={(event) =>
                      updateField("dosage", event.target.value)
                    }
                    placeholder="e.g., 1 tablet, 5 ml"
                    aria-invalid={Boolean(formErrors.dosage)}
                    disabled={saving}
                  />
                  {formErrors.dosage && (
                    <p className="rm-field-error">{formErrors.dosage}</p>
                  )}
                </div>

                <div className="rm-field">
                  <label htmlFor="rm-medicine-type">
                    Medicine Type <span className="rm-required">*</span>
                  </label>
                  <select
                    id="rm-medicine-type"
                    value={form.medicineType}
                    onChange={(event) =>
                      updateField("medicineType", event.target.value)
                    }
                    aria-invalid={Boolean(formErrors.medicineType)}
                    disabled={saving}
                  >
                    {MEDICINE_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                  {formErrors.medicineType && (
                    <p className="rm-field-error">
                      {formErrors.medicineType}
                    </p>
                  )}
                </div>

                <div className="rm-field">
                  <label htmlFor="rm-frequency">
                    Frequency <span className="rm-required">*</span>
                  </label>
                  <select
                    id="rm-frequency"
                    value={form.frequency}
                    onChange={(event) =>
                      handleFrequencyChange(event.target.value)
                    }
                    aria-invalid={Boolean(formErrors.frequency)}
                    disabled={saving}
                  >
                    {FREQUENCIES.map((frequency) => (
                      <option key={frequency} value={frequency}>
                        {frequency}
                      </option>
                    ))}
                  </select>
                  {formErrors.frequency && (
                    <p className="rm-field-error">{formErrors.frequency}</p>
                  )}
                </div>
              </div>

              <div className="rm-field">
                <div className="rm-times-head">
                  <label>
                    Reminder Time
                    {form.frequency === "Custom" &&
                    form.reminderTimes.length > 1
                      ? "s"
                      : ""}{" "}
                    <span className="rm-required">*</span>
                  </label>
                  <span className="rm-times-hint">
                    {form.frequency === "Custom"
                      ? "Add one or more daily reminder times"
                      : "Set the daily reminder time(s) for this frequency"}
                  </span>
                </div>
                <div className="rm-times-grid">
                  {form.reminderTimes.map((time, index) => (
                    <div className="rm-time-input-row" key={index}>
                      <label
                        htmlFor={`rm-time-${index}`}
                        className="rm-time-label"
                      >
                        Dose {index + 1}
                      </label>
                      <div className="rm-time-input-wrap">
                        <input
                          id={`rm-time-${index}`}
                          type="time"
                          value={time}
                          onChange={(event) =>
                            updateTime(index, event.target.value)
                          }
                          aria-invalid={Boolean(formErrors.reminderTimes)}
                          disabled={saving}
                        />
                        {form.frequency === "Custom" &&
                          form.reminderTimes.length > 1 && (
                            <button
                              type="button"
                              className="rm-time-remove"
                              onClick={() => removeCustomTime(index)}
                              aria-label={`Remove dose ${index + 1} time`}
                              disabled={saving}
                            >
                              <X size={14} />
                            </button>
                          )}
                      </div>
                    </div>
                  ))}
                </div>
                {form.frequency === "Custom" && (
                  <button
                    type="button"
                    className="rm-add-time-btn"
                    onClick={addCustomTime}
                    disabled={
                      saving ||
                      form.reminderTimes.length >= MAX_CUSTOM_TIMES
                    }
                  >
                    <Plus size={14} />
                    Add another time
                  </button>
                )}
                {formErrors.reminderTimes && (
                  <p className="rm-field-error">
                    {formErrors.reminderTimes}
                  </p>
                )}
              </div>

              <div className="rm-form-grid rm-form-grid-3">
                <div className="rm-field">
                  <label htmlFor="rm-start-date">
                    Start Date <span className="rm-required">*</span>
                  </label>
                  <DatePicker
                    id="rm-start-date"
                    value={form.startDate}
                    onChange={(value) => handleDateChange("startDate", value)}
                    ariaLabel="Start date"
                    ariaInvalid={Boolean(formErrors.startDate)}
                    ariaDescribedBy={
                      formErrors.startDate ? "rm-start-date-error" : undefined
                    }
                    disabled={saving}
                    placeholder="DD/MM/YYYY"
                  />
                  {formErrors.startDate && (
                    <p className="rm-field-error" id="rm-start-date-error">
                      {formErrors.startDate}
                    </p>
                  )}
                </div>

                <div className="rm-field">
                  <label htmlFor="rm-end-date">
                    End Date <span className="rm-required">*</span>
                  </label>
                  <DatePicker
                    id="rm-end-date"
                    value={form.endDate}
                    onChange={(value) => handleDateChange("endDate", value)}
                    min={form.startDate || undefined}
                    ariaLabel="End date"
                    ariaInvalid={Boolean(formErrors.endDate)}
                    ariaDescribedBy={
                      formErrors.endDate ? "rm-end-date-error" : undefined
                    }
                    disabled={saving}
                    placeholder="DD/MM/YYYY"
                  />
                  {formErrors.endDate && (
                    <p className="rm-field-error" id="rm-end-date-error">
                      {formErrors.endDate}
                    </p>
                  )}
                </div>

                <div className="rm-field">
                  <label htmlFor="rm-food-instructions">
                    Instructions <span className="rm-required">*</span>
                  </label>
                  <select
                    id="rm-food-instructions"
                    value={form.foodInstructions}
                    onChange={(event) =>
                      updateField("foodInstructions", event.target.value)
                    }
                    aria-invalid={Boolean(formErrors.foodInstructions)}
                    disabled={saving}
                  >
                    {FOOD_INSTRUCTIONS.map((instruction) => (
                      <option key={instruction} value={instruction}>
                        {instruction}
                      </option>
                    ))}
                  </select>
                  {formErrors.foodInstructions && (
                    <p className="rm-field-error">
                      {formErrors.foodInstructions}
                    </p>
                  )}
                </div>
              </div>

              <div className="rm-field">
                <label htmlFor="rm-notes">
                  Additional Notes{" "}
                  <span className="rm-optional">(Optional)</span>
                </label>
                <textarea
                  id="rm-notes"
                  rows="3"
                  value={form.additionalNotes}
                  maxLength={2000}
                  onChange={(event) =>
                    updateField("additionalNotes", event.target.value)
                  }
                  placeholder="e.g., Take with a full glass of water"
                  aria-invalid={Boolean(formErrors.additionalNotes)}
                  disabled={saving}
                />
                {formErrors.additionalNotes && (
                  <p className="rm-field-error">
                    {formErrors.additionalNotes}
                  </p>
                )}
              </div>

              <div className="rm-modal-actions">
                <button
                  type="button"
                  className="rm-btn rm-btn-secondary"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rm-btn rm-btn-primary"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <Loader2 size={16} className="rm-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check size={16} />
                      {editingReminder
                        ? "Update Medicine"
                        : "Save Medicine"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="rm-modal-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deleting) {
              setDeleteTarget(null);
              setDeleteError("");
            }
          }}
        >
          <div
            className="rm-modal rm-confirm-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="rm-delete-title"
          >
            <div className="rm-confirm-icon">
              <Trash2 size={22} />
            </div>
            <h3 id="rm-delete-title">Delete Medicine Reminder?</h3>
            <p>
              This will permanently remove{" "}
              <strong>{deleteTarget.medicineName}</strong> and its dose history
              from your account. This action cannot be undone.
            </p>
            {deleteError && (
              <div className="rm-alert rm-alert-error" role="alert">
                <AlertCircle size={16} />
                <span>{deleteError}</span>
              </div>
            )}
            <div className="rm-modal-actions is-centered">
              <button
                type="button"
                className="rm-btn rm-btn-secondary"
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteError("");
                }}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rm-btn rm-btn-danger"
                onClick={confirmDelete}
                disabled={deleting}
              >
                {deleting ? (
                  <>
                    <Loader2 size={15} className="rm-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={15} />
                    Delete Medicine
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeNotification && (
        <div
          className="rm-notification"
          role="alertdialog"
          aria-live="assertive"
          aria-label="Medicine reminder due"
        >
          <div className="rm-notification-head">
            <span className="rm-notification-icon">
              <BellRing size={18} />
            </span>
            <div>
              <strong>Medicine Reminder</strong>
              <span>Due now · {formatTime(activeNotification.time)}</span>
            </div>
          </div>
          <h4>{activeNotification.medicineName}</h4>
          <p>
            {activeNotification.dosage} · {activeNotification.medicineType} ·{" "}
            {activeNotification.foodInstructions}
          </p>
          <div className="rm-notification-actions">
            <button
              type="button"
              className="rm-btn rm-btn-primary rm-btn-sm"
              onClick={() => handleNotificationAction("Taken")}
              disabled={Boolean(doseAction.key)}
            >
              {doseAction.key === activeNotification.key &&
              doseAction.status === "Taken" ? (
                <Loader2 size={14} className="rm-spin" />
              ) : (
                <Check size={14} />
              )}
              Taken
            </button>
            <button
              type="button"
              className="rm-btn rm-btn-secondary rm-btn-sm"
              onClick={() => handleNotificationAction("Skipped")}
              disabled={Boolean(doseAction.key)}
            >
              {doseAction.key === activeNotification.key &&
              doseAction.status === "Skipped" ? (
                <Loader2 size={14} className="rm-spin" />
              ) : (
                <SkipForward size={14} />
              )}
              Skip
            </button>
            <button
              type="button"
              className="rm-btn rm-btn-ghost rm-btn-sm"
              onClick={handleSnoozeNotification}
              disabled={Boolean(doseAction.key)}
            >
              <Clock size={14} />
              Remind Me Later
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
