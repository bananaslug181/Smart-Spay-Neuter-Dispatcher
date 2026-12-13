// supposed to be Reservations Calendar Page

//import { editAppointment } from './services/dispatcherAPI'
import { addAppointment, addReservation } from './services/dispatcherAPI'
import {getAppointment} from './services/dispatcherAPI'
import { useState, useEffect, useRef } from 'react'
import { Link, useParams, Navigate } from 'react-router-dom'
import { AppointmentData, ReservationData } from './types/dispatcher'
import { UserSession, UserData } from './types/dispatcher'
import FullCalendar from "@fullcalendar/react";
import PatientInfoModal from "./components/PatientInfoModal";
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

function DayPage() {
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
  const [waitlist, setWaitlist] = useState<any[]>([]);
  const [weekends, setWeekends] = useState(true);
  const [selectedReservationId, setselectedReservationId] = useState<string>('')
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [selectedClinicId, setSelectedClinicId] = useState<string>('')
  const waitlistCalendarRef = useRef<FullCalendar | null>(null);
  const [appointmentData, setAppointmentData] = useState<AppointmentData[]>([])
  const [currentDate, setCurrentDate] = useState<string>('')

  // reference: https://www.geeksforgeeks.org/typescript/how-to-get-value-of-input-in-typescript/ 
  // HANDLE APPOINTMENT DATA CHANGES
  const handleDateChange = 
      (e: React.ChangeEvent<HTMLInputElement>) => {
          setDate(e.target.value);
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

  const fetchAppointmentData = async (clinicId: string) => {
      const allAppointments: any[] = []      
      if (clinicId) { 
        const res = await fetch(`${API_BASE_URL}/appointments/${clinicId}`, {// put this in dispatcherapi.ts
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        })
          .then((res) => res.json())
          // add the new appointments list to the global value
          setAppointmentData(res);
      }
  }

  // https://fullcalendar.io/docs/react 
  const handleDateSet = (info: {start: Date; startStr: string}) => {
    const calendarApi  = waitlistCalendarRef.current?.getApi();
    if (calendarApi ) {
      calendarApi.gotoDate(info.start);
    }
    // set the date globally so the appointment for that date can be gathered
    setCurrentDate(info.startStr.split('T')[0]);
    //console.log("Today's date: ", info.startStr.split('T')[0])
  }

  // RESERVATION MODAL SCHEDULE POPUP
  // credit: https://dev.to/theedgebreaker/creating-a-simple-modal-component-in-react-with-typescript-for-beginners-42ac 
  const [isModalVisible, setIsModalVisible] = useState(false);
  
  const handleCloseModal = () => {
    setIsModalVisible(false);
  };

    // credit: https://github.com/fullcalendar/fullcalendar-examples/blob/main/react19/src/DemoApp.tsx 
  function handleClickModal(clickInfo: EventClickInfo) {
    setIsModalVisible(true);
    setselectedReservationId(clickInfo.event.id) // set selected reservation id that was previously set when loading reservations into the events
  }

  /// GET THE CURRENT USER
    // credit: https://testdriven.io/blog/flask-spa-auth/
    useEffect(() => {
      fetch(`${API_BASE_URL}/api/data`, { // could put this in dispatcherapi.ts
        credentials: "include",
      })
      .then((res) => res.json())
      .then((data: UserData) => {
        //console.log(data);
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

 
  const fetchReservationsForUser = async (userId: string) => {
    if (!userId) return
    // dont fetch until there is a user id to fetch with
    const res = await fetch(`${API_BASE_URL}/users/${userId}/reservations`, {// could put this in dispatcherapi.ts
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    })
    const reservations = await res.json();
      //console.log("RESERVATIONS FETCHED FOR USER: ", reservations); 
      // loop through each reservation, add the appointment's date and time and statistics info to the event array
      setEvents([]) // start with fresh empty array
      const eventsArray: any[] = []
      for (const reservation of reservations) {
        //console.log("FOR USER: reservation['appointment_id']: ", reservation['appointment_id'])
        //console.log("RESERVATION STATUS: ", reservation['status'])
        if (reservation['status'] === 'active') { // only get reservations that are active not cancelled or waitlisted
          const res = await fetch(`${API_BASE_URL}/appointment/${reservation['appointment_id']}`, {// could put this in dispatcherapi.ts
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          })
            .then((res) => res.json())
            .then((appointment) => {
              //console.log("APPOINTMENT FETCHED FOR USER: ", appointment);
              // set the event array to the appointment data
              const title = "Check in: " + appointment['time'] + ", Patient: " + reservation['patient_details']['name']
              const calendar_event = {
                'title': title,
                'date': appointment['date'],
                'appointment_info': appointment, // set the appointment data so the statistics can be accessed
                'id': reservation['id'] // set the reservation ID so that way it can be called when clicked on
              }
              eventsArray.push(calendar_event)
            })
            .catch((err) => {
            console.log(err);
          });
        } 
    }
    setEvents(eventsArray); // set the event array to the appointment data
  }

  
  const fetchReservationsForClinic = async (userId: string) => {
    if (!userId) return
    // dont fetch until there is a user id to fetch with
    const res = await fetch(`${API_BASE_URL}/clinics/${userId}/reservations`, {// could put this in dispatcherapi.ts
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    })
    const reservations = await res.json();
      //console.log("RESERVATIONS FETCHED FOR CLINIC: ", reservations); 
      // loop through each reservation, add the appointment's date and time info to the event array
      setEvents([]) // start with fresh empty array
      const eventsArray: any[] = []
      setWaitlist([]) // start with fresh empty array
      const waitlistArray: any[] = []
      for (const reservation of reservations) {
        //console.log("FOR CLINIC: reservation['appointment_id']: ", reservation['appointment_id'])
        //console.log("RESERVATION STATUS: ", reservation['status'])
        // only select if the reservation's status is ACTIVE, not waitlisted or cancelled
        if (reservation['status'] === 'active') {
          const res = await fetch(`${API_BASE_URL}/appointment/${reservation['appointment_id']}`, {// could put this in dispatcherapi.ts
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            })
              .then((res) => res.json())
              .then((appointment) => {
                //console.log("ACTIVE ASSOCIATED APPOINTMENT: ", appointment);
                // set the event array to the appointment data
                const title = "Check in: " + appointment['time'] + ", Patient: " + reservation['patient_details']['name']
                const calendar_event = {
                  'title': title,
                  'appointment_info': appointment, // set the appointment data so the statistics can be accessed
                  'date': appointment['date'], // set the reservation data, so cancellations/waitlist data can be accessed
                  'id': reservation['id'] // set the reservation ID so that way it can be called when clicked on
                }
                eventsArray.push(calendar_event)
                // set the appointment data 
                //setAppointmentData(appointment)
                //console.log("APPOINTMENT DATA SET:", appointment)
              })
              .catch((err) => {
              console.log(err);
            });
        // collect the waitlisted clients
        } else if (reservation['status'] === 'waitlisted') {
          const res = await fetch(`${API_BASE_URL}/appointment/${reservation['appointment_id']}`, {// could put this in dispatcherapi.ts
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            })
              .then((res) => res.json())
              .then((appointment) => {
                //console.log("WAITLISTED ASSOCIATED APPOITMENT: ", appointment);
                // set the event array to the appointment data
                const title = "Check in: " + appointment['time'] + ", Patient: " + reservation['patient_details']['name'] + ", Priority Score: " + reservation['priority_score']
                const calendar_event = {
                  'title': title,
                  'date': appointment['date'],
                  'appointment_info': appointment, // set the appointment data so the statistics can be accessed
                  'id': reservation['id'] // FullCalendar event ID is read by the shared click handler
                }
                waitlistArray.push(calendar_event)
              })
              .catch((err) => {
              console.log(err);
            });
        };
      }
    setEvents(eventsArray); // set the event array to the appointment data
    setWaitlist(waitlistArray) // set waitlistArray to the waitlist appointment /reservation data
  }
    
  // FETCH THE RESERVATIONS FOR EITHER A USER OR A CLINIC, WHICH IS USED TO LOAD DATES INTO THE EVENTS ARRAY USED BY CALENDAR
  // get the reservations, credit: https://testdriven.io/blog/flask-spa-auth/
  useEffect( () => {
    if (!currentUser?.user_id) return; // return if no userId
    if (currentUser.role === 'client') {
      fetchReservationsForUser(currentUser?.user_id ?? '')
    } else if (currentUser.role === 'clinic') {
      fetchReservationsForClinic(currentUser?.user_id ?? '')
      fetchAppointmentData(currentUser?.user_id ?? '')
    }
  },
  [currentUser, isModalVisible]); // run again when there is a current user or when user opens or closes reservation form
      

  function handleSubmit(e: React.FormEvent) {
    // Prevent the browser from reloading the page
    //e.preventDefault();
    //fetchReservations(currentUser?.user_id);
  }

  // get todays appointment using the current date global value
  const todaysAppointment = appointmentData.find((a) => a.date === currentDate)
  //console.log("TODAYS APPOINTMENT: ", todaysAppointment)

  // if no user is logged in, redirect to the login page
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
    
    {!currentUser ? (
      <p>loading user</p> // wait until it loads a user so doesn't get stuck on the "else" condition
    ) : currentUser?.role == 'client' ? (
      <>
      <div className="relative"> 
        {isModalVisible && (
          <PatientInfoModal 
            onClose={handleCloseModal}
            userID={currentUser?.user_id ?? ''}
            selectedReservationId={selectedReservationId}
            />
          )}
      </div>

      <FullCalendar
        // credit: https://fullcalendar.io/docs/react
        colorScheme='dark'
        plugins={[
          themePlugin,
          dayGridPlugin,
          listPlugin,
        ]}
        events={events}
        // set it to saved appointment data
        eventContent={renderEventContent}
        dateClick={handleDateClick} // TODO can do something with this instead of my way?
        initialView="dayGridMonth"
        dayHeaders={false}
        headerToolbar={{
          start: 'prev,next title', // used to be: 'add today prev,next title',
          end: 'dayGridMonth,dayGridWeek,listWeek',
        }}
        eventClick={
          handleClickModal // was handleEventClick
        } 
      />
        </>
      ) :currentUser.role == 'clinic' ? (
      // User is a Clinic
      <>
    <div style = {{display: 'flex', width: '100%'}}>
      <div className="relative"> 
        {isModalVisible && (
          <PatientInfoModal 
            onClose={handleCloseModal}
            userID={currentUser?.user_id ?? ''}
            selectedReservationId={selectedReservationId}
            />
          )}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <h3>Scheduled Patients</h3>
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
          initialView="listDay"
          dayHeaders={false}
          datesSet={handleDateSet}
          headerToolbar={{
            start: 'prev,next title', // used to be: 'add today prev,next title',
            //end: 'listDay',
          }}
          //weekends={weekends}
          eventClick={ handleClickModal } 
        />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <h3>Patients on Waitlist</h3>
        <FullCalendar
          ref={waitlistCalendarRef}
          // credit: https://fullcalendar.io/docs/react
          colorScheme='dark'
          plugins={[
            themePlugin,
            dayGridPlugin,
            listPlugin,
          ]}
          events={waitlist} 
          // set it to my saved appointment data
          eventContent={renderEventContent}
          initialView="listDay"
          headerToolbar={{
            start: 'title', // used to be: 'add today prev,next title',
            //end: 'listDay',
          }}
          //weekends={weekends}
          eventClick={ handleClickModal } 
        />
      </div>
      </div>
      <h2>Today's Statistics:</h2>
      <h3>Total Cancellations: {todaysAppointment?.total_cancellations ?? 0}</h3>
      <h3>Filled Cancellations: {todaysAppointment?.filled_cancellations ?? 0}</h3>
      <h3>Current Cats on Waitlist: {todaysAppointment?.total_waitlisted ?? 0}</h3>
      </>
    ) : null}
  </>
  );
}
export default DayPage;
