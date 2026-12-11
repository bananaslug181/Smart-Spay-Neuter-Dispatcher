import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import CalendarView from './CalendarPage'
import ProfileView from './ProfilePage'
import DayView from './DayPage'
import LoginView from './LoginPage'

//import { userEditorPopup } from './components'
//import './index.css'

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/myreservations" element={<DayView />} // should rename the page to "MyReservationsView"
         />
        <Route path="/" element={<Navigate to="/myreservations" replace/>} />
        <Route path="/profile" element={<ProfileView />} />
        <Route path="/appointments" element={<CalendarView />} />
        <Route path="/login" element={<LoginView />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
)
