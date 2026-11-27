import { Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { AppProvider } from './state/AppContext'
import { HomeScreen } from './screens/HomeScreen'
import { AlertsScreen } from './screens/AlertsScreen'
import { ContextsScreen } from './screens/ContextsScreen'
import { DemoScreen } from './screens/DemoScreen'

function App() {
  return (
    <AppProvider>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomeScreen />} />
          <Route path="alerts" element={<AlertsScreen />} />
          <Route path="contexts" element={<ContextsScreen />} />
          <Route path="demo" element={<DemoScreen />} />
          <Route path="*" element={<HomeScreen />} />
        </Route>
      </Routes>
    </AppProvider>
  )
}

export default App
