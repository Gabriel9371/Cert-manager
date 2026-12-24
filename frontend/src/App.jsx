import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import CertificateDetail from './pages/CertificateDetail'
import CertificateForm from './pages/CertificateForm'
import CertificateList from './pages/CertificateList'
import AuditLogs from './pages/AuditLogs'
import Dashboard from './pages/Dashboard'
import Users from './pages/Users'
import CertificateImport from './pages/CertificateImport'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/certificados" element={<CertificateList />} />
        <Route path="/importacao" element={<CertificateImport />} />
        {/* O React Router dá prioridade a segmentos fixos: "novo" vence ":id". */}
        <Route path="/certificados/novo" element={<CertificateForm key="new" />} />
        <Route path="/certificados/:id" element={<CertificateDetail />} />
        {/* "key" força o React a desmontar/montar o formulário ao trocar de rota,
            em vez de reaproveitar o estado de "novo" na tela de "editar". */}
        <Route path="/certificados/:id/editar" element={<CertificateForm key="edit" />} />
        <Route path="/usuarios" element={<Users />} />
        <Route path="/logs" element={<AuditLogs />} />
        <Route path="*" element={<Dashboard />} />
      </Route>
    </Routes>
  )
}
