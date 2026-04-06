import React, { useState, useEffect, useMemo } from "react";
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  updateDoc,
  deleteDoc,
  doc,
  setDoc,
  increment,
  getDoc,
  serverTimestamp,
  getDocs,
  where,
  limit,
  writeBatch
} from "firebase/firestore";
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, User } from "firebase/auth";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, auth, storage } from "./firebase";
import { motion, AnimatePresence } from "motion/react";
import { format, isToday, isTomorrow, parseISO, isPast as isDatePast, isSameDay } from "date-fns";
import { 
  Calendar01Icon, 
  Location01Icon, 
  Notification01Icon, 
  PlusSignIcon, 
  RssIcon, 
  Search01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Mail01Icon,
  Cancel01Icon,
  Tick01Icon,
  UserIcon,
  Share01Icon,
  Sun01Icon,
  Moon01Icon,
  Link01Icon,
  GlobalIcon,
  Menu01Icon,
  Copy01Icon,
  ArrowUp01Icon,
  ArrowDown01Icon,
  MoreHorizontalIcon,
  ChartBarLineIcon,
  DashboardCircleIcon,
  UserGroupIcon,
  CalendarAdd01Icon,
  Delete01Icon,
  Edit01Icon,
  Settings01Icon,
  Logout01Icon,
  Settings02Icon,
  ArrowRight01Icon as ArrowRightIcon
} from "hugeicons-react";
import { Youtube } from "lucide-react";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  Bar,
  ComposedChart,
  Cell
} from "recharts";
import { cn } from "./lib/utils";
import { Event as EventType, Ticket } from "./types";
import ReactMarkdown from "react-markdown";

// --- Utilities ---

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: Error | null }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let errorMessage = "Something went wrong.";
      try {
        const parsed = JSON.parse(this.state.error?.message || "{}");
        if (parsed.error) {
          errorMessage = `Database Error: ${parsed.error}`;
        }
      } catch (e) {
        errorMessage = this.state.error?.message || errorMessage;
      }

      return (
        <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-[#0d0d0d] border border-white/10 rounded-[2.5rem] p-8 space-y-6 text-center shadow-2xl">
            <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center text-red-400 mx-auto">
              <Cancel01Icon size={32} />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-white tracking-tight">Application Error</h2>
              <p className="text-sm text-white/40 leading-relaxed">{errorMessage}</p>
            </div>
            <button 
              onClick={() => window.location.reload()}
              className="w-full py-4 bg-white text-black text-xs font-bold rounded-xl hover:bg-white/90 transition-all shadow-2xl shadow-white/5"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const ensureAbsoluteUrl = (url: string) => {
  if (!url) return "";
  const trimmed = url.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("mailto:") || trimmed.startsWith("tel:")) {
    return trimmed;
  }
  return `https://${trimmed}`;
};

// --- Components ---

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#111] border border-white/10 p-4 rounded-2xl shadow-2xl space-y-3 min-w-[160px]">
        <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest">{label}</p>
        <div className="space-y-2">
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <div 
                  className="w-3 h-3 rounded-md" 
                  style={{ backgroundColor: entry.color }} 
                />
                <span className="text-[11px] font-bold text-white/80">{entry.name}</span>
              </div>
              <span className="text-[11px] font-mono font-bold text-white">
                {entry.value}
              </span>
            </div>
          ))}
        </div>
        <div className="pt-2 border-t border-white/5 flex items-center justify-between">
          <span className="text-[9px] text-white/20 font-bold uppercase">Conversion</span>
          <span className="text-[9px] text-green-400 font-bold">0.34%</span>
        </div>
      </div>
    );
  }
  return null;
};

// --- Confirmation Modal Component ---

const ConfirmationModal = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  title, 
  message, 
  confirmText = "Confirm", 
  confirmVariant = "danger" 
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  onConfirm: () => void, 
  title: string, 
  message: string, 
  confirmText?: string, 
  confirmVariant?: "danger" | "primary" 
}) => {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full max-w-md bg-[#0d0d0d] border border-white/10 rounded-[2.5rem] p-8 space-y-6 shadow-2xl"
        >
          <div className="space-y-2 text-center">
            <h3 className="text-xl font-bold tracking-tight text-white">{title}</h3>
            <p className="text-sm text-white/40 leading-relaxed">{message}</p>
          </div>

          <div className="flex flex-col gap-3">
            <button 
              onClick={() => {
                onConfirm();
                onClose();
              }}
              className={cn(
                "w-full py-4 text-xs font-bold rounded-2xl transition-all active:scale-95",
                confirmVariant === "danger" ? "bg-red-500 text-white hover:bg-red-600" : "bg-white text-black hover:bg-white/90"
              )}
            >
              {confirmText}
            </button>
            <button 
              onClick={onClose}
              className="w-full py-4 bg-white/5 text-white/40 text-xs font-bold rounded-2xl hover:bg-white/10 transition-all"
            >
              Cancel
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

const AdminDashboard = ({ events, onBack, siteSettings, communityCount }: { events: EventType[], onBack: () => void, siteSettings: any, communityCount: number }) => {
  const [activeTab, setActiveTab] = useState<"stats" | "create" | "manage" | "settings" | "broadcast">("stats");
  const [editingEvent, setEditingEvent] = useState<EventType | null>(null);
  const [broadcastMessage, setBroadcastMessage] = useState({ subject: "", content: "" });
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
  const [newEvent, setNewEvent] = useState({
    title: "",
    description: "",
    date: "",
    location: "",
    type: "Meetup",
    image: "",
    paymentLink: "",
    tickets: [] as Ticket[]
  });
  const [announceToSubscribers, setAnnounceToSubscribers] = useState(false);
  const [settingsForm, setSettingsForm] = useState({
    name: "",
    description: "",
    bannerImage: "",
    profileImage: "",
    isLive: false,
    liveLink: "",
    footerEmail: "",
    timezone: ""
  });

  // Sync settings form with site settings when they load
  useEffect(() => {
    if (siteSettings) {
      setSettingsForm({
        name: siteSettings.name || "",
        description: siteSettings.description || "",
        bannerImage: siteSettings.bannerImage || "",
        profileImage: siteSettings.profileImage || "",
        isLive: siteSettings.isLive || false,
        liveLink: siteSettings.liveLink || "",
        footerEmail: siteSettings.footerEmail || "",
        timezone: siteSettings.timezone || ""
      });
    }
  }, [siteSettings]);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [profileFile, setProfileFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string, type: "success" | "error" } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [recentSubscriptions, setRecentSubscriptions] = useState<any[]>([]);
  const [allSubscriptions, setAllSubscriptions] = useState<any[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);

  useEffect(() => {
    // Fetch recent subscriptions
    const qRecent = query(collection(db, "subscriptions"), orderBy("createdAt", "desc"), limit(5));
    const unsubscribeRecent = onSnapshot(qRecent, (snapshot) => {
      setRecentSubscriptions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => handleFirestoreError(error, OperationType.GET, "subscriptions/recent"));

    // Fetch all subscriptions for stats (limit to 1000 for performance)
    const qAll = query(collection(db, "subscriptions"), orderBy("createdAt", "desc"), limit(1000));
    const unsubscribeAll = onSnapshot(qAll, (snapshot) => {
      setAllSubscriptions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => handleFirestoreError(error, OperationType.GET, "subscriptions/all"));

    return () => {
      unsubscribeRecent();
      unsubscribeAll();
    };
  }, []);

  const syncStats = async () => {
    setSyncing(true);
    try {
      const q = query(collection(db, "subscriptions"));
      let snapshot;
      try {
        snapshot = await getDocs(q);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, "subscriptions");
        return;
      }
      
      try {
        await setDoc(doc(db, "stats", "community"), { 
          count: snapshot.size,
          updatedAt: serverTimestamp()
        }, { merge: true });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, "stats/community");
      }
      showFeedback("Stats synchronized successfully!");
    } catch (error) {
      console.error("Sync failed", error);
      showFeedback("Failed to sync stats.", "error");
    } finally {
      setSyncing(false);
    }
  };

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      console.log("Starting settings update...", settingsForm);
      let bannerUrl = settingsForm.bannerImage;
      let profileUrl = settingsForm.profileImage;

      if (bannerFile) {
        console.log("Uploading new banner image...");
        bannerUrl = await uploadImage(bannerFile, "settings");
        console.log("New banner URL:", bannerUrl);
      }
      if (profileFile) {
        console.log("Uploading new profile image...");
        profileUrl = await uploadImage(profileFile, "settings");
        console.log("New profile URL:", profileUrl);
      }

      const updatedSettings = {
        ...settingsForm,
        bannerImage: bannerUrl,
        profileImage: profileUrl,
        isLive: settingsForm.isLive,
        liveLink: settingsForm.liveLink,
        footerEmail: settingsForm.footerEmail,
        timezone: settingsForm.timezone,
        updatedAt: serverTimestamp()
      };

      console.log("Saving updated settings to Firestore...", updatedSettings);
      try {
        await setDoc(doc(db, "stats", "settings"), updatedSettings, { merge: true });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, "stats/settings");
      }
      console.log("Settings saved successfully!");

      showFeedback("Settings updated successfully!");
      setBannerFile(null);
      setProfileFile(null);
    } catch (error) {
      console.error("Error updating settings", error);
      showFeedback("Failed to update settings.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedEvents.length === 0) return;
    setLoading(true);
    try {
      const batch = writeBatch(db);
      selectedEvents.forEach(id => {
        batch.delete(doc(db, "events", id));
      });
      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, "events (batch)");
      }
      setSelectedEvents([]);
      showFeedback(`Successfully deleted ${selectedEvents.length} events.`);
    } catch (error) {
      console.error("Bulk delete failed", error);
      showFeedback("Failed to delete selected events.", "error");
    } finally {
      setLoading(false);
    }
  };

  const showFeedback = (message: string, type: "success" | "error" = "success") => {
    setFeedback({ message, type });
    setTimeout(() => setFeedback(null), 3000);
  };

  // Real Stats Calculation
  const stats = useMemo(() => {
    const total = events.length;
    const upcoming = events.filter(e => !e.isPast).length;
    const past = events.filter(e => e.isPast).length;
    
    // Group by month for chart
    const monthlyData: { [key: string]: number } = {};
    events.forEach(e => {
      try {
        const month = format(parseISO(e.date), "MMM");
        monthlyData[month] = (monthlyData[month] || 0) + 1;
      } catch (err) {
        console.error("Invalid date for event:", e.title);
      }
    });

    // Group subscriptions by month
    const monthlySubData: { [key: string]: number } = {};
    allSubscriptions.forEach(sub => {
      if (sub.createdAt) {
        try {
          const month = format(sub.createdAt.toDate(), "MMM");
          monthlySubData[month] = (monthlySubData[month] || 0) + 1;
        } catch (err) {
          console.error("Invalid date for subscription");
        }
      }
    });

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const chartData = months.map(month => ({
        name: month,
        events: monthlyData[month] || 0,
        subscribers: monthlySubData[month] || 0
      }));

    // Group by type
    const typeDistribution: { [key: string]: number } = {};
    events.forEach(e => {
      typeDistribution[e.type] = (typeDistribution[e.type] || 0) + 1;
    });

    // Group by location
    const locationDistribution: { [key: string]: number } = {};
    events.forEach(e => {
      const loc = e.location.split(",")[0].trim();
      locationDistribution[loc] = (locationDistribution[loc] || 0) + 1;
    });

    return { total, upcoming, past, chartData, typeDistribution, locationDistribution };
  }, [events, allSubscriptions]);

  const uploadImage = async (file: File, path: string = "events"): Promise<string> => {
    try {
      console.log(`Uploading file to ${path}...`, file.name);
      const storageRef = ref(storage, `${path}/${Date.now()}_${file.name}`);
      const snapshot = await uploadBytes(storageRef, file);
      const url = await getDownloadURL(snapshot.ref);
      console.log("Upload successful:", url);
      return url;
    } catch (err) {
      console.error("Upload failed:", err);
      throw err;
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      let imageUrl = newEvent.image;
      if (imageFile) {
        imageUrl = await uploadImage(imageFile, "events");
      }

      try {
        await addDoc(collection(db, "events"), {
          ...newEvent,
          image: imageUrl,
          isPast: isDatePast(parseISO(newEvent.date)),
          tickets: newEvent.tickets || [],
          createdAt: serverTimestamp()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, "events");
      }

      if (announceToSubscribers && allSubscriptions.length > 0) {
        const emails = allSubscriptions.map(s => s.email);
        await fetch("/api/new-event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            emails,
            eventTitle: newEvent.title,
            eventDescription: newEvent.description,
            eventDate: format(parseISO(newEvent.date), "MMMM d, yyyy")
          })
        });
      }

      showFeedback("Event created successfully!");
      setNewEvent({ title: "", description: "", date: "", location: "", type: "Meetup", image: "", paymentLink: "", tickets: [] });
      setAnnounceToSubscribers(false);
      setImageFile(null);
      setActiveTab("manage");
    } catch (error) {
      console.error("Error creating event", error);
      showFeedback("Failed to create event.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent) return;
    setLoading(true);
    try {
      let imageUrl = editingEvent.image || "";
      if (imageFile) {
        imageUrl = await uploadImage(imageFile, "events");
      }

      const { id, ...data } = editingEvent;
      try {
        await updateDoc(doc(db, "events", id), {
          ...data,
          image: imageUrl,
          isPast: isDatePast(parseISO(data.date)),
          tickets: data.tickets || [],
          updatedAt: serverTimestamp()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `events/${id}`);
      }
      showFeedback("Event updated successfully!");
      setEditingEvent(null);
      setImageFile(null);
      setActiveTab("manage");
    } catch (error) {
      console.error("Error updating event", error);
      showFeedback("Failed to update event.", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEvent = async (id: string) => {
    try {
      try {
        await deleteDoc(doc(db, "events", id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `events/${id}`);
      }
      showFeedback("Event deleted successfully!");
      setDeleteConfirm(null);
    } catch (error) {
      console.error("Error deleting event", error);
      showFeedback("Failed to delete event.", "error");
    }
  };

  const handleBroadcastEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastMessage.subject || !broadcastMessage.content) return;
    setLoading(true);
    try {
      const emails = allSubscriptions.map(s => s.email);
      if (emails.length === 0) {
        showFeedback("No subscribers to send to.", "error");
        return;
      }

      await fetch("/api/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emails,
          subject: broadcastMessage.subject,
          content: broadcastMessage.content
        })
      });

      showFeedback("Broadcast sent successfully!");
      setBroadcastMessage({ subject: "", content: "" });
    } catch (error) {
      console.error("Broadcast failed", error);
      showFeedback("Failed to send broadcast.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0a0a0a] text-black dark:text-white font-sans selection:bg-white/20 transition-colors">
      {/* Admin Header */}
      <header className="w-full border-b border-black/5 dark:border-white/5 bg-white dark:bg-[#0d0d0d] sticky top-0 z-50 transition-colors">
        <div className="max-w-6xl mx-auto px-4 h-auto md:h-16 flex flex-col md:flex-row items-center justify-between py-4 md:py-0 gap-4">
          <div className="flex items-center gap-4 w-full md:w-auto">
            <button onClick={onBack} className="p-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-xl transition-colors text-black/40 dark:text-white/40">
              <ArrowLeft01Icon size={20} />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-black/5 dark:bg-white/5 flex items-center justify-center border border-black/10 dark:border-white/10">
                <DashboardCircleIcon size={18} className="text-black dark:text-white" />
              </div>
              <h1 className="text-sm font-bold tracking-tight">Admin Dashboard</h1>
            </div>
          </div>
          
          <div className="flex items-center gap-1 bg-black/5 dark:bg-white/5 p-1 rounded-xl border border-black/5 dark:border-white/5 overflow-x-auto max-w-full no-scrollbar">
            <button 
              onClick={() => setActiveTab("stats")}
              className={cn(
                "px-3 md:px-4 py-1.5 text-[9px] md:text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all whitespace-nowrap",
                activeTab === "stats" ? "bg-black dark:bg-white text-white dark:text-black" : "text-black/40 dark:text-white/40 hover:text-black dark:hover:text-white"
              )}
            >
              Stats
            </button>
            <button 
              onClick={() => setActiveTab("create")}
              className={cn(
                "px-3 md:px-4 py-1.5 text-[9px] md:text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all whitespace-nowrap",
                activeTab === "create" ? "bg-black dark:bg-white text-white dark:text-black" : "text-black/40 dark:text-white/40 hover:text-black dark:hover:text-white"
              )}
            >
              Create
            </button>
            <button 
              onClick={() => setActiveTab("manage")}
              className={cn(
                "px-3 md:px-4 py-1.5 text-[9px] md:text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all whitespace-nowrap",
                activeTab === "manage" ? "bg-black dark:bg-white text-white dark:text-black" : "text-black/40 dark:text-white/40 hover:text-black dark:hover:text-white"
              )}
            >
              Manage
            </button>
            <button 
              onClick={() => setActiveTab("broadcast")}
              className={cn(
                "px-3 md:px-4 py-1.5 text-[9px] md:text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all whitespace-nowrap",
                activeTab === "broadcast" ? "bg-black dark:bg-white text-white dark:text-black" : "text-black/40 dark:text-white/40 hover:text-black dark:hover:text-white"
              )}
            >
              Broadcast
            </button>
            <button 
              onClick={() => setActiveTab("settings")}
              className={cn(
                "px-3 md:px-4 py-1.5 text-[9px] md:text-[10px] font-bold uppercase tracking-widest rounded-lg transition-all whitespace-nowrap",
                activeTab === "settings" ? "bg-black dark:bg-white text-white dark:text-black" : "text-black/40 dark:text-white/40 hover:text-black dark:hover:text-white"
              )}
            >
              Settings
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {activeTab === "stats" && (
            <motion.div 
              key="stats"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: "Total Events", value: stats.total, change: "All time", icon: Calendar01Icon },
                  { label: "Upcoming", value: stats.upcoming, change: "Active", icon: DashboardCircleIcon, isLive: true },
                  { label: "Past Events", value: stats.past, change: "Completed", icon: Tick01Icon },
                  { label: "Subscribers", value: communityCount, change: "Community", icon: UserGroupIcon },
                ].map((stat, i) => (
                  <div key={i} className="p-4 md:p-6 rounded-2xl bg-[#0d0d0d] border border-white/5 space-y-1 hover:border-white/10 transition-all">
                    <div className="text-[8px] md:text-[9px] font-bold text-white/30 uppercase tracking-widest flex items-center gap-1">
                      {stat.label}
                      {stat.isLive && <div className="w-1 h-1 rounded-full bg-blue-500 animate-pulse" />}
                    </div>
                    <div className="flex items-baseline gap-2">
                      <p className="text-xl md:text-2xl font-bold tracking-tight">{stat.value}</p>
                      <span className="text-[7px] md:text-[8px] font-bold text-white/20">
                        {stat.change}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 md:p-8 rounded-[1.5rem] md:rounded-[2rem] bg-[#0d0d0d] border border-white/5 space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold tracking-tight">Community Growth</h3>
                    <p className="text-[10px] text-white/40 font-medium uppercase tracking-widest">Events vs New Subscribers</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                    <div className="flex items-center gap-4 px-4 py-2 bg-white/5 rounded-xl border border-white/5">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-blue-500" />
                        <span className="text-[9px] font-bold text-white/40 uppercase tracking-widest">Events</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span className="text-[9px] font-bold text-white/40 uppercase tracking-widest">Subscribers</span>
                      </div>
                    </div>
                    <button 
                      onClick={syncStats}
                      disabled={syncing}
                      className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-[10px] font-bold uppercase tracking-widest text-white/60 hover:bg-white/10 transition-all disabled:opacity-50"
                    >
                      {syncing ? "Syncing..." : "Sync Stats"}
                    </button>
                  </div>
                </div>
                
                <div className="h-[250px] md:h-[350px] w-full min-h-[250px]">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={250}>
                    <ComposedChart data={stats.chartData} margin={{ top: 20, right: 20, bottom: 20, left: 0 }}>
                      <defs>
                        <linearGradient id="colorEvents" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                        </linearGradient>
                        <linearGradient id="colorSubs" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                      <XAxis 
                        dataKey="name" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#ffffff20', fontSize: 10, fontWeight: 600 }}
                        dy={10}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#ffffff20', fontSize: 10, fontWeight: 600 }}
                      />
                      <Tooltip 
                        content={<CustomTooltip />} 
                        cursor={{ fill: 'rgba(255,255,255,0.02)' }} 
                      />
                      
                      <Bar 
                        dataKey="events" 
                        name="Events"
                        fill="#3b82f6" 
                        radius={[4, 4, 0, 0]} 
                        barSize={24}
                        opacity={0.4}
                      />

                      <Bar 
                        dataKey="subscribers" 
                        name="New Subscribers"
                        fill="#10b981" 
                        radius={[4, 4, 0, 0]} 
                        barSize={24}
                        opacity={0.4}
                      />
                      
                      <Area 
                        type="monotone" 
                        dataKey="events" 
                        name="Event Trend"
                        stroke="#3b82f6" 
                        strokeWidth={2}
                        fillOpacity={1} 
                        fill="url(#colorEvents)" 
                        dot={{ fill: '#3b82f6', strokeWidth: 2, r: 3, stroke: '#0a0a0a' }}
                        activeDot={{ r: 5, strokeWidth: 0 }}
                      />

                      <Area 
                        type="monotone" 
                        dataKey="subscribers" 
                        name="Sub Trend"
                        stroke="#10b981" 
                        strokeWidth={2}
                        fillOpacity={1} 
                        fill="url(#colorSubs)" 
                        dot={{ fill: '#10b981', strokeWidth: 2, r: 3, stroke: '#0a0a0a' }}
                        activeDot={{ r: 5, strokeWidth: 0 }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="p-6 rounded-[2rem] bg-[#0d0d0d] border border-white/5 space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold tracking-tight">Event Types</h3>
                    <span className="text-[10px] font-bold text-white/20 uppercase tracking-widest">Distribution</span>
                  </div>
                  <div className="space-y-4">
                    {Object.entries(stats.typeDistribution).map(([type, count], i) => (
                      <div key={i} className="flex items-center justify-between group cursor-pointer">
                        <div className="flex items-center gap-3 flex-1">
                          <div className="w-6 h-6 rounded-lg bg-white/5 flex items-center justify-center text-[10px] font-bold border border-white/5">
                            {type[0]}
                          </div>
                          <div className="flex-1 relative h-6 flex items-center">
                            <div 
                              className="absolute inset-y-0 left-0 bg-white/5 rounded-md transition-all group-hover:bg-white/10" 
                              style={{ width: `${(count / stats.total) * 100}%` }} 
                            />
                            <span className="relative z-10 pl-2 text-[11px] font-bold text-white/80">{type}</span>
                          </div>
                        </div>
                        <span className="text-[11px] font-mono font-bold text-white/40">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-6 rounded-[2rem] bg-[#0d0d0d] border border-white/5 space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold tracking-tight">Recent Subscribers</h3>
                    <span className="text-[10px] font-bold text-white/20 uppercase tracking-widest">Latest</span>
                  </div>
                  <div className="space-y-4">
                    {recentSubscriptions.length > 0 ? recentSubscriptions.map((sub, i) => (
                      <div key={i} className="flex items-center justify-between group">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center border border-white/5 overflow-hidden">
                            {sub.photoURL ? (
                              <img src={sub.photoURL} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-white/40">
                                {sub.email[0].toUpperCase()}
                              </div>
                            )}
                          </div>
                          <div className="space-y-0.5">
                            <p className="text-[11px] font-bold text-white/80">{sub.displayName || sub.email.split('@')[0]}</p>
                            <p className="text-[8px] text-white/20 font-bold uppercase tracking-widest">
                              {sub.createdAt ? format(sub.createdAt.toDate(), "MMM d, h:mm a") : "Just now"}
                            </p>
                          </div>
                        </div>
                        <div className="w-1.5 h-1.5 rounded-full bg-green-500/20 border border-green-500/40" />
                      </div>
                    )) : (
                      <p className="text-[10px] text-white/20 text-center py-4">No subscribers yet.</p>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "create" && (
            <motion.div 
              key="create"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="max-w-2xl mx-auto"
            >
              <div className="p-4 md:p-8 rounded-[1.5rem] md:rounded-[2rem] bg-[#0d0d0d] border border-white/5 space-y-8">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <h3 className="text-xl font-bold tracking-tight">
                      {editingEvent ? "Edit Event" : "Create New Event"}
                    </h3>
                    <p className="text-[11px] text-white/40 font-medium uppercase tracking-widest">
                      {editingEvent ? "Update the details for this event" : "Fill in the details for your next tech meetup"}
                    </p>
                  </div>
                  {editingEvent && (
                    <button 
                      onClick={() => {
                        setEditingEvent(null);
                        setActiveTab("manage");
                      }}
                      className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-[10px] font-bold uppercase tracking-widest border border-white/5 transition-all"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <form onSubmit={editingEvent ? handleUpdateEvent : handleCreateEvent} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Event Title</label>
                      <input 
                        required
                        type="text" 
                        value={editingEvent ? editingEvent.title : newEvent.title}
                        onChange={e => editingEvent 
                          ? setEditingEvent({...editingEvent, title: e.target.value})
                          : setNewEvent({...newEvent, title: e.target.value})
                        }
                        placeholder="e.g. Cursor AI Hackathon"
                        className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-white/20 transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Event Type</label>
                      <select 
                        value={editingEvent ? editingEvent.type : newEvent.type}
                        onChange={e => editingEvent
                          ? setEditingEvent({...editingEvent, type: e.target.value})
                          : setNewEvent({...newEvent, type: e.target.value})
                        }
                        className="w-full bg-[#111] border border-white/5 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-white/20 transition-all appearance-none"
                      >
                        <option>Meetup</option>
                        <option>Hackathon</option>
                        <option>Workshop</option>
                        <option>Networking</option>
                        <option>Conference</option>
                        <option>Private Event</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Date & Time</label>
                      <input 
                        required
                        type="datetime-local" 
                        value={editingEvent ? editingEvent.date : newEvent.date}
                        onChange={e => editingEvent
                          ? setEditingEvent({...editingEvent, date: e.target.value})
                          : setNewEvent({...newEvent, date: e.target.value})
                        }
                        className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-white/20 transition-all [color-scheme:dark]"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Location</label>
                      <input 
                        required
                        type="text" 
                        value={editingEvent ? editingEvent.location : newEvent.location}
                        onChange={e => editingEvent
                          ? setEditingEvent({...editingEvent, location: e.target.value})
                          : setNewEvent({...newEvent, location: e.target.value})
                        }
                        placeholder="e.g. London, UK or Online"
                        className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-white/20 transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Payment Link (Optional for paid events)</label>
                    <input 
                      type="text" 
                      value={editingEvent ? editingEvent.paymentLink : newEvent.paymentLink}
                      onChange={e => editingEvent
                        ? setEditingEvent({...editingEvent, paymentLink: e.target.value})
                        : setNewEvent({...newEvent, paymentLink: e.target.value})
                      }
                      placeholder="e.g. https://paystack.com/pay/..."
                      className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-white/20 transition-all"
                    />
                    <p className="text-[9px] text-white/20 font-medium uppercase tracking-widest">If provided, users will be redirected here to pay when they join.</p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Event Image</label>
                    <div className="flex items-center gap-4">
                      <div className="w-20 h-20 rounded-2xl bg-white/5 border border-white/5 overflow-hidden flex items-center justify-center relative group">
                        {(imageFile || (editingEvent?.image)) ? (
                          <img 
                            src={imageFile ? URL.createObjectURL(imageFile) : editingEvent?.image} 
                            alt="Preview" 
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <DashboardCircleIcon size={24} className="text-white/10" />
                        )}
                        <input 
                          type="file" 
                          accept="image/*"
                          onChange={e => setImageFile(e.target.files?.[0] || null)}
                          className="absolute inset-0 opacity-0 cursor-pointer z-10"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center">
                          <PlusSignIcon size={16} className="text-white" />
                        </div>
                      </div>
                      <div className="flex-1 space-y-1">
                        <p className="text-[11px] font-bold text-white/80">
                          {imageFile ? imageFile.name : (editingEvent?.image ? "Current image" : "Upload an image")}
                        </p>
                        <p className="text-[9px] text-white/30 font-medium uppercase tracking-widest">
                          Recommended: 1200x800px (Max 5MB)
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Ticket Types</label>
                      <button 
                        type="button"
                        onClick={() => {
                          const ticket = { name: "", description: "", price: "Free", requiresApproval: true };
                          if (editingEvent) {
                            setEditingEvent({ ...editingEvent, tickets: [...(editingEvent.tickets || []), ticket] });
                          } else {
                            setNewEvent({ ...newEvent, tickets: [...newEvent.tickets, ticket] });
                          }
                        }}
                        className="text-[10px] font-bold text-blue-400 uppercase tracking-widest hover:text-blue-300 transition-colors"
                      >
                        + Add Ticket
                      </button>
                    </div>
                    
                    <div className="space-y-3">
                      {(editingEvent ? editingEvent.tickets : newEvent.tickets)?.map((ticket: any, idx: number) => (
                        <div key={idx} className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-4 relative group">
                          <button 
                            type="button"
                            onClick={() => {
                              if (editingEvent) {
                                const tickets = [...(editingEvent.tickets || [])];
                                tickets.splice(idx, 1);
                                setEditingEvent({ ...editingEvent, tickets });
                              } else {
                                const tickets = [...newEvent.tickets];
                                tickets.splice(idx, 1);
                                setNewEvent({ ...newEvent, tickets });
                              }
                            }}
                            className="absolute top-4 right-4 text-white/10 hover:text-red-400 transition-colors"
                          >
                            <Delete01Icon size={14} />
                          </button>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1">
                              <input 
                                type="text"
                                placeholder="Ticket Name"
                                value={ticket.name}
                                onChange={e => {
                                  if (editingEvent) {
                                    const tickets = [...(editingEvent.tickets || [])];
                                    tickets[idx].name = e.target.value;
                                    setEditingEvent({ ...editingEvent, tickets });
                                  } else {
                                    const tickets = [...newEvent.tickets];
                                    tickets[idx].name = e.target.value;
                                    setNewEvent({ ...newEvent, tickets });
                                  }
                                }}
                                className="w-full bg-transparent border-b border-white/10 py-1 text-xs text-white focus:outline-none focus:border-white/30"
                              />
                            </div>
                            <div className="space-y-1">
                              <input 
                                type="text"
                                placeholder="Price (e.g. Free or $10)"
                                value={ticket.price}
                                onChange={e => {
                                  if (editingEvent) {
                                    const tickets = [...(editingEvent.tickets || [])];
                                    tickets[idx].price = e.target.value;
                                    setEditingEvent({ ...editingEvent, tickets });
                                  } else {
                                    const tickets = [...newEvent.tickets];
                                    tickets[idx].price = e.target.value;
                                    setNewEvent({ ...newEvent, tickets });
                                  }
                                }}
                                className="w-full bg-transparent border-b border-white/10 py-1 text-xs text-white focus:outline-none focus:border-white/30"
                              />
                            </div>
                          </div>
                          <div className="space-y-1">
                            <input 
                              type="text"
                              placeholder="Short Description"
                              value={ticket.description}
                              onChange={e => {
                                if (editingEvent) {
                                  const tickets = [...(editingEvent.tickets || [])];
                                  tickets[idx].description = e.target.value;
                                  setEditingEvent({ ...editingEvent, tickets });
                                } else {
                                  const tickets = [...newEvent.tickets];
                                  tickets[idx].description = e.target.value;
                                  setNewEvent({ ...newEvent, tickets });
                                }
                              }}
                              className="w-full bg-transparent border-b border-white/10 py-1 text-xs text-white focus:outline-none focus:border-white/30"
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <input 
                              type="checkbox"
                              checked={ticket.requiresApproval}
                              onChange={e => {
                                if (editingEvent) {
                                  const tickets = [...(editingEvent.tickets || [])];
                                  tickets[idx].requiresApproval = e.target.checked;
                                  setEditingEvent({ ...editingEvent, tickets });
                                } else {
                                  const tickets = [...newEvent.tickets];
                                  tickets[idx].requiresApproval = e.target.checked;
                                  setNewEvent({ ...newEvent, tickets });
                                }
                              }}
                              className="w-3 h-3 rounded bg-white/5 border-white/10"
                            />
                            <span className="text-[10px] text-white/40 font-bold uppercase tracking-widest">Requires Approval</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Description (Markdown supported)</label>
                    <textarea 
                      required
                      rows={5}
                      value={editingEvent ? editingEvent.description : newEvent.description}
                      onChange={e => editingEvent
                        ? setEditingEvent({...editingEvent, description: e.target.value})
                        : setNewEvent({...newEvent, description: e.target.value})
                      }
                      placeholder="Tell us about the event..."
                      className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-white/20 transition-all resize-none"
                    />
                  </div>

                  {!editingEvent && (
                    <div className="flex items-center gap-3 px-4 py-3 bg-white/5 border border-white/5 rounded-xl cursor-pointer group hover:border-white/10 transition-all" onClick={() => setAnnounceToSubscribers(!announceToSubscribers)}>
                      <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${announceToSubscribers ? 'bg-blue-500 border-blue-500' : 'border-white/10 bg-white/5'}`}>
                        {announceToSubscribers && <Tick01Icon size={14} className="text-white" />}
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-[11px] font-bold text-white/80 uppercase tracking-widest">Announce to Subscribers</p>
                        <p className="text-[9px] text-white/20 font-medium">Send an email notification to all community members</p>
                      </div>
                    </div>
                  )}

                  <button 
                    disabled={loading}
                    type="submit"
                    className="w-full py-4 bg-white text-black text-xs font-bold rounded-xl hover:bg-white/90 transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-2xl shadow-white/5"
                  >
                    {loading ? "Saving..." : <>{editingEvent ? <Tick01Icon size={18} /> : <CalendarAdd01Icon size={18} />} {editingEvent ? "Update Event" : "Create Event"}</>}
                  </button>
                </form>
              </div>
            </motion.div>
          )}

          {activeTab === "manage" && (
            <motion.div 
              key="manage"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <h3 className="text-lg font-bold tracking-tight">Manage Events</h3>
                  <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">{events.length} Total Events</span>
                </div>
                {selectedEvents.length > 0 && (
                  <button 
                    onClick={() => setShowBulkDeleteConfirm(true)}
                    disabled={loading}
                    className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-[10px] font-bold uppercase tracking-widest rounded-xl border border-red-500/20 transition-all flex items-center gap-2"
                  >
                    <Delete01Icon size={14} />
                    Delete Selected ({selectedEvents.length})
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div className="flex items-center gap-3 px-4 py-2 bg-white/5 border border-white/5 rounded-xl">
                  <input 
                    type="checkbox"
                    checked={selectedEvents.length === events.length && events.length > 0}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedEvents(events.map(ev => ev.id));
                      } else {
                        setSelectedEvents([]);
                      }
                    }}
                    className="w-4 h-4 rounded border-white/10 bg-white/5 text-blue-500 focus:ring-0 focus:ring-offset-0 transition-all cursor-pointer"
                  />
                  <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Select All</span>
                </div>

                {events.map(event => (
                  <div key={event.id} className="p-4 rounded-[1.5rem] bg-[#0d0d0d] border border-white/5 flex items-center justify-between group hover:border-white/10 transition-all">
                    <div className="flex items-center gap-4">
                      <input 
                        type="checkbox"
                        checked={selectedEvents.includes(event.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedEvents([...selectedEvents, event.id]);
                          } else {
                            setSelectedEvents(selectedEvents.filter(id => id !== event.id));
                          }
                        }}
                        className="w-4 h-4 rounded border-white/10 bg-white/5 text-blue-500 focus:ring-0 focus:ring-offset-0 transition-all cursor-pointer"
                      />
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-white/5 border border-white/5">
                        <img src={event.image || `https://picsum.photos/seed/${event.id}/100/100`} alt="" className="w-full h-full object-cover opacity-60" />
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold text-white/90">{event.title}</h4>
                        <div className="flex items-center gap-3 text-[9px] text-white/40 font-medium uppercase tracking-widest">
                          <span>{format(parseISO(event.date), "MMM d, yyyy")}</span>
                          <div className="w-1 h-1 rounded-full bg-white/10" />
                          <span>{event.location}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 md:opacity-0 group-hover:opacity-100 transition-all">
                      <button 
                        onClick={() => {
                          setEditingEvent(event);
                          setActiveTab("create");
                        }}
                        className="p-2 hover:bg-white/5 rounded-lg text-white/40 hover:text-white transition-colors"
                      >
                        <Edit01Icon size={16} />
                      </button>
                      <button 
                        onClick={() => setDeleteConfirm(event.id)}
                        className="p-2 hover:bg-red-500/10 rounded-lg text-white/40 hover:text-red-400 transition-colors"
                      >
                        <Delete01Icon size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
          {activeTab === "broadcast" && (
            <motion.div 
              key="broadcast"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold tracking-tight">Broadcast Email</h3>
                <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Send to {allSubscriptions.length} Subscribers</span>
              </div>

              <div className="p-4 md:p-8 rounded-[1.5rem] md:rounded-[2rem] bg-[#0d0d0d] border border-white/5">
                <form onSubmit={handleBroadcastEmail} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Email Subject</label>
                    <input 
                      type="text" 
                      required
                      value={broadcastMessage.subject}
                      onChange={e => setBroadcastMessage({...broadcastMessage, subject: e.target.value})}
                      placeholder="e.g. Exciting updates for our community!"
                      className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-white/20 transition-all"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Message Content (Markdown supported)</label>
                    <textarea 
                      required
                      rows={8}
                      value={broadcastMessage.content}
                      onChange={e => setBroadcastMessage({...broadcastMessage, content: e.target.value})}
                      placeholder="Write your message here..."
                      className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-white/20 transition-all resize-none"
                    />
                  </div>

                  <button 
                    disabled={loading || allSubscriptions.length === 0}
                    type="submit"
                    className="w-full py-4 bg-white text-black text-xs font-bold rounded-xl hover:bg-white/90 transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-2xl shadow-white/5"
                  >
                    {loading ? "Sending..." : <><Mail01Icon size={18} /> Send Broadcast</>}
                  </button>
                </form>
              </div>
            </motion.div>
          )}
          {activeTab === "settings" && (
            <motion.div 
              key="settings"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold tracking-tight text-black dark:text-white transition-colors">Site Settings</h3>
                <span className="text-[10px] font-bold text-black/40 dark:text-white/40 uppercase tracking-widest transition-colors">Global Configuration</span>
              </div>

              <div className="p-4 md:p-8 rounded-[1.5rem] md:rounded-[2rem] bg-black/5 dark:bg-[#0d0d0d] border border-black/5 dark:border-white/5 transition-colors">
                <form onSubmit={handleUpdateSettings} className="space-y-8">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-black/40 dark:text-white/40 uppercase tracking-widest transition-colors">Community Name</label>
                        <input 
                          type="text" 
                          required
                          value={settingsForm.name}
                          onChange={e => setSettingsForm({...settingsForm, name: e.target.value})}
                          placeholder="e.g. Your Community Events"
                          className="w-full bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 rounded-xl px-4 py-3 text-sm text-black dark:text-white focus:outline-none focus:border-black/20 dark:focus:border-white/20 transition-all"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-black/40 dark:text-white/40 uppercase tracking-widest transition-colors">Description</label>
                        <textarea 
                          rows={4}
                          value={settingsForm.description}
                          onChange={e => setSettingsForm({...settingsForm, description: e.target.value})}
                          placeholder="Tell us about your community..."
                          className="w-full bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 rounded-xl px-4 py-3 text-sm text-black dark:text-white focus:outline-none focus:border-black/20 dark:focus:border-white/20 transition-all resize-none"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-black/40 dark:text-white/40 uppercase tracking-widest transition-colors">Footer Email</label>
                        <input 
                          type="email" 
                          value={settingsForm.footerEmail}
                          onChange={e => setSettingsForm({...settingsForm, footerEmail: e.target.value})}
                          placeholder="e.g. kachi@outlook.com"
                          className="w-full bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 rounded-xl px-4 py-3 text-sm text-black dark:text-white focus:outline-none focus:border-black/20 dark:focus:border-white/20 transition-all"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-black/40 dark:text-white/40 uppercase tracking-widest transition-colors">Timezone Display</label>
                        <input 
                          type="text" 
                          value={settingsForm.timezone}
                          onChange={e => setSettingsForm({...settingsForm, timezone: e.target.value})}
                          placeholder="e.g. Times in GMT+1 — 1:12 AM"
                          className="w-full bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 rounded-xl px-4 py-3 text-sm text-black dark:text-white focus:outline-none focus:border-black/20 dark:focus:border-white/20 transition-all"
                        />
                        <p className="text-[9px] text-black/20 dark:text-white/20 font-medium uppercase tracking-widest">Leave blank to show default time</p>
                      </div>

                      <div className="p-6 rounded-2xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="space-y-0.5">
                            <p className="text-[11px] font-bold text-black/80 dark:text-white/80 uppercase tracking-widest">Live Stream</p>
                            <p className="text-[9px] text-black/20 dark:text-white/20 font-medium">Show a live indicator on the banner</p>
                          </div>
                          <button 
                            type="button"
                            onClick={() => setSettingsForm({...settingsForm, isLive: !settingsForm.isLive})}
                            className={cn(
                              "w-10 h-5 rounded-full transition-all relative",
                              settingsForm.isLive ? "bg-blue-500" : "bg-black/10 dark:bg-white/10"
                            )}
                          >
                            <div className={cn(
                              "absolute top-1 w-3 h-3 rounded-full bg-white transition-all",
                              settingsForm.isLive ? "right-1" : "left-1"
                            )} />
                          </button>
                        </div>
                        
                        {settingsForm.isLive && (
                          <div className="space-y-2 pt-2 border-t border-black/5 dark:border-white/5">
                            <label className="text-[9px] font-bold text-black/40 dark:text-white/40 uppercase tracking-widest">Live Stream Link (YouTube, Twitch, etc.)</label>
                            <input 
                              type="text" 
                              value={settingsForm.liveLink}
                              onChange={e => setSettingsForm({...settingsForm, liveLink: e.target.value})}
                              placeholder="https://youtube.com/live/..."
                              className="w-full bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 rounded-lg px-3 py-2 text-xs text-black dark:text-white focus:outline-none focus:border-black/20 dark:focus:border-white/20 transition-all"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-black/40 dark:text-white/40 uppercase tracking-widest transition-colors">Banner Image</label>
                        <div className="flex flex-col gap-3">
                          {settingsForm.bannerImage && (
                            <div className="h-20 rounded-xl overflow-hidden border border-black/10 dark:border-white/10">
                              <img src={settingsForm.bannerImage} className="w-full h-full object-cover opacity-50" alt="" />
                            </div>
                          )}
                          <input 
                            type="file" 
                            accept="image/*"
                            onChange={e => setBannerFile(e.target.files?.[0] || null)}
                            className="text-[10px] text-black/40 dark:text-white/40 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-[10px] file:font-bold file:bg-black/5 dark:file:bg-white/5 file:text-black dark:file:text-white hover:file:bg-black/10 dark:hover:file:bg-white/10 w-full transition-all"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-black/40 dark:text-white/40 uppercase tracking-widest transition-colors">Profile Image</label>
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                          <div className="w-16 h-16 rounded-2xl overflow-hidden bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 flex-shrink-0 transition-colors">
                            <img src={settingsForm.profileImage || `https://api.dicebear.com/7.x/avataaars/svg?seed=Community`} className="w-full h-full object-cover" alt="" />
                          </div>
                          <input 
                            type="file" 
                            accept="image/*"
                            onChange={e => setProfileFile(e.target.files?.[0] || null)}
                            className="text-[10px] text-black/40 dark:text-white/40 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-[10px] file:font-bold file:bg-black/5 dark:file:bg-white/5 file:text-black dark:file:text-white hover:file:bg-black/10 dark:hover:file:bg-white/10 w-full transition-all"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <button 
                    disabled={loading}
                    type="submit"
                    className="w-full py-4 bg-black dark:bg-white text-white dark:text-black text-xs font-bold rounded-xl hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-2xl shadow-black/5 dark:shadow-white/5"
                  >
                    {loading ? "Saving..." : <><Tick01Icon size={18} /> Save Settings</>}
                  </button>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirm && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeleteConfirm(null)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110]"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-sm bg-[#0d0d0d] border border-white/10 p-8 rounded-[2rem] z-[120] space-y-6 shadow-2xl"
            >
              <div className="space-y-2 text-center">
                <div className="w-12 h-12 rounded-2xl bg-red-500/10 flex items-center justify-center text-red-400 mx-auto mb-4">
                  <Delete01Icon size={24} />
                </div>
                <h3 className="text-lg font-bold tracking-tight">Delete Event?</h3>
                <p className="text-[11px] text-white/40 font-medium uppercase tracking-widest">This action cannot be undone.</p>
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-white text-[10px] font-bold rounded-xl border border-white/5 transition-all"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => handleDeleteEvent(deleteConfirm)}
                  className="flex-1 py-3 bg-red-500 text-white text-[10px] font-bold rounded-xl hover:bg-red-600 transition-all shadow-xl shadow-red-500/20"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Feedback Toast */}
      <AnimatePresence>
        {feedback && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className={cn(
              "fixed bottom-8 left-1/2 -translate-x-1/2 px-6 py-3 rounded-2xl border text-xs font-bold shadow-2xl z-[100] flex items-center gap-3",
              feedback.type === "success" ? "bg-green-500/10 border-green-500/20 text-green-400" : "bg-red-500/10 border-red-500/20 text-red-400"
            )}
          >
            {feedback.type === "success" ? <Tick01Icon size={16} /> : <Cancel01Icon size={16} />}
            {feedback.message}
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmationModal 
        isOpen={showBulkDeleteConfirm}
        onClose={() => setShowBulkDeleteConfirm(false)}
        onConfirm={handleBulkDelete}
        title="Delete Selected Events?"
        message={`This will permanently delete ${selectedEvents.length} selected events. This action cannot be undone.`}
        confirmText="Delete Selected"
      />
    </div>
  );
};

const Header = ({ user, onLogin, onLogout, communityCount, onAdminClick, siteSettings, onProfileClick }: { 
  user: User | null, 
  onLogin: () => void, 
  onLogout: () => void, 
  communityCount: number, 
  onAdminClick: () => void,
  siteSettings: any,
  onProfileClick: () => void
}) => (
  <header className="w-full max-w-4xl mx-auto pt-4 md:pt-8 px-4 space-y-3 md:space-y-6">
    {/* Banner */}
    <div className="relative h-24 md:h-56 rounded-xl md:rounded-3xl overflow-hidden bg-black/5 dark:bg-[#1a1a1a] border border-black/5 dark:border-white/5 shadow-2xl transition-colors">
      <img 
        src={siteSettings?.bannerImage || "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&q=80&w=1200&h=400"} 
        alt="Banner" 
        className="w-full h-full object-cover opacity-40 mix-blend-luminosity"
        referrerPolicy="no-referrer"
      />
      <div className="absolute inset-0 bg-black/10 dark:bg-[#0a0a0a]/40" />
      
      {siteSettings?.isLive && (
        <a 
          href={ensureAbsoluteUrl(siteSettings.liveLink)}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute bottom-4 right-4 md:bottom-6 md:right-6 flex items-center gap-2 px-3 py-1.5 md:px-4 md:py-2 bg-red-600 text-white rounded-xl shadow-2xl hover:bg-red-700 transition-all animate-pulse group z-10"
        >
          <div className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-white animate-ping" />
          <span className="text-[8px] md:text-[10px] font-black uppercase tracking-[0.2em]">Live Now</span>
          <Youtube size={14} className="md:w-4 md:h-4 group-hover:scale-110 transition-transform" />
        </a>
      )}
    </div>
    
    <div className="relative px-2 md:px-4 flex flex-col md:flex-row md:items-start justify-between gap-3 md:gap-6">
      <div className="flex flex-col md:flex-row items-start gap-3 md:gap-6">
        {/* Overlapping Avatar */}
        <div className="relative -mt-10 md:-mt-20 w-16 h-16 md:w-32 md:h-32 rounded-[1.2rem] md:rounded-[2rem] bg-white dark:bg-[#0a0a0a] p-1 md:p-1.5 shadow-2xl transition-colors">
          <div className="w-full h-full rounded-[1rem] md:rounded-[1.7rem] bg-black/5 dark:bg-[#1a1a1a] flex items-center justify-center overflow-hidden border border-black/5 dark:border-white/5">
            <img 
              src={siteSettings?.profileImage || `https://api.dicebear.com/7.x/avataaars/svg?seed=Community`} 
              alt="Profile" 
              className="w-full h-full object-cover"
            />
          </div>
        </div>
        
        <div className="space-y-1.5 md:space-y-3 pt-0.5 md:pt-2">
          <h1 className="text-xl md:text-3xl font-bold text-black dark:text-white tracking-tight transition-colors">{siteSettings?.name || "Community Events"}</h1>
          <div className="flex flex-col gap-1 md:gap-2">
            <div className="flex items-center gap-2 text-[9px] md:text-[11px] text-black/40 dark:text-white/40 font-medium transition-colors">
              <div className="flex items-center gap-1.5">
                <Calendar01Icon size={10} className="md:w-3 md:h-3" />
                <span>{siteSettings?.timezone || `Times in GMT+1 — ${format(new Date(), "h:mm a")}`}</span>
              </div>
              <div className="w-1 h-1 rounded-full bg-black/10 dark:bg-white/10" />
              <div className="flex items-center gap-1.5">
                <UserGroupIcon size={10} className="md:w-3 md:h-3" />
                <span>{communityCount} Subscribers</span>
              </div>
            </div>
            <p className="text-[9px] md:text-[11px] text-black/50 dark:text-white/50 max-w-xl leading-relaxed font-light transition-colors">
              {siteSettings?.description || "A community for tech meetups, hackathons, and workshops taking place around the world."}
            </p>
          </div>
        </div>
      </div>
      
      <div className="pt-0.5 md:pt-2 flex flex-col items-end gap-2">
        {user ? (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-3 bg-black/5 dark:bg-white/5 p-1 rounded-xl md:rounded-2xl border border-black/10 dark:border-white/10 backdrop-blur-md transition-colors">
              <div 
                onClick={onProfileClick}
                className="cursor-pointer hover:opacity-80 transition-opacity"
              >
                {user.photoURL ? (
                  <img src={user.photoURL} alt="User" className="w-6 h-6 md:w-8 md:h-8 rounded-lg md:rounded-xl" />
                ) : (
                  <div className="w-6 h-6 md:w-8 md:h-8 rounded-lg md:rounded-xl bg-black/10 dark:bg-white/10 flex items-center justify-center text-[10px] md:text-xs font-bold text-black/60 dark:text-white/60">
                    {user.email?.[0].toUpperCase()}
                  </div>
                )}
              </div>
              <button 
                onClick={onLogout} 
                className="p-1.5 md:p-2 text-black/30 dark:text-white/30 hover:text-black dark:hover:text-white transition-colors"
                title="Logout"
              >
                <Logout01Icon size={14} className="md:w-4 md:h-4" />
              </button>
            </div>
            {user.email === "YOUR_ADMIN_EMAIL@gmail.com" && (
              <button 
                onClick={onAdminClick}
                className="flex items-center justify-center w-8 h-8 md:w-10 md:h-10 bg-white/5 hover:bg-white/10 rounded-xl text-white/60 transition-all border border-white/5"
                title="Admin Dashboard"
              >
                <DashboardCircleIcon size={16} />
              </button>
            )}
          </div>
        ) : (
          <button 
            onClick={onLogin}
            className="w-full md:w-auto px-5 py-2 md:py-2.5 bg-white text-black hover:bg-white/90 text-[9px] md:text-[11px] font-bold rounded-lg md:rounded-xl transition-all shadow-[0_0_20px_rgba(255,255,255,0.2)] hover:shadow-[0_0_30px_rgba(255,255,255,0.4)] animate-pulse hover:animate-none"
          >
            Subscribe
          </button>
        )}
      </div>
    </div>
  </header>
);

const EventCard = ({ event, isActive, onClick, registrationsCount, siteSettings }: { event: EventType, isActive: boolean, onClick: () => void, registrationsCount: number, siteSettings: any }) => {
  const cardRef = React.useRef<HTMLDivElement>(null);
  const date = parseISO(event.date);
  const isLive = siteSettings?.isLive && !event.isPast && isToday(date);
  const isOnline = event.location.toLowerCase().includes("online");

  useEffect(() => {
    if (isActive && cardRef.current) {
      cardRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [isActive]);

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={onClick}
      className={cn(
        "group relative flex gap-6 cursor-pointer transition-all duration-300",
        isActive ? "scale-[1.005]" : "hover:scale-[1.002]"
      )}
    >
      {/* Timeline connector */}
      <div className="absolute left-[4px] top-4 bottom-[-24px] w-[1px] bg-white/5 group-last:hidden" />
      <div className={cn(
        "relative z-10 w-2 h-2 rounded-full border mt-2.5 flex-shrink-0 transition-all duration-500",
        isActive ? "bg-white border-white shadow-[0_0_10px_rgba(255,255,255,0.4)]" : "bg-[#0a0a0a] border-white/10 group-hover:border-white/30"
      )}>
        {isLive && <div className="absolute inset-0 rounded-full bg-orange-500 animate-ping opacity-75" />}
      </div>

      <div className="flex-1 pb-10">
        <div 
          ref={cardRef}
          className={cn(
            "flex flex-col md:flex-row gap-6 p-6 rounded-[2rem] border transition-all duration-500",
            isActive 
              ? "bg-[#111] border-white/10 shadow-2xl shadow-black" 
              : "bg-[#0d0d0d] border-white/5 hover:border-white/10"
          )}
        >
          <div className="flex-1 space-y-4">
            <div className="flex items-center gap-3">
              {isLive && (
                <span className="flex items-center gap-1.5 px-2 py-0.5 bg-orange-500/10 text-orange-500 text-[8px] font-bold uppercase tracking-widest rounded-full border border-orange-500/20">
                  <div className="w-1 h-1 rounded-full bg-orange-500 animate-pulse" />
                  LIVE
                </span>
              )}
              <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest">
                {format(date, "h:mm a")} — {format(date, "h:mm a")} {siteSettings?.timezone?.includes("GMT") ? siteSettings.timezone.split("—")[0].replace("Times in ", "").trim() : "GMT+1"}
              </span>
            </div>

            <h3 className={cn(
              "text-lg font-bold tracking-tight transition-colors",
              isActive ? "text-white" : "text-white/80 group-hover:text-white"
            )}>
              {event.title}
            </h3>
            
            <div className="flex items-center gap-4 text-[10px] text-white/20 font-light">
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                  {[1, 2, 3, 4].map(i => (
                    <img key={i} src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${event.id + i}`} className="w-5 h-5 rounded-full border-2 border-[#0d0d0d]" alt="" />
                  ))}
                </div>
                <span className="text-white/40">{(event.registrationsCount || registrationsCount || 0)} {(event.registrationsCount || registrationsCount) === 1 ? 'person' : 'people'} attending</span>
              </div>
              <div className="w-0.5 h-0.5 rounded-full bg-white/5" />
              <div className="flex items-center gap-2">
                <Location01Icon size={12} className="text-white/20" />
                <span>{isOnline ? "Online" : event.location}</span>
              </div>
            </div>
            
            <div className="flex items-center gap-3 pt-1">
              <span className="px-2.5 py-1 bg-white/5 text-white/40 text-[9px] font-bold uppercase tracking-wider rounded-lg border border-white/5">
                {event.type}
              </span>
              {event.isPast ? (
                <span className="px-2.5 py-1 bg-red-500/10 text-red-400/40 text-[9px] font-bold uppercase tracking-wider rounded-lg border border-red-500/10">
                  Past
                </span>
              ) : (
                <div className="flex items-center gap-2 px-2.5 py-1 bg-blue-500/10 text-blue-400 text-[9px] font-bold uppercase tracking-widest rounded-lg border border-blue-500/20">
                  Going
                  <div className="flex -space-x-1">
                    {[1, 2].map(i => (
                      <img key={i} src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${event.id + i + 10}`} className="w-3 h-3 rounded-full border border-blue-500/20" alt="" />
                    ))}
                  </div>
                  <span className="text-[7px] opacity-60">+{registrationsCount}</span>
                </div>
              )}
            </div>
          </div>
          
          <div className="w-28 h-28 rounded-2xl overflow-hidden bg-black/40 border border-white/5 flex-shrink-0 relative group/img hidden md:block">
            <img 
              src={event.image || `https://picsum.photos/seed/${event.id}/300/300`} 
              alt={event.title} 
              className="w-full h-full object-cover opacity-40 group-hover:opacity-100 transition-all duration-700 group-hover:scale-110 grayscale group-hover:grayscale-0"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors duration-500" />
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const SubscriptionModal = ({ isOpen, onClose, onSubscribe, onGoogleSubscribe }: { isOpen: boolean, onClose: () => void, onSubscribe: (email: string) => void, onGoogleSubscribe: () => void }) => {
  const [email, setEmail] = useState("");

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="relative w-full max-w-md bg-white dark:bg-[#111] border border-black/10 dark:border-white/10 rounded-[2.5rem] p-8 shadow-2xl overflow-hidden transition-colors"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-black/10 dark:via-white/20 to-transparent" />
        
        <button onClick={onClose} className="absolute top-6 right-6 p-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-full transition-colors text-black/40 dark:text-white/40">
          <Cancel01Icon size={20} />
        </button>

        <div className="space-y-8">
          <div className="space-y-2 text-center">
            <div className="w-16 h-16 bg-black/5 dark:bg-white/5 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-black/10 dark:border-white/10">
              <Mail01Icon size={32} className="text-black/60 dark:text-white/60" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-black dark:text-white transition-colors">Join the Community</h2>
            <p className="text-sm text-black/40 dark:text-white/40 transition-colors">Get notified about new events and tech insights.</p>
          </div>

          <div className="space-y-4">
            <button 
              onClick={onGoogleSubscribe}
              className="w-full py-4 bg-black dark:bg-white text-white dark:text-black rounded-2xl font-bold text-sm flex items-center justify-center gap-3 hover:opacity-90 transition-all shadow-xl shadow-black/5 dark:shadow-white/5"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
                <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Continue with Google
            </button>

            <div className="relative py-4">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-black/5 dark:border-white/5"></div></div>
              <div className="relative flex justify-center text-[10px] uppercase tracking-widest font-bold text-black/20 dark:text-white/20"><span className="bg-white dark:bg-[#111] px-4 transition-colors">or use email</span></div>
            </div>

            <form onSubmit={(e) => { e.preventDefault(); onSubscribe(email); }} className="space-y-3">
              <input 
                type="email" 
                required
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-6 py-4 bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-2xl text-sm focus:outline-none focus:border-black/20 dark:focus:border-white/20 transition-all placeholder:text-black/20 dark:placeholder:text-white/20 text-black dark:text-white"
              />
              <button 
                type="submit"
                className="w-full py-4 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-black dark:text-white border border-black/10 dark:border-white/10 rounded-2xl font-bold text-sm transition-all"
              >
                Subscribe via Email
              </button>
            </form>
          </div>

          <p className="text-[10px] text-center text-white/20 leading-relaxed">
            By subscribing, you agree to receive event notifications. <br />
            We respect your privacy. Unsubscribe at any time.
          </p>
        </div>
      </motion.div>
    </div>
  );
};

const Sidebar = ({ 
  event, 
  onClose, 
  onJoin, 
  onNext, 
  onPrev, 
  userRegistrations,
  setShowSubscriptionModal,
  setPendingEventAction,
  siteSettings
}: { 
  event: EventType, 
  onClose: () => void, 
  onJoin: (email: string, ticketType: string) => Promise<void>, 
  onNext: () => void, 
  onPrev: () => void, 
  userRegistrations: any[],
  setShowSubscriptionModal: (show: boolean) => void,
  setPendingEventAction: (action: any) => void,
  siteSettings: any
}) => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [copying, setCopying] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(event.tickets?.[0]?.name || "General Admission");

  useEffect(() => {
    if (event.tickets?.length) {
      setSelectedTicket(event.tickets[0].name);
    } else {
      setSelectedTicket("General Admission");
    }
  }, [event]);

  const hasRequested = userRegistrations.some(reg => reg.eventId === event.id);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hasRequested) return;

    if (!auth.currentUser) {
      setPendingEventAction({
        eventId: event.id,
        eventTitle: event.title,
        ticketType: selectedTicket
      });
      setShowSubscriptionModal(true);
      return;
    }

    setLoading(true);
    try {
      if (event.paymentLink) {
        window.open(ensureAbsoluteUrl(event.paymentLink), "_blank");
      }
      await onJoin(auth.currentUser.email!, selectedTicket);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?event=${event.id}`;
    navigator.clipboard.writeText(url);
    setCopying(true);
    setTimeout(() => setCopying(false), 2000);
  };

  const gCalLink = `https://www.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}&details=${encodeURIComponent(event.description)}&location=${encodeURIComponent(event.location)}&dates=${event.date.replace(/[-:.]/g, "")}/${event.date.replace(/[-:.]/g, "")}`;
  const isOnline = event.location.toLowerCase().includes("online");

  return (
    <motion.div 
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%" }}
      transition={{ type: "spring", damping: 30, stiffness: 300 }}
      className="fixed top-0 right-0 bottom-0 w-full md:w-[460px] bg-white dark:bg-[#0d0d0d] border-l border-black/10 dark:border-white/10 z-[100] shadow-[-40px_0_80px_rgba(0,0,0,0.8)] flex flex-col transition-colors"
    >
      {/* Top Bar */}
      <div className="p-4 flex items-center justify-between border-b border-black/5 dark:border-white/5 bg-black/5 dark:bg-[#111] transition-colors">
        <div className="flex items-center gap-2">
          <button onClick={onClose} className="p-1.5 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg transition-colors text-black/40 dark:text-white/40">
            <ArrowRight01Icon size={18} className="rotate-180" />
          </button>
          <button 
            onClick={handleCopyLink}
            className="flex items-center gap-2 px-3 py-1.5 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 rounded-lg text-[10px] font-bold text-black/60 dark:text-white/60 transition-all"
          >
            <Copy01Icon size={14} />
            {copying ? "Copied!" : "Copy Link"}
          </button>
          <a 
            href="/"
            className="flex items-center gap-2 px-3 py-1.5 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 rounded-lg text-[10px] font-bold text-black/60 dark:text-white/60 transition-all"
          >
            Event Page
            <Share01Icon size={12} />
          </a>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={onPrev} className="p-1.5 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg transition-colors text-black/40 dark:text-white/40">
            <ArrowUp01Icon size={18} />
          </button>
          <button onClick={onNext} className="p-1.5 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg transition-colors text-black/40 dark:text-white/40">
            <ArrowDown01Icon size={18} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="p-6 space-y-8">
          <div className="aspect-square rounded-[2rem] overflow-hidden bg-black border border-white/10 shadow-2xl relative group">
            <img src={event.image || `https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&q=80&w=600&h=600`} alt="" className="w-full h-full object-cover grayscale opacity-60 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-700" />
            <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors duration-500" />
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-white leading-tight tracking-tight">{event.title}</h2>
              <div className="flex items-center gap-2 text-[11px] text-white/40">
                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${event.id}`} className="w-5 h-5 rounded-full" alt="" />
                <span className="font-medium">Tech Community</span>
                <ArrowRightIcon size={12} />
              </div>
            </div>
            
            <div className="space-y-3">
              <div className="flex items-start gap-4 p-4 rounded-[1.5rem] bg-white/5 border border-white/5">
                <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/60 shrink-0">
                  <Calendar01Icon size={20} />
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-bold text-white/90">{format(parseISO(event.date), "EEEE, MMMM do")}</span>
                  <span className="text-[10px] text-white/40 uppercase tracking-widest font-medium">
                    {format(parseISO(event.date), "h:mm a")} — {format(parseISO(event.date), "h:mm a")} {siteSettings?.timezone?.includes("GMT") ? siteSettings.timezone.split("—")[0].replace("Times in ", "").trim() : "GMT+1"}
                  </span>
                </div>
              </div>
              
              <div className="flex items-start gap-4 p-4 rounded-[1.5rem] bg-white/5 border border-white/5">
                <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-white/60 shrink-0">
                  <Location01Icon size={20} />
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-bold text-white/90">{isOnline ? "Online" : "Bonjour Cafe"}</span>
                  <span className="text-[10px] text-white/40 uppercase tracking-widest font-medium">{event.location}</span>
                </div>
              </div>
            </div>

            <div className="p-6 bg-[#121212] rounded-[2rem] border border-white/5 space-y-6">
              {event.tickets && event.tickets.length > 0 && (
                <>
                  <div className="space-y-1">
                    <h4 className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Registration</h4>
                    <p className="text-xs font-bold text-white/90">Welcome! Please choose your desired ticket type:</p>
                  </div>
                  
                  <div className="space-y-2">
                    {event.tickets.map((ticket, idx) => (
                      <div 
                        key={idx}
                        onClick={() => setSelectedTicket(ticket.name)}
                        className={cn(
                          "p-4 rounded-xl border flex items-center justify-between group cursor-pointer transition-all relative",
                          selectedTicket === ticket.name ? "bg-white/10 border-white/40" : "bg-white/5 border-white/5 hover:bg-white/10"
                        )}
                      >
                        {selectedTicket === ticket.name && (
                          <div className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-white flex items-center justify-center">
                            <Tick01Icon size={10} className="text-black" />
                          </div>
                        )}
                        <div className={cn("space-y-0.5", selectedTicket === ticket.name ? "pl-6" : "")}>
                          <div className="flex items-center gap-2">
                            <p className="text-xs font-bold text-white">{ticket.name}</p>
                            {ticket.requiresApproval && (
                              <span className="px-1.5 py-0.5 bg-orange-500/20 text-orange-400 text-[7px] font-bold uppercase rounded">Require Approval</span>
                            )}
                          </div>
                          <p className="text-[9px] text-white/40">{ticket.description}</p>
                        </div>
                        <span className="text-[10px] font-bold text-white/60">{ticket.price}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}

              <form onSubmit={handleJoin} className="pt-2">
                <button 
                  disabled={loading || success || hasRequested}
                  className="w-full py-3.5 bg-white text-black text-[11px] font-bold rounded-xl hover:bg-white/90 transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-2xl shadow-white/5"
                >
                  {loading ? "..." : success ? <><Tick01Icon size={16} /> Request Sent</> : hasRequested ? <><Tick01Icon size={16} /> Requested</> : event.paymentLink ? "Pay & Join Event" : "Request to Join"}
                </button>
              </form>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-[10px] font-bold text-white/40 uppercase tracking-widest">About Event</h4>
                <GlobalIcon size={14} className="text-white/20" />
              </div>
              <div className="prose prose-invert prose-sm max-w-none text-white/50 font-light leading-relaxed text-[12px]">
                <ReactMarkdown>{event.description}</ReactMarkdown>
              </div>
            </div>

            <div className="pt-4">
              <a 
                href={gCalLink} 
                target="_blank" 
                rel="noreferrer"
                className="w-full flex items-center justify-center gap-2 py-3 bg-white/5 hover:bg-white/10 text-white text-[11px] font-bold rounded-xl border border-white/10 transition-all"
              >
                <Calendar01Icon size={16} />
                Add to Google Calendar
              </a>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const CalendarWidget = ({ selectedDate, onDateSelect }: { selectedDate: Date | null, onDateSelect: (date: Date | null) => void }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
  const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
  const startDate = monthStart.getDay();
  const daysInMonth = monthEnd.getDate();
  
  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));

  return (
    <div className="p-5 rounded-[2rem] bg-[#0f0f0f] border border-white/5 space-y-4">
      <div className="flex items-center justify-between px-1">
        <h4 className="font-bold text-white text-xs tracking-tight">{format(currentDate, "MMMM")}</h4>
        <div className="flex gap-0.5">
          <button onClick={prevMonth} className="p-1 hover:bg-white/5 rounded-md transition-colors text-white/40"><ArrowLeft01Icon size={12} /></button>
          <div className="w-1 h-1 rounded-full bg-white/10 self-center mx-1" />
          <button onClick={nextMonth} className="p-1 hover:bg-white/5 rounded-md transition-colors text-white/40"><ArrowRight01Icon size={12} /></button>
        </div>
      </div>
      
      <div className="grid grid-cols-7 gap-y-3 text-center">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <span key={`day-header-${i}`} className="text-[8px] font-bold text-white/10 uppercase tracking-widest">{d}</span>
        ))}
        {Array.from({ length: startDate }).map((_, i) => <span key={`empty-start-${i}`} />)}
        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(d => {
          const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), d);
          const isTodayDate = isToday(date);
          const isSelected = selectedDate && isSameDay(date, selectedDate);
          
          return (
            <span 
              key={`day-${d}`} 
              onClick={() => onDateSelect(isSelected ? null : date)}
              className={cn(
                "text-[9px] font-medium cursor-pointer transition-all w-6 h-6 flex items-center justify-center mx-auto rounded-md",
                isSelected ? "bg-white text-black font-bold" : 
                isTodayDate ? "text-white border border-white/20" : 
                "text-white/20 hover:bg-white/5 hover:text-white"
              )}
            >
              {d}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// --- User Profile Component ---

const UserProfile = ({ user, events, registrations, onBack, onUnsubscribe, siteSettings }: { user: User, events: EventType[], registrations: any[], onBack: () => void, onUnsubscribe: () => void, siteSettings: any }) => {
  const attendedEvents = events.filter(e => registrations.some(r => r.eventId === e.id && e.isPast));
  const upcomingEvents = events.filter(e => registrations.some(r => r.eventId === e.id && !e.isPast));

  return (
    <div className="min-h-screen bg-white dark:bg-[#0a0a0a] text-black dark:text-white transition-colors">
      <header className="w-full border-b border-black/5 dark:border-white/5 bg-white dark:bg-[#0d0d0d] sticky top-0 z-50 transition-colors">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center">
            <button onClick={onBack} className="p-2 hover:bg-black/5 dark:hover:bg-white/5 rounded-xl transition-colors text-black/40 dark:text-white/40 mr-3">
              <ArrowLeft01Icon size={18} />
            </button>
            <h1 className="text-[11px] font-bold tracking-widest uppercase">My Profile</h1>
          </div>
          <div className="flex items-center gap-2 text-[9px] text-black/40 dark:text-white/40 font-bold uppercase tracking-widest">
            <Calendar01Icon size={12} />
            <span>{siteSettings?.timezone || `GMT+1 — ${format(new Date(), "h:mm a")}`}</span>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-12">
        {/* Compact Profile Info */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 p-6 rounded-3xl bg-black/5 dark:bg-[#0d0d0d] border border-black/5 dark:border-white/5">
          <div className="w-20 h-20 rounded-2xl overflow-hidden border border-black/5 dark:border-white/10 shrink-0">
            <img src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`} className="w-full h-full object-cover" alt="" />
          </div>
          <div className="flex-1 text-center sm:text-left space-y-4">
            <div className="space-y-0.5">
              <h2 className="text-xl font-bold tracking-tight">{user.displayName || "Community Member"}</h2>
              <p className="text-xs text-black/40 dark:text-white/40 font-medium">{user.email}</p>
            </div>
            
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <div className="flex items-center gap-3 px-4 py-2 bg-black/5 dark:bg-white/5 rounded-xl border border-black/5 dark:border-white/5">
                <div className="flex flex-col">
                  <span className="text-[7px] font-bold text-black/40 dark:text-white/40 uppercase tracking-widest">Upcoming</span>
                  <span className="text-sm font-bold leading-none mt-0.5">{upcomingEvents.length}</span>
                </div>
                <div className="w-px h-4 bg-black/10 dark:bg-white/10" />
                <div className="flex flex-col">
                  <span className="text-[7px] font-bold text-black/40 dark:text-white/40 uppercase tracking-widest">Attended</span>
                  <span className="text-sm font-bold leading-none mt-0.5">{attendedEvents.length}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Events Sections */}
        <div className="space-y-10">
          <div className="space-y-4">
            <h3 className="text-[10px] font-bold tracking-[0.2em] uppercase text-black/40 dark:text-white/40">Upcoming Events</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {upcomingEvents.length > 0 ? upcomingEvents.map(event => (
                <div key={event.id} className="p-4 rounded-2xl bg-black/5 dark:bg-[#0d0d0d] border border-black/5 dark:border-white/5 flex items-center gap-4 group hover:border-blue-500/30 transition-all">
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-black/5 dark:bg-white/5 shrink-0">
                    <img src={event.image || `https://picsum.photos/seed/${event.id}/200/200`} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-all" alt="" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <h4 className="text-xs font-bold truncate">{event.title}</h4>
                    <p className="text-[9px] text-black/40 dark:text-white/40 font-bold uppercase tracking-widest">{format(parseISO(event.date), "MMM d, yyyy")}</p>
                  </div>
                </div>
              )) : (
                <div className="col-span-full py-8 border border-dashed border-black/10 dark:border-white/10 rounded-2xl flex items-center justify-center">
                  <p className="text-[9px] text-black/20 dark:text-white/20 font-bold uppercase tracking-widest">No upcoming events</p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-[10px] font-bold tracking-[0.2em] uppercase text-black/40 dark:text-white/40">Past Events</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {attendedEvents.length > 0 ? attendedEvents.map(event => (
                <div key={event.id} className="p-4 rounded-2xl bg-black/5 dark:bg-[#0d0d0d] border border-black/5 dark:border-white/5 flex items-center gap-4 grayscale opacity-60">
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-black/5 dark:bg-white/5 shrink-0">
                    <img src={event.image || `https://picsum.photos/seed/${event.id}/200/200`} className="w-full h-full object-cover" alt="" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <h4 className="text-xs font-bold truncate">{event.title}</h4>
                    <p className="text-[9px] text-black/40 dark:text-white/40 font-bold uppercase tracking-widest">{format(parseISO(event.date), "MMM d, yyyy")}</p>
                  </div>
                </div>
              )) : (
                <div className="col-span-full py-8 border border-dashed border-black/10 dark:border-white/10 rounded-2xl flex items-center justify-center">
                  <p className="text-[9px] text-black/20 dark:text-white/20 font-bold uppercase tracking-widest">No past events</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="pt-8 border-t border-black/5 dark:border-white/5">
          <div className="p-6 rounded-2xl bg-red-500/[0.02] border border-red-500/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-red-500">Account Settings</h4>
              <p className="text-[10px] text-red-500/60 font-medium">Permanently remove your subscription and data.</p>
            </div>
            <button 
              onClick={onUnsubscribe}
              className="px-6 py-3 bg-red-500 text-white text-[9px] font-bold uppercase tracking-widest rounded-xl hover:bg-red-600 transition-all shadow-lg shadow-red-500/10 active:scale-95"
            >
              Unsubscribe Permanently
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default function App() {
  const [events, setEvents] = useState<EventType[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventType | null>(null);
  const [loading, setLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [view, setView] = useState<"main" | "admin" | "profile">("main");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"upcoming" | "past">("upcoming");
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<Date | null>(null);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [showUnsubscribeConfirm, setShowUnsubscribeConfirm] = useState(false);
  const [communityCount, setCommunityCount] = useState(0);
  const [siteSettings, setSiteSettings] = useState<any>(null);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [pendingEventAction, setPendingEventAction] = useState<{ eventId: string, eventTitle: string, ticketType: string } | null>(null);

  const handleUnsubscribe = async () => {
    if (!user) return;
    try {
      try {
        await deleteDoc(doc(db, "subscriptions", user.email!));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `subscriptions/${user.email}`);
      }
      
      const q = query(collection(db, "registrations"), where("email", "==", user.email));
      let snapshot;
      try {
        snapshot = await getDocs(q);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, "registrations");
        return;
      }
      
      const batch = writeBatch(db);
      snapshot.docs.forEach(doc => batch.delete(doc.ref));
      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, "registrations (batch)");
      }
      
      try {
        await setDoc(doc(db, "stats", "community"), { count: increment(-1) }, { merge: true });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, "stats/community");
      }
      
      signOut(auth);
      setView("main");
      setShowUnsubscribeConfirm(false);
    } catch (err) {
      console.error("Unsubscribe failed", err);
    }
  };

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") as "light" | "dark" | null;
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    const initialTheme = savedTheme || systemTheme;
    setTheme(initialTheme);
    document.documentElement.classList.toggle("dark", initialTheme === "dark");
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
    document.documentElement.classList.toggle("dark", newTheme === "dark");
  };

  useEffect(() => {
    // Fetch site settings
    const unsubscribeSettings = onSnapshot(doc(db, "stats", "settings"), (snapshot) => {
      if (snapshot.exists()) {
        setSiteSettings(snapshot.data());
      }
    }, (error) => handleFirestoreError(error, OperationType.GET, "stats/settings"));

    // Fetch community count from stats
    const unsubscribeSub = onSnapshot(doc(db, "stats", "community"), (snapshot) => {
      if (snapshot.exists()) {
        setCommunityCount(snapshot.data().count || 0);
      }
    }, (error) => handleFirestoreError(error, OperationType.GET, "stats/community"));
    // Handle direct view link
    const params = new URLSearchParams(window.location.search);
    const isAdminPortal = window.location.pathname === "/admin-portal" || window.location.pathname === "/admin-portal/";
    
    if (params.get("view") === "admin" || isAdminPortal) {
      setView("admin");
    }

    const unsubscribeAuth = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        setIsAdmin(u.email === "YOUR_ADMIN_EMAIL@gmail.com");
      } else {
        setIsAdmin(false);
      }
      setAuthLoading(false);
    });

    const q = query(collection(db, "events"), orderBy("date", "asc"));
    const unsubscribeEvents = onSnapshot(q, (snapshot) => {
      const evs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as EventType));
      setEvents(evs);
      setLoading(false);

      // Handle direct event link
      const params = new URLSearchParams(window.location.search);
      const eventId = params.get("event");
      if (eventId) {
        const found = evs.find(e => e.id === eventId);
        if (found) setSelectedEvent(found);
      }
    }, (error) => handleFirestoreError(error, OperationType.GET, "events"));

    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const isAdminPortal = window.location.pathname === "/admin-portal" || window.location.pathname === "/admin-portal/";
      
      if (params.get("view") === "admin" || isAdminPortal) {
        setView("admin");
      } else {
        setView("main");
      }
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      unsubscribeAuth();
      unsubscribeEvents();
      unsubscribeSub();
      unsubscribeSettings();
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  const [userRegistrations, setUserRegistrations] = useState<any[]>([]);
  const [registrationsCounts, setRegistrationsCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    // Fetch all registrations to get counts (ONLY for admin to avoid permission errors)
    if (!isAdmin) {
      setRegistrationsCounts({});
      return;
    }
    const q = query(collection(db, "registrations"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const counts: Record<string, number> = {};
      snapshot.docs.forEach(doc => {
        const data = doc.data();
        counts[data.eventId] = (counts[data.eventId] || 0) + 1;
      });
      setRegistrationsCounts(counts);
    }, (error) => handleFirestoreError(error, OperationType.GET, "registrations"));
    return () => unsubscribe();
  }, [isAdmin]);

  useEffect(() => {
    if (!user) {
      setUserRegistrations([]);
      return;
    }
    const q = query(collection(db, "registrations"), where("email", "==", user.email));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setUserRegistrations(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => handleFirestoreError(error, OperationType.GET, "registrations"));
    return () => unsubscribe();
  }, [user]);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      if (result.user) {
        // Auto-subscribe on login if not already
        await handleSubscribe(result.user.email!, result.user.displayName || "", result.user.photoURL || "");
        
        // Handle pending event join if any
        if (pendingEventAction) {
          await handleJoinEvent(result.user.email!, pendingEventAction.ticketType);
          setPendingEventAction(null);
        }
      }
    } catch (error: any) {
      if (error.code === "auth/popup-closed-by-user" || error.code === "auth/cancelled-popup-request") {
        return;
      }
      console.error("Login failed", error);
    }
  };

  const handleLogout = () => signOut(auth);

  const handleSubscribe = async (email: string, displayName?: string, photoURL?: string) => {
    try {
      // Use email as doc ID to avoid query and check existence
      const subRef = doc(db, "subscriptions", email);
      let subSnap;
      try {
        subSnap = await getDoc(subRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `subscriptions/${email}`);
        return;
      }
      const alreadySubscribed = subSnap.exists();
      
      // We use setDoc with merge: true to avoid duplicates and handle updates
      try {
        await setDoc(subRef, {
          email,
          displayName: displayName || "",
          photoURL: photoURL || "",
          createdAt: serverTimestamp()
        }, { merge: true });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `subscriptions/${email}`);
      }

      // Update community count in stats ONLY if new
      if (!alreadySubscribed) {
        try {
          await setDoc(doc(db, "stats", "community"), { 
            count: increment(1) 
          }, { merge: true });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, "stats/community");
        }
      }
      
      // Close modal immediately
      setShowSubscriptionModal(false);

      // Handle pending event join if any
      if (pendingEventAction) {
        await handleJoinEvent(email, pendingEventAction.ticketType);
        setPendingEventAction(null);
      }

      await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name: displayName })
      });
    } catch (error) {
      console.error("Subscription failed", error);
    }
  };

  const handleJoinEvent = async (email: string, ticketType: string) => {
    if (!selectedEvent) return;
    try {
      try {
        await addDoc(collection(db, "registrations"), {
          email,
          eventId: selectedEvent.id,
          eventTitle: selectedEvent.title,
          ticketType,
          status: "pending",
          createdAt: serverTimestamp()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, "registrations");
      }

      // Increment registrationsCount on the event document
      try {
        await updateDoc(doc(db, "events", selectedEvent.id), {
          registrationsCount: increment(1)
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `events/${selectedEvent.id}`);
      }
      
      // Also subscribe them if they aren't already
      const currentUser = auth.currentUser;
      if (currentUser && currentUser.email === email) {
        handleSubscribe(email, currentUser.displayName || "", currentUser.photoURL || "");
      } else {
        handleSubscribe(email);
      }

      await fetch("/api/reminder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          eventTitle: selectedEvent.title,
          eventDate: format(parseISO(selectedEvent.date), "PPP p")
        })
      });
    } catch (error) {
      console.error("Join request failed", error);
      throw error;
    }
  };

  const handleNextEvent = () => {
    if (!selectedEvent) return;
    const currentIndex = filteredEvents.findIndex(e => e.id === selectedEvent.id);
    if (currentIndex < filteredEvents.length - 1) {
      setSelectedEvent(filteredEvents[currentIndex + 1]);
    }
  };

  const handlePrevEvent = () => {
    if (!selectedEvent) return;
    const currentIndex = filteredEvents.findIndex(e => e.id === selectedEvent.id);
    if (currentIndex > 0) {
      setSelectedEvent(filteredEvents[currentIndex - 1]);
    }
  };

  const filteredEvents = useMemo(() => {
    return events.filter(event => {
      const eventDate = parseISO(event.date);
      const matchesSearch = event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           event.location.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesTab = activeTab === "upcoming" ? !event.isPast : event.isPast;
      const matchesCalendar = selectedCalendarDate 
        ? isSameDay(eventDate, selectedCalendarDate)
        : true;
      
      return matchesSearch && matchesTab && matchesCalendar;
    });
  }, [events, searchQuery, activeTab, selectedCalendarDate]);

  const groupedEvents = useMemo(() => {
    const groups: { [key: string]: EventType[] } = {};
    filteredEvents.forEach(e => {
      const date = parseISO(e.date);
      let label = format(date, "MMM d EEEE");
      if (isToday(date)) label = "Today " + format(date, "EEEE");
      else if (isTomorrow(date)) label = "Tomorrow " + format(date, "EEEE");
      
      if (!groups[label]) groups[label] = [];
      groups[label].push(e);
    });
    return groups;
  }, [filteredEvents]);

  if (view === "profile" && user) {
    return (
      <>
        <UserProfile 
          user={user} 
          events={events} 
          registrations={userRegistrations} 
          siteSettings={siteSettings}
          onBack={() => setView("main")} 
          onUnsubscribe={() => setShowUnsubscribeConfirm(true)}
        />
        <ConfirmationModal 
          isOpen={showUnsubscribeConfirm}
          onClose={() => setShowUnsubscribeConfirm(false)}
          onConfirm={handleUnsubscribe}
          title="Unsubscribe Permanently?"
          message="This will delete your subscription and all event registrations. This action cannot be undone."
          confirmText="Unsubscribe"
        />
      </>
    );
  }

  if (view === "admin") {
    if (loading || authLoading) {
      return (
        <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-white/10 border-t-white rounded-full animate-spin" />
        </div>
      );
    }

    if (!isAdmin) {
      return (
        <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col items-center justify-center p-4 space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center border border-red-500/20">
            <DashboardCircleIcon size={32} className="text-red-500" />
          </div>
          <div className="text-center space-y-2">
            <h1 className="text-xl font-bold tracking-tight">Access Denied</h1>
            <p className="text-sm text-white/40 max-w-xs mx-auto">
              You don't have permission to access the admin dashboard. Please sign in with an authorized account.
            </p>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={() => {
                window.history.pushState({}, "", "/");
                setView("main");
              }}
              className="px-6 py-2.5 bg-white/5 hover:bg-white/10 rounded-xl text-[11px] font-bold transition-all border border-white/10"
            >
              Back to Home
            </button>
            {!user && (
              <button 
                onClick={handleLogin}
                className="px-6 py-2.5 bg-white text-black hover:bg-white/90 rounded-xl text-[11px] font-bold transition-all"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      );
    }

    return (
      <AdminDashboard 
        events={events} 
        siteSettings={siteSettings}
        communityCount={communityCount}
        onBack={() => {
          window.history.pushState({}, "", "/");
          setView("main");
        }} 
      />
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-white dark:bg-[#0a0a0a] text-black dark:text-white font-sans selection:bg-white/20 overflow-x-hidden text-[11px] transition-colors">
      <Header 
        user={user} 
        onLogin={() => setShowSubscriptionModal(true)} 
        onLogout={handleLogout} 
        communityCount={communityCount}
        siteSettings={siteSettings}
        onProfileClick={() => setView("profile")}
        onAdminClick={() => {
          window.history.pushState({}, "", "/kachi-the-admin/");
          setView("admin");
        }} 
      />

      <main className="w-full max-w-4xl mx-auto px-4 py-12 grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Left Column: Events Timeline */}
        <div className="lg:col-span-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <h2 className="text-xl font-bold tracking-tight">Events</h2>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 bg-white/5 p-1 rounded-lg border border-white/5">
                <button className="p-1.5 hover:bg-white/5 rounded-md transition-colors text-white/40"><Menu01Icon size={14} /></button>
                <button className="p-1.5 bg-white/10 rounded-md transition-colors text-white"><Search01Icon size={14} /></button>
              </div>
              <div className="relative group flex-1 min-w-[200px]">
                <Search01Icon size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/10 group-focus-within:text-white/30 transition-colors" />
                <input 
                  type="text" 
                  placeholder="Search events..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full bg-white/5 border border-white/5 rounded-lg pl-10 pr-10 py-2 text-[10px] text-white focus:outline-none focus:border-white/10 transition-all placeholder:text-white/10"
                />
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/20 hover:text-white transition-colors"
                  >
                    <Cancel01Icon size={12} />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-10">
            {loading ? (
              <div className="space-y-6">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-32 bg-white/5 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : Object.keys(groupedEvents).length > 0 ? (
              <div className="space-y-12">
                {Object.entries(groupedEvents).map(([label, evs]) => (
                  <div key={label} className="space-y-6">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-white/10" />
                      <h4 className="text-[11px] font-bold text-white/60 tracking-tight">{label}</h4>
                    </div>
                    <div className="space-y-4">
                      {evs.map(event => (
                        <EventCard 
                          key={event.id} 
                          event={event} 
                          isActive={selectedEvent?.id === event.id}
                          onClick={() => setSelectedEvent(event)} 
                          registrationsCount={registrationsCounts[event.id] || 0}
                          siteSettings={siteSettings}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-20 text-center space-y-4">
                <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center mx-auto text-white/10">
                  <Search01Icon size={24} />
                </div>
                <p className="text-white/20 font-light text-[12px]">No events found matching your search.</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Widgets */}
        <div className="lg:col-span-4 space-y-8">
          <CalendarWidget selectedDate={selectedCalendarDate} onDateSelect={setSelectedCalendarDate} />

          <div className="p-6 rounded-[2rem] bg-[#0f0f0f] border border-white/5 space-y-4">
            <div className="flex p-1 bg-black/40 rounded-2xl border border-white/5">
              <button 
                onClick={() => setActiveTab("upcoming")}
                className={cn(
                  "flex-1 py-2 text-[9px] font-bold uppercase tracking-widest rounded-xl transition-all",
                  activeTab === "upcoming" ? "bg-white/10 text-white" : "text-white/10 hover:text-white/30"
                )}
              >
                Upcoming
              </button>
              <button 
                onClick={() => setActiveTab("past")}
                className={cn(
                  "flex-1 py-2 text-[9px] font-bold uppercase tracking-widest rounded-xl transition-all",
                  activeTab === "past" ? "bg-white/10 text-white" : "text-white/10 hover:text-white/30"
                )}
              >
                Past
              </button>
            </div>
          </div>
        </div>
      </main>


      <AnimatePresence>
        {selectedEvent && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedEvent(null)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[90]"
            />
            <Sidebar 
              event={selectedEvent} 
              onClose={() => setSelectedEvent(null)} 
              onJoin={handleJoinEvent}
              onNext={handleNextEvent}
              onPrev={handlePrevEvent}
              userRegistrations={userRegistrations}
              setShowSubscriptionModal={setShowSubscriptionModal}
              setPendingEventAction={setPendingEventAction}
              siteSettings={siteSettings}
            />
          </>
        )}
      </AnimatePresence>

      <SubscriptionModal 
        isOpen={showSubscriptionModal}
        onClose={() => setShowSubscriptionModal(false)}
        onSubscribe={handleSubscribe}
        onGoogleSubscribe={handleLogin}
      />

      <footer className="w-full max-w-4xl mx-auto px-4 py-12">
        <div className="bg-[#111] dark:bg-[#111] bg-white border border-black/5 dark:border-white/5 px-6 py-4 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6 transition-colors">
          <div className="flex items-center gap-6 text-black/20 dark:text-white/20 text-[9px] font-bold uppercase tracking-[0.2em]">
            <a href={`mailto:${siteSettings?.footerEmail || 'kachi@outlook.com'}`} className="hover:text-black dark:hover:text-white transition-colors">
              {siteSettings?.footerEmail || 'kachi@outlook.com'}
            </a>
          </div>
          
          <div className="flex items-center gap-4">
            <button 
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 hover:bg-black/10 dark:hover:bg-white/10 transition-all text-black/40 dark:text-white/40"
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === "dark" ? <Sun01Icon size={16} /> : <Moon01Icon size={16} />}
            </button>
            <div className="hidden md:block w-px h-3 bg-black/5 dark:bg-white/5" />
            <span className="text-black/10 dark:text-white/10 text-[8px] font-bold uppercase tracking-widest">© 2026 Community — Built for the community</span>
          </div>
        </div>
      </footer>
    </div>
    </ErrorBoundary>
  );
}
