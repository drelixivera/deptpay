import React from 'react';

export const Logo = ({ size = 32, className = "" }: { size?: number; className?: string }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 32 32" 
    fill="none" 
    xmlns="http://www.w3.org/2000/svg" 
    aria-label="DeptPay Logo"
    className={className}
  >
    <path
      d="M7 3H25V29L22 26L19 29L16 26L13 29L10 26L7 29V3Z"
      fill="#0f172a"
      stroke="#0f172a"
      strokeWidth="1"
      strokeLinejoin="round"
    />
    <path
      d="M10.5 12.5L14.5 16.5L21.5 9"
      stroke="#10b981"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <rect x="10.5" y="20" width="11" height="2.4" rx="1.2" fill="#10b981" />
  </svg>
);