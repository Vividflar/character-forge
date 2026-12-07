import { Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import { ReferenceProvider } from './context/ReferenceContext.jsx'
import Navbar from './components/Navbar.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import RequireReference from './components/RequireReference.jsx'
import HomePage from './pages/HomePage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import CharactersPage from './pages/CharactersPage.jsx'
import CharacterFormPage from './pages/CharacterFormPage.jsx'
import CharacterSheetPage from './pages/CharacterSheetPage.jsx'
import NotFound from './pages/NotFound.jsx'

// A page that needs a logged-in user AND the game data
const Private = ({ children }) => (
  <ProtectedRoute>
    <RequireReference>{children}</RequireReference>
  </ProtectedRoute>
)

// AuthProvider and ReferenceProvider wrap everything, so any page can read who is
// logged in and the game rules without passing them down through props.
export default function App() {
  return (
    <AuthProvider>
      <ReferenceProvider>
        <div className="min-h-screen">
          <Navbar />
          <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 print:max-w-none print:p-0">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/characters" element={<Private><CharactersPage /></Private>} />
              <Route path="/characters/new" element={<Private><CharacterFormPage /></Private>} />
              <Route path="/characters/:id" element={<Private><CharacterSheetPage /></Private>} />
              <Route path="/characters/:id/edit" element={<Private><CharacterFormPage /></Private>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
        </div>
      </ReferenceProvider>
    </AuthProvider>
  )
}
