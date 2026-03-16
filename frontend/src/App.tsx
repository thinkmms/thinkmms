import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { isAuthenticated } from "./lib/auth";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Assets from "./pages/Assets";
import AssetDetail from "./pages/AssetDetail";
import AssetForm from "./pages/AssetForm";
import Import from "./pages/Import";
import WorkspaceOne from "./pages/WorkspaceOne";
import WorkspaceOneDevice from "./pages/WorkspaceOneDevice";
import Layout from "./components/Layout";

function RequireAuth({ children }: { children: React.ReactNode }) {
  if (!isAuthenticated()) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <RequireAuth>
              <Layout />
            </RequireAuth>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="assets" element={<Assets />} />
          <Route path="assets/new" element={<AssetForm />} />
          <Route path="assets/:id" element={<AssetDetail />} />
          <Route path="assets/:id/edit" element={<AssetForm />} />
          <Route path="import" element={<Import />} />
          <Route path="workspace-one" element={<WorkspaceOne />} />
          <Route path="workspace-one/:id" element={<WorkspaceOneDevice />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
