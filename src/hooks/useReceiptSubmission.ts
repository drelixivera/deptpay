import { useState, type FormEvent } from 'react';
import type { Submission } from '../types';
import { submitReceipt, getSubmissionsByMatric } from '../lib/api';
import type { SavedStudent } from './useStudentForm';

interface Options {
  classId: string;
  campaignId: string;
  fullName: string;
  matricNumber: string;
  phoneNumber: string;
  receiptFile: File | null;
  setErrorMsg: (message: string) => void;
  // Called after a successful submission (save the student, clear the form...)
  onSuccess: (student: SavedStudent) => void;
}

const messageOf = (err: unknown) => (err as { message?: string } | null)?.message;

export function useReceiptSubmission({
  classId,
  campaignId,
  fullName,
  matricNumber,
  phoneNumber,
  receiptFile,
  setErrorMsg,
  onSuccess,
}: Options) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState<Submission | null>(null);

  const executeSubmission = async (
    cId: string,
    clsId: string,
    name: string,
    matric: string,
    phone: string,
    file: File,
  ) => {
    setIsSubmitting(true);
    try {
      const result = await submitReceipt(cId, clsId, name, matric, phone, file);
      setSubmittedSuccess(result);
      import('canvas-confetti')
        .then((m) => m.default({ particleCount: 80, spread: 60, origin: { y: 0.6 } }))
        .catch(() => {});

      onSuccess({ fullName: name, matricNumber: matric, phoneNumber: phone });
    } catch (err) {
      setErrorMsg(messageOf(err) || 'Submission failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!campaignId) return setErrorMsg('Please select a payment item.');
    if (!fullName.trim()) return setErrorMsg('Please enter your full name.');
    if (!matricNumber.trim()) return setErrorMsg('Please enter your matriculation number.');
    if (!receiptFile) return setErrorMsg('Please upload a receipt.');

    setIsSubmitting(true);
    try {
      const existing = await getSubmissionsByMatric(matricNumber, classId);
      const campaignExisting = existing.filter((s) => s.campaign_id === campaignId);

      const approved = campaignExisting.find((s) => s.status === 'approved');
      if (approved) {
        setErrorMsg(
          'You already have an approved and verified payment for this item! Check the "Track Status" tab to view your confirmation.',
        );
        setIsSubmitting(false);
        return;
      }

      const pending = campaignExisting.find((s) => s.status === 'pending');
      if (pending) {
        setErrorMsg(
          'You already have a receipt pending verification for this item. Please wait for your class rep to review it.',
        );
        setIsSubmitting(false);
        return;
      }

      await executeSubmission(campaignId, classId, fullName, matricNumber, phoneNumber, receiptFile);
    } catch (err) {
      setErrorMsg(messageOf(err) || 'Could not check existing submissions. Please try again.');
      setIsSubmitting(false);
    }
  };

  return { isSubmitting, submittedSuccess, setSubmittedSuccess, handleSubmit };
}
