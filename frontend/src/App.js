import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import Header from "./components/layout/Header";
import ProtectedRoute from "./components/layout/ProtectedRoute";
import Landing from "./pages/Landing";
import { Login, Register } from "./pages/Auth";
import Trips from "./pages/Trips";
import PublishTrip from "./pages/PublishTrip";
import SendParcel from "./pages/SendParcel";
import Dashboard from "./pages/Dashboard";
import MissionDetail from "./pages/MissionDetail";
import "./App.css";

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <div className="App min-h-screen bg-background text-foreground">
            <Header />
            <main>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/trips" element={<Trips />} />
                <Route path="/publish" element={<ProtectedRoute><PublishTrip /></ProtectedRoute>} />
                <Route path="/send/:tripId" element={<ProtectedRoute><SendParcel /></ProtectedRoute>} />
                <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/mission/:id" element={<ProtectedRoute><MissionDetail /></ProtectedRoute>} />
              </Routes>
            </main>
            <Toaster position="top-right" richColors />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
