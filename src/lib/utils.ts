// Single list of LAUTECH departments.
// To add a new department, add one line here and nowhere else.
const DEPARTMENTS: Record<string, string> = {
  che: 'Chemical Engineering',
  mee: 'Mechanical Engineering',
  cve: 'Civil Engineering',
  eee: 'Electrical/Electronics Engineering',
  ade: 'Agricultural Engineering',
  cpe: 'Computer Engineering',
  fst: 'Food Science & Technology',
};

const lookupDepartment = (code: string) => DEPARTMENTS[code] || code.toUpperCase();

export const formatClassSlug = (slug: string) => {
  const parts = slug.split('-');
  if (parts.length >= 2) {
    const deptName = lookupDepartment(parts[0].toLowerCase());
    const level = parts[1].replace('l', '');
    return `${deptName} • ${level} Level`;
  }

  // Fallback if the URL is weird
  return 'Chemical Engineering • 300 Level';
};

export const getDepartmentName = (slug: string) => {
  const parts = slug.split('-');
  if (parts.length >= 1) {
    return lookupDepartment(parts[0].toLowerCase());
  }
  return 'Chemical Engineering'; // fallback
};

export const getClassInfoForMeta = (slug: string) => {
  const parts = slug.split('-');
  if (parts.length >= 2) {
    const deptName = lookupDepartment(parts[0].toLowerCase());
    const level = parts[1].replace('l', '');
    return { deptName, level };
  }
  return { deptName: 'Chemical Engineering', level: '300' };
};