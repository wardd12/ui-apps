import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Sidebar from './components/layout/Sidebar'
import Dashboard from './pages/Dashboard'

import AppsHome       from './pages/apps/Home'
import AppInventory   from './pages/apps/Inventory'
import AppAssignments from './pages/apps/Assignments'
import AppDeployments from './pages/apps/Deployments'
import AppDetected    from './pages/apps/Detected'
import AppReliability from './pages/apps/Reliability'

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-screen">
        <Sidebar />
        <main className="flex-1 ml-64 min-h-screen">
          <div className="max-w-7xl mx-auto px-8 py-8">
            <Routes>
              <Route path="/" element={<Dashboard />} />

              {/* Applications service */}
              <Route path="/apps"             element={<AppsHome       />} />
              <Route path="/apps/inventory"   element={<AppInventory   />} />
              <Route path="/apps/assignments" element={<AppAssignments />} />
              <Route path="/apps/deployments" element={<AppDeployments />} />
              <Route path="/apps/detected"    element={<AppDetected    />} />
              <Route path="/apps/reliability" element={<AppReliability />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </BrowserRouter>
  )
}
