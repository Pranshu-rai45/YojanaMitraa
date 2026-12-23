export const INDIAN_STATES = [
  'All India',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export const INTEREST_OPTIONS = [
  { id: 'government-schemes', label: 'Government Schemes', labelHi: 'सरकारी योजनाएं' },
  { id: 'scholarships', label: 'Scholarships', labelHi: 'छात्रवृत्ति' },
  { id: 'government-jobs', label: 'Government Jobs', labelHi: 'सरकारी नौकरियां' },
  { id: 'psu', label: 'PSU Jobs', labelHi: 'पीएसयू नौकरियां' },
  { id: 'engineering', label: 'Engineering Jobs', labelHi: 'इंजीनियरिंग नौकरियां' },
  { id: 'it-jobs', label: 'IT Jobs', labelHi: 'आईटी नौकरियां' },
  { id: 'internship', label: 'Internships', labelHi: 'इंटर्नशिप' },
  { id: 'entrepreneurship', label: 'Entrepreneurship', labelHi: 'उद्यमिता' },
  { id: 'business-loans', label: 'Business Loans', labelHi: 'व्यवसाय ऋण' },
  { id: 'education', label: 'Education Loans & Grants', labelHi: 'शिक्षा सहायता' },
  { id: 'skill-development', label: 'Skill Development', labelHi: 'कौशल विकास' },
  { id: 'agriculture', label: 'Agriculture', labelHi: 'कृषि' },
  { id: 'healthcare', label: 'Healthcare', labelHi: 'स्वास्थ्य' },
];

export const QUALIFICATION_OPTIONS = [
  '10th',
  '12th',
  'ITI',
  'Diploma',
  'B.Tech',
  'B.E',
  'B.Sc',
  'B.A',
  'B.Com',
  'Undergraduate',
  'M.Tech',
  'MBA',
  'MCA',
  'Postgraduate',
  'PhD',
];

export const ENGINEERING_BRANCHES = [
  'Computer Science',
  'CSE',
  'Information Technology',
  'IT',
  'Electronics & Communication (ECE)',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Chemical Engineering',
  'AI & Data Science',
  'Other / Non-Engineering',
];

export const APPLICATION_STATUSES = [
  'Saved',
  'Interested',
  'Preparing Documents',
  'Applied',
  'Under Review',
  'Shortlisted',
  'Examination Scheduled',
  'Interview Scheduled',
  'Document Verification',
  'Selected',
  'Rejected',
  'Completed',
] as const;

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV && typeof window !== 'undefined' && import.meta.env.MODE !== 'test'
    ? '/api'
    : 'http://localhost:5001/api');
