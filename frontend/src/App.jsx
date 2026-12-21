import { Route, Routes } from "react-router-dom";
import Shell from "./components/Shell.jsx";
import { Landing, Pricing, Security } from "./pages/Marketing.jsx";
import Signup from "./pages/Signup.jsx";
import Login from "./pages/Login.jsx";
import Overview from "./pages/Overview.jsx";
import Services from "./pages/Services.jsx";
import Anomalies from "./pages/Anomalies.jsx";
import Savings from "./pages/Savings.jsx";
import Assistant from "./pages/Assistant.jsx";
import Reports from "./pages/Reports.jsx";
import Connect from "./pages/Connect.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/pricing" element={<Pricing />} />
      <Route path="/security" element={<Security />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/app" element={<Shell />}>
        <Route index element={<Overview />} />
        <Route path="services" element={<Services />} />
        <Route path="anomalies" element={<Anomalies />} />
        <Route path="savings" element={<Savings />} />
        <Route path="assistant" element={<Assistant />} />
        <Route path="reports" element={<Reports />} />
        <Route path="connect" element={<Connect />} />
      </Route>
      <Route path="*" element={<Landing />} />
    </Routes>
  );
}
