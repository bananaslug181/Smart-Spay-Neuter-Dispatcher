import {UserData, ReservationData, AppointmentData, PatientDetails} from '../types/dispatcher'; 
import {useEffect} from 'react';

const API_BASE_URL = (import.meta as ImportMeta & { readonly env: { readonly VITE_API_URL?: string } }).env.VITE_API_URL || 'http://localhost:8001';


/////////////////////// PROFILE ROUTES ////////////////////////////

// add user
export const addUser = async (user: UserData): Promise<UserData> => {
  const response = await fetch(`${API_BASE_URL}/users`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(user),
    credentials: 'include'
  });
  console.log("INSIDE ADD USER IN dispatcherapi.ts: " + response)
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Failed to save user' }));
    throw new Error(error.detail || `Error: ${response.statusText}`);
  }
  //console.log("USER ID: " + user['id'])
  return response.json(); // return the data
};

// edit user
export const editUser = async (userID: string | number): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/users/${userID}`, {
    method: 'PUT',
    headers: {'Content-Type': 'application/json'},
    credentials: 'include',
    body: JSON.stringify(userID),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Failed to edit user' }));
    throw new Error(error.detail || `Error: ${response.statusText}`);
  }
};

// get user, credit: https://testdriven.io/blog/flask-spa-auth/
export const getUser = () => {
  return fetch(`${API_BASE_URL}/api/data`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      //"X-CSRFToken": csrfToken,
    },
    credentials: "include",
  })
}

// get all clinics, credit: https://testdriven.io/blog/flask-spa-auth/
export const getClinics = () => {
  return fetch(`${API_BASE_URL}/clinics`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      //"X-CSRFToken": csrfToken,
    },
    credentials: "include",
  })
}

//export const getUser = async (userID: string | number): Promise<UserData> => {
  //const response = await fetch(`${API_BASE_URL}/users/${userID}`);
 // const response = await fetch(`${API_BASE_URL}/data`, {
   //   credentials: "include",
//    })
//  console.log("USER ID:", userID)
//  if (!response.ok) {
//    const error = await response.json().catch(() => ({ detail: 'Failed to get user' }));
//    throw new Error(error.detail || `Error: ${response.statusText}`);
//  }
//  return response.json()
//};

////////////////////// APPOINTMENT ROUTES //////////////////////////////
// add appointment
export const addAppointment = async (user: AppointmentData): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/appointments`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    credentials: 'include',
    body: JSON.stringify(user),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Failed to add an appointment' }));
    throw new Error(error.detail || `Error: ${response.statusText}`);
  }
};

// get appointment
export const getAppointment = async (appointmentID: string | number): Promise<AppointmentData> => {
  const response = await fetch(`${API_BASE_URL}/appointment/${appointmentID}`, {
        credentials: 'include'
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Failed to get appointment' }));
    throw new Error(error.detail || `Error: ${response.statusText}`);
  }
  return response.json()
};

/////////////////////////// RESERVATION ROUTES ////////////////////////////////

// add reservation
export const addReservation = async (user: ReservationData): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/reservations`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    credentials: 'include',
    body: JSON.stringify(user),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Failed to add a reservation' }));
    throw new Error(error.detail || `Error: ${response.statusText}`);
  }
};

// get reservation
export const getReservation = async (reservationID: string | number): Promise<ReservationData> => {
  const response = await fetch(`${API_BASE_URL}/appointments/${reservationID}`, {
    credentials: 'include'
  }
  );
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Failed to get reservation' }));
    throw new Error(error.detail || `Error: ${response.statusText}`);
  }
  return response.json()
};

// cancel/delete reservation
export const deleteReservation = async (reservationID: string | number): Promise<''> => {
  const response = await fetch(`${API_BASE_URL}/reservations/cancel/${reservationID}`, {
    method: 'PUT',
    credentials: 'include'
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Failed to cancel reservation' }));
    throw new Error(error.detail || `Error: ${response.statusText}`);
  }
  return response.json()
};