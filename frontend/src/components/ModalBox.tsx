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


interface ModalProps {
  onClose: () => void;
  currentUser: UserSession | null;
  selectedAppointmentId: string;
}

    export default function ModalBox({ onClose, currentUser, selectedAppointmentId }: ModalProps) {

    const [appointmentId, setAppointmentId] = useState<string>('');
    const [patientName, setPatientName] = useState<string>('');
    const [gender, setGender] = useState<string>('');
    const [age, setAge] = useState<number>();
    const [underweightStatus, setUnderweightStatus] = useState<string>('');
    const [feralStatus, setFeralStatus] = useState<string>('');
    const [longDistanceTravel, setLongDistanceTravel] = useState<string>('');
    const [distanceFromClinic, setDistanceFromClinic] = useState<string>('');
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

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
    const handleFeralStatuschange = 
    (e: React.ChangeEvent<HTMLInputElement>) => {
        setFeralStatus(e.target.value);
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
    const handleUpload = async (e: React.FormEvent) => {
        e.preventDefault(); // prevent page reloading
        setError(null);
        setSuccess(false);
        //console.log("CURRENTUSER INSIDE MODAL BOX: ", currentUser.userId);
        //console.log("EVENTID INSIDE MODAL BOX: ", selectedAppointmentId);
        console.log("CURRENT USER DATA: ", currentUser)

        const payload: ReservationData = {
            user_id: currentUser?.user_id ?? '', // the clinic id is just the user_id, cuz only clinics are allowed to allocate appointments 
            appointment_id: selectedAppointmentId,
            first_name: currentUser?.first_name,
            last_name: currentUser?.last_name,
            user_email: currentUser?.user_email,
            patient_details: {
                'name': patientName,
                'gender': gender,
                'age': age ?? 0,
                'underweight': underweightStatus,
                'long_distance_travel': longDistanceTravel,
                'distance_from_clinic': Number(distanceFromClinic),
                'feral': feralStatus
            },
            status: ''
            }
            try {
                // send the to the backend
                await addReservation(payload);
            } catch (error) {
                console.error(error);
                setError("Failed to create new reservation.");
            } finally {
                onClose() // close the window after data sends
            }
    };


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
                <form onSubmit={handleUpload}>

                <h1>Reserve an Appointment Slot</h1>
                    <div>
                        <input 
                        type="text" 
                        value={patientName} 
                        onChange={handlePatientNameChange} 
                        placeholder="Enter the cat's name" 
                        />
                    </div>
                    <div>
                        <input 
                        type="text" 
                        value={gender} 
                        onChange={handleGenderChange} 
                        placeholder="Enter the cat's gender" 
                        />
                    </div>
                    <div>
                        <input 
                        type="text" 
                        value={age} 
                        onChange={handleAgeChange} 
                        placeholder="Age (0 if kitten)." 
                        />
                    </div>
                    <div>
                        <input 
                        type="text" 
                        value={underweightStatus} 
                        onChange={handleUnderweightStatuschange} 
                        placeholder="yes/no: cat underweight?" 
                        />
                    </div>
                    <div>
                        <input 
                        type="text" 
                        value={feralStatus} 
                        onChange={handleFeralStatuschange} 
                        placeholder="yes/no: cat is feral?" 
                        />
                    </div>
                    <div>
                        <input 
                        type="text" 
                        value={longDistanceTravel} 
                        onChange={handlelongDistanceTravelChange} 
                        placeholder="yes/no: from out of town?" 
                        />
                    </div>
                    <div>
                        <input 
                        type="text" 
                        value={distanceFromClinic} 
                        onChange={handleDistanceFromClinicChange} 
                        placeholder="Current miles from clinic?" 
                        />
                    </div>
                    <button type="submit">Submit</button>
                </form>
            </div>
        </div>
    </div>
  );
};
