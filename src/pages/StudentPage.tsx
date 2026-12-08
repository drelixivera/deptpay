import React from 'react';
import { useParams } from 'react-router-dom';
import { StudentPortal } from '../components/StudentPortal';

export const StudentPage: React.FC = () => {
  const { classSlug } = useParams();
  return <StudentPortal classSlug={classSlug || 'che-300l'} />;
};
