"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  FileText,
  Home,
  MessageSquare,
  Search,
  Send,
  Star,
  Upload,
  MapPin,
  Camera,
  TrendingUp,
  Bell,
  Shield,
  LogIn,
  LogOut,
  User,
  Users,
  Wrench,
  UserCog,
  PlusCircle,
  Assign,
  Eye,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  Building,
  Trophy,
  Zap,
  Award,
  Phone,
  Mail,
  MapPinIcon,
  ClipboardList,
} from "lucide-react";

// Types
interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  phone?: string;
  address?: string;
  isActive?: boolean;
  createdAt?: string;
  points?: number;
  level?: number;
  issuesReported?: number;
  issuesResolved?: number;
  rank?: number;
  _count?: {
    reportedIssues?: number;
    assignedIssues?: number;
  };
}

interface Issue {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  priority: string;
  photoUrl?: string;
  location?: string;
  latitude?: number | null;
  longitude?: number | null;
  workerNotes?: string;
  proofPhotoUrl?: string;
  completedAt?: string;
  pointsAwarded?: number;
  createdAt: string;
  reporter?: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    address?: string;
    points?: number;
    level?: number;
  };
  assignedTo?: {
    id: string;
    name: string;
    email: string;
    phone?: string;
  } | null;
}

export default function CivicConnectPage() {
  // Auth states
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Modal states
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [trackModalOpen, setTrackModalOpen] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [assignWorkerModalOpen, setAssignWorkerModalOpen] = useState(false);
  const [proofUploadModalOpen, setProofUploadModalOpen] = useState(false);

  // Auth forms
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [registerForm, setRegisterForm] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    name: "",
    role: "CITIZEN",
    phone: "",
    address: "",
  });

  // Issue form
  const [issueForm, setIssueForm] = useState({
    title: "",
    description: "",
    category: "",
    photo: null as File | null,
    location: "",
    latitude: null as number | null,
    longitude: null as number | null,
  });

  // GPS location state
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Feedback form
  const [feedbackForm, setFeedbackForm] = useState({
    rating: 0,
    comment: "",
  });

  // Proof upload form
  const [proofForm, setProofForm] = useState({
    issueId: "",
    workerNotes: "",
    proofPhoto: null as File | null,
  });

  // Data states
  const [issues, setIssues] = useState<Issue[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [workers, setWorkers] = useState<User[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [selectedWorker, setSelectedWorker] = useState<string>("");
  const [leaderboard, setLeaderboard] = useState<User[]>([]);
  const [pointsEarned, setPointsEarned] = useState<number | null>(null);

  // Dashboard states
  const [activeDashboard, setActiveDashboard] = useState<string>("overview");

  // Check session on mount
  useEffect(() => {
    fetchSession();
  }, []);

  const fetchSession = async () => {
    try {
      const response = await fetch("/api/auth/session");
      const data = await response.json();
      setCurrentUser(data.user);
    } catch (error) {
      console.error("Session error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch issues based on role
  const fetchIssues = async () => {
    try {
      let url = "/api/issues";
      if (currentUser?.role === "CITIZEN") {
        url += `?userId=${currentUser.id}`;
      } else if (currentUser?.role === "WORKER") {
        url += `?assignedTo=${currentUser.id}`;
      }

      const response = await fetch(url);
      const data = await response.json();
      setIssues(data.issues || []);
    } catch (error) {
      console.error("Error fetching issues:", error);
    }
  };

  // Fetch users (admin only)
  const fetchUsers = async () => {
    try {
      const response = await fetch("/api/users");
      const data = await response.json();
      setUsers(data.users || []);
    } catch (error) {
      console.error("Error fetching users:", error);
    }
  };

  // Fetch workers
  const fetchWorkers = async () => {
    try {
      const response = await fetch("/api/users?role=WORKER");
      const data = await response.json();
      setWorkers(data.users || []);
    } catch (error) {
      console.error("Error fetching workers:", error);
    }
  };

  // Fetch leaderboard
  const fetchLeaderboard = async (role: string = "CITIZEN") => {
    try {
      const response = await fetch(`/api/leaderboard?role=${role}&limit=10`);
      const data = await response.json();
      setLeaderboard(data.leaderboard || []);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
    }
  };

  // Get current GPS location
  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGpsError("Geolocation is not supported by your browser");
      return;
    }

    setGpsLoading(true);
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        // Try to get address from coordinates using reverse geocoding
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`
          );
          const data = await response.json();
          
          const address = data.display_name || `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
          
          setIssueForm({
            ...issueForm,
            location: address,
            latitude,
            longitude,
          });
        } catch {
          // If reverse geocoding fails, just use coordinates
          setIssueForm({
            ...issueForm,
            location: `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
            latitude,
            longitude,
          });
        }
        
        setGpsLoading(false);
      },
      (error) => {
        setGpsLoading(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setGpsError("Location permission denied. Please enable location access.");
            break;
          case error.POSITION_UNAVAILABLE:
            setGpsError("Location information unavailable.");
            break;
          case error.TIMEOUT:
            setGpsError("Location request timed out.");
            break;
          default:
            setGpsError("An unknown error occurred.");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  // Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginForm),
      });

      const data = await response.json();

      if (response.ok) {
        setCurrentUser(data.user);
        setLoginModalOpen(false);
        setLoginForm({ email: "", password: "" });
      } else {
        alert(data.error || "Login failed");
      }
    } catch (error) {
      console.error("Login error:", error);
      alert("Login failed");
    } finally {
      setIsLoading(false);
    }
  };

  // Register
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (registerForm.password !== registerForm.confirmPassword) {
      alert("Passwords do not match");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: registerForm.email,
          password: registerForm.password,
          name: registerForm.name,
          role: registerForm.role,
          phone: registerForm.phone,
          address: registerForm.address,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setCurrentUser(data.user);
        setRegisterModalOpen(false);
        setRegisterForm({
          email: "",
          password: "",
          confirmPassword: "",
          name: "",
          role: "CITIZEN",
          phone: "",
          address: "",
        });
      } else {
        alert(data.error || "Registration failed");
      }
    } catch (error) {
      console.error("Register error:", error);
      alert("Registration failed");
    } finally {
      setIsLoading(false);
    }
  };

  // Logout
  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setCurrentUser(null);
      setIssues([]);
      setUsers([]);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  // Submit issue
  const handleSubmitIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const formData = new FormData();
      formData.append("title", issueForm.title);
      formData.append("description", issueForm.description);
      formData.append("category", issueForm.category);
      if (issueForm.photo) {
        formData.append("photo", issueForm.photo);
      }
      formData.append("location", issueForm.location);
      if (issueForm.latitude !== null) {
        formData.append("latitude", issueForm.latitude.toString());
      }
      if (issueForm.longitude !== null) {
        formData.append("longitude", issueForm.longitude.toString());
      }

      const response = await fetch("/api/issues", {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        const data = await response.json();
        setIssueForm({ 
          title: "", 
          description: "", 
          category: "", 
          photo: null, 
          location: "", 
          latitude: null, 
          longitude: null 
        });
        setGpsError(null);
        setReportModalOpen(false);
        fetchIssues();
        fetchLeaderboard("CITIZEN");
        
        // Refresh user session to get updated points
        const sessionResponse = await fetch("/api/auth/session");
        const sessionData = await sessionResponse.json();
        if (sessionData.user) {
          setCurrentUser(sessionData.user);
        }
        
        // Show points earned
        if (data.pointsEarned) {
          setPointsEarned(data.pointsEarned);
          setTimeout(() => setPointsEarned(null), 5000);
        }
        alert(`Issue submitted! You earned ${data.pointsEarned || 0} points!`);
      }
    } catch (error) {
      console.error("Error submitting issue:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Assign worker
  const handleAssignWorker = async () => {
    if (!selectedIssue || !selectedWorker) return;

    setIsLoading(true);

    try {
      const response = await fetch(`/api/issues/${selectedIssue.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignedToId: selectedWorker,
          status: "In Progress",
        }),
      });

      if (response.ok) {
        setAssignWorkerModalOpen(false);
        setSelectedIssue(null);
        setSelectedWorker("");
        fetchIssues();
        alert("Worker assigned successfully!");
      }
    } catch (error) {
      console.error("Error assigning worker:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Update issue status
  const handleUpdateStatus = async (issueId: string, status: string, workerNotes?: string) => {
    try {
      const response = await fetch(`/api/issues/${issueId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, workerNotes }),
      });

      if (response.ok) {
        fetchIssues();
        alert("Status updated successfully!");
      }
    } catch (error) {
      console.error("Error updating status:", error);
    }
  };

  // Submit proof and complete task
  const handleSubmitProof = async () => {
    if (!proofForm.proofPhoto) {
      alert("Please upload a proof photo to complete the task!");
      return;
    }

    setIsLoading(true);

    try {
      // First update with proof photo URL and notes
      const proofPhotoUrl = `/proofs/${Date.now()}-${proofForm.proofPhoto.name}`;
      
      const response = await fetch(`/api/issues/${proofForm.issueId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "Resolved",
          workerNotes: proofForm.workerNotes,
          proofPhotoUrl,
        }),
      });

      if (response.ok) {
        setProofUploadModalOpen(false);
        setProofForm({ issueId: "", workerNotes: "", proofPhoto: null });
        fetchIssues();
        alert("Task marked as complete with proof!");
      }
    } catch (error) {
      console.error("Error submitting proof:", error);
      alert("Failed to submit proof");
    } finally {
      setIsLoading(false);
    }
  };

  // Open proof upload modal
  const openProofUploadModal = (issue: Issue) => {
    setSelectedIssue(issue);
    setProofForm({
      issueId: issue.id,
      workerNotes: issue.workerNotes || "",
      proofPhoto: null,
    });
    setProofUploadModalOpen(true);
  };

  // Submit feedback
  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(feedbackForm),
      });

      if (response.ok) {
        setFeedbackForm({ rating: 0, comment: "" });
        setFeedbackModalOpen(false);
        alert("Feedback submitted successfully!");
      }
    } catch (error) {
      console.error("Error submitting feedback:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch data when user changes
  useEffect(() => {
    if (currentUser) {
      fetchIssues();
      fetchLeaderboard("CITIZEN");
      if (currentUser.role === "ADMIN") {
        fetchUsers();
        fetchWorkers();
      }
    }
  }, [currentUser]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Pending": return "bg-yellow-100 text-yellow-700 border-yellow-300";
      case "In Progress": return "bg-blue-100 text-blue-700 border-blue-300";
      case "Resolved": return "bg-green-100 text-green-700 border-green-300";
      case "Closed": return "bg-gray-100 text-gray-700 border-gray-300";
      default: return "bg-gray-100 text-gray-700 border-gray-300";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "Urgent": return "bg-red-100 text-red-700";
      case "High": return "bg-orange-100 text-orange-700";
      case "Normal": return "bg-blue-100 text-blue-700";
      case "Low": return "bg-gray-100 text-gray-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "Water": return "💧";
      case "Electricity": return "⚡";
      case "Roads": return "🛣️";
      case "Sanitation": return "🧹";
      default: return "📋";
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "ADMIN": return <UserCog className="w-4 h-4" />;
      case "WORKER": return <Wrench className="w-4 h-4" />;
      default: return <User className="w-4 h-4" />;
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case "ADMIN": return "bg-purple-100 text-purple-700";
      case "WORKER": return "bg-orange-100 text-orange-700";
      default: return "bg-green-100 text-green-700";
    }
  };

  // Stats calculation
  const stats = {
    total: issues.length,
    pending: issues.filter((i) => i.status === "Pending").length,
    inProgress: issues.filter((i) => i.status === "In Progress").length,
    resolved: issues.filter((i) => i.status === "Resolved").length,
  };

  // Loading screen
  if (isLoading && !currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#007BFF] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-[#333333]/60">Loading CivicConnect...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Header */}
      <header className="bg-[#F8F9FA] border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => setActiveDashboard("overview")}>
              <div className="w-8 h-8 bg-[#007BFF] rounded-lg flex items-center justify-center">
                <AlertCircle className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-[#333333]">CivicConnect</span>
            </div>

            {/* Navigation based on role */}
            {currentUser ? (
              <nav className="hidden md:flex items-center gap-1">
                <Button
                  variant="ghost"
                  className={`text-[#333333] hover:text-[#007BFF] hover:bg-[#007BFF]/10 ${activeDashboard === "overview" ? "bg-[#007BFF]/10 text-[#007BFF]" : ""}`}
                  onClick={() => setActiveDashboard("overview")}
                >
                  <Home className="w-4 h-4 mr-2" />
                  Home
                </Button>

                {currentUser.role === "CITIZEN" && (
                  <>
                    <Button
                      variant="ghost"
                      className={`text-[#333333] hover:text-[#007BFF] hover:bg-[#007BFF]/10 ${activeDashboard === "my-issues" ? "bg-[#007BFF]/10 text-[#007BFF]" : ""}`}
                      onClick={() => {
                        setActiveDashboard("my-issues");
                        fetchIssues();
                      }}
                    >
                      <FileText className="w-4 h-4 mr-2" />
                      My Issues
                    </Button>
                    <Button
                      variant="ghost"
                      className="text-[#333333] hover:text-[#007BFF] hover:bg-[#007BFF]/10"
                      onClick={() => setReportModalOpen(true)}
                    >
                      <PlusCircle className="w-4 h-4 mr-2" />
                      Report Issue
                    </Button>
                  </>
                )}

                {currentUser.role === "WORKER" && (
                  <>
                    <Button
                      variant="ghost"
                      className={`text-[#333333] hover:text-[#007BFF] hover:bg-[#007BFF]/10 ${activeDashboard === "my-tasks" ? "bg-[#007BFF]/10 text-[#007BFF]" : ""}`}
                      onClick={() => {
                        setActiveDashboard("my-tasks");
                        fetchIssues();
                      }}
                    >
                      <ClipboardList className="w-4 h-4 mr-2" />
                      My Tasks
                    </Button>
                  </>
                )}

                {currentUser.role === "ADMIN" && (
                  <>
                    <Button
                      variant="ghost"
                      className={`text-[#333333] hover:text-[#007BFF] hover:bg-[#007BFF]/10 ${activeDashboard === "all-issues" ? "bg-[#007BFF]/10 text-[#007BFF]" : ""}`}
                      onClick={() => {
                        setActiveDashboard("all-issues");
                        fetchIssues();
                      }}
                    >
                      <FileText className="w-4 h-4 mr-2" />
                      All Issues
                    </Button>
                    <Button
                      variant="ghost"
                      className={`text-[#333333] hover:text-[#007BFF] hover:bg-[#007BFF]/10 ${activeDashboard === "users" ? "bg-[#007BFF]/10 text-[#007BFF]" : ""}`}
                      onClick={() => {
                        setActiveDashboard("users");
                        fetchUsers();
                      }}
                    >
                      <Users className="w-4 h-4 mr-2" />
                      Manage Users
                    </Button>
                    <Button
                      variant="ghost"
                      className={`text-[#333333] hover:text-[#007BFF] hover:bg-[#007BFF]/10 ${activeDashboard === "workers" ? "bg-[#007BFF]/10 text-[#007BFF]" : ""}`}
                      onClick={() => {
                        setActiveDashboard("workers");
                        fetchWorkers();
                      }}
                    >
                      <Wrench className="w-4 h-4 mr-2" />
                      Workers
                    </Button>
                  </>
                )}
              </nav>
            ) : (
              <nav className="hidden md:flex items-center gap-2">
                <Button
                  variant="ghost"
                  className="text-[#333333] hover:text-[#007BFF] hover:bg-[#007BFF]/10"
                  onClick={() => setActiveDashboard("overview")}
                >
                  <Home className="w-4 h-4 mr-2" />
                  Home
                </Button>
              </nav>
            )}

            {/* Auth Buttons */}
            <div className="flex items-center gap-2">
              {currentUser ? (
                <div className="flex items-center gap-3">
                  <Badge className={getRoleColor(currentUser.role)}>
                    {getRoleIcon(currentUser.role)}
                    <span className="ml-1">{currentUser.role}</span>
                  </Badge>
                  <span className="hidden sm:inline text-sm font-medium text-[#333333]">
                    {currentUser.name}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleLogout}
                    className="border-[#CCCCCC] text-[#333333] hover:bg-red-50 hover:text-red-600 hover:border-red-300"
                  >
                    <LogOut className="w-4 h-4 mr-1" />
                    Logout
                  </Button>
                </div>
              ) : (
                <>
                  <Button
                    variant="outline"
                    onClick={() => setLoginModalOpen(true)}
                    className="border-[#007BFF] text-[#007BFF] hover:bg-[#007BFF]/10"
                  >
                    <LogIn className="w-4 h-4 mr-2" />
                    Login
                  </Button>
                  <Button
                    onClick={() => setRegisterModalOpen(true)}
                    className="bg-[#007BFF] hover:bg-[#0056b3] text-white"
                  >
                    Register
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow">
        {/* Not logged in - Landing Page */}
        {!currentUser && (
          <>
            {/* Hero Section */}
            <section className="py-16 md:py-24 px-4 sm:px-6 lg:px-8">
              <div className="max-w-4xl mx-auto text-center">
                <h1 className="text-3xl md:text-5xl font-bold text-[#333333] mb-6 leading-tight">
                  Empowering Communities Through{" "}
                  <span className="text-[#007BFF]">Civic Issue Reporting</span>
                </h1>
                <p className="text-lg md:text-xl text-[#333333]/80 mb-10 leading-relaxed max-w-3xl mx-auto">
                  Citizens can report problems by uploading a photo, marking the location, or speaking in their local language. Administrators manage complaints via dashboards, workers handle tasks with proof photos, and citizens track status with feedback.
                </p>

                <div className="flex flex-wrap justify-center gap-4">
                  <Button
                    size="lg"
                    className="bg-[#007BFF] hover:bg-[#0056b3] text-white px-8 py-6 text-lg"
                    onClick={() => setRegisterModalOpen(true)}
                  >
                    <LogIn className="w-5 h-5 mr-2" />
                    Get Started
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-[#007BFF] text-[#007BFF] hover:bg-[#007BFF]/10 px-8 py-6 text-lg"
                    onClick={() => setLoginModalOpen(true)}
                  >
                    Already have an account? Login
                  </Button>
                </div>
              </div>
            </section>

            {/* Role Cards */}
            <section className="py-16 px-4 sm:px-6 lg:px-8 bg-[#F8F9FA]">
              <div className="max-w-6xl mx-auto">
                <h2 className="text-2xl md:text-3xl font-bold text-[#333333] text-center mb-12">
                  Choose Your Role
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Citizen Card */}
                  <div
                    className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => {
                      setRegisterForm({ ...registerForm, role: "CITIZEN" });
                      setRegisterModalOpen(true);
                    }}
                  >
                    <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                      <User className="w-6 h-6 text-green-600" />
                    </div>
                    <h3 className="text-lg font-semibold text-[#333333] mb-2">Citizen</h3>
                    <p className="text-[#333333]/70 text-sm mb-4">
                      Report civic issues, track progress, and provide feedback on resolutions.
                    </p>
                    <ul className="text-sm text-[#333333]/60 space-y-2">
                      <li>✓ Report issues with photos</li>
                      <li>✓ Track issue status</li>
                      <li>✓ View assigned workers</li>
                      <li>✓ Give feedback</li>
                    </ul>
                  </div>

                  {/* Worker Card */}
                  <div
                    className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => {
                      setRegisterForm({ ...registerForm, role: "WORKER" });
                      setRegisterModalOpen(true);
                    }}
                  >
                    <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
                      <Wrench className="w-6 h-6 text-orange-600" />
                    </div>
                    <h3 className="text-lg font-semibold text-[#333333] mb-2">Worker</h3>
                    <p className="text-[#333333]/70 text-sm mb-4">
                      Receive assigned tasks, update progress, and submit proof of completion.
                    </p>
                    <ul className="text-sm text-[#333333]/60 space-y-2">
                      <li>✓ View assigned tasks</li>
                      <li>✓ Update task status</li>
                      <li>✓ Add work notes</li>
                      <li>✓ Submit proof photos</li>
                    </ul>
                  </div>

                  {/* Admin Card */}
                  <div
                    className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => {
                      setRegisterForm({ ...registerForm, role: "ADMIN" });
                      setRegisterModalOpen(true);
                    }}
                  >
                    <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                      <UserCog className="w-6 h-6 text-purple-600" />
                    </div>
                    <h3 className="text-lg font-semibold text-[#333333] mb-2">Admin</h3>
                    <p className="text-[#333333]/70 text-sm mb-4">
                      Manage all users, assign workers to issues, and oversee the entire system.
                    </p>
                    <ul className="text-sm text-[#333333]/60 space-y-2">
                      <li>✓ Manage all users</li>
                      <li>✓ Assign workers</li>
                      <li>✓ View analytics</li>
                      <li>✓ System oversight</li>
                    </ul>
                  </div>
                </div>
              </div>
            </section>

            {/* Features Section */}
            <section className="py-16 px-4 sm:px-6 lg:px-8">
              <div className="max-w-6xl mx-auto">
                <h2 className="text-2xl md:text-3xl font-bold text-[#333333] text-center mb-12">
                  Features
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="bg-[#F8F9FA] rounded-xl p-6">
                    <Camera className="w-8 h-8 text-[#007BFF] mb-3" />
                    <h3 className="font-semibold text-[#333333] mb-2">Photo Reports</h3>
                    <p className="text-sm text-[#333333]/70">Upload photos to document issues clearly</p>
                  </div>
                  <div className="bg-[#F8F9FA] rounded-xl p-6">
                    <MapPin className="w-8 h-8 text-[#007BFF] mb-3" />
                    <h3 className="font-semibold text-[#333333] mb-2">Location Marking</h3>
                    <p className="text-sm text-[#333333]/70">Pinpoint exact locations for faster resolution</p>
                  </div>
                  <div className="bg-[#F8F9FA] rounded-xl p-6">
                    <Bell className="w-8 h-8 text-[#007BFF] mb-3" />
                    <h3 className="font-semibold text-[#333333] mb-2">Notifications</h3>
                    <p className="text-sm text-[#333333]/70">Real-time updates on issue progress</p>
                  </div>
                  <div className="bg-[#F8F9FA] rounded-xl p-6">
                    <Users className="w-8 h-8 text-[#007BFF] mb-3" />
                    <h3 className="font-semibold text-[#333333] mb-2">Worker Assignment</h3>
                    <p className="text-sm text-[#333333]/70">Admins assign workers to specific issues</p>
                  </div>
                  <div className="bg-[#F8F9FA] rounded-xl p-6">
                    <TrendingUp className="w-8 h-8 text-[#007BFF] mb-3" />
                    <h3 className="font-semibold text-[#333333] mb-2">Analytics</h3>
                    <p className="text-sm text-[#333333]/70">Track trends and system performance</p>
                  </div>
                  <div className="bg-[#F8F9FA] rounded-xl p-6">
                    <Shield className="w-8 h-8 text-[#007BFF] mb-3" />
                    <h3 className="font-semibold text-[#333333] mb-2">Transparent</h3>
                    <p className="text-sm text-[#333333]/70">Full visibility into issue resolution process</p>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {/* CITIZEN DASHBOARD */}
        {currentUser && currentUser.role === "CITIZEN" && (
          <div className="py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
              {activeDashboard === "overview" && (
                <>
                  {/* Welcome Section */}
                  <div className="bg-gradient-to-r from-[#007BFF] to-[#0056b3] rounded-xl p-8 text-white mb-8">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      <div>
                        <h1 className="text-2xl md:text-3xl font-bold mb-2">
                          Welcome back, {currentUser.name}!
                        </h1>
                        <p className="text-white/80">
                          Report civic issues and track their resolution progress.
                        </p>
                      </div>
                      {/* Points Display */}
                      <div className="bg-white/20 backdrop-blur-sm rounded-xl p-4 flex items-center gap-4">
                        <div className="text-center">
                          <div className="flex items-center justify-center gap-2">
                            <Trophy className="w-6 h-6 text-yellow-300" />
                            <span className="text-3xl font-bold">{currentUser.points || 0}</span>
                          </div>
                          <p className="text-xs text-white/80">Points</p>
                        </div>
                        <div className="w-px h-12 bg-white/30"></div>
                        <div className="text-center">
                          <div className="flex items-center justify-center gap-2">
                            <Award className="w-6 h-6 text-yellow-300" />
                            <span className="text-3xl font-bold">Lvl {currentUser.level || 1}</span>
                          </div>
                          <p className="text-xs text-white/80">Level</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Points Earned Notification */}
                  {pointsEarned && (
                    <div className="bg-green-100 border border-green-300 rounded-xl p-4 mb-6 flex items-center gap-3 animate-pulse">
                      <Zap className="w-6 h-6 text-green-600" />
                      <div>
                        <p className="font-semibold text-green-800">+{pointsEarned} Points Earned!</p>
                        <p className="text-sm text-green-600">Keep reporting issues to earn more rewards!</p>
                      </div>
                    </div>
                  )}

                  {/* Quick Stats */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                    <div className="bg-[#F8F9FA] rounded-lg p-4">
                      <FileText className="w-6 h-6 text-[#007BFF] mb-2" />
                      <p className="text-2xl font-bold text-[#333333]">{stats.total}</p>
                      <p className="text-sm text-[#333333]/60">My Reports</p>
                    </div>
                    <div className="bg-[#F8F9FA] rounded-lg p-4">
                      <Clock className="w-6 h-6 text-yellow-500 mb-2" />
                      <p className="text-2xl font-bold text-[#333333]">{stats.pending}</p>
                      <p className="text-sm text-[#333333]/60">Pending</p>
                    </div>
                    <div className="bg-[#F8F9FA] rounded-lg p-4">
                      <TrendingUp className="w-6 h-6 text-blue-500 mb-2" />
                      <p className="text-2xl font-bold text-[#333333]">{stats.inProgress}</p>
                      <p className="text-sm text-[#333333]/60">In Progress</p>
                    </div>
                    <div className="bg-[#F8F9FA] rounded-lg p-4">
                      <CheckCircle2 className="w-6 h-6 text-green-500 mb-2" />
                      <p className="text-2xl font-bold text-[#333333]">{stats.resolved}</p>
                      <p className="text-sm text-[#333333]/60">Resolved</p>
                    </div>
                  </div>

                  {/* Leaderboard Section */}
                  <div className="bg-white border border-gray-200 rounded-xl p-6 mb-8">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Trophy className="w-6 h-6 text-yellow-500" />
                        <h3 className="text-lg font-semibold text-[#333333]">Community Leaderboard</h3>
                      </div>
                      <Badge className="bg-yellow-100 text-yellow-700">Top Reporters</Badge>
                    </div>
                    <div className="space-y-3">
                      {leaderboard.slice(0, 5).map((user, index) => (
                        <div 
                          key={user.id} 
                          className={`flex items-center justify-between p-3 rounded-lg ${
                            user.id === currentUser?.id 
                              ? "bg-[#007BFF]/10 border border-[#007BFF]/30" 
                              : "bg-[#F8F9FA]"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                              index === 0 ? "bg-yellow-400 text-yellow-900" :
                              index === 1 ? "bg-gray-300 text-gray-700" :
                              index === 2 ? "bg-amber-600 text-white" :
                              "bg-gray-200 text-gray-600"
                            }`}>
                              {index + 1}
                            </div>
                            <div>
                              <p className="font-medium text-[#333333]">{user.name}</p>
                              <p className="text-xs text-[#333333]/60">{user.issuesReported || 0} issues reported</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-[#007BFF]">{user.points || 0}</p>
                            <p className="text-xs text-[#333333]/60">pts</p>
                          </div>
                        </div>
                      ))}
                    </div>
                    {leaderboard.length === 0 && (
                      <p className="text-center text-[#333333]/60 py-4">No data yet. Be the first to report an issue!</p>
                    )}
                  </div>

                  {/* Quick Actions */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Button
                      className="h-24 bg-[#007BFF] hover:bg-[#0056b3] text-white"
                      onClick={() => setReportModalOpen(true)}
                    >
                      <div className="flex flex-col items-center">
                        <PlusCircle className="w-8 h-8 mb-2" />
                        <span>Report New Issue</span>
                      </div>
                    </Button>
                    <Button
                      variant="outline"
                      className="h-24 border-[#007BFF] text-[#007BFF] hover:bg-[#007BFF]/10"
                      onClick={() => setActiveDashboard("my-issues")}
                    >
                      <div className="flex flex-col items-center">
                        <FileText className="w-8 h-8 mb-2" />
                        <span>Track My Issues</span>
                      </div>
                    </Button>
                    <Button
                      variant="outline"
                      className="h-24 border-[#007BFF] text-[#007BFF] hover:bg-[#007BFF]/10"
                      onClick={() => setFeedbackModalOpen(true)}
                    >
                      <div className="flex flex-col items-center">
                        <MessageSquare className="w-8 h-8 mb-2" />
                        <span>Give Feedback</span>
                      </div>
                    </Button>
                  </div>
                </>
              )}

              {activeDashboard === "my-issues" && (
                <>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-[#333333]">My Reported Issues</h2>
                    <Button
                      className="bg-[#007BFF] hover:bg-[#0056b3] text-white"
                      onClick={() => setReportModalOpen(true)}
                    >
                      <PlusCircle className="w-4 h-4 mr-2" />
                      Report New Issue
                    </Button>
                  </div>

                  <div className="space-y-4">
                    {issues.length === 0 ? (
                      <div className="text-center py-12 bg-[#F8F9FA] rounded-xl">
                        <FileText className="w-12 h-12 text-[#333333]/30 mx-auto mb-4" />
                        <p className="text-[#333333]/60 mb-4">You haven&apos;t reported any issues yet</p>
                        <Button
                          className="bg-[#007BFF] hover:bg-[#0056b3] text-white"
                          onClick={() => setReportModalOpen(true)}
                        >
                          Report Your First Issue
                        </Button>
                      </div>
                    ) : (
                      issues.map((issue) => (
                        <div key={issue.id} className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow">
                          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                            <div className="flex items-start gap-4">
                              <div className="text-3xl">{getCategoryIcon(issue.category)}</div>
                              <div>
                                <h3 className="font-semibold text-[#333333] text-lg">{issue.title}</h3>
                                <p className="text-[#333333]/70 text-sm mt-1">{issue.description}</p>
                                <div className="flex flex-wrap items-center gap-2 mt-3">
                                  <Badge className={getStatusColor(issue.status)}>{issue.status}</Badge>
                                  <Badge className={getPriorityColor(issue.priority)}>{issue.priority}</Badge>
                                  <span className="text-xs text-[#333333]/50">
                                    {new Date(issue.createdAt).toLocaleDateString()}
                                  </span>
                                </div>
                                {issue.location && (
                                  <div className="flex flex-col gap-1 mt-2 text-sm text-[#333333]/60">
                                    <div className="flex items-center gap-1">
                                      <MapPin className="w-4 h-4" />
                                      <span>{issue.location}</span>
                                    </div>
                                    {issue.latitude && issue.longitude && (
                                      <a
                                        href={`https://www.google.com/maps?q=${issue.latitude},${issue.longitude}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-[#007BFF] hover:underline text-xs flex items-center gap-1 ml-5"
                                      >
                                        📍 View on Map
                                      </a>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Assigned Worker Info */}
                            <div className="bg-[#F8F9FA] rounded-lg p-4 min-w-[200px]">
                              <p className="text-xs text-[#333333]/60 mb-2">Assigned Worker</p>
                              {issue.assignedTo ? (
                                <div>
                                  <div className="flex items-center gap-2">
                                    <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                                      <Wrench className="w-4 h-4 text-orange-600" />
                                    </div>
                                    <div>
                                      <p className="font-medium text-[#333333]">{issue.assignedTo.name}</p>
                                      <p className="text-xs text-[#333333]/60">{issue.assignedTo.email}</p>
                                    </div>
                                  </div>
                                  {issue.assignedTo.phone && (
                                    <p className="text-xs text-[#333333]/60 mt-2">
                                      📞 {issue.assignedTo.phone}
                                    </p>
                                  )}
                                </div>
                              ) : (
                                <p className="text-sm text-[#333333]/40">Not assigned yet</p>
                              )}
                            </div>
                          </div>

                          {issue.workerNotes && (
                            <div className="mt-4 bg-blue-50 border border-blue-100 rounded-lg p-3">
                              <p className="text-xs text-blue-600 font-medium mb-1">Worker Notes:</p>
                              <p className="text-sm text-blue-800">{issue.workerNotes}</p>
                            </div>
                          )}

                          {/* Show proof photo when task is completed */}
                          {issue.status === "Resolved" && issue.proofPhotoUrl && (
                            <div className="mt-4 bg-green-50 border border-green-200 rounded-lg p-4">
                              <div className="flex items-center gap-2 text-green-700 mb-2">
                                <Camera className="w-4 h-4" />
                                <span className="text-sm font-medium">Work Completed - Proof Photo</span>
                              </div>
                              <div className="bg-white rounded-lg p-3 border border-green-200">
                                <div className="flex items-center gap-3">
                                  <div className="w-16 h-16 bg-green-100 rounded-lg flex items-center justify-center">
                                    <Camera className="w-8 h-8 text-green-600" />
                                  </div>
                                  <div>
                                    <p className="text-sm font-medium text-[#333333]">Proof Photo Uploaded</p>
                                    <p className="text-xs text-[#333333]/60">Worker has provided proof of completion</p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* WORKER DASHBOARD */}
        {currentUser && currentUser.role === "WORKER" && (
          <div className="py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
              {activeDashboard === "overview" && (
                <>
                  {/* Welcome Section */}
                  <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl p-8 text-white mb-8">
                    <h1 className="text-2xl md:text-3xl font-bold mb-2">
                      Worker Dashboard
                    </h1>
                    <p className="text-white/80">
                      Welcome, {currentUser.name}! View and manage your assigned tasks.
                    </p>
                  </div>

                  {/* Quick Stats */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                    <div className="bg-[#F8F9FA] rounded-lg p-4">
                      <ClipboardList className="w-6 h-6 text-orange-500 mb-2" />
                      <p className="text-2xl font-bold text-[#333333]">{stats.total}</p>
                      <p className="text-sm text-[#333333]/60">Total Tasks</p>
                    </div>
                    <div className="bg-[#F8F9FA] rounded-lg p-4">
                      <Clock className="w-6 h-6 text-yellow-500 mb-2" />
                      <p className="text-2xl font-bold text-[#333333]">{stats.inProgress}</p>
                      <p className="text-sm text-[#333333]/60">In Progress</p>
                    </div>
                    <div className="bg-[#F8F9FA] rounded-lg p-4">
                      <CheckCircle2 className="w-6 h-6 text-green-500 mb-2" />
                      <p className="text-2xl font-bold text-[#333333]">{stats.resolved}</p>
                      <p className="text-sm text-[#333333]/60">Completed</p>
                    </div>
                    <div className="bg-[#F8F9FA] rounded-lg p-4">
                      <AlertCircle className="w-6 h-6 text-red-500 mb-2" />
                      <p className="text-2xl font-bold text-[#333333]">{stats.pending}</p>
                      <p className="text-sm text-[#333333]/60">Pending</p>
                    </div>
                  </div>

                  <Button
                    className="w-full h-16 bg-orange-500 hover:bg-orange-600 text-white"
                    onClick={() => setActiveDashboard("my-tasks")}
                  >
                    <div className="flex items-center gap-2">
                      <ClipboardList className="w-6 h-6" />
                      <span>View My Tasks</span>
                    </div>
                  </Button>
                </>
              )}

              {activeDashboard === "my-tasks" && (
                <>
                  <h2 className="text-2xl font-bold text-[#333333] mb-6">My Assigned Tasks</h2>

                  <div className="space-y-4">
                    {issues.length === 0 ? (
                      <div className="text-center py-12 bg-[#F8F9FA] rounded-xl">
                        <ClipboardList className="w-12 h-12 text-[#333333]/30 mx-auto mb-4" />
                        <p className="text-[#333333]/60">No tasks assigned to you yet</p>
                      </div>
                    ) : (
                      issues.map((issue) => (
                        <div key={issue.id} className="bg-white border border-gray-200 rounded-xl p-6">
                          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                            <div className="flex items-start gap-4">
                              <div className="text-3xl">{getCategoryIcon(issue.category)}</div>
                              <div>
                                <h3 className="font-semibold text-[#333333] text-lg">{issue.title}</h3>
                                <p className="text-[#333333]/70 text-sm mt-1">{issue.description}</p>
                                <div className="flex flex-wrap items-center gap-2 mt-3">
                                  <Badge className={getStatusColor(issue.status)}>{issue.status}</Badge>
                                  <Badge className={getPriorityColor(issue.priority)}>{issue.priority}</Badge>
                                </div>
                                {issue.location && (
                                  <div className="flex flex-col gap-1 mt-2 text-sm text-[#333333]/60">
                                    <div className="flex items-center gap-1">
                                      <MapPin className="w-4 h-4" />
                                      <span>{issue.location}</span>
                                    </div>
                                    {issue.latitude && issue.longitude && (
                                      <a
                                        href={`https://www.google.com/maps?q=${issue.latitude},${issue.longitude}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-[#007BFF] hover:underline text-xs flex items-center gap-1 ml-5"
                                      >
                                        📍 View on Map
                                      </a>
                                    )}
                                  </div>
                                )}
                                {issue.reporter && (
                                  <div className="mt-3 text-sm">
                                    <p className="text-[#333333]/60">Reported by: <span className="font-medium text-[#333333]">{issue.reporter.name}</span></p>
                                    {issue.reporter.phone && (
                                      <p className="text-[#333333]/60">Phone: {issue.reporter.phone}</p>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex flex-col gap-2 min-w-[180px]">
                              {issue.status !== "Resolved" && issue.status !== "Closed" && (
                                <>
                                  {issue.status === "Pending" && (
                                    <Button
                                      size="sm"
                                      className="bg-blue-500 hover:bg-blue-600 text-white"
                                      onClick={() => handleUpdateStatus(issue.id, "In Progress")}
                                    >
                                      <Clock className="w-4 h-4 mr-1" />
                                      Start Working
                                    </Button>
                                  )}
                                  {issue.status === "In Progress" && (
                                    <Button
                                      size="sm"
                                      className="bg-green-500 hover:bg-green-600 text-white"
                                      onClick={() => openProofUploadModal(issue)}
                                    >
                                      <Camera className="w-4 h-4 mr-1" />
                                      Upload Proof & Complete
                                    </Button>
                                  )}
                                </>
                              )}
                              {issue.status === "Resolved" && (
                                <div className="space-y-2">
                                  <Badge className="bg-green-100 text-green-700 w-full justify-center py-2">
                                    <CheckCircle2 className="w-4 h-4 mr-1" />
                                    Completed
                                  </Badge>
                                  {issue.proofPhotoUrl && (
                                    <div className="text-xs text-green-600 flex items-center gap-1">
                                      <Camera className="w-3 h-3" />
                                      Proof uploaded
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Proof Photo Status for In Progress tasks */}
                          {issue.status === "In Progress" && !issue.proofPhotoUrl && (
                            <div className="mt-4 bg-amber-50 border border-amber-200 rounded-lg p-3">
                              <div className="flex items-center gap-2 text-amber-700">
                                <Camera className="w-4 h-4" />
                                <span className="text-sm font-medium">Proof photo required to complete task</span>
                              </div>
                              <p className="text-xs text-amber-600 mt-1">
                                Click "Upload Proof & Complete" to add your completion proof photo and notes.
                              </p>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* ADMIN DASHBOARD */}
        {currentUser && currentUser.role === "ADMIN" && (
          <div className="py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
              {activeDashboard === "overview" && (
                <>
                  {/* Welcome Section */}
                  <div className="bg-gradient-to-r from-purple-600 to-purple-700 rounded-xl p-8 text-white mb-8">
                    <h1 className="text-2xl md:text-3xl font-bold mb-2">
                      Admin Dashboard
                    </h1>
                    <p className="text-white/80">
                      Welcome, {currentUser.name}! Manage users, assign workers, and oversee all issues.
                    </p>
                  </div>

                  {/* Quick Stats */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                    <div className="bg-[#F8F9FA] rounded-lg p-4">
                      <FileText className="w-6 h-6 text-purple-500 mb-2" />
                      <p className="text-2xl font-bold text-[#333333]">{stats.total}</p>
                      <p className="text-sm text-[#333333]/60">Total Issues</p>
                    </div>
                    <div className="bg-[#F8F9FA] rounded-lg p-4">
                      <Clock className="w-6 h-6 text-yellow-500 mb-2" />
                      <p className="text-2xl font-bold text-[#333333]">{stats.pending}</p>
                      <p className="text-sm text-[#333333]/60">Pending</p>
                    </div>
                    <div className="bg-[#F8F9FA] rounded-lg p-4">
                      <TrendingUp className="w-6 h-6 text-blue-500 mb-2" />
                      <p className="text-2xl font-bold text-[#333333]">{stats.inProgress}</p>
                      <p className="text-sm text-[#333333]/60">In Progress</p>
                    </div>
                    <div className="bg-[#F8F9FA] rounded-lg p-4">
                      <CheckCircle2 className="w-6 h-6 text-green-500 mb-2" />
                      <p className="text-2xl font-bold text-[#333333]">{stats.resolved}</p>
                      <p className="text-sm text-[#333333]/60">Resolved</p>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Button
                      variant="outline"
                      className="h-24 border-purple-500 text-purple-600 hover:bg-purple-50"
                      onClick={() => {
                        setActiveDashboard("all-issues");
                        fetchIssues();
                      }}
                    >
                      <div className="flex flex-col items-center">
                        <FileText className="w-8 h-8 mb-2" />
                        <span>Manage Issues</span>
                      </div>
                    </Button>
                    <Button
                      variant="outline"
                      className="h-24 border-purple-500 text-purple-600 hover:bg-purple-50"
                      onClick={() => {
                        setActiveDashboard("users");
                        fetchUsers();
                      }}
                    >
                      <div className="flex flex-col items-center">
                        <Users className="w-8 h-8 mb-2" />
                        <span>Manage Users</span>
                      </div>
                    </Button>
                    <Button
                      variant="outline"
                      className="h-24 border-purple-500 text-purple-600 hover:bg-purple-50"
                      onClick={() => {
                        setActiveDashboard("workers");
                        fetchWorkers();
                      }}
                    >
                      <div className="flex flex-col items-center">
                        <Wrench className="w-8 h-8 mb-2" />
                        <span>Manage Workers</span>
                      </div>
                    </Button>
                  </div>

                  {/* Admin Leaderboard */}
                  <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Top Citizens Leaderboard */}
                    <div className="bg-white border border-gray-200 rounded-xl p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <Trophy className="w-6 h-6 text-yellow-500" />
                          <h3 className="text-lg font-semibold text-[#333333]">Top Citizens</h3>
                        </div>
                        <Badge className="bg-green-100 text-green-700">By Points</Badge>
                      </div>
                      <div className="space-y-3">
                        {leaderboard.slice(0, 5).map((user, index) => (
                          <div 
                            key={user.id} 
                            className="flex items-center justify-between p-3 bg-[#F8F9FA] rounded-lg"
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                                index === 0 ? "bg-yellow-400 text-yellow-900" :
                                index === 1 ? "bg-gray-300 text-gray-700" :
                                index === 2 ? "bg-amber-600 text-white" :
                                "bg-gray-200 text-gray-600"
                              }`}>
                                {index + 1}
                              </div>
                              <div>
                                <p className="font-medium text-[#333333]">{user.name}</p>
                                <p className="text-xs text-[#333333]/60">{user.issuesReported || 0} reported • {user.issuesResolved || 0} resolved</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-purple-600">{user.points || 0}</p>
                              <p className="text-xs text-[#333333]/60">pts • Lvl {user.level || 1}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Point System Info */}
                    <div className="bg-white border border-gray-200 rounded-xl p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <Zap className="w-6 h-6 text-yellow-500" />
                        <h3 className="text-lg font-semibold text-[#333333]">Point System</h3>
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                          <div className="flex items-center gap-2">
                            <FileText className="w-5 h-5 text-blue-500" />
                            <span className="text-[#333333]">Report an Issue</span>
                          </div>
                          <Badge className="bg-blue-100 text-blue-700">+10 pts</Badge>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                          <div className="flex items-center gap-2">
                            <Camera className="w-5 h-5 text-green-500" />
                            <span className="text-[#333333]">Include Photo</span>
                          </div>
                          <Badge className="bg-green-100 text-green-700">+5 pts</Badge>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                          <div className="flex items-center gap-2">
                            <MapPin className="w-5 h-5 text-purple-500" />
                            <span className="text-[#333333]">Include Location</span>
                          </div>
                          <Badge className="bg-purple-100 text-purple-700">+3 pts</Badge>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-teal-50 rounded-lg">
                          <div className="flex items-center gap-2">
                            <MapPin className="w-5 h-5 text-teal-500" />
                            <span className="text-[#333333]">Include GPS Coordinates</span>
                          </div>
                          <Badge className="bg-teal-100 text-teal-700">+5 pts</Badge>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-5 h-5 text-yellow-500" />
                            <span className="text-[#333333]">Issue Resolved</span>
                          </div>
                          <Badge className="bg-yellow-100 text-yellow-700">+25 pts</Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {activeDashboard === "all-issues" && (
                <>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-[#333333]">All Issues</h2>
                    <Button
                      variant="outline"
                      onClick={() => {
                        fetchIssues();
                        fetchWorkers();
                      }}
                    >
                      Refresh
                    </Button>
                  </div>

                  <div className="space-y-4">
                    {issues.length === 0 ? (
                      <div className="text-center py-12 bg-[#F8F9FA] rounded-xl">
                        <FileText className="w-12 h-12 text-[#333333]/30 mx-auto mb-4" />
                        <p className="text-[#333333]/60">No issues reported yet</p>
                      </div>
                    ) : (
                      issues.map((issue) => (
                        <div key={issue.id} className="bg-white border border-gray-200 rounded-xl p-6">
                          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                            <div className="flex items-start gap-4 flex-1">
                              <div className="text-3xl">{getCategoryIcon(issue.category)}</div>
                              <div className="flex-1">
                                <h3 className="font-semibold text-[#333333] text-lg">{issue.title}</h3>
                                <p className="text-[#333333]/70 text-sm mt-1">{issue.description}</p>
                                <div className="flex flex-wrap items-center gap-2 mt-3">
                                  <Badge className={getStatusColor(issue.status)}>{issue.status}</Badge>
                                  <Badge className={getPriorityColor(issue.priority)}>{issue.priority}</Badge>
                                  <span className="text-xs text-[#333333]/50">ID: {issue.id}</span>
                                </div>
                                {issue.location && (
                                  <div className="flex flex-col gap-1 mt-2 text-sm text-[#333333]/60">
                                    <div className="flex items-center gap-1">
                                      <MapPin className="w-4 h-4" />
                                      <span>{issue.location}</span>
                                    </div>
                                    {issue.latitude && issue.longitude && (
                                      <a
                                        href={`https://www.google.com/maps?q=${issue.latitude},${issue.longitude}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-[#007BFF] hover:underline text-xs flex items-center gap-1 ml-5"
                                      >
                                        📍 View on Map
                                      </a>
                                    )}
                                  </div>
                                )}
                                
                                {/* Reporter Info */}
                                {issue.reporter && (
                                  <div className="mt-3 bg-gray-50 rounded-lg p-3">
                                    <p className="text-xs text-[#333333]/60 mb-1">Reported by:</p>
                                    <p className="font-medium text-[#333333]">{issue.reporter.name}</p>
                                    <p className="text-sm text-[#333333]/60">{issue.reporter.email}</p>
                                    {issue.reporter.phone && (
                                      <p className="text-sm text-[#333333]/60">📞 {issue.reporter.phone}</p>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Right Side - Worker Assignment */}
                            <div className="lg:min-w-[280px]">
                              <div className="bg-[#F8F9FA] rounded-lg p-4">
                                <p className="text-xs text-[#333333]/60 mb-2 font-medium">Assigned Worker</p>
                                {issue.assignedTo ? (
                                  <div className="flex items-center gap-2">
                                    <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                                      <Wrench className="w-4 h-4 text-orange-600" />
                                    </div>
                                    <div>
                                      <p className="font-medium text-[#333333]">{issue.assignedTo.name}</p>
                                      <p className="text-xs text-[#333333]/60">{issue.assignedTo.email}</p>
                                    </div>
                                  </div>
                                ) : (
                                  <p className="text-sm text-[#333333]/40">No worker assigned</p>
                                )}

                                {issue.status !== "Resolved" && issue.status !== "Closed" && (
                                  <Button
                                    size="sm"
                                    className="w-full mt-3 bg-purple-500 hover:bg-purple-600 text-white"
                                    onClick={() => {
                                      setSelectedIssue(issue);
                                      setAssignWorkerModalOpen(true);
                                    }}
                                  >
                                    {issue.assignedTo ? "Reassign Worker" : "Assign Worker"}
                                  </Button>
                                )}
                              </div>

                              {/* Status Actions */}
                              <div className="flex gap-2 mt-3">
                                <Select
                                  value={issue.status}
                                  onValueChange={(value) => handleUpdateStatus(issue.id, value)}
                                >
                                  <SelectTrigger className="text-sm">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="Pending">Pending</SelectItem>
                                    <SelectItem value="In Progress">In Progress</SelectItem>
                                    <SelectItem value="Resolved">Resolved</SelectItem>
                                    <SelectItem value="Closed">Closed</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}

              {activeDashboard === "users" && (
                <>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-2xl font-bold text-[#333333]">Manage Users</h2>
                    <div className="flex gap-2">
                      <Badge className="bg-green-100 text-green-700">{users.filter(u => u.role === "CITIZEN").length} Citizens</Badge>
                      <Badge className="bg-orange-100 text-orange-700">{users.filter(u => u.role === "WORKER").length} Workers</Badge>
                      <Badge className="bg-purple-100 text-purple-700">{users.filter(u => u.role === "ADMIN").length} Admins</Badge>
                    </div>
                  </div>

                  <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-[#F8F9FA]">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-[#333333]/60 uppercase">User</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-[#333333]/60 uppercase">Role</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-[#333333]/60 uppercase">Contact</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-[#333333]/60 uppercase">Activity</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-[#333333]/60 uppercase">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {users.map((user) => (
                            <tr key={user.id} className="hover:bg-gray-50">
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                    user.role === "ADMIN" ? "bg-purple-100" :
                                    user.role === "WORKER" ? "bg-orange-100" : "bg-green-100"
                                  }`}>
                                    {getRoleIcon(user.role)}
                                  </div>
                                  <div>
                                    <p className="font-medium text-[#333333]">{user.name}</p>
                                    <p className="text-sm text-[#333333]/60">{user.id}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <Badge className={getRoleColor(user.role)}>{user.role}</Badge>
                              </td>
                              <td className="px-6 py-4">
                                <p className="text-sm text-[#333333]">{user.email}</p>
                                {user.phone && <p className="text-xs text-[#333333]/60">{user.phone}</p>}
                              </td>
                              <td className="px-6 py-4">
                                <p className="text-sm text-[#333333]">
                                  {user._count?.reportedIssues || 0} reports
                                </p>
                                {user.role === "WORKER" && (
                                  <p className="text-sm text-[#333333]/60">
                                    {user._count?.assignedIssues || 0} assigned
                                  </p>
                                )}
                              </td>
                              <td className="px-6 py-4">
                                <Badge className={user.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}>
                                  {user.isActive ? "Active" : "Inactive"}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}

              {activeDashboard === "workers" && (
                <>
                  <h2 className="text-2xl font-bold text-[#333333] mb-6">Workers Overview</h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {workers.map((worker) => (
                      <div key={worker.id} className="bg-white border border-gray-200 rounded-xl p-6">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                            <Wrench className="w-6 h-6 text-orange-600" />
                          </div>
                          <div>
                            <p className="font-semibold text-[#333333]">{worker.name}</p>
                            <p className="text-sm text-[#333333]/60">{worker.email}</p>
                          </div>
                        </div>
                        {worker.phone && (
                          <p className="text-sm text-[#333333]/60 mb-2">📞 {worker.phone}</p>
                        )}
                        <div className="bg-[#F8F9FA] rounded-lg p-3 mt-4">
                          <p className="text-2xl font-bold text-[#333333]">
                            {worker._count?.assignedIssues || 0}
                          </p>
                          <p className="text-sm text-[#333333]/60">Assigned Tasks</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-[#EEEEEE] border-t border-gray-200 py-6 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-[#007BFF] rounded flex items-center justify-center">
                <AlertCircle className="w-4 h-4 text-white" />
              </div>
              <span className="font-semibold text-[#333333]">CivicConnect</span>
            </div>
            <p className="text-[#333333]/60 text-sm">© 2026 CivicConnect. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* Login Modal */}
      <Dialog open={loginModalOpen} onOpenChange={setLoginModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#333333]">
              <LogIn className="w-5 h-5 text-[#007BFF]" />
              Login to CivicConnect
            </DialogTitle>
            <DialogDescription>
              Enter your credentials to access your account.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleLogin} className="space-y-4 mt-4">
            <div>
              <Label htmlFor="login-email" className="text-[#333333]">Email</Label>
              <Input
                id="login-email"
                type="email"
                placeholder="your@email.com"
                value={loginForm.email}
                onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                required
                className="border-[#CCCCCC] focus:border-[#007BFF]"
              />
            </div>
            <div>
              <Label htmlFor="login-password" className="text-[#333333]">Password</Label>
              <Input
                id="login-password"
                type="password"
                placeholder="••••••••"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                required
                className="border-[#CCCCCC] focus:border-[#007BFF]"
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-[#007BFF] hover:bg-[#0056b3] text-white"
              disabled={isLoading}
            >
              {isLoading ? "Logging in..." : "Login"}
            </Button>
            <p className="text-center text-sm text-[#333333]/60">
              Don&apos;t have an account?{" "}
              <button
                type="button"
                className="text-[#007BFF] hover:underline"
                onClick={() => {
                  setLoginModalOpen(false);
                  setRegisterModalOpen(true);
                }}
              >
                Register
              </button>
            </p>
          </form>
        </DialogContent>
      </Dialog>

      {/* Register Modal */}
      <Dialog open={registerModalOpen} onOpenChange={setRegisterModalOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#333333]">
              <User className="w-5 h-5 text-[#007BFF]" />
              Create Account
            </DialogTitle>
            <DialogDescription>
              Register as a Citizen, Worker, or Admin.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleRegister} className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="reg-name" className="text-[#333333]">Full Name *</Label>
                <Input
                  id="reg-name"
                  placeholder="John Doe"
                  value={registerForm.name}
                  onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                  required
                  className="border-[#CCCCCC] focus:border-[#007BFF]"
                />
              </div>
              <div>
                <Label htmlFor="reg-role" className="text-[#333333]">Role *</Label>
                <Select
                  value={registerForm.role}
                  onValueChange={(value) => setRegisterForm({ ...registerForm, role: value })}
                >
                  <SelectTrigger className="border-[#CCCCCC]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CITIZEN">🧑 Citizen</SelectItem>
                    <SelectItem value="WORKER">🔧 Worker</SelectItem>
                    <SelectItem value="ADMIN">👑 Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="reg-email" className="text-[#333333]">Email *</Label>
              <Input
                id="reg-email"
                type="email"
                placeholder="your@email.com"
                value={registerForm.email}
                onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                required
                className="border-[#CCCCCC] focus:border-[#007BFF]"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="reg-password" className="text-[#333333]">Password *</Label>
                <Input
                  id="reg-password"
                  type="password"
                  placeholder="••••••••"
                  value={registerForm.password}
                  onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                  required
                  className="border-[#CCCCCC] focus:border-[#007BFF]"
                />
              </div>
              <div>
                <Label htmlFor="reg-confirm" className="text-[#333333]">Confirm Password *</Label>
                <Input
                  id="reg-confirm"
                  type="password"
                  placeholder="••••••••"
                  value={registerForm.confirmPassword}
                  onChange={(e) => setRegisterForm({ ...registerForm, confirmPassword: e.target.value })}
                  required
                  className="border-[#CCCCCC] focus:border-[#007BFF]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="reg-phone" className="text-[#333333]">Phone</Label>
                <Input
                  id="reg-phone"
                  placeholder="+1 234 567 890"
                  value={registerForm.phone}
                  onChange={(e) => setRegisterForm({ ...registerForm, phone: e.target.value })}
                  className="border-[#CCCCCC] focus:border-[#007BFF]"
                />
              </div>
              <div>
                <Label htmlFor="reg-address" className="text-[#333333]">Address</Label>
                <Input
                  id="reg-address"
                  placeholder="City, State"
                  value={registerForm.address}
                  onChange={(e) => setRegisterForm({ ...registerForm, address: e.target.value })}
                  className="border-[#CCCCCC] focus:border-[#007BFF]"
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full bg-[#007BFF] hover:bg-[#0056b3] text-white"
              disabled={isLoading}
            >
              {isLoading ? "Creating Account..." : "Create Account"}
            </Button>
            <p className="text-center text-sm text-[#333333]/60">
              Already have an account?{" "}
              <button
                type="button"
                className="text-[#007BFF] hover:underline"
                onClick={() => {
                  setRegisterModalOpen(false);
                  setLoginModalOpen(true);
                }}
              >
                Login
              </button>
            </p>
          </form>
        </DialogContent>
      </Dialog>

      {/* Report Issue Modal */}
      <Dialog open={reportModalOpen} onOpenChange={setReportModalOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#333333]">
              <AlertCircle className="w-5 h-5 text-[#007BFF]" />
              Report an Issue
            </DialogTitle>
            <DialogDescription>
              Fill in the details below to report a civic issue.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitIssue} className="space-y-4 mt-4">
            <div>
              <Label htmlFor="title" className="text-[#333333]">Issue Title *</Label>
              <Input
                id="title"
                placeholder="Brief title of the issue"
                value={issueForm.title}
                onChange={(e) => setIssueForm({ ...issueForm, title: e.target.value })}
                required
                className="border-[#CCCCCC] focus:border-[#007BFF]"
              />
            </div>

            <div>
              <Label htmlFor="description" className="text-[#333333]">Issue Description *</Label>
              <Textarea
                id="description"
                placeholder="Describe the issue in detail..."
                value={issueForm.description}
                onChange={(e) => setIssueForm({ ...issueForm, description: e.target.value })}
                required
                rows={4}
                className="border-[#CCCCCC] focus:border-[#007BFF]"
              />
            </div>

            <div>
              <Label htmlFor="category" className="text-[#333333]">Category *</Label>
              <Select
                value={issueForm.category}
                onValueChange={(value) => setIssueForm({ ...issueForm, category: value })}
              >
                <SelectTrigger className="border-[#CCCCCC]">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Water">💧 Water</SelectItem>
                  <SelectItem value="Electricity">⚡ Electricity</SelectItem>
                  <SelectItem value="Roads">🛣️ Roads</SelectItem>
                  <SelectItem value="Sanitation">🧹 Sanitation</SelectItem>
                  <SelectItem value="Other">📋 Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="location" className="text-[#333333]">Location *</Label>
              <div className="flex gap-2 mt-1">
                <Input
                  id="location"
                  placeholder="Click 'Get GPS Location' to auto-fill"
                  value={issueForm.location}
                  onChange={(e) => setIssueForm({ ...issueForm, location: e.target.value })}
                  className="border-[#CCCCCC] focus:border-[#007BFF] flex-1"
                  readOnly
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={getCurrentLocation}
                  disabled={gpsLoading}
                  className="border-[#007BFF] text-[#007BFF] hover:bg-[#007BFF]/10 shrink-0"
                >
                  {gpsLoading ? (
                    <div className="w-4 h-4 border-2 border-[#007BFF] border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <MapPin className="w-4 h-4" />
                  )}
                  <span className="ml-1 hidden sm:inline">{gpsLoading ? "Loading..." : "Get GPS"}</span>
                </Button>
              </div>
              {gpsError && (
                <p className="text-sm text-red-500 mt-1">{gpsError}</p>
              )}
              {issueForm.latitude && issueForm.longitude && (
                <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  GPS coordinates: {issueForm.latitude.toFixed(6)}, {issueForm.longitude.toFixed(6)}
                </p>
              )}
              <p className="text-xs text-[#333333]/50 mt-1">
                Click the GPS button to automatically detect your current location
              </p>
            </div>

            <div>
              <Label htmlFor="photo" className="text-[#333333]">Attach Photo</Label>
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-[#CCCCCC] rounded-lg cursor-pointer hover:border-[#007BFF] transition-colors mt-1">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="w-8 h-8 text-[#333333]/40 mb-2" />
                  <p className="text-sm text-[#333333]/60">
                    {issueForm.photo ? issueForm.photo.name : "Click to upload"}
                  </p>
                </div>
                <input
                  id="photo"
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={(e) => setIssueForm({ ...issueForm, photo: e.target.files?.[0] || null })}
                />
              </label>
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setReportModalOpen(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1 bg-[#007BFF] hover:bg-[#0056b3] text-white"
                disabled={isLoading}
              >
                {isLoading ? "Submitting..." : "Submit Issue"}
                <Send className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Worker Modal */}
      <Dialog open={assignWorkerModalOpen} onOpenChange={setAssignWorkerModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#333333]">
              <Wrench className="w-5 h-5 text-orange-500" />
              Assign Worker
            </DialogTitle>
            <DialogDescription>
              Select a worker to assign to this issue.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 space-y-4">
            {selectedIssue && (
              <div className="bg-[#F8F9FA] rounded-lg p-4">
                <p className="font-medium text-[#333333]">{selectedIssue.title}</p>
                <p className="text-sm text-[#333333]/60 mt-1">{selectedIssue.description}</p>
              </div>
            )}

            <div>
              <Label className="text-[#333333]">Select Worker</Label>
              <Select value={selectedWorker} onValueChange={setSelectedWorker}>
                <SelectTrigger className="border-[#CCCCCC] mt-2">
                  <SelectValue placeholder="Choose a worker" />
                </SelectTrigger>
                <SelectContent>
                  {workers.map((worker) => (
                    <SelectItem key={worker.id} value={worker.id}>
                      <div className="flex items-center gap-2">
                        <Wrench className="w-4 h-4 text-orange-500" />
                        {worker.name} ({worker._count?.assignedIssues || 0} tasks)
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setAssignWorkerModalOpen(false);
                  setSelectedIssue(null);
                  setSelectedWorker("");
                }}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="button"
                className="flex-1 bg-purple-500 hover:bg-purple-600 text-white"
                onClick={handleAssignWorker}
                disabled={isLoading || !selectedWorker}
              >
                {isLoading ? "Assigning..." : "Assign Worker"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Feedback Modal */}
      <Dialog open={feedbackModalOpen} onOpenChange={setFeedbackModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#333333]">
              <MessageSquare className="w-5 h-5 text-[#007BFF]" />
              Give Feedback
            </DialogTitle>
            <DialogDescription>
              Share your experience to help us improve.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitFeedback} className="space-y-4 mt-4">
            <div>
              <Label className="text-[#333333]">Rating *</Label>
              <div className="flex items-center gap-1 mt-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setFeedbackForm({ ...feedbackForm, rating: star })}
                    className="p-1"
                  >
                    <Star
                      className={`w-8 h-8 ${
                        star <= feedbackForm.rating
                          ? "text-yellow-400 fill-yellow-400"
                          : "text-gray-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label htmlFor="comment" className="text-[#333333]">Your Comments</Label>
              <Textarea
                id="comment"
                placeholder="Share your thoughts..."
                value={feedbackForm.comment}
                onChange={(e) => setFeedbackForm({ ...feedbackForm, comment: e.target.value })}
                rows={4}
                className="border-[#CCCCCC] focus:border-[#007BFF]"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFeedbackModalOpen(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1 bg-[#007BFF] hover:bg-[#0056b3] text-white"
                disabled={isLoading || feedbackForm.rating === 0}
              >
                {isLoading ? "Submitting..." : "Submit"}
                <Send className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Proof Upload Modal for Workers */}
      <Dialog open={proofUploadModalOpen} onOpenChange={setProofUploadModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#333333]">
              <Camera className="w-5 h-5 text-green-500" />
              Upload Proof of Completion
            </DialogTitle>
            <DialogDescription>
              Upload a photo proving the task has been completed. This is required to mark the task as complete.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 space-y-4">
            {/* Task Summary */}
            {selectedIssue && (
              <div className="bg-[#F8F9FA] rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-2xl">{getCategoryIcon(selectedIssue.category)}</span>
                  <div>
                    <p className="font-medium text-[#333333]">{selectedIssue.title}</p>
                    <p className="text-xs text-[#333333]/60">ID: {selectedIssue.id}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Proof Photo Upload - Required */}
            <div>
              <Label className="text-[#333333] flex items-center gap-2">
                <Camera className="w-4 h-4 text-red-500" />
                Proof Photo *
              </Label>
              <p className="text-xs text-[#333333]/60 mb-2">
                Take or upload a photo showing the completed work
              </p>
              <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-[#CCCCCC] rounded-lg cursor-pointer hover:border-green-500 hover:bg-green-50 transition-colors mt-1">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  {proofForm.proofPhoto ? (
                    <>
                      <CheckCircle2 className="w-10 h-10 text-green-500 mb-2" />
                      <p className="text-sm text-green-600 font-medium">{proofForm.proofPhoto.name}</p>
                      <p className="text-xs text-[#333333]/60 mt-1">Click to change photo</p>
                    </>
                  ) : (
                    <>
                      <Camera className="w-10 h-10 text-[#333333]/40 mb-2" />
                      <p className="text-sm text-[#333333]/60">Click to upload proof photo</p>
                      <p className="text-xs text-[#333333]/40 mt-1">JPG, PNG up to 10MB</p>
                    </>
                  )}
                </div>
                <input
                  type="file"
                  className="hidden"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => setProofForm({ ...proofForm, proofPhoto: e.target.files?.[0] || null })}
                />
              </label>
            </div>

            {/* Worker Notes */}
            <div>
              <Label htmlFor="worker-notes" className="text-[#333333]">Work Notes (Optional)</Label>
              <Textarea
                id="worker-notes"
                placeholder="Describe what work was done..."
                value={proofForm.workerNotes}
                onChange={(e) => setProofForm({ ...proofForm, workerNotes: e.target.value })}
                rows={3}
                className="border-[#CCCCCC] focus:border-green-500 focus:ring-green-500"
              />
            </div>

            {/* Warning if no photo */}
            {!proofForm.proofPhoto && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <div className="flex items-center gap-2 text-red-700">
                  <AlertCircle className="w-4 h-4" />
                  <span className="text-sm font-medium">Proof photo is required</span>
                </div>
                <p className="text-xs text-red-600 mt-1">
                  You cannot complete the task without uploading a proof photo.
                </p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setProofUploadModalOpen(false);
                  setProofForm({ issueId: "", workerNotes: "", proofPhoto: null });
                  setSelectedIssue(null);
                }}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="button"
                className="flex-1 bg-green-500 hover:bg-green-600 text-white"
                onClick={handleSubmitProof}
                disabled={isLoading || !proofForm.proofPhoto}
              >
                {isLoading ? "Submitting..." : "Complete Task"}
                <CheckCircle2 className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
