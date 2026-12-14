// components/ModalBox.tsx
// credit: https://dev.to/theedgebreaker/creating-a-simple-modal-component-in-react-with-typescript-for-beginners-42ac
import React from "react";
import { useState, useEffect } from 'react'
import { AppointmentData, ReservationData } from '../types/dispatcher'
import CalendarPage from "../CalendarPage";
// @ts-expect-error
import '../index.css'
import { addReservation } from "../services/dispatcherAPI";
import { UserSession, UserData } from '../types/dispatcher'
const API_BASE_URL = (import.meta as ImportMeta & { readonly env: { readonly VITE_API_URL?: string } }).env.VITE_API_URL || 'http://localhost:8001';
import { deleteReservation } from "../services/dispatcherAPI";


interface ModalProps {
  onClose: () => void;
  userID: string;
  selectedReservationId: string;
}

    export default function ModalBox({ onClose, userID, selectedReservationId}: ModalProps) {

    //console.log("SELECTED RESERVATION ID: ", selectedReservationId)
    const [appointmentId, setAppointmentId] = useState<string>('');
    const [patientName, setPatientName] = useState<string>('');
    const [gender, setGender] = useState<string>('');
    const [age, setAge] = useState<number>();
    const [underweightStatus, setUnderweightStatus] = useState<string>('');
    const [earTipStatus, setEarTipStatus] = useState<string>('');
    const [longDistanceTravel, setLongDistanceTravel] = useState<string>('');
    const [distanceFromClinic, setDistanceFromClinic] = useState<string>('');
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const [reservation, setReservation] = useState<any>(null);
    console.log(reservation)

    // HANDLE RESERVATION CHANGES
    const handleAppointmentIdChange = 
      (e: React.ChangeEvent<HTMLInputElement>) => {
          setAppointmentId(e.target.value);
      };
    const handlePatientNameChange = 
      (e: React.ChangeEvent<HTMLInputElement>) => {
          setPatientName(e.target.value);
      };
    const handleGenderChange = 
      (e: React.ChangeEvent<HTMLInputElement>) => {
          setGender(e.target.value);
      };
    const handleAgeChange = 
    (e: React.ChangeEvent<HTMLInputElement>) => {
        setAge(Number(e.target.value));
    };
    const handleUnderweightStatuschange = 
    (e: React.ChangeEvent<HTMLInputElement>) => {
        setUnderweightStatus(e.target.value);
    };
    const handleEarTipStatusChange = 
    (e: React.ChangeEvent<HTMLInputElement>) => {
        setEarTipStatus(e.target.value);
    };
    const handlelongDistanceTravelChange = 
    (e: React.ChangeEvent<HTMLInputElement>) => {
        setLongDistanceTravel(e.target.value);
    };
    const handleDistanceFromClinicChange = 
    (e: React.ChangeEvent<HTMLInputElement>) => {
        setDistanceFromClinic(e.target.value);
    };

    // ADD RESERVATION
    //const handleUpload = async (e: React.FormEvent) => {
   // e.preventDefault(); // prevent page reloading
    //setError(null);
    //setSuccess(false);
   // console.log("CURRENTUSER INSIDE MODAL BOX: ", userID);
    //console.log("EVENTID INSIDE MODAL BOX: ", selectedAppointmentId);
    // re-populate the calendar with new decremented appointment slots?

    /*
    const payload: ReservationData = {
        user_id: userID, // the clinic id is just the user_id, cuz only clinics are allowed to allocate appointments 
        appointment_id: selectedAppointmentId,
        patient_details: {
            'name': patientName,
            'gender': gender,
            'age': age ?? 0,
            'underweight': underweightStatus,
            'ear_tipped': earTipStatus,
            'long_distance_travel': longDistanceTravel,
            'distance_from_clinic': Number(distanceFromClinic)
        },
        status: ''
        }

        try {
            // send the to the backend
            await addReservation(payload);
            onClose() // close the window after data sends
            // TODO: update calendar?
        } catch (error) {
            setError("Failed to create new reservation.");
        }
    };
*/
    const handleCancelReservation = async() => {
        if (!selectedReservationId) return;
        try {
            // send the to the backend
            await deleteReservation(selectedReservationId);
        } catch (error) {
            console.error(error);
            setError("Failed to cancel the reservation.");
        } finally {
            onClose() // close the window after data sends
        }
    }

    useEffect(() => {
        if (!selectedReservationId) return;
        fetch(`${API_BASE_URL}/reservations/${selectedReservationId}`, {// could put this in dispatcherapi.ts
            method: "GET",
            headers: {
            "Content-Type": "application/json",
            },
            credentials: "include",
            })
            .then((res) => res.json())
            .then((data) => {
                console.log("RESERVATION DATA!!!!!!!!!!!!!!!", data);
                setReservation(data)
        })
    }, [selectedReservationId])

    
  return (
    <div className="modal">
        <div className="modal-content">
            <nav className="modal-content">
            <span className="text-lg"></span>
            <button
                className="close"
                onClick={onClose}
            >
                &#10005;
            </button>
            </nav>
            <div className="modal-content">
                <h1>Reservation Details</h1>
                {!reservation ? (
                    <p>Loading reservation details</p>
                ) : (
                    <div>
                    <p><strong>Clinic ID:</strong> {reservation.clinic_id}</p>
                    <p><strong>First name of scheduler: </strong>{reservation.first_name ?? ' N/A'}</p>
                    <p><strong>Last name of scheduler: </strong>{reservation.last_name ?? ' N/A'}</p>
                    <p><strong>Email of scheduler: </strong>{reservation.user_email ?? ' N/A'}</p>
                    <p><strong>Cat Name:</strong> {reservation.patient_details?.name ?? ' N/A'}</p>
                    <p><strong>Gender:</strong> {reservation.patient_details?.gender ?? ' N/A'}</p>
                    <p><strong>Age:</strong> {reservation.patient_details?.age ?? ' N/A'}</p>
                    <p><strong>Underweight:</strong> {reservation.patient_details?.underweight ?? ' N/A'}</p>
                    <p><strong>Feral:</strong> {reservation.patient_details?.feral ?? ' N/A'}</p>
                    <p><strong>Over 3 Hours Away:</strong> {reservation.patient_details?.long_distance_travel ?? ' N/A'}</p>
                    <p><strong>Distance from Clinic:</strong> {reservation.patient_details?.distance_from_clinic ?? ' N/A'} mile(s)</p>
                    </div>
                )
                }

            </div>
            <button type="button" onClick={handleCancelReservation}>
                Cancel Reservation
            </button>
        </div>
    </div>
  );
};

