import { useState } from 'react';

const STORAGE_KEY = 'deptpay_saved_student';

export interface SavedStudent {
  fullName: string;
  matricNumber: string;
  phoneNumber: string;
}

function readSaved(): Partial<SavedStudent> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Partial<SavedStudent>;
  } catch {
    /* ignore */
  }
  return null;
}

// The student's name, matric and phone, pre-filled from the last submission
// on this device ("remember me").
export function useStudentForm() {
  const [fullName, setFullName] = useState<string>(() => readSaved()?.fullName ?? '');
  const [matricNumber, setMatricNumber] = useState<string>(() => readSaved()?.matricNumber ?? '');
  const [phoneNumber, setPhoneNumber] = useState<string>(() => readSaved()?.phoneNumber ?? '');

  const [savedStudent, setSavedStudent] = useState<SavedStudent | null>(() => {
    const p = readSaved();
    return p && p.fullName && p.matricNumber ? (p as SavedStudent) : null;
  });

  // Remember this student for next time
  const saveStudent = (student: SavedStudent) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(student));
      setSavedStudent(student);
    } catch {
      /* ignore */
    }
  };

  // Empty the three fields (used after a successful submit)
  const resetFields = () => {
    setFullName('');
    setMatricNumber('');
    setPhoneNumber('');
  };

  // "Not <name>?" - forget the saved student and empty the fields
  const clearSavedStudent = () => {
    localStorage.removeItem(STORAGE_KEY);
    setSavedStudent(null);
    resetFields();
  };

  return {
    fullName,
    setFullName,
    matricNumber,
    setMatricNumber,
    phoneNumber,
    setPhoneNumber,
    savedStudent,
    saveStudent,
    resetFields,
    clearSavedStudent,
  };
}
