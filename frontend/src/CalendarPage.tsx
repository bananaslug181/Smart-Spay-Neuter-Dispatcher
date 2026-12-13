//import { editAppointment } from './services/dispatcherAPI'
import { addAppointment, addReservation, getClinics } from './services/dispatcherAPI'
import {getAppointment} from './services/dispatcherAPI'
import { useState, useEffect } from 'react'
import { Link, useParams, Navigate } from 'react-router-dom'
import { AppointmentData, ReservationData } from './types/dispatcher'
import { UserSession, UserData } from './types/dispatcher'
import FullCalendar from "@fullcalendar/react";
import ModalBox from "./components/ModalBox";
import {
  EventApi,
  DateSelectInfo,
  EventClickInfo,
  EventDisplayInfo,
  formatDate,
} from '@fullcalendar/react'

// @ts-expect-error
import './index.css'
//import themePlugin from "@fullcalendar/themes/monarch"; // YOUR THEME

import themePlugin from "@fullcalendar/react/themes/monarch"; // YOUR THEME
import dayGridPlugin from "@fullcalendar/react/daygrid";
import listPlugin from '@fullcalendar/react/list'

// stylesheets
import '@fullcalendar/react/skeleton.css'; // ALWAYS NEED SKELETON
import '@fullcalendar/react/themes/monarch/theme.css'; // YOUR THEME
import '@fullcalendar/react/themes/monarch/palettes/purple.css'; // YOUR THEME'S PALETTE
//import { Calendar } from '@fullcalendar/react'

const API_BASE_URL = (import.meta as ImportMeta & { readonly env: { readonly VITE_API_URL?: string } }).env.VITE_API_URL || 'http://localhost:8001';

function CalendarPage() {
  // get the user ID from the URL
  //const {userID} = useParams<{userID: string}>();
  const [time, setTime] = useState<string>('');
  const [total_slots, setTotalSlots] = useState<number>(0);
  const [slots_available, setSlotsAvailable] = useState<number>(0);
  const [date, setDate] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [success, setSuccess] = useState(false);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<UserSession | null>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [clinics, setClinics] = useState<any[]>([]);
  const [weekends, setWeekends] = useState(true);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string>('')
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [selectedClinicId, setSelectedClinicId] = useState<string>('')

  // reference: https://www.geeksforgeeks.org/typescript/how-to-get-value-of-input-in-typescript/ 
  // HANDLE APPOINTMENT DATA CHANGES
  const handleDateChange = 
      (e: React.ChangeEvent<HTMLInputElement>) => {
          setDate(e.target.value);
      };
    const handleTimeChange = 
      (e: React.ChangeEvent<HTMLInputElement>) => {
          setTime(e.target.value);
      };
  const handleTotalSlotsChange = 
      (e: React.ChangeEvent<HTMLInputElement>) => {
          setTotalSlots(Number(e.target.value));
      };
  const handleClinicChange = 
      (e: React.ChangeEvent<HTMLInputElement>) => {
          setSelectedClinicId(e.target.value);
      };
      

  // ADD APPOINTMENT
  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault(); // prevent page reloading
    setError(null);
    setSuccess(false);
    setIsEditing(true); 

    const payload: AppointmentData = {
      clinic_id: currentUser?.user_id ?? '', // the clinic id is just the user_id, cuz only clinics are allowed to allocate appointments 
      date: date,
      time: time,
      total_slots: total_slots,
      slots_available: slots_available,
      total_cancellations: 0,
      filled_cancellations: 0,
      total_waitlisted: 0
      }
      try {
        // send the to the backend
        await addAppointment(payload);
        // re-fetch the appointments after clinic adds an appointment
        fetchAppointments(currentUser?.user_id ?? '')
      } catch (error) {
        setError("Failed to create new appointment.");
      }
  };

  
  const handleDateClick = (info: { dateStr: string }) => {
      alert(info.dateStr);
  };

  const renderEventContent = (eventInfo: any) => (
    <>
      <b>{eventInfo.timeText}</b>
      <i>{eventInfo.event.title}</i>
    </>
  );
  

  // RESERVATION MODAL SCHEDULE POPUP
  // credit: https://dev.to/theedgebreaker/creating-a-simple-modal-component-in-react-with-typescript-for-beginners-42ac 
  const [isModalVisible, setIsModalVisible] = useState(false);
  
  const handleCloseModal = () => {
    setIsModalVisible(false);
  };

    // credit: https://github.com/fullcalendar/fullcalendar-examples/blob/main/react19/src/DemoApp.tsx 
  function handleClickModal(clickInfo: EventClickInfo) {
    setIsModalVisible(true);
    setSelectedAppointmentId(clickInfo.event.id) // set selected appointment id
  }

  /// GET THE CURRENT USER
    // credit: https://testdriven.io/blog/flask-spa-auth/
    useEffect(() => {
      fetch(`${API_BASE_URL}/api/data`, { // could put this in dispatcherapi.ts
        credentials: "include",
      })
      .then((res) => res.json())
      .then((data: UserData) => {
        console.log("data: ", data);
        if (data.user_id) {
          setCurrentUser({
            login: true,
            user_id: data.user_id,
            role: data.role,
            first_name: data.first_name,
            last_name: data.last_name,
            user_email: data.user_email,
          });
          setIsAuthenticated(true);
          // if the user is a clinic, set them as the selectedClinicId
          if (data.role === 'clinic') {
            setSelectedClinicId(data.user_id);
            fetchAppointments(data.user_id) // load in the calendar event data
          }
        } else {
          setIsAuthenticated(false);
          //csrf();
        }
      })
      .catch((err) => {
        console.log("FAILED TO FETCH SESSION", err);
        setIsAuthenticated(false); 
      });
    }, []);

    // pre-populate the clinic menu drop down
    useEffect(() => {
      getClinics()
        .then((res) => res.json())
        .then((data) => {
          setClinics(data)
        })
        .catch((err) => {
        console.log("FAILED TO FETCH CLINICS", err);
      });
    }, []);

  const fetchAppointments = (clinicId: string) => {
    if (!clinicId) return
    // dont fetch until there is a user id to fetch with NEVERMIND, appointments not attached to users
    //if (!currentUser?.user_id) return;
    //setEvents([]) // start with fresh empty array TODO do this?
    if (!selectedClinicId) return;
    fetch(`${API_BASE_URL}/appointments/${selectedClinicId}`, {// could put this in dispatcherapi.ts
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    })
    .then((res) => res.json())
    .then((data) => {
      console.log("Event data: ", data);      
      setEvents(data); // set the event array to the appointment data
    })
    .catch((err) => {
      console.log(err);
    });
  }
    
  // FETCH THE APPOINTMENTS
  // get the appointments, credit: https://testdriven.io/blog/flask-spa-auth/
  useEffect( () => {
    fetchAppointments(selectedClinicId)
  }, 
  [currentUser, isModalVisible]); // run again when there is a current user or when user opens or closes reservation form

  
  function handleSubmit(e: React.FormEvent) {
    // Prevent the browser from reloading the page
    e.preventDefault();
    fetchAppointments(selectedClinicId);
  }

  // log in user if not already logged in
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;  
  }

  return (
    // references: https://www.w3schools.com/css/css_navbar.asp
    // https://dev.to/theedgebreaker/creating-a-simple-modal-component-in-react-with-typescript-for-beginners-42ac
  <>
    <nav className="navbar">
      <ul className="nav-links">
        <li><Link to="/myreservations">My Reservations</Link></li>
        <li><Link to="/appointments">Available Appointments</Link></li>
        <li><Link to="/profile">Profile</Link></li>
      </ul>
    </nav>
  
    {currentUser?.role == 'client'?(
    <>
    <div className="relative"> 
      {isModalVisible && (
        <ModalBox 
          onClose={handleCloseModal}
          currentUser={currentUser}
          selectedAppointmentId={selectedAppointmentId}
          />
        )}
    </div>
    
    <form onSubmit={handleSubmit}>
      <div> {/* Adapted from: https://react.dev/reference/react-dom/components/select */}
        <label>
        Pick a clinic ID, ask your local clinic for theirs: 
        <select
          value={selectedClinicId}
          onChange={(e) => setSelectedClinicId(e.target.value)}  
          >
          <option value="" disabled>
            Select a Clinic
          </option>
              {clinics.map((clinic) => (
              <option key={clinic.id} value={clinic.id}>
                ({clinic.id})
              </option>
              ))}
        </select>
      </label>
            <p>Your Selected Clinic ID: {selectedClinicId}</p>

      </div>
      <button type="submit">
        Submit</button>
    </form>

    <FullCalendar
      // credit: https://fullcalendar.io/docs/react
      colorScheme='dark'
      plugins={[
        themePlugin,
        dayGridPlugin,
        listPlugin,
      ]}
      events={events} 
      // set it to my saved appointment data
      eventContent={renderEventContent}
      dateClick={handleDateClick} // TODO can do something with this instead of my way?
      initialView="dayGridMonth"
      headerToolbar={{
        start: 'prev,next title', // used to be: 'add today prev,next title',
        end: 'dayGridMonth,dayGridWeek,listWeek',
      }}
      weekends={weekends}
    //  buttons={{ TODO CAN DO SOMETHING WITH THIS LATER? turn my current submit button into this
      //  add: {
      //    text: 'Add Event',
     //     click() {
        //    alert('handle add event...')
      //    },
      //  }
      //}}
      eventClick={
        handleClickModal // was handleEventClick
      } 
      //weekends={false}
    />
    </>
    ) :currentUser?.role == 'clinic' ?  ( 
      <>
    <div className="relative"> 
    </div>
    {isModalVisible && (
        <ModalBox 
          onClose={handleCloseModal}
          currentUser={currentUser}
          selectedAppointmentId={selectedAppointmentId}
          />
    )}
    <form onSubmit={handleUpload}>
      <h1>Allocate Appointment Slots</h1>
      <div>
        <p>Date: (Enter the date in yyyy-mm-dd format (with dashes)): {date}</p>
        <input 
          type="text" 
          value={date} 
          onChange={handleDateChange} 
          placeholder="Enter the date" 
        />
      </div>
      <div>
        <p>Time- (Enter the time in 00:00 military time format): {time}</p>
        <input 
          type="text" 
          value={time} 
          onChange={handleTimeChange} 
          placeholder="Enter the time" 
        />
      </div>
      <div>
        <p>Total Slots: {total_slots}</p>
        <input 
          type="text" 
          value={total_slots} 
          onChange={handleTotalSlotsChange} 
          placeholder="Enter the total appointment slot amount" 
        />
      </div>
    <button type="submit">
        Submit</button>

    <FullCalendar
      // credit: https://fullcalendar.io/docs/react
      colorScheme='dark'
      plugins={[
        themePlugin,
        dayGridPlugin,
        listPlugin,
      ]}
      events={events} 
      // set it to my saved appointment data
      eventContent={renderEventContent}
      dateClick={handleDateClick} // TODO can do something with this instead of my way?
      initialView="dayGridMonth"
      headerToolbar={{
        start: 'prev,next title', // used to be: 'add today prev,next title',
        end: 'dayGridMonth,dayGridWeek,listWeek',
      }}
      eventClick={handleClickModal} // was handleEventClick
    />
    </form>
    
    </>) : null}
  </>
  );
  
}
export default CalendarPage;
